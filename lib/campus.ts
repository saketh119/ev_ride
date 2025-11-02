export type Building = {
  id: string
  name: string
  // simple 2D coordinates for distance estimation (units ~ km scale)
  x: number
  y: number
}

export const buildings: Building[] = [
  { id: "menhostel-1", name: "Menhostel-1", x: 0.2, y: 1.0 },
  { id: "menhostel-2", name: "Menhostel-2", x: 0.4, y: 1.0 },
  { id: "menhostel-3", name: "Menhostel-3", x: 0.6, y: 1.0 },
  { id: "menhostel-4", name: "Menhostel-4", x: 0.8, y: 1.0 },
  { id: "menhostel-5", name: "Menhostel-5", x: 1.0, y: 1.0 },
  { id: "menhostel-6", name: "Menhostel-6", x: 1.2, y: 1.0 },
  { id: "ladieshostel-1", name: "Ladieshostel-1", x: 0.3, y: 0.2 },
  { id: "ladieshostel-2", name: "Ladieshostel-2", x: 0.5, y: 0.2 },
  { id: "ladieshostel-3", name: "Ladieshostel-3", x: 0.7, y: 0.2 },
  { id: "central-block", name: "Central Block", x: 0.9, y: 0.6 },
  { id: "academic-block-1", name: "Academic Block-1", x: 1.4, y: 0.5 },
  { id: "academic-block-2", name: "Academic Block-2", x: 1.6, y: 0.7 },
]

export function buildingById(id?: string | null): Building | undefined {
  if (!id) return undefined
  return buildings.find((b) => b.id === id)
}
