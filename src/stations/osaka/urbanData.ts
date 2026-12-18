import type { Point } from '../../core/world.ts'

export type Feature = {
  id: string
  x: number
  z: number
  type: string
  level?: string
  name?: string
  en?: string
  ref?: string
}
export type Street = {
  id: string
  name: string
  type: string
  lanes: number
  width: number
  oneway: string
  points: Point[]
}
export type UrbanData = {
  street: Street[]
  crosswalks: { id: string; points: Point[]; width: number }[]
  walkways: (Feature & { points?: Point[] })[]
  shops: Feature[]
  sites: (Feature & { points: Point[]; height: number; stories: number })[]
  landscape: (Feature & { points: Point[] })[]
}
export async function urbanData(base = './'): Promise<UrbanData> {
  const res = await fetch(base + 'street.json')
  if (!res.ok) throw Error('Street geometry: ' + res.status)
  return res.json()
}
