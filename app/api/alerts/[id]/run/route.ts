import { NextResponse } from "next/server"

import { evaluateAlert, getAlert } from "@/lib/alerts"

type Params = { params: Promise<{ id: string }> }

export async function POST(_req: Request, { params }: Params) {
  const { id } = await params
  const alert = await getAlert(id)
  if (!alert) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 })
  }

  try {
    const evaluation = await evaluateAlert(alert)
    return NextResponse.json(evaluation)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to evaluate alert"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

