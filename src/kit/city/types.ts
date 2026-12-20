import type { Point } from '../../core/world.ts'

export type V3 = [number, number, number]

export type Building = {
  id: string
  center: [number, number]
  faces: V3[][]
  footprint: [number, number][]
  holes?: Record<number, V3[][]>
  texture?: string
  uv?: Record<number, number[]>
  elevation?: number
}

export type CitySource = {
  city: { buildings: Building[]; roads: Point[][] }
  far: [number, Point[]][]
}

export interface CityFilter {
  readonly replacement: readonly (readonly [string, number])[]
  readonly excludeExteriorPrefixes?: readonly string[]
}

export interface CityFrontageCondition {
  readonly id: string
  readonly axis: 'high' | 'z'
  readonly op: '<' | '>'
  readonly value: number
  readonly thenStyle: number
  readonly elseStyle: number
}

export interface SubgradeData {
  readonly clipped: Record<number, number[][][][]>
  readonly ground: number[][][][]
}

export interface CityProfile extends CityFilter {
  readonly rebuilt: readonly string[]
  readonly farTransform: readonly [number, number, number, number, number, number]
  readonly farMaxDistance?: number
  readonly farMidDistance?: number
  readonly farMinHeightSlope?: number
  readonly frontageById: readonly (readonly [string, number])[]
  readonly frontageConditions?: readonly CityFrontageCondition[]
  readonly defaultStyle?: number
  readonly subgrade: SubgradeData
}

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

export type CityPart = {
  material: string
  position: Float32Array
  normal: Float32Array
  front: Float32Array
  uv: Float32Array
  index: Uint16Array | Uint32Array
  sphere: number[]
}

export type BakedCity = {
  tiles: Map<string, CityPart[]>
  proxies: Map<string, CityPart[]>
  roads: CityPart[]
}

export type CityAssets = {
  geometry: BakedCity
  maps: Map<string, ImageBitmap>
}
