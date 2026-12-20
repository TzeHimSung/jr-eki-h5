import type { UrbanData } from './types.ts'

export async function urbanData(base: string, path: string): Promise<UrbanData> {
  const res = await fetch(base + path)
  if (!res.ok) throw Error('Street geometry: ' + res.status)
  return res.json()
}
