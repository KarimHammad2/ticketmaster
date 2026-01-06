"use client"

import { useMemo } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"

export function EventsPagination({
  page,
  totalPages,
}: {
  page: number
  totalPages: number
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()

  const canPrev = page > 0
  const canNext = page + 1 < totalPages

  const goToPage = (next: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(next))
    router.push(`${pathname}?${params.toString()}`)
  }

  const pageLabel = useMemo(() => {
    if (totalPages === 0) return "No pages"
    return `Page ${page + 1} of ${totalPages}`
  }, [page, totalPages])

  return (
    <div className="flex items-center justify-between rounded-xl border bg-card px-4 py-3">
      <div className="text-sm text-muted-foreground">{pageLabel}</div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => goToPage(page - 1)} disabled={!canPrev}>
          <ChevronLeft className="mr-1 h-4 w-4" />
          Previous
        </Button>
        <Button variant="outline" size="sm" onClick={() => goToPage(page + 1)} disabled={!canNext}>
          Next
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

