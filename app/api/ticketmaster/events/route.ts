import { NextResponse } from "next/server"
import { z } from "zod"

import { getEvents } from "@/lib/ticketmaster"

const querySchema = z.object({
  keyword: z.string().optional(),
  city: z.string().optional(),
  countryCode: z.string().optional(),
  startDateTime: z.string().optional(),
  endDateTime: z.string().optional(),
  page: z.coerce.number().int().min(0).default(0),
  size: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
})

export async function GET(req: Request) {
  const searchParams = Object.fromEntries(new URL(req.url).searchParams.entries())
  const parsed = querySchema.safeParse(searchParams)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  try {
    const data = await getEvents(parsed.data)
    return NextResponse.json(data)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load events"
    type WithStatus = { status?: number }
    const status =
      error instanceof Error && "status" in error && typeof (error as WithStatus).status === "number"
        ? (error as WithStatus).status ?? 500
        : 500
    return NextResponse.json({ error: message }, { status })
  }
}

