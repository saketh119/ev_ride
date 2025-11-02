import { estimateRide } from "@/lib/pricing"
import { buildingById } from "@/lib/campus"
import type { RideOrder } from "@/lib/types"

// Storage keys
const KEY = "evride:orders:v1"
const KEY_SERVICE = "evride:service:v1"

// In-memory fallback (no external DB)
const MEMORY: { orders: RideOrder[]; lastUpdated: number } = { orders: [], lastUpdated: Date.now() }
const MEMORY_SERVICE: { paused: boolean; updatedAt: number } = { paused: false, updatedAt: Date.now() }

async function kvGetOrders(): Promise<RideOrder[]> {
  return MEMORY.orders
}
async function kvSetOrders(orders: RideOrder[]): Promise<void> {
  MEMORY.orders = orders
  MEMORY.lastUpdated = Date.now()
}

async function kvGetService(): Promise<{ paused: boolean }> {
  return { paused: MEMORY_SERVICE.paused }
}
async function kvSetService(paused: boolean): Promise<void> {
  MEMORY_SERVICE.paused = paused
  MEMORY_SERVICE.updatedAt = Date.now()
}

function sortByCreatedAsc(a: RideOrder, b: RideOrder) {
  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
}

export async function getOrders(): Promise<RideOrder[]> {
  const orders = await kvGetOrders()
  return Array.isArray(orders) ? orders : []
}

export async function saveOrders(orders: RideOrder[]): Promise<void> {
  await kvSetOrders(orders)
}

export async function getServiceState(): Promise<{ paused: boolean }> {
  return await kvGetService()
}
export async function setServicePaused(paused: boolean): Promise<void> {
  await kvSetService(paused)
}

// Increase wait time with queue length by adding a small buffer per order
const TURNAROUND_MIN_PER_ORDER = 1.5

export function computeWaitForNewOrderMinutes(orders: RideOrder[], now = new Date()): number {
  const inProg = orders.find((o) => o.status === "in_progress")
  const pending = orders.filter((o) => o.status === "pending").sort(sortByCreatedAsc)

  let remaining = 0
  if (inProg) {
    const started = new Date(inProg.startedAt ?? inProg.createdAt).getTime()
    const elapsedMin = (now.getTime() - started) / 60000
    remaining = Math.max(inProg.estimate.minutes - elapsedMin, 0)
  }

  const pendingSum = pending.reduce((acc, o) => acc + o.estimate.minutes, 0)
  const buffer = pending.length * TURNAROUND_MIN_PER_ORDER
  return remaining + pendingSum + buffer
}

// Scheduler: ensure one in_progress, auto-complete based on elapsed time
export function runScheduler(orders: RideOrder[], now = new Date()): RideOrder[] {
  let changed = false
  // Auto-complete current in_progress if finished
  const inProgIdx = orders.findIndex((o) => o.status === "in_progress")
  if (inProgIdx >= 0) {
    const o = orders[inProgIdx]
    const started = new Date(o.startedAt ?? o.createdAt).getTime()
    const elapsedMin = (now.getTime() - started) / 60000
    if (elapsedMin >= o.estimate.minutes - 0.05) {
      orders[inProgIdx] = { ...o, status: "completed" }
      changed = true
    }
  }

  // Assign next pending if none in progress
  if (!orders.some((o) => o.status === "in_progress")) {
    const next = orders.filter((o) => o.status === "pending").sort(sortByCreatedAsc)[0]
    if (next) {
      const idx = orders.findIndex((o) => o.id === next.id)
      orders[idx] = { ...orders[idx], status: "in_progress", startedAt: new Date().toISOString() }
      changed = true
    }
  }

  // Keep stable ordering by createdAt for display (newest first)
  if (changed) {
    orders = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }
  return orders
}

export async function createOrder(input: {
  from: string
  to: string
  note?: string
  user?: { email: string; name?: string }
}): Promise<RideOrder> {
  // Block if service paused
  const svc = await getServiceState()
  if (svc.paused) {
    const err = new Error("Service is currently paused")
    // @ts-ignore
    err.status = 423
    throw err
  }

  const a = buildingById(input.from)
  const b = buildingById(input.to)
  if (!a || !b) {
    throw new Error("Invalid buildings")
  }
  const estimate = estimateRide(a, b)
  const order: RideOrder = {
    id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    from: input.from,
    to: input.to,
    note: input.note,
    user: input.user,
    createdAt: new Date().toISOString(),
    status: "pending",
    estimate,
  }
  const orders = await getOrders()
  orders.unshift(order)
  const scheduled = runScheduler(orders)
  await saveOrders(scheduled)
  return order
}

export async function queueSnapshot() {
  const orders = await getOrders()
  const afterSchedule = runScheduler(orders)
  if (afterSchedule !== orders) {
    await saveOrders(afterSchedule)
  }
  const now = new Date()
  const inProg = afterSchedule.find((o) => o.status === "in_progress")
  const pending = afterSchedule.filter((o) => o.status === "pending")
  const wait = computeWaitForNewOrderMinutes(afterSchedule, now)
  const svc = await getServiceState()
  return {
    inProgressId: inProg?.id ?? null,
    pendingCount: pending.length,
    totalQueued: pending.length + (inProg ? 1 : 0),
    estimatedWaitForNewMinutes: wait,
    updatedAt: now.toISOString(),
    orders: afterSchedule,
    paused: svc.paused,
  }
}
