import type { Localized, MessageKey } from '../i18n/index.ts'
import type { StationBackdrop } from '../core/station.ts'

export interface Station {
  readonly id: string
  readonly name: Localized
  readonly backdrop?: StationBackdrop
}

export type StationEntry = Station &
  (
    | { readonly enabled: true; readonly load: () => Promise<{ enter: (visit: Visit) => Promise<void> }> }
    | { readonly enabled: false; readonly load?: never }
  )

export interface Visit {
  station: Station
  host: HTMLElement
  signal: AbortSignal
  report: (progress: number, message: MessageKey) => void
  leave: (failed?: boolean) => void
}

// Keep the boot bundle independent of every station, including the renderer.
export const stations: readonly StationEntry[] = [
  {
    id: 'osaka',
    name: { 'zh-CN': '大阪站', en: 'Osaka Station' },
    backdrop: {
      image: './stations/osaka/backdrop.jpg',
      label: { 'zh-CN': '大阪站 · 时空广场', en: 'Osaka Station · Time and Space Plaza' },
      level: '5F',
    },
    enabled: true,
    load: () => import('./osaka/index.ts'),
  },
  { id: 'shinjuku', name: { 'zh-CN': '新宿站', en: 'Shinjuku Station' }, enabled: false },
  {
    id: 'tokyo',
    name: { 'zh-CN': '东京站', en: 'Tokyo Station' },
    backdrop: {
      image: './stations/tokyo/backdrop.jpg',
      label: { 'zh-CN': '东京站 · 丸之内红砖站舍', en: 'Tokyo Station · Marunouchi Building' },
      level: '1F',
    },
    enabled: true,
    load: () => import('./tokyo/index.ts'),
  },
]
