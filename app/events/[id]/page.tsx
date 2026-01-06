import Link from "next/link"
import { notFound } from "next/navigation"
import { format, parseISO } from "date-fns"
import { CalendarDays, MapPin, Ticket, Timer, ExternalLink, Info } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getEventById } from "@/lib/ticketmaster"

type PageProps = {
  params: Promise<{ id: string }>
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params
  const event = await getEventById(id).catch(() => null)
  if (!event) return notFound()

  const dateLabel = event.date
    ? format(parseISO(event.date), "MMM d, yyyy")
    : event.dateTime
      ? format(parseISO(event.dateTime), "MMM d, yyyy")
      : "TBD"

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-wide text-primary">Event detail</p>
          <h1 className="text-3xl font-semibold">{event.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            <span>
              {dateLabel}
              {event.time ? ` at ${event.time}` : ""}
            </span>
            <Separator orientation="vertical" className="hidden h-4 md:block" />
            <MapPin className="h-4 w-4" />
            <span>
              {event.venueName ? `${event.venueName}, ` : ""}
              {[event.city, event.country].filter(Boolean).join(", ") || "Location TBD"}
            </span>
          </div>
        </div>
        <Button asChild>
          <Link href={event.url} target="_blank" className="inline-flex items-center gap-2">
            View on Ticketmaster
            <ExternalLink className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <InfoCard
          title="Status"
          icon={<Ticket className="h-4 w-4" />}
          value={
            <Badge variant="outline" className="uppercase">
              {event.status ?? "Unknown"}
            </Badge>
          }
        />
        <InfoCard
          title="Genre"
          icon={<Info className="h-4 w-4" />}
          value={event.genre ?? "Unspecified"}
          helper={event.subGenre ?? event.segment ?? ""}
        />
        <InfoCard
          title="Price range"
          icon={<Timer className="h-4 w-4" />}
          value={
            event.priceRangeMin && event.priceRangeMax
              ? `${event.priceRangeMin} - ${event.priceRangeMax} ${event.currency ?? ""}`
              : "Not provided"
          }
          helper={event.promoter ? `Promoter: ${event.promoter}` : undefined}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Venue</CardTitle>
          <CardDescription>Where this event is taking place.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="text-lg font-semibold">{event.venueName ?? "TBA"}</div>
          <div className="text-muted-foreground">
            {event.address ? `${event.address}, ` : ""}
            {[event.city, event.country].filter(Boolean).join(", ") || "—"}
          </div>
          {event.timezone ? <div className="text-sm text-muted-foreground">Timezone: {event.timezone}</div> : null}
        </CardContent>
      </Card>
    </section>
  )
}

function InfoCard({
  title,
  value,
  helper,
  icon,
}: {
  title: string
  value: React.ReactNode
  helper?: string
  icon?: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {icon}
          {title}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-xl font-semibold">{value}</div>
        {helper ? <div className="text-sm text-muted-foreground">{helper}</div> : null}
      </CardContent>
    </Card>
  )
}

