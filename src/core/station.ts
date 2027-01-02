import type { Group, MeshStandardMaterial, Object3D, Scene } from 'three'
import type { Localized } from '../i18n/index.ts'
import type { LiftBank } from './lift.ts'
import type { OpenGraphics } from './view.ts'
import type { StationExhibit } from './exhibit.ts'
import type { Area, Lane, Place, Pos, Ramp, Rect, Spawn, WalkMap } from './world.ts'

export type SurveySpot = readonly [
  name: string,
  x: number,
  y: number,
  z: number,
  tx: number,
  tz: number,
  pitch?: number,
  d?: number,
]

export interface BakeIO {
  readonly stationId: string
  readonly assetsDir: string
  readonly stationSrcDir: string
  readonly navBake: any
  readAssetJson<T = any>(file: string): T
  writeGeneratedJson(relPath: string, value: unknown): void
}

export interface OfflineSceneContext {
  readonly scene: Scene
  readonly sight: boolean
  readonly road: MeshStandardMaterial
  readonly section: (name: string) => Scene
  readonly readAssetJson: <T = any>(file: string) => T
  readonly mockLocalCity: (build: () => Promise<(p: Pos) => void>) => Promise<(p: Pos) => void>
}

export interface StationToolsAdapter {
  readonly id: string
  readonly assetsDir: string
  readonly world: WalkMap & { readonly solidLevels: Rect[][] }
  readonly surveySpots: readonly SurveySpot[]
  readonly turnTarget?: { readonly placeId: string; readonly expectedLevel: string }
  readonly lightBake?: {
    readonly key: readonly [number, number, number]
    readonly fillDirection: readonly [number, number, number]
    tier(p: Pos): 0 | 1 | 2
    zone(p: Pos): {
      readonly hemi: readonly [number, number, number]
      readonly sun: readonly [number, number]
      readonly fill: readonly [number, number]
    }
    moving?(object: Object3D): boolean
  }
  bake(io: BakeIO): Promise<void>
  buildOfflineScene(ctx: OfflineSceneContext): Promise<(p: Pos) => void>
}

export interface StationAssetPaths {
  readonly base: string
  readonly navFull: string
  readonly navPublic: string
  readonly streets?: string
  readonly walkways?: string
  readonly cityDetail?: string
  readonly cityFar?: string
  readonly cityAtlasDir?: string
  readonly backdrop?: string
}

export interface StationAudioConfig {
  readonly announcement: string
  readonly platformAnnouncement: (platform: number, line: string) => string
  readonly chimeNotes?: readonly number[]
  readonly hubProximity?: (p: Pos) => number
}

export interface StationBackdrop {
  readonly image: string
  readonly label: Localized
  readonly level: string
}

export interface StationManifest {
  readonly id: string
  readonly name: Localized
  readonly japanese: string
  readonly region: Localized
  readonly mapTitle: Localized
  readonly home: Localized
  readonly assets: StationAssetPaths
  readonly audio: StationAudioConfig
  readonly backdrop?: StationBackdrop
}

export interface StationScene {
  readonly world: WalkMap
  readonly exhibit?: StationExhibit
  readonly japanese: string
  readonly mapTitle: Localized
  readonly area: Localized
  readonly home: Localized
  readonly shortcut?: { readonly name: Localized; readonly position: Spawn }
  readonly audio: StationAudioConfig
  readonly clockText: (time: number) => string
  readonly openGraphics: OpenGraphics
}

export interface DistrictPlan {
  readonly areas?: readonly Area[]
  readonly fixtures?: readonly Rect[]
  readonly obstacles?: readonly Rect[]
  readonly ramps?: readonly Ramp[]
  readonly lanes?: readonly Lane[]
  readonly pins?: readonly Place[]
  readonly staff?: readonly (Spawn & { role: 'food' | 'retail' })[]
  readonly lifts?: readonly LiftBank[]
}

export type StationInspectHook = (
  scene: Scene,
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  size: { w: number; h: number },
) => Record<string, unknown>

export function defaultStationAssets(
  stationId: string,
  options: {
    streets?: boolean
    walkways?: boolean
    city?: boolean
    backdrop?: boolean
  } = {},
): StationAssetPaths {
  const base = `stations/${stationId}/`
  return {
    base,
    navFull: `${base}station.nav`,
    navPublic: `${base}public.nav`,
    ...(options.streets ? { streets: `${base}street.json` } : {}),
    ...(options.walkways ? { walkways: `${base}walkways.json` } : {}),
    ...(options.city
      ? {
          cityDetail: `${base}city.json`,
          cityFar: `${base}far.json`,
          cityAtlasDir: `${base}city/`,
        }
      : {}),
    ...(options.backdrop ? { backdrop: `${base}backdrop.jpg` } : {}),
  }
}
