import { format } from "date-fns"

import type {
  EventsQueryParams,
  EventsResult,
  NormalizedEvent,
  TicketmasterEvent,
  TicketmasterEventsResponse,
} from "./types/ticketmaster"

const API_BASE = "https://app.ticketmaster.com/discovery/v2"
const API_KEY = process.env.TICKETMASTER_API_KEY

class TicketmasterError extends Error {
  status?: number
  details?: unknown

  constructor(message: string, status?: number, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

function requireApiKey() {
  if (!API_KEY) {
    throw new TicketmasterError("Missing TICKETMASTER_API_KEY. Add it to your environment.", 500)
  }
}

function buildSearchParams(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value))
    }
  })
  return search
}

// Ticketmaster rejects ISO strings with milliseconds, so normalize to second precision
function formatTicketmasterDateTime(date: Date) {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z")
}

function clampStartDateTime(input?: string) {
  const now = new Date()
  if (!input) return formatTicketmasterDateTime(now)
  const parsed = new Date(input)
  if (Number.isNaN(parsed.getTime())) return formatTicketmasterDateTime(now)
  const clamped = parsed < now ? now : parsed
  return formatTicketmasterDateTime(clamped)
}

function normalizeDateTime(input?: string) {
  if (!input) return undefined
  const parsed = new Date(input)
  if (Number.isNaN(parsed.getTime())) return undefined
  return formatTicketmasterDateTime(parsed)
}

function normalizeEvent(event: TicketmasterEvent): NormalizedEvent {
  const venue = event._embedded?.venues?.[0]
  const classification = event.classifications?.[0]
  const start = event.dates?.start
  const priceRange = event.priceRanges?.[0]

  const dateFromDateTime = start?.dateTime ? new Date(start.dateTime) : null
  const hasValidDateTime = dateFromDateTime && !Number.isNaN(dateFromDateTime.getTime())
  const date =
    start?.localDate || (hasValidDateTime && dateFromDateTime ? format(dateFromDateTime, "yyyy-MM-dd") : null)
  const time =
    start?.localTime || (hasValidDateTime && dateFromDateTime ? format(dateFromDateTime, "HH:mm") : null)

  return {
    id: event.id,
    name: event.name ?? "Untitled Event",
    url: event.url ?? "#",
    date,
    time,
    dateTime: start?.dateTime ?? (date ? `${date}${time ? `T${time}` : ""}` : null),
    venueName: venue?.name ?? null,
    city: venue?.city?.name ?? null,
    country: venue?.country?.name ?? venue?.country?.countryCode ?? null,
    status: event.dates?.status?.code ?? null,
    priceRangeMin: priceRange?.min,
    priceRangeMax: priceRange?.max,
    currency: priceRange?.currency,
    genre: classification?.genre?.name ?? null,
    subGenre: classification?.subGenre?.name ?? null,
    segment: classification?.segment?.name ?? null,
    promoter: event.promoter?.name ?? null,
    postalCode: venue?.postalCode ?? null,
    address: venue?.address?.line1 ?? venue?.address?.line2 ?? null,
    timezone: start?.timeZone ?? venue?.timezone ?? event.dates?.timezone ?? null,
    images: event.images,
  }
}

async function handleTicketmasterResponse(res: Response) {
  const data = (await res.json()) as TicketmasterEventsResponse

  if (!res.ok) {
    const detail = data?.errors?.[0]?.detail || res.statusText
    throw new TicketmasterError(detail || "Ticketmaster request failed", res.status, data)
  }

  return data
}

export async function getEvents(params: EventsQueryParams = {}): Promise<EventsResult> {
  requireApiKey()

  const startDateTime = clampStartDateTime(params.startDateTime)
  const endDateTime = normalizeDateTime(params.endDateTime)

  const search = buildSearchParams({
    apikey: API_KEY,
    keyword: params.keyword,
    city: params.city,
    countryCode: params.countryCode,
    startDateTime,
    endDateTime,
    page: params.page ?? 0,
    size: params.size ?? 20,
    sort: params.sort,
  })

  const url = `${API_BASE}/events.json?${search.toString()}`
  const res = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  })

  const data = await handleTicketmasterResponse(res)
  const events = data._embedded?.events?.map(normalizeEvent) ?? []

  return {
    events,
    page: {
      size: data.page?.size ?? events.length ?? 0,
      totalElements: data.page?.totalElements ?? events.length ?? 0,
      totalPages: data.page?.totalPages ?? 1,
      number: data.page?.number ?? 0,
    },
  }
}

type TicketmasterEventResponse = TicketmasterEvent & {
  errors?: Array<{ detail?: string }>
}

export async function getEventById(id: string): Promise<NormalizedEvent> {
  requireApiKey()
  const search = buildSearchParams({ apikey: API_KEY })
  const url = `${API_BASE}/events/${id}.json?${search.toString()}`
  const res = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  })
  const data = (await res.json()) as TicketmasterEventResponse
  if (!res.ok || !data?.id) {
    const detail = data.errors?.[0]?.detail || res.statusText
    throw new TicketmasterError(detail || "Event not found", res.status, data)
  }
  return normalizeEvent(data)
}

export function eventsByDate(events: NormalizedEvent[]) {
  const counts = new Map<string, number>()
  events.forEach((event) => {
    const iso = event.dateTime ?? (event.date ? `${event.date}${event.time ? `T${event.time}` : ""}` : null)
    if (!iso) return
    const parsed = new Date(iso)
    if (Number.isNaN(parsed.getTime())) return
    const key = format(parsed, "yyyy-MM-dd")
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })
  return Array.from(counts.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, count]) => ({ date, count }))
}

export function eventsByField(events: NormalizedEvent[], field: keyof NormalizedEvent) {
  const counts = new Map<string, number>()
  events.forEach((event) => {
    const key = (event[field] as string | null) ?? "Unknown"
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
}

export function deriveMetrics(events: NormalizedEvent[]) {
  return {
    totalEvents: events.length,
    byDate: eventsByDate(events),
    byCity: eventsByField(events, "city"),
    byVenue: eventsByField(events, "venueName"),
    byGenre: eventsByField(events, "genre"),
  }
}

