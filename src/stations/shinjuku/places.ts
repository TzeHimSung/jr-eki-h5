import type { Place } from '../../core/world.ts'

export const eastWestPassage: Place = {
  id: 'eastWestPassage',
  name: { 'zh-CN': '东西自由通路', en: 'East-West Free Passage' },
  jp: '東西自由通路',
  info: { 'zh-CN': '新宿站骨架起点（未开放）', en: 'Shinjuku Station skeleton origin (not open)' },
  kind: 'rail',
  x: 0,
  y: 0,
  z: 0,
}

export const places: Place[] = [eastWestPassage]
