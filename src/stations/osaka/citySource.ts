import type { Point } from '../../core/world.ts'
import { type Building, surveyExterior } from './cityGeometry.ts'

export type CitySource = {
  city: { buildings: Building[]; roads: Point[][] }
  far: [number, Point[]][]
}

export function atlasNames({ city }: CitySource) {
  return new Set(city.buildings.filter(surveyExterior).flatMap((b) => (b.texture ? [b.texture] : [])))
}
