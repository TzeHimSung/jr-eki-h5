import type { Costume } from '../../core/frameData.ts'
import type { RenderSettings } from '../../core/resolution.ts'
import type { UrbanData } from './urbanData.ts'

export interface LoaderBoot {
  base: string
  workerDevice: boolean
  render: MessagePort
  device: MessagePort
}
export interface LogicAssets {
  streets: UrbanData
  nav: Record<string, Uint8Array<ArrayBuffer>>
}
export interface VisualAssets {
  streets: UrbanData
  maps: Map<string, ImageBitmap>
}
export interface RenderBoot {
  loader: MessagePort
  device: MessagePort
  looks: Costume[]
}
export interface DeviceBoot {
  canvas: OffscreenCanvas | HTMLCanvasElement
  display: RenderSettings
  loader: MessagePort
  render: MessagePort
  looks: Costume[]
  debug: boolean
}
export const bodies = ['office', 'pedestrian', 'commuter', 'tailored', 'visitor']

export type DeviceMessage =
  | { kind: 'context' | 'ready' }
  | { kind: 'closed'; lost: boolean }
  | { kind: 'error'; error: string }
  | {
      kind: 'frame'
      stats: {
        id: number
        width: number
        height: number
        calls: number
        triangles: number
        textures: number
        geometries: number
        deviceMs: number
        prepMs: number
        stamp: number
        interval: number
      }
      pixels?: unknown
      data: Float32Array<ArrayBuffer>
      cars: Float32Array<ArrayBuffer>
    }
