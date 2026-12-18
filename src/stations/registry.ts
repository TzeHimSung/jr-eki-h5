import type { Localized, MessageKey } from '../i18n/index.ts'

export interface Station {
  id: string
  name: Localized
}

export type StationEntry = Station &
  (
    | { enabled: true; load: () => Promise<{ enter: (visit: Visit) => Promise<void> }> }
    | { enabled: false; load?: never }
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
    enabled: true,
    load: () => import('./osaka/index.ts'),
  },
  { id: 'shinjuku', name: { 'zh-CN': '新宿站', en: 'Shinjuku Station' }, enabled: false },
  { id: 'tokyo', name: { 'zh-CN': '东京站', en: 'Tokyo Station' }, enabled: false },
]
