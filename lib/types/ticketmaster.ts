export type TicketmasterEvent = {
  id: string
  name: string
  url?: string
  dates?: {
    start?: {
      localDate?: string
      localTime?: string
      dateTime?: string
      timeZone?: string
    }
    timezone?: string
    status?: {
      code?: string
    }
  }
  classifications?: Array<{
    segment?: { name?: string }
    genre?: { name?: string }
    subGenre?: { name?: string }
  }>
  priceRanges?: Array<{
    currency?: string
    min?: number
    max?: number
    type?: string
  }>
  promoter?: { name?: string }
  _embedded?: {
    venues?: Array<{
      name?: string
      timezone?: string
      city?: { name?: string }
      country?: { name?: string; countryCode?: string }
      address?: { line1?: string; line2?: string }
      postalCode?: string
      state?: { stateCode?: string }
    }>
    attractions?: Array<{ name?: string; id?: string }>
  }
  info?: string
  images?: Array<{ url?: string; width?: number; height?: number }>
}

export type TicketmasterEventsResponse = {
  _embedded?: { events?: TicketmasterEvent[] }
  page?: {
    size?: number
    totalElements?: number
    totalPages?: number
    number?: number
  }
  errors?: Array<{ status?: string; detail?: string; code?: string }>
}

export type NormalizedEvent = {
  id: string
  name: string
  url: string
  date: string | null
  time: string | null
  dateTime: string | null
  venueName: string | null
  city: string | null
  country: string | null
  status: string | null
  priceRangeMin?: number
  priceRangeMax?: number
  currency?: string
  genre?: string | null
  subGenre?: string | null
  segment?: string | null
  promoter?: string | null
  postalCode?: string | null
  address?: string | null
  timezone?: string | null
  images?: Array<{ url?: string; width?: number; height?: number }>
}

export type EventsQueryParams = {
  keyword?: string
  city?: string
  countryCode?: string
  startDateTime?: string
  endDateTime?: string
  page?: number
  size?: number
  sort?: string
}

export type EventsResult = {
  events: NormalizedEvent[]
  page: {
    size: number
    totalElements: number
    totalPages: number
    number: number
  }
}

