export type OrderStatus = "pending" | "in_progress" | "completed"

export type RideEstimate = {
  km: number
  minutes: number
  fare: number
}

export type RideOrder = {
  id: string
  from: string
  to: string
  note?: string
  user?: { email: string; name?: string }
  createdAt: string // ISO
  status: OrderStatus
  estimate: RideEstimate
  startedAt?: string // ISO when moved to in_progress
}
