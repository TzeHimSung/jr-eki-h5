import type { Localized, MessageKey } from '../i18n/index.ts'
import type { StationBackdrop } from '../core/station.ts'

export type CityId = 'osaka' | 'tokyo'

export interface Station {
  readonly id: string
  readonly cityId: CityId
  readonly name: Localized
  readonly japanese: string
  readonly area: Localized
  readonly accent: string
  readonly backdrop?: StationBackdrop
  readonly bakedLighting?: string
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
    cityId: 'osaka',
    name: { 'zh-CN': '大阪站', en: 'Osaka Station' },
    japanese: '大阪駅',
    area: { 'zh-CN': '梅田全街区 · 10+ 商业体', en: 'Umeda District · 10+ Complexes' },
    accent: '#0072bc',
    bakedLighting: './stations/osaka/lighting.gi',
    backdrop: {
      image: './stations/osaka/backdrop.jpg',
      label: { 'zh-CN': '大阪站 · 时空广场', en: 'Osaka Station · Time and Space Plaza' },
      level: '5F',
    },
    enabled: true,
    load: () => import('./osaka/index.ts'),
  },
  {
    id: 'shinjuku',
    cityId: 'tokyo',
    name: { 'zh-CN': '新宿站', en: 'Shinjuku Station' },
    japanese: '新宿駅',
    area: { 'zh-CN': '新宿枢纽 · 规划中', en: 'Shinjuku Hub · Planned' },
    accent: '#64748b',
    enabled: false,
  },
  {
    id: 'tokyo',
    cityId: 'tokyo',
    name: { 'zh-CN': '东京站', en: 'Tokyo Station' },
    japanese: '東京駅',
    area: { 'zh-CN': '丸之内 / 八重洲 · 28 番线', en: 'Marunouchi / Yaesu · 28 Tracks' },
    accent: '#00805a',
    backdrop: {
      image: './stations/tokyo/backdrop.jpg',
      label: { 'zh-CN': '东京站 · 丸之内红砖站舍', en: 'Tokyo Station · Marunouchi Building' },
      level: '1F',
    },
    enabled: true,
    load: () => import('./tokyo/index.ts'),
  },
]
