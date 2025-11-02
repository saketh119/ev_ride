import { getServiceState, setServicePaused } from "@/lib/kv"

export async function GET() {
  const state = await getServiceState()
  return Response.json(state)
}

// PATCH { paused: boolean }
export async function PATCH(req: Request) {
  try {
    const body = await req.json()
    if (typeof body?.paused !== "boolean") {
      return new Response("Invalid payload", { status: 400 })
    }
    await setServicePaused(body.paused)
    return Response.json({ paused: body.paused })
  } catch {
    return new Response("Failed to update", { status: 500 })
  }
}
