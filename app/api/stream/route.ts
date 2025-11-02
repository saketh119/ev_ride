import { queueSnapshot, saveOrders, getOrders, runScheduler } from "@/lib/kv"

export async function GET() {
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      function send(event: string, data: unknown) {
        controller.enqueue(encoder.encode(`event: ${event}\n`))
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      let lastOrdersHash = ""
      let lastQueueHash = ""

      async function tick() {
        try {
          let orders = await getOrders()
          const scheduled = runScheduler(orders)
          if (scheduled !== orders) {
            await saveOrders(scheduled)
            orders = scheduled
          }
          const q = await queueSnapshot()

          const ordersDigest = JSON.stringify(q.orders.map((o) => [o.id, o.status, o.createdAt, o.startedAt]))
          const queueDigest = JSON.stringify([
            q.inProgressId,
            q.pendingCount,
            Math.round(q.estimatedWaitForNewMinutes),
            q.paused,
          ])

          if (ordersDigest !== lastOrdersHash) {
            lastOrdersHash = ordersDigest
            send("orders", { orders: q.orders })
          }
          if (queueDigest !== lastQueueHash) {
            lastQueueHash = queueDigest
            send("queue", {
              inProgressId: q.inProgressId,
              pendingCount: q.pendingCount,
              totalQueued: q.totalQueued,
              estimatedWaitForNewMinutes: q.estimatedWaitForNewMinutes,
              updatedAt: q.updatedAt,
              paused: q.paused,
            })
          }
        } catch {
          // ignore
        }
      }

      await tick()
      const interval = setInterval(tick, 2000)

      const hb = setInterval(() => {
        controller.enqueue(encoder.encode(`event: ping\ndata: "💓"\n\n`))
      }, 15000)

      // @ts-expect-error signal not standard here in Next.js
      controller.signal?.addEventListener?.("abort", () => {
        clearInterval(interval)
        clearInterval(hb)
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
