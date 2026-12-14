export interface Station {
  id: string
  name: string
  english: string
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
  report: (progress: number, message: string) => void
  leave: () => void
}

// Keep the boot bundle independent of every station, including the renderer.
export const stations: readonly StationEntry[] = [
  {
    id: 'osaka',
    name: '大阪站',
    english: 'Osaka Station',
    enabled: true,
    load: () => import('./osaka/index.ts'),
  },
  { id: 'shinjuku', name: '新宿站', english: 'Shinjuku Station', enabled: false },
  { id: 'tokyo', name: '东京站', english: 'Tokyo Station', enabled: false },
]
