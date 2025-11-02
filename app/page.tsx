"use client"

import Image from "next/image"
import HeaderNav from "@/components/header-nav"
import TelemetryCard from "@/components/telemetry-card"
import BookingForm from "@/components/booking-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useEffect, useState } from "react"
import { buildingById } from "@/lib/campus"
import type { RideOrder } from "@/lib/types"

export default function Page() {
  const [recent, setRecent] = useState<RideOrder[]>([])

  useEffect(() => {
    fetch("/api/orders?limit=3", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setRecent(d.orders ?? []))
      .catch(() => {})
    let es: EventSource | null = null
    try {
      es = new EventSource("/api/stream")
      es.addEventListener("orders", (ev) => {
        try {
          const payload = JSON.parse((ev as MessageEvent).data)
          if (Array.isArray(payload?.orders)) {
            setRecent(payload.orders.slice(0, 3))
          }
        } catch {}
      })
      es.onerror = () => {
        es?.close()
        es = null
      }
    } catch {}
    const poll = setInterval(() => {
      if (es) return
      fetch("/api/orders?limit=3", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setRecent(d.orders ?? []))
        .catch(() => {})
    }, 7000)
    return () => {
      clearInterval(poll)
      es?.close()
    }
  }, [])

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <HeaderNav />

      <main className="container mx-auto flex-1 px-4 py-8">
        <section className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="grid gap-6">
            <Hero />
            <TelemetryCard />
          </div>
          <div className="grid gap-6">
            <BookingForm />
            <RecentBookings items={recent} />
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="container mx-auto flex h-14 items-center justify-between px-4 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Uni EV Ride</div>
          <div className="flex gap-4">
            <Link href="/about" className="hover:underline">
              About
            </Link>
            <Link href="/login" className="hover:underline">
              Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function Hero() {
  return (
    <Card className="overflow-hidden backdrop-blur bg-card/80">
      <div className="grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <CardHeader className="p-0">
            <CardTitle className="text-3xl sm:text-4xl">Book your Autonomous EV shuttle on campus</CardTitle>
          </CardHeader>
          <CardContent className="p-0 text-muted-foreground">
            Zero-emission rides between hostels, academic blocks, and central facilities. Monitor the vehicle&apos;s
            status and book in seconds.
          </CardContent>
          <div className="pt-2">
            <Button asChild>
              <a href="#book">Book a Ride</a>
            </Button>
          </div>
        </div>
        <div className="relative aspect-video w-full">
          <Image
            src="/placeholder.svg?height=400&width=700"
            alt="Autonomous EV shuttle on campus"
            fill
            className="rounded-md object-cover"
            priority
          />
        </div>
      </div>
    </Card>
  )
}

function RecentBookings({ items = [] as RideOrder[] }: { items?: RideOrder[] }) {
  if (!items.length) {
    return (
      <Card className="backdrop-blur bg-card/80">
        <CardHeader>
          <CardTitle>Recent Bookings</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          No recent bookings. Make your first ride from the form above.
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="backdrop-blur bg-card/80">
      <CardHeader>
        <CardTitle>Recent Bookings</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {items.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
            <div className="flex flex-col">
              <span className="font-medium">
                {buildingById(b.from)?.name} → {buildingById(b.to)?.name}
              </span>
              <span className="text-xs text-muted-foreground">{new Date(b.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-right">
              <div className="font-semibold">{b.estimate ? `₹${b.estimate.fare.toFixed(0)}` : "-"}</div>
              <div className="text-xs text-muted-foreground">
                {b.estimate ? `${b.estimate.minutes.toFixed(0)} min` : "-"}
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
