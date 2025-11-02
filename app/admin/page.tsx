"use client"

import HeaderNav from "@/components/header-nav"
import { useAdmin } from "@/hooks/use-admin"
import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { buildingById } from "@/lib/campus"
import { Badge } from "@/components/ui/badge"
import { Pause, Play, ShieldAlert } from "lucide-react"
import type { RideOrder } from "@/lib/types"

export default function AdminPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <HeaderNav />
      <main className="container mx-auto flex-1 px-4 py-8">
        <AdminView />
      </main>
    </div>
  )
}

function AdminView() {
  const { isAdmin, ready, login, logout } = useAdmin()
  const [password, setPassword] = useState("")
  const [orders, setOrders] = useState<RideOrder[]>([])
  const [servicePaused, setServicePaused] = useState(false)

  useEffect(() => {
    if (!ready || !isAdmin) return
    // initial loads
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []))
      .catch(() => {})
    fetch("/api/service", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setServicePaused(!!d.paused))
      .catch(() => {})

    // SSE
    let es: EventSource | null = null
    try {
      es = new EventSource("/api/stream")
      es.addEventListener("orders", (ev) => {
        try {
          const payload = JSON.parse((ev as MessageEvent).data)
          if (Array.isArray(payload?.orders)) setOrders(payload.orders)
        } catch {}
      })
      es.addEventListener("queue", (ev) => {
        try {
          const payload = JSON.parse((ev as MessageEvent).data)
          if (typeof payload?.paused === "boolean") setServicePaused(payload.paused)
        } catch {}
      })
      es.onerror = () => {
        es?.close()
        es = null
      }
    } catch {}
    return () => {
      es?.close()
    }
  }, [ready, isAdmin])

  const stats = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending").length
    const inProg = orders.filter((o) => o.status === "in_progress").length
    const completed = orders.filter((o) => o.status === "completed").length
    const leftToServe = pending + inProg
    return { pending, inProg, completed, leftToServe }
  }, [orders])

  if (!ready) return null

  if (!isAdmin) {
    return (
      <Card className="mx-auto w-full max-w-md backdrop-blur bg-card/80">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5" />
            Admin Login
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              const ok = login(password)
              if (!ok) alert("Invalid password")
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="password">Admin Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Demo password is {'"admin123"'} (client-side only; replace with real auth for production).
              </p>
            </div>
            <Button type="submit">Login</Button>
          </form>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6">
      <Card className="backdrop-blur bg-card/80">
        <CardHeader>
          <CardTitle>Service Controls</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Badge variant={servicePaused ? "destructive" : "default"}>{servicePaused ? "Paused" : "Running"}</Badge>
          <Button
            variant={servicePaused ? "default" : "destructive"}
            onClick={async () => {
              const next = !servicePaused
              await fetch("/api/service", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ paused: next }),
              })
              setServicePaused(next)
            }}
          >
            {servicePaused ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}
            {servicePaused ? "Resume Service" : "Pause Service"}
          </Button>
          <div className="ml-auto">
            <Button variant="outline" onClick={logout}>
              Logout
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="backdrop-blur bg-card/80">
        <CardHeader>
          <CardTitle>Queue Overview</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Pending" value={stats.pending} />
          <Stat label="In Progress" value={stats.inProg} />
          <Stat label="Completed" value={stats.completed} />
          <Stat label="Left to Serve" value={stats.leftToServe} />
        </CardContent>
      </Card>

      <Card className="backdrop-blur bg-card/80 overflow-hidden">
        <CardHeader>
          <CardTitle>All Orders</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="text-left">
                  <th className="px-4 py-2">Time</th>
                  <th className="px-4 py-2">User</th>
                  <th className="px-4 py-2">Route</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">ETA</th>
                  <th className="px-4 py-2">Fare</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t">
                    <td className="px-4 py-2 whitespace-nowrap">{new Date(o.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-2">
                      {o.user?.name || o.user?.email || "-"}
                      <div className="text-xs text-muted-foreground">{o.user?.email}</div>
                    </td>
                    <td className="px-4 py-2">
                      {buildingById(o.from)?.name} → {buildingById(o.to)?.name}
                    </td>
                    <td className="px-4 py-2">
                      <Badge
                        variant={
                          o.status === "completed" ? "secondary" : o.status === "in_progress" ? "default" : "outline"
                        }
                      >
                        {o.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-2">{o.estimate.minutes.toFixed(0)} min</td>
                    <td className="px-4 py-2">₹{o.estimate.fare.toFixed(0)}</td>
                  </tr>
                ))}
                {!orders.length && (
                  <tr>
                    <td className="px-4 py-6 text-muted-foreground" colSpan={6}>
                      No orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function Stat({ label = "Label", value = 0 }: { label?: string; value?: number }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  )
}
