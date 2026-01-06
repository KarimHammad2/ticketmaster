import { Suspense } from "react"
import Link from "next/link"
import { format, parseISO } from "date-fns"
import { AlertCircle, ExternalLink } from "lucide-react"

import { EventsFilters } from "@/components/events/events-filters"
import { EventsPagination } from "@/components/events/events-pagination"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getEvents } from "@/lib/ticketmaster"
import type { EventsQueryParams, EventsResult } from "@/lib/types/ticketmaster"

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function parseFilters(searchParams: Record<string, string | string[] | undefined>): {
  params: EventsQueryParams
  uiFilters: {
    keyword?: string
    city?: string
    countryCode?: string
    startDate?: string
    endDate?: string
    sort?: string
    size?: number
  }
} {
  const today = new Date()
  const todayIso = today.toISOString()
  const todayDateOnly = todayIso.slice(0, 10)

  const getParam = (key: string) => {
    const value = searchParams[key]
    return Array.isArray(value) ? value[0] : value
  }

  const startDateTime = getParam("startDateTime")
  const endDateTime = getParam("endDateTime")
  const parsedStart = startDateTime ? new Date(startDateTime) : today
  const effectiveStart =
    parsedStart instanceof Date && !Number.isNaN(parsedStart.getTime()) && parsedStart > today
      ? parsedStart
      : today
  const effectiveStartIso = effectiveStart.toISOString()

  const size = Number(getParam("size") ?? 20)
  const page = Number(getParam("page") ?? 0)

  const params: EventsQueryParams = {
    keyword: getParam("keyword") || undefined,
    city: getParam("city") || undefined,
    countryCode: getParam("countryCode") || undefined,
    startDateTime: effectiveStartIso,
    endDateTime: endDateTime || undefined,
    size: Number.isNaN(size) ? 20 : size,
    page: Number.isNaN(page) ? 0 : page,
    sort: getParam("sort") || "date,asc",
  }

  const uiFilters = {
    keyword: params.keyword,
    city: params.city,
    countryCode: params.countryCode,
    startDate: effectiveStartIso.slice(0, 10) || todayDateOnly,
    endDate: endDateTime?.slice(0, 10),
    sort: params.sort,
    size: params.size,
  }

  return { params, uiFilters }
}

export default async function EventsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams
  const { params, uiFilters } = parseFilters(resolvedSearchParams)

  let data: EventsResult = { events: [], page: { size: 0, totalElements: 0, totalPages: 0, number: 0 } }
  let errorMessage: string | null = null

  try {
    data = await getEvents(params)
  } catch (error) {
    console.error("Failed to load events", error)
    errorMessage = error instanceof Error ? error.message : "Failed to fetch events"
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-wide text-primary">Events</p>
        <h1 className="text-3xl font-semibold">Browse Ticketmaster events</h1>
        <p className="text-muted-foreground">
          Filter by keyword, location, and date range. All data is fetched securely on the server.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Loading filters…</div>
        }
      >
        <EventsFilters initialFilters={uiFilters} />
      </Suspense>

      {errorMessage ? (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" />
          {errorMessage}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Events</CardTitle>
          <CardDescription>
            Showing page {data.page.number + 1} of {Math.max(data.page.totalPages, 1)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Date &amp; time</TableHead>
                <TableHead>Venue</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Price</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="max-w-[240px] truncate font-medium">{event.name}</TableCell>
                  <TableCell>
                    {event.date
                      ? format(parseISO(event.date), "MMM d, yyyy")
                      : event.dateTime
                        ? format(parseISO(event.dateTime), "MMM d, yyyy")
                        : "—"}
                    {event.time ? ` • ${event.time}` : ""}
                  </TableCell>
                  <TableCell className="max-w-[180px] truncate">{event.venueName ?? "—"}</TableCell>
                  <TableCell>{[event.city, event.country].filter(Boolean).join(", ") || "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs uppercase">
                      {event.status ?? "Unknown"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {event.priceRangeMin && event.priceRangeMax
                      ? `${event.priceRangeMin} - ${event.priceRangeMax} ${event.currency ?? ""}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/events/${event.id}`} className="text-primary hover:underline">
                        Details
                      </Link>
                      <Link href={event.url} target="_blank" aria-label="Open in Ticketmaster">
                        <ExternalLink className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableCaption>
              {data.page.totalElements === 0
                ? "No events found for this query."
                : `${data.page.totalElements.toLocaleString()} total events`}
            </TableCaption>
          </Table>
        </CardContent>
      </Card>

      <Suspense
        fallback={
          <div className="rounded-xl border bg-card px-4 py-3 text-sm text-muted-foreground">
            Loading pagination…
          </div>
        }
      >
        <EventsPagination page={data.page.number} totalPages={Math.max(data.page.totalPages, 1)} />
      </Suspense>
    </section>
  )
}

