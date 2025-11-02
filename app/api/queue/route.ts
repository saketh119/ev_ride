import { queueSnapshot } from "@/lib/kv"

export async function GET() {
  const snap = await queueSnapshot()
  const { inProgressId, pendingCount, totalQueued, estimatedWaitForNewMinutes, updatedAt, paused } = snap
  return Response.json({ inProgressId, pendingCount, totalQueued, estimatedWaitForNewMinutes, updatedAt, paused })
}
