import { nextDepartures, tracks, trainState, type ScheduledTrip, type Track } from './rail.ts'

// A numbered waiting position is not necessarily the same as the car
// number. The six-car Osaka Higashi sets line up at triangles 3 to 8.
export function boarding(t: Track) {
  if (t.doors.length === 2) return { mark: '', first: 1 }
  if (t.stock === 'loop' || t.stock === 'local') return { mark: '○', first: 1 }
  if (t.number === 4) return { mark: '↑', first: 3 }
  return { mark: '△', first: t.number === 9 || t.stock === 'east' ? 3 : 1 }
}

export function trackOnLeft(t: Track, face: number) {
  return face * t.side < 0
}

// Stagger the language changes, so rebuilding the large LED textures
// doesn't force an upload for every visible platform in a single frame.
export function displayEnglish(n: number, time: number) {
  return (time + (n % 10) * 0.32) % 10 >= 6.25
}

export type PlatformRow = {
  track: Track
  trip: ScheduledTrip
  departure: number
  state: 'next' | 'arriving' | 'here' | 'other'
}

const sources = new Map<number, Track[]>()
for (const t of tracks) {
  const n = t.number
  if (n === 22 || n === 23)
    sources.set(
      n,
      tracks.filter((t) => t.stock === 'east'),
    )
  else if (n >= 3 && n <= 10) {
    const first = n - (1 - (n % 2))
    sources.set(
      n,
      tracks.filter((t) => t.number === first || t.number === first + 1),
    )
  } else sources.set(n, [t])
}

// Combine real scheduled departures from the single timetable source.
// Tracks 3–10 share a panel per island. Each Osaka Higashi panel (22/23)
// also cross-posts the opposite platform's departures.
export function platformRows(n: number, time: number): PlatformRow[] {
  const count = n <= 2 ? 5 : n === 11 ? 3 : 4
  const rows: PlatformRow[] = []
  for (const track of sources.get(n)!) {
    const board = trainState(track, time)
    const upcoming = nextDepartures(track.number, time, count)
    const other = track.stock === 'east' && track.number !== n
    for (const [i, occ] of upcoming.entries()) {
      const row: PlatformRow = {
        track,
        trip: occ.trip,
        departure: occ.departure,
        state: other ? 'other' : 'next',
      }
      if (!other && !i) {
        if (board.phase === 'stopped' && n >= 3 && n <= 10) row.state = 'here'
        if (board.phase === 'approach' && Math.abs(board.offset) < 480) row.state = 'arriving'
      }
      rows.push(row)
    }
  }
  rows.sort((a, b) => a.departure - b.departure || a.track.number - b.track.number)
  return rows.slice(0, count)
}
