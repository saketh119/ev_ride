"use client"

import { useEffect, useMemo, useState } from "react"
import { Battery, Gauge, Thermometer, Zap } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

export type Telemetry = {
  batteryPct: number
  temperatureC: number
  tirePsiFL: number
  tirePsiFR: number
  tirePsiRL: number
  tirePsiRR: number
  charging: boolean
  speedKph: number
}

type TelemetryCardProps = {
  initial?: Telemetry
  title?: string
  description?: string
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

export default function TelemetryCard({
  initial,
  title = "Vehicle Telemetry",
  description = "Live status of the autonomous EV",
}: TelemetryCardProps = {}) {
  const [data, setData] = useState<Telemetry>(
    initial ?? {
      batteryPct: 82,
      temperatureC: 29,
      tirePsiFL: 32,
      tirePsiFR: 32,
      tirePsiRL: 34,
      tirePsiRR: 33,
      charging: false,
      speedKph: 0,
    },
  )
  const [waitMinutes, setWaitMinutes] = useState<number | null>(null)

  useEffect(() => {
    const id = setInterval(() => {
      setData((prev) => {
        const drift = (v: number, mag: number, min: number, max: number) =>
          clamp(v + (Math.random() - 0.5) * mag, min, max)
        const discharging = !prev.charging && prev.speedKph > 0
        return {
          batteryPct: clamp(prev.batteryPct + (prev.charging ? 0.2 : discharging ? -0.15 : -0.05), 5, 100),
          temperatureC: drift(prev.temperatureC, 0.4, 18, 45),
          tirePsiFL: drift(prev.tirePsiFL, 0.2, 28, 40),
          tirePsiFR: drift(prev.tirePsiFR, 0.2, 28, 40),
          tirePsiRL: drift(prev.tirePsiRL, 0.2, 28, 40),
          tirePsiRR: drift(prev.tirePsiRR, 0.2, 28, 40),
          charging: Math.random() < 0.02 ? !prev.charging : prev.charging,
          speedKph: clamp(prev.speedKph + (Math.random() - 0.5) * 6, 0, 35),
        }
      })
    }, 1500)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    let es: EventSource | null = null
    try {
      es = new EventSource("/api/stream")
      es.addEventListener("queue", (ev) => {
        try {
          const payload = JSON.parse((ev as MessageEvent).data)
          if (typeof payload?.estimatedWaitForNewMinutes === "number") {
            setWaitMinutes(payload.estimatedWaitForNewMinutes)
          }
        } catch {}
      })
      es.onerror = () => {
        es?.close()
        es = null
      }
    } catch {}
    const poll = setInterval(async () => {
      if (es) return
      try {
        const res = await fetch("/api/queue", { cache: "no-store" })
        if (!res.ok) return
        const data = await res.json()
        if (typeof data?.estimatedWaitForNewMinutes === "number") {
          setWaitMinutes(data.estimatedWaitForNewMinutes)
        }
      } catch {}
    }, 5000)
    return () => {
      clearInterval(poll)
      es?.close()
    }
  }, [])

  const batteryColor = useMemo(() => {
    if (data.batteryPct > 60) return "text-emerald-600"
    if (data.batteryPct > 30) return "text-amber-600"
    return "text-red-600"
  }, [data.batteryPct])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium">
                <Battery className={`h-4 w-4 ${batteryColor}`} />
                Battery
              </div>
              <div className={`text-sm font-semibold ${batteryColor}`}>{Math.round(data.batteryPct)}%</div>
            </div>
            <Progress value={data.batteryPct} className="mt-2" />
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Zap className={`h-3 w-3 ${data.charging ? "text-emerald-600" : ""}`} />
              <span>{data.charging ? "Charging" : "Discharging"}</span>
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium">
                <Thermometer className="h-4 w-4 text-rose-600" />
                Temp
              </div>
              <div className="text-sm font-semibold">{data.temperatureC.toFixed(1)}°C</div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">Cabin & powertrain nominal</div>
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <div className="mb-2 font-medium">Tyre Pressure</div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Tyre label="Front Left" psi={data.tirePsiFL} />
            <Tyre label="Front Right" psi={data.tirePsiFR} />
            <Tyre label="Rear Left" psi={data.tirePsiRL} />
            <Tyre label="Rear Right" psi={data.tirePsiRR} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="text-sm">
            <div className="font-medium">Current Speed</div>
            <div className="text-muted-foreground">Autonomous shuttle speed</div>
          </div>
          <div className="text-2xl font-bold">{Math.round(data.speedKph)} km/h</div>
        </div>

        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="text-sm">
            <div className="font-medium">Next Order Waiting Time</div>
            <div className="text-muted-foreground">Increases with number of orders in queue</div>
          </div>
          <div className="text-2xl font-bold">
            {waitMinutes == null ? "-" : `${Math.max(0, Math.round(waitMinutes))} min`}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Tyre({ label = "Tyre", psi = 32 }: { label?: string; psi?: number }) {
  const ok = psi >= 30 && psi <= 36
  return (
    <div className="flex items-center justify-between rounded-md border p-3">
      <div className="text-muted-foreground">{label}</div>
      <div className={`font-semibold ${ok ? "" : "text-amber-600"}`}>{psi.toFixed(1)} psi</div>
    </div>
  )
}
