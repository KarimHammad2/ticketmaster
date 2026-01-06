import { NextResponse } from "next/server"
import { z } from "zod"

import { createAlert, listAlerts } from "@/lib/alerts"

const alertSchema = z.object({
  name: z.string().min(1),
  keyword: z.string().optional(),
  city: z.string().optional(),
  countryCode: z.string().optional(),
  minEventCount: z.coerce.number().int().positive().optional(),
  timeWindowDays: z.coerce.number().int().positive().optional(),
})

export async function GET() {
  const alerts = await listAlerts()
  return NextResponse.json({ alerts })
}

export async function POST(req: Request) {
  const json = await req.json().catch(() => null)
  const parsed = alertSchema.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid alert payload", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const alert = await createAlert(parsed.data)
  return NextResponse.json(alert, { status: 201 })
}

