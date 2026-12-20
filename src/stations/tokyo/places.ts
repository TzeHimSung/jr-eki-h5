import type { Place } from '../../core/world.ts'

export const marunouchiCentral: Place = {
  id: 'marunouchiCentral',
  name: { 'zh-CN': '丸之内中央口', en: 'Marunouchi Central Exit' },
  jp: '丸の内中央口',
  info: { 'zh-CN': '东京站骨架起点（未开放）', en: 'Tokyo Station skeleton origin (not open)' },
  kind: 'rail',
  x: 0,
  y: 0,
  z: 0,
}

export const places: Place[] = [marunouchiCentral]
