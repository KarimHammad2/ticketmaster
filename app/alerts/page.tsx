import { AlertTriangle } from "lucide-react"

import { AlertsClient } from "@/components/alerts/alerts-client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listAlerts } from "@/lib/alerts"

export default async function AlertsPage() {
  const alerts = await listAlerts()

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-wide text-primary">Alerts</p>
        <h1 className="text-3xl font-semibold">Watchlists & thresholds</h1>
        <p className="text-muted-foreground">
          Create alert rules and evaluate them on demand using live Ticketmaster data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>How alerts work</CardTitle>
          <CardDescription>
            Alerts query Ticketmaster with your filters, count matching events, and show a quick sample.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-3 text-sm text-muted-foreground">
          <AlertTriangle className="h-4 w-4 text-primary" />
          No background scheduler yet—use “Run now” to evaluate at any time.
        </CardContent>
      </Card>

      <AlertsClient initialAlerts={alerts} />
    </section>
  )
}

