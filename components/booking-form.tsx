"use client"

import type React from "react"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Calculator, MapPin, Navigation, Route, TriangleAlert } from "lucide-react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { buildings, buildingById } from "@/lib/campus"
import { estimateRide } from "@/lib/pricing"
import { useUser } from "@/hooks/use-user"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

type BookingFormProps = {
  title?: string
  description?: string
}

export default function BookingForm({
  title = "Book a Ride",
  description = "Select a pickup and destination within campus",
}: BookingFormProps = {}) {
  const [from, setFrom] = useState<string>(buildings[0]?.id ?? "")
  const [to, setTo] = useState<string>(buildings[1]?.id ?? "")
  const [note, setNote] = useState<string>("")
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [servicePaused, setServicePaused] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const { toast } = useToast()
  const { user } = useUser()
  const router = useRouter()

  useEffect(() => {
    // Subscribe to queue/service state
    let es: EventSource | null = null
    try {
      es = new EventSource("/api/stream")
      es.addEventListener("queue", (ev) => {
        try {
          const payload = JSON.parse((ev as MessageEvent).data)
          if (typeof payload?.paused === "boolean") {
            setServicePaused(payload.paused)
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
        const data = await res.json()
        if (typeof data?.paused === "boolean") {
          setServicePaused(data.paused)
        }
      } catch {}
    }, 6000)
    return () => {
      clearInterval(poll)
      es?.close()
    }
  }, [])

  const estimate = useMemo(() => {
    const a = buildingById(from)
    const b = buildingById(to)
    if (!a || !b) return null
    return estimateRide(a, b)
  }, [from, to])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      setShowLoginPrompt(true)
      return
    }
    if (from === to) {
      toast({
        title: "Invalid selection",
        description: "Pickup and destination must be different.",
        variant: "destructive",
      })
      return
    }
    if (servicePaused) {
      toast({
        title: "Service paused",
        description: "Ride booking is currently unavailable.",
        variant: "destructive",
      })
      return
    }
    try {
      setSubmitting(true)
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, note, user }),
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || "Failed to book ride")
      }
      setNote("")
      // Centered success dialog
      setSuccessOpen(true)
      router.refresh?.()
    } catch (e: any) {
      toast({
        title: "Booking failed",
        description: e?.message ?? "Please try again",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card id="book" className="backdrop-blur bg-card/80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Navigation className="h-5 w-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>

      {servicePaused && (
        <div className="px-6">
          <Alert variant="destructive" className="mb-4">
            <TriangleAlert className="h-4 w-4" />
            <AlertTitle>Service Paused</AlertTitle>
            <AlertDescription>Ride booking is temporarily unavailable. Please check back later.</AlertDescription>
          </Alert>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <CardContent className="grid gap-6">
          <div className="grid gap-2">
            <Label htmlFor="from" className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              Boarding Point
            </Label>
            <Select value={from} onValueChange={setFrom} disabled={servicePaused}>
              <SelectTrigger id="from" aria-label="Select boarding point">
                <SelectValue placeholder="Select building" />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="to" className="flex items-center gap-2">
              <Route className="h-4 w-4 text-emerald-600" />
              Destination
            </Label>
            <Select value={to} onValueChange={setTo} disabled={servicePaused}>
              <SelectTrigger id="to" aria-label="Select destination">
                <SelectValue placeholder="Select building" />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((b) => (
                  <SelectItem key={b.id} value={b.id} disabled={b.id === from}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Input
              id="note"
              placeholder="Any special instructions"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={servicePaused}
            />
          </div>

          <Separator />

          <div className="grid gap-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">Distance</div>
              <div className="font-medium">{estimate ? `${estimate.km.toFixed(2)} km` : "-"}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">ETA</div>
              <div className="font-medium">{estimate ? `${estimate.minutes.toFixed(0)} min` : "-"}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">Fare (est.)</div>
              <div className="font-semibold">{estimate ? `₹${estimate.fare.toFixed(2)}` : "-"}</div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button type="submit" className="flex-1" disabled={submitting || servicePaused}>
            <Calculator className="mr-2 h-4 w-4" />
            {servicePaused ? "Unavailable" : submitting ? "Booking..." : "Book Ride"}
          </Button>
          <Button type="button" variant="outline" onClick={() => window.location.reload()} disabled={servicePaused}>
            Reset
          </Button>
        </CardFooter>
      </form>

      {/* Centered success alert */}
      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ride booked successfully</DialogTitle>
            <DialogDescription>
              Your order has been placed. You’ll be served on a first-come, first-serve basis.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setSuccessOpen(false)}>OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showLoginPrompt} onOpenChange={setShowLoginPrompt}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Login required</DialogTitle>
            <DialogDescription>
              Please login to book a ride. Your booking will be associated with your account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowLoginPrompt(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowLoginPrompt(false)
                const el = document.createElement("a")
                el.href = "/login"
                el.click()
              }}
            >
              Go to Login
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
