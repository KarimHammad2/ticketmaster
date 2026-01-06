"use client"

import { useEffect, useMemo, useState } from "react"
import { format, parseISO } from "date-fns"
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Loader2, RefreshCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { deriveMetrics } from "@/lib/ticketmaster"
import type { EventsResult } from "@/lib/types/ticketmaster"

type Filters = {
  keyword: string
  city: string
  countryCode: string
  startDate: string
  endDate: string
}

const palette = ["#2563eb", "#16a34a", "#db2777", "#f97316", "#7c3aed", "#0ea5e9", "#d97706"]

export function DashboardClient({
  initialData,
  initialFilters,
}: {
  initialData: EventsResult
  initialFilters: Partial<Filters>
}) {
  const [data, setData] = useState<EventsResult>(initialData)
  const [filters, setFilters] = useState<Filters>({
    keyword: initialFilters.keyword ?? "",
    city: initialFilters.city ?? "",
    countryCode: initialFilters.countryCode ?? "",
    startDate: initialFilters.startDate ?? "",
    endDate: initialFilters.endDate ?? "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setData(initialData)
  }, [initialData])

  const metrics = useMemo(() => deriveMetrics(data.events), [data.events])

  const handleInputChange = (key: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilters((prev) => ({ ...prev, [key]: e.target.value }))
  }

  const fetchData = async (nextFilters: Filters) => {
    const params = new URLSearchParams()
    if (nextFilters.keyword) params.set("keyword", nextFilters.keyword)
    if (nextFilters.city) params.set("city", nextFilters.city)
    if (nextFilters.countryCode) params.set("countryCode", nextFilters.countryCode)
    if (nextFilters.startDate) params.set("startDateTime", `${nextFilters.startDate}T00:00:00Z`)
    if (nextFilters.endDate) params.set("endDateTime", `${nextFilters.endDate}T23:59:59Z`)
    params.set("size", "100")

    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/ticketmaster/events?${params.toString()}`, {
        cache: "no-store",
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error ?? "Failed to load events")
      }
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    fetchData(filters)
  }

  const handleReset = () => {
    const cleared: Filters = {
      keyword: "",
      city: "",
      countryCode: "",
      startDate: "",
      endDate: "",
    }
    setFilters(cleared)
    fetchData(cleared)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Search by keyword, location, and date range.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-6">
            <div className="col-span-2 flex flex-col gap-2">
              <Label htmlFor="keyword">Keyword / Artist</Label>
              <Input
                id="keyword"
                placeholder="Taylor Swift"
                value={filters.keyword}
                onChange={handleInputChange("keyword")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                placeholder="Los Angeles"
                value={filters.city}
                onChange={handleInputChange("city")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="country">Country Code</Label>
              <Input
                id="country"
                placeholder="US"
                value={filters.countryCode}
                onChange={handleInputChange("countryCode")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="start">Start date</Label>
              <Input
                id="start"
                type="date"
                value={filters.startDate}
                onChange={handleInputChange("startDate")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="end">End date</Label>
              <Input
                id="end"
                type="date"
                value={filters.endDate}
                onChange={handleInputChange("endDate")}
              />
            </div>
            <div className="flex items-end gap-2 md:col-span-6">
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Apply filters
              </Button>
              <Button type="button" variant="ghost" onClick={handleReset} disabled={loading}>
                <RefreshCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
              {error && <Badge variant="destructive">{error}</Badge>}
              <div className="text-xs text-muted-foreground">
                Showing {data.events.length} of {data.page.totalElements} events
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Total events"
          value={metrics.totalEvents.toLocaleString()}
          helper="Based on current filter range"
        />
        <KpiCard
          label="Top city"
          value={metrics.byCity[0]?.label ?? "—"}
          helper={`${metrics.byCity[0]?.count ?? 0} events`}
        />
        <KpiCard
          label="Top genre"
          value={metrics.byGenre[0]?.label ?? "—"}
          helper={`${metrics.byGenre[0]?.count ?? 0} events`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="h-[360px]">
          <CardHeader>
            <CardTitle>Events per day</CardTitle>
            <CardDescription>Counts grouped by event start date.</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {metrics.byDate.length === 0 ? (
              <EmptyState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={metrics.byDate}>
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="h-[360px]">
          <CardHeader>
            <CardTitle>Events by genre</CardTitle>
            <CardDescription>Top categories by event count.</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {metrics.byGenre.length === 0 ? (
              <EmptyState />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.byGenre.slice(0, 6)}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={50}
                    outerRadius={100}
                    paddingAngle={4}
                  >
                    {metrics.byGenre.slice(0, 6).map((entry, index) => (
                      <Cell key={entry.label} fill={palette[index % palette.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                    formatter={(value, name) => [`${value}`, String(name)]}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent events</CardTitle>
          <CardDescription>Sample of the current result set.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Venue</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.events.slice(0, 8).map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="max-w-[220px] truncate">{event.name}</TableCell>
                  <TableCell>
                    {event.date
                      ? format(parseISO(event.date), "MMM d, yyyy")
                      : event.dateTime
                        ? format(parseISO(event.dateTime), "MMM d, yyyy")
                        : "—"}
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate">{event.venueName ?? "—"}</TableCell>
                  <TableCell>
                    {[event.city, event.country].filter(Boolean).join(", ") || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs uppercase">
                      {event.status ?? "Unknown"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableCaption>
              {data.page.totalElements === 0
                ? "No events for this filter set."
                : `Showing ${Math.min(8, data.events.length)} of ${data.page.totalElements} events`}
            </TableCaption>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function KpiCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl font-semibold">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{helper}</CardContent>
    </Card>
  )
}

function EmptyState() {
  return (
    <div className="flex h-full items-center justify-center rounded-lg border border-dashed">
      <div className="text-sm text-muted-foreground">No data available for this range.</div>
    </div>
  )
}

