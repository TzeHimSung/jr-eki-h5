import type { Localized } from '../i18n/index.ts'
import type { CityId } from '../stations/registry.ts'
import { CITIES } from './cityGuides.ts'

export type AtlasCity = (typeof CITIES)[number]
export type AtlasId = AtlasCity['id']

// Only these cities control station filters. Every city can be explored on the map.
export interface CityHub {
  readonly id: CityId
  readonly coreStationId: string
  readonly region: Localized
  readonly colorVar: string
}

export const CITY_HUBS: readonly CityHub[] = [
  { id: 'tokyo', coreStationId: 'tokyo', region: { 'zh-CN': '关东 · 东京', en: 'Tokyo' }, colorVar: 'var(--beacon-tokyo)' },
  { id: 'osaka', coreStationId: 'osaka', region: { 'zh-CN': '关西 · 大阪', en: 'Osaka' }, colorVar: 'var(--beacon-osaka)' },
]

export function cityById(id: AtlasId): AtlasCity {
  return CITIES.find(city => city.id === id)!
}

export const HOME_CITIES: readonly AtlasId[] = [
  'osaka', 'tokyo', 'sapporo', 'fukuoka', 'sendai', 'kanazawa', 'kyoto', 'nagoya', 'hiroshima', 'naha',
]
