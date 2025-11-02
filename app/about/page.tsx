"use client"

import HeaderNav from "@/components/header-nav"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Battery, Cpu, Gauge, Radar } from 'lucide-react'

export default function Page() {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <HeaderNav />
      <main className="container mx-auto flex-1 px-4 py-10">
        <section className="grid gap-8 lg:grid-cols-[1fr_500px]">
          <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight">About the Autonomous EV</h1>
            <p className="text-muted-foreground">
              Our university&apos;s autonomous electric shuttle is designed for safe and sustainable mobility across campus.
              It leverages multi-sensor perception, redundant compute, and a high-efficiency battery system to deliver reliable rides.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <Spec
                icon={<Battery className="h-5 w-5 text-emerald-600" />}
                title="Battery & Range"
                text="60 kWh pack, up to 180 km campus range; fast charge to 80% in ~30 minutes."
              />
              <Spec
                icon={<Gauge className="h-5 w-5 text-emerald-600" />}
                title="Performance"
                text="Top speed 35 km/h (campus-limited), smooth acceleration, zero tailpipe emissions."
              />
              <Spec
                icon={<Radar className="h-5 w-5 text-emerald-600" />}
                title="Perception"
                text="Sensor fusion with LiDAR, radar, and cameras for 360° awareness."
              />
              <Spec
                icon={<Cpu className="h-5 w-5 text-emerald-600" />}
                title="Compute & Safety"
                text="Redundant compute, real-time diagnostics, and fail-safe protocols."
              />
            </div>

            <div>
              <h2 className="mb-2 text-xl font-semibold">Service Coverage</h2>
              <p className="text-muted-foreground">
                The shuttle connects Menhostel-1‒6, Ladieshostel-1‒3, Central Block, and Academic Block-1 & Academic Block-2 with frequent service throughout the day.
              </p>
            </div>
          </div>
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="relative aspect-[4/3] w-full">
                <Image
                  src="/placeholder.svg?height=500&width=700"
                  alt="Autonomous EV details"
                  fill
                  className="object-cover"
                />
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
      <footer className="border-t">
        <div className="container mx-auto flex h-14 items-center justify-between px-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Uni EV Ride</div>
        </div>
      </footer>
    </div>
  )
}

function Spec({
  icon = null as any,
  title = "Spec",
  text = "Detail",
}: {
  icon?: React.ReactNode
  title?: string
  text?: string
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-4">
      <div className="mt-0.5">{icon}</div>
      <div>
        <div className="font-medium">{title}</div>
        <div className="text-sm text-muted-foreground">{text}</div>
      </div>
    </div>
  )
}
