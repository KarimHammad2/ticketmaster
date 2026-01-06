import { NextResponse } from "next/server"
import { z } from "zod"

import { deleteAlert, getAlert, updateAlert } from "@/lib/alerts"

type Params = { params: Promise<{ id: string }> }

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  keyword: z.string().optional(),
  city: z.string().optional(),
  countryCode: z.string().optional(),
  minEventCount: z.coerce.number().int().positive().optional(),
  timeWindowDays: z.coerce.number().int().positive().optional(),
})

export async function PUT(req: Request, { params }: Params) {
  const { id } = await params
  const json = await req.json().catch(() => null)
  const parsed = updateSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid alert payload", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const updated = await updateAlert(id, parsed.data)
  if (!updated) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 })
  }

  return NextResponse.json(updated)
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params
  const removed = await deleteAlert(id)
  if (!removed) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params
  const alert = await getAlert(id)
  if (!alert) return NextResponse.json({ error: "Alert not found" }, { status: 404 })
  return NextResponse.json(alert)
}

