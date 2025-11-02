import type { NextRequest } from "next/server"
import { createOrder, getOrders, runScheduler, saveOrders } from "@/lib/kv"
import type { RideOrder } from "@/lib/types"

// GET /api/orders?limit=3
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const limit = Number(searchParams.get("limit") ?? "0")
  let orders = await getOrders()
  // Opportunistically run scheduler
  const scheduled = runScheduler(orders)
  if (scheduled !== orders) {
    await saveOrders(scheduled)
    orders = scheduled
  }

  let payload: RideOrder[] = orders
  if (limit && limit > 0) {
    payload = orders.slice(0, limit)
  }
  return Response.json({ orders: payload })
}

// POST /api/orders
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  if (!body?.from || !body?.to) {
    return new Response("Missing from/to", { status: 400 })
  }
  try {
    const order = await createOrder({
      from: body.from,
      to: body.to,
      note: body.note,
      user: body.user,
    })
    return Response.json({ order }, { status: 201 })
  } catch (e: any) {
    const status = e?.status ?? 400
    return new Response(e?.message ?? "Failed to create order", { status })
  }
}
