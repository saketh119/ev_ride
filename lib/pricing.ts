import { type Building } from "./campus"

export function estimateRide(a: Building, b: Building) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const km = Math.sqrt(dx * dx + dy * dy) * 2.2 // campus scale factor
  const speedKph = 18 // shuttle cruising speed
  const minutes = (km / speedKph) * 60
  const base = 20
  const perKm = 8
  const fare = base + perKm * km
  return { km, minutes, fare }
}
