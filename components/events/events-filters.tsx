"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Filter, RefreshCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type EventFiltersState = {
  keyword?: string
  city?: string
  countryCode?: string
  startDate?: string
  endDate?: string
  sort?: string
  size?: number
}

export function EventsFilters({ initialFilters }: { initialFilters: EventFiltersState }) {
  const [filters, setFilters] = useState<EventFiltersState>(initialFilters)
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  useEffect(() => {
    setFilters(initialFilters)
  }, [initialFilters])

  const submit = (nextFilters: EventFiltersState) => {
    const params = new URLSearchParams()
    if (nextFilters.keyword) params.set("keyword", nextFilters.keyword)
    if (nextFilters.city) params.set("city", nextFilters.city)
    if (nextFilters.countryCode) params.set("countryCode", nextFilters.countryCode)
    if (nextFilters.startDate) params.set("startDateTime", `${nextFilters.startDate}T00:00:00Z`)
    if (nextFilters.endDate) params.set("endDateTime", `${nextFilters.endDate}T23:59:59Z`)
    if (nextFilters.sort) params.set("sort", nextFilters.sort)
    params.set("size", String(nextFilters.size ?? 20))
    params.set("page", "0")
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    submit(filters)
  }

  const handleReset = () => {
    const reset: EventFiltersState = { size: filters.size ?? 20 }
    setFilters(reset)
    const params = new URLSearchParams(searchParams.toString())
    params.delete("keyword")
    params.delete("city")
    params.delete("countryCode")
    params.delete("startDateTime")
    params.delete("endDateTime")
    params.delete("sort")
    params.set("page", "0")
    params.set("size", String(filters.size ?? 20))
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 md:grid-cols-3">
      <div className="flex flex-col gap-2">
        <Label htmlFor="keyword">Keyword / Artist</Label>
        <Input
          id="keyword"
          placeholder="Beyoncé"
          value={filters.keyword ?? ""}
          onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="city">City</Label>
        <Input
          id="city"
          placeholder="Austin"
          value={filters.city ?? ""}
          onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="countryCode">Country</Label>
        <Input
          id="countryCode"
          placeholder="US"
          value={filters.countryCode ?? ""}
          onChange={(e) => setFilters((prev) => ({ ...prev, countryCode: e.target.value }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="start">Start date</Label>
        <Input
          id="start"
          type="date"
          value={filters.startDate ?? ""}
          onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="end">End date</Label>
        <Input
          id="end"
          type="date"
          value={filters.endDate ?? ""}
          onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sort">Sort</Label>
        <Select
          value={filters.sort ?? "date,asc"}
          onValueChange={(value) => setFilters((prev) => ({ ...prev, sort: value }))}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date,asc">Date (ascending)</SelectItem>
            <SelectItem value="date,desc">Date (descending)</SelectItem>
            <SelectItem value="name,asc">Name (A-Z)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="size">Page size</Label>
        <Select
          value={String(filters.size ?? 20)}
          onValueChange={(value) => setFilters((prev) => ({ ...prev, size: Number(value) }))}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="20">20</SelectItem>
            <SelectItem value="50">50</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-end gap-2 md:col-span-3">
        <Button type="submit" className="flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Apply
        </Button>
        <Button type="button" variant="ghost" onClick={handleReset} className="flex items-center gap-2">
          <RefreshCcw className="h-4 w-4" />
          Reset
        </Button>
      </div>
    </form>
  )
}

