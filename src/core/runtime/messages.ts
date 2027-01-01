import type { Costume } from '../frameData.ts'
import type { RenderSettings } from '../resolution.ts'
import type { StationAssetPaths } from '../station.ts'

export interface LoaderBoot<TCityFilter = unknown> {
  base: string
  workerDevice: boolean
  assets: StationAssetPaths
  cityFilter?: TCityFilter
  render: MessagePort
  device: MessagePort
}

export interface LogicAssets<TStreets = unknown> {
  streets?: TStreets
  nav: Record<string, Uint8Array<ArrayBuffer>>
}

export interface VisualAssets<TStreets = unknown> {
  streets?: TStreets
  maps: Map<string, ImageBitmap | ArrayBuffer>
}

export interface RenderBoot<TCityProfile = unknown> {
  loader: MessagePort
  device: MessagePort
  looks: Costume[]
  cityProfile?: TCityProfile
}

export interface DeviceBoot {
  canvas: OffscreenCanvas | HTMLCanvasElement
  display: RenderSettings
  loader: MessagePort
  render: MessagePort
  boards?: MessagePort
  looks: Costume[]
  debug: boolean
}

export const bodies = ['office', 'pedestrian', 'commuter', 'tailored', 'visitor'] as const

export type RenderMessage =
  | { kind: 'prepared'; id: number; preparedAt: number; inputBytes: number }
  | { kind: 'error'; error: string }

export type DeviceReceipt = { kind: 'submitted'; id: number; poses: ArrayBuffer }

export type DeviceMessage =
  | { kind: 'context' | 'ready' | 'warmed' }
  | { kind: 'closed'; lost: boolean }
  | { kind: 'error'; error: string }
  | {
      kind: 'frame'
      stats: {
        id: number
        presentation: string
        width: number
        height: number
        calls: number
        triangles: number
        textures: number
        geometries: number
        deviceStart: number
        deviceMs: number
        frameBytes: number
        prepMs: number
        stamp: number
        interval: number
        previousWaitMs?: number
        cameraDistance?: number
      }
      pixels?: unknown
    }
