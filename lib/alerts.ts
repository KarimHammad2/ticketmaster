import { promises as fs } from "fs"
import path from "path"
import { addDays, formatISO } from "date-fns"
import { nanoid } from "nanoid"

import { getEvents } from "./ticketmaster"
import type { EventsQueryParams, NormalizedEvent } from "./types/ticketmaster"

export type AlertRule = {
  id: string
  name: string
  keyword?: string
  city?: string
  countryCode?: string
  minEventCount?: number
  timeWindowDays?: number
  createdAt: string
  updatedAt: string
}

export type AlertEvaluation = {
  ruleId: string
  currentEventCount: number
  matchedSampleEvents: NormalizedEvent[]
}

const ALERTS_FILE = path.join(process.cwd(), "data", "alerts.json")

async function ensureFile() {
  await fs.mkdir(path.dirname(ALERTS_FILE), { recursive: true })
  try {
    await fs.access(ALERTS_FILE)
  } catch {
    await fs.writeFile(ALERTS_FILE, JSON.stringify([], null, 2), "utf-8")
  }
}

async function readAlerts(): Promise<AlertRule[]> {
  await ensureFile()
  const file = await fs.readFile(ALERTS_FILE, "utf-8")
  return JSON.parse(file) as AlertRule[]
}

async function saveAlerts(alerts: AlertRule[]) {
  await fs.writeFile(ALERTS_FILE, JSON.stringify(alerts, null, 2), "utf-8")
}

export async function listAlerts() {
  return readAlerts()
}

export async function createAlert(input: Omit<AlertRule, "id" | "createdAt" | "updatedAt">) {
  const now = new Date().toISOString()
  const alert: AlertRule = {
    ...input,
    id: nanoid(),
    createdAt: now,
    updatedAt: now,
  }
  const alerts = await readAlerts()
  alerts.push(alert)
  await saveAlerts(alerts)
  return alert
}

export async function updateAlert(id: string, updates: Partial<AlertRule>) {
  const alerts = await readAlerts()
  const idx = alerts.findIndex((a) => a.id === id)
  if (idx === -1) return null
  alerts[idx] = {
    ...alerts[idx],
    ...updates,
    id,
    updatedAt: new Date().toISOString(),
  }
  await saveAlerts(alerts)
  return alerts[idx]
}

export async function deleteAlert(id: string) {
  const alerts = await readAlerts()
  const next = alerts.filter((a) => a.id !== id)
  if (next.length === alerts.length) return false
  await saveAlerts(next)
  return true
}

export async function getAlert(id: string) {
  const alerts = await readAlerts()
  return alerts.find((a) => a.id === id) ?? null
}

export async function evaluateAlert(rule: AlertRule): Promise<AlertEvaluation> {
  const now = new Date()
  const windowDays = rule.timeWindowDays ?? 30
  const endDateTime = formatISO(addDays(now, windowDays))

  const params: EventsQueryParams = {
    keyword: rule.keyword,
    city: rule.city,
    countryCode: rule.countryCode,
    startDateTime: formatISO(now),
    endDateTime,
    size: 100,
  }

  const eventsResult = await getEvents(params)
  const currentEventCount = eventsResult.page.totalElements ?? eventsResult.events.length

  return {
    ruleId: rule.id,
    currentEventCount,
    matchedSampleEvents: eventsResult.events.slice(0, 5),
  }
}

