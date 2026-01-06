import { NextResponse } from "next/server"

import { getEventById } from "@/lib/ticketmaster"

type Params = {
  params: Promise<{ id: string }>
}

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params
  if (!id) {
    return NextResponse.json({ error: "Missing event id" }, { status: 400 })
  }

  try {
    const event = await getEventById(id)
    return NextResponse.json(event)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load event"
    type WithStatus = { status?: number }
    const status =
      error instanceof Error && "status" in error && typeof (error as WithStatus).status === "number"
        ? (error as WithStatus).status ?? 500
        : 500
    return NextResponse.json({ error: message }, { status })
  }
}

