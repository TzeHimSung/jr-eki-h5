import type { PerspectiveCamera } from 'three'
import type { Controller } from './controller.ts'
import type { ExhibitFrame } from './exhibit.ts'
import type { Pos } from './world.ts'
import type { RenderSettings } from './resolution.ts'
import type { makeGuide } from './route.ts'

export interface ViewState {
  c: Controller
  cam: PerspectiveCamera
  yaw: number
  speed: number
  time: number
  dt: number
  distance: number
  trail: Pos[]
  exhibit?: ExhibitFrame
}

export interface Graphics {
  guide: Awaited<ReturnType<typeof makeGuide>>
  update(view: ViewState): void
  inspect(): Promise<unknown>
  first: Promise<void>
  stats: { frames: number; prepared: number; width: number; height: number; presentation?: string }
}
export type GraphicsProgress = 'logic' | 'warmed'
export type OpenGraphics = (
  canvas: HTMLCanvasElement,
  display: RenderSettings,
  signal: AbortSignal,
  debug: boolean,
  onFailure: (error: Error) => void,
  onProgress?: (stage: GraphicsProgress) => void,
) => Promise<Graphics>
