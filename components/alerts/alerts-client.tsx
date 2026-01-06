"use client"

import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { formatDistanceToNow } from "date-fns"
import { AlertTriangle, Loader2, Pencil, Play, Plus, Trash } from "lucide-react"
import { useForm, type Resolver } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { AlertEvaluation, AlertRule } from "@/lib/alerts"
import { cn } from "@/lib/utils"

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  keyword: z.string().optional(),
  city: z.string().optional(),
  countryCode: z.string().optional(),
  minEventCount: z.coerce.number().int().positive().optional(),
  timeWindowDays: z.coerce.number().int().positive().optional(),
})

type FormValues = z.infer<typeof formSchema>

export function AlertsClient({ initialAlerts }: { initialAlerts: AlertRule[] }) {
  const [alerts, setAlerts] = useState<AlertRule[]>(initialAlerts)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<AlertRule | null>(null)
  const [evaluations, setEvaluations] = useState<Record<string, AlertEvaluation>>({})
  const [banner, setBanner] = useState<{ type: "success" | "error"; message: string } | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as Resolver<FormValues>,
    defaultValues: {
      name: "",
      keyword: "",
      city: "",
      countryCode: "",
      minEventCount: undefined,
      timeWindowDays: 30,
    } satisfies Partial<FormValues>,
  })

  const resetForm = () => {
    form.reset({
      name: "",
      keyword: "",
      city: "",
      countryCode: "",
      minEventCount: undefined,
      timeWindowDays: 30,
    })
    setEditing(null)
  }

  const onSubmit = async (values: FormValues) => {
    setLoading(true)
    try {
      const res = await fetch(editing ? `/api/alerts/${editing.id}` : "/api/alerts", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error ?? "Failed to save alert")

      if (editing) {
        setAlerts((prev) => prev.map((a) => (a.id === editing.id ? json : a)))
      } else {
        setAlerts((prev) => [...prev, json])
      }
      setBanner({ type: "success", message: editing ? "Alert updated" : "Alert created" })
      setOpen(false)
      resetForm()
    } catch (error) {
      setBanner({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to save alert",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/alerts/${id}`, { method: "DELETE" })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error ?? "Failed to delete alert")
      setAlerts((prev) => prev.filter((a) => a.id !== id))
      setBanner({ type: "success", message: "Alert deleted" })
    } catch (error) {
      setBanner({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to delete alert",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (alert: AlertRule) => {
    setEditing(alert)
    form.reset({
      name: alert.name,
      keyword: alert.keyword ?? "",
      city: alert.city ?? "",
      countryCode: alert.countryCode ?? "",
      minEventCount: alert.minEventCount,
      timeWindowDays: alert.timeWindowDays,
    })
    setOpen(true)
  }

  const handleEvaluate = async (alert: AlertRule) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/alerts/${alert.id}/run`, { method: "POST" })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.error ?? "Evaluation failed")
      setEvaluations((prev) => ({ ...prev, [alert.id]: json }))
      setBanner({
        type: "success",
        message: `Evaluation complete: ${json.currentEventCount} matching events`,
      })
    } catch (error) {
      setBanner({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to evaluate alert",
      })
    } finally {
      setLoading(false)
    }
  }

  const mostRecentEvaluation = useMemo(() => {
    if (!alerts.length) return null
    const evals = Object.values(evaluations)
    return evals[evals.length - 1]
  }, [evaluations, alerts])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-wide text-primary">Alerts</p>
          <h2 className="text-2xl font-semibold">Alert rules</h2>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="mr-2 h-4 w-4" />
              Create alert
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? "Edit alert" : "Create alert"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="More than 5 NYC shows next 14 days" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-3 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="keyword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Keyword / Artist</FormLabel>
                        <FormControl>
                          <Input placeholder="Drake" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input placeholder="Chicago" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="countryCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country code</FormLabel>
                        <FormControl>
                          <Input placeholder="US" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="timeWindowDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Time window (days)</FormLabel>
                        <FormControl>
                          <Input type="number" min={1} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="minEventCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum event count</FormLabel>
                        <FormControl>
                          <Input type="number" min={1} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editing ? "Save changes" : "Create"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {banner ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm",
            banner.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-800"
          )}
        >
          {banner.type === "error" ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
          {banner.message}
        </div>
      ) : null}

      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Filters</TableHead>
              <TableHead>Threshold</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {alerts.map((alert) => {
              const evalResult = evaluations[alert.id]
              return (
                <TableRow key={alert.id}>
                  <TableCell className="font-medium">{alert.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {[alert.keyword, alert.city, alert.countryCode].filter(Boolean).join(" • ") || "Any event"}
                  </TableCell>
                  <TableCell>
                    {alert.minEventCount ? `${alert.minEventCount}+ events` : "Watchlist"}{" "}
                    {alert.timeWindowDays ? `in ${alert.timeWindowDays}d` : ""}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(alert.updatedAt), { addSuffix: true })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEvaluate(alert)}
                        disabled={loading}
                        className="flex items-center gap-1"
                      >
                        <Play className="h-4 w-4" />
                        Run now
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(alert)}
                        className="text-muted-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(alert.id)}
                        className="text-destructive hover:text-destructive"
                        disabled={loading}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                    {evalResult ? (
                      <div className="mt-2 text-xs text-muted-foreground">
                        {evalResult.currentEventCount} matching events. Sample:{" "}
                        {evalResult.matchedSampleEvents.map((e) => e.name).slice(0, 2).join(", ") || "None"}
                      </div>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {alerts.length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
            <AlertTriangle className="h-4 w-4" />
            No alerts yet. Create one to start monitoring.
          </div>
        ) : null}
      </div>

      {mostRecentEvaluation ? (
        <div className="rounded-lg border bg-muted/30 px-4 py-3 text-sm">
          Last run: {mostRecentEvaluation.currentEventCount} events matched.
        </div>
      ) : null}
    </div>
  )
}

