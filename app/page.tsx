import { addDays, formatISO } from "date-fns"

import { DashboardClient } from "@/components/dashboard/dashboard-client"
import { getEvents } from "@/lib/ticketmaster"
import type { EventsResult } from "@/lib/types/ticketmaster"

export default async function Home() {
  const now = new Date()
  const defaultFilters = {
    startDate: now.toISOString().slice(0, 10),
    endDate: addDays(now, 14).toISOString().slice(0, 10),
  }

  let initialData: EventsResult = { events: [], page: { size: 0, totalElements: 0, totalPages: 0, number: 0 } }

  try {
    initialData = await getEvents({
      startDateTime: formatISO(now),
      endDateTime: formatISO(addDays(now, 14)),
      size: 50,
    })
  } catch (error) {
    console.error("Failed to load initial events", error)
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-wide text-primary">Ticketmaster Discovery</p>
        <h1 className="text-3xl font-semibold">Live events dashboard</h1>
        <p className="text-muted-foreground">
          Track upcoming events, monitor genres and locations, and drill into Ticketmaster data with
          responsive charts.
        </p>
      </div>
      <DashboardClient initialData={initialData} initialFilters={defaultFilters} />
    </section>
  )
}
