export const DAY_SEC = 86400

export function formatClock(startMinute: number, elapsedSeconds: number) {
  const minutes = Math.floor(startMinute + elapsedSeconds / 60) % 1440
  const hh = String(Math.floor((minutes + 1440) % 1440 / 60)).padStart(2, '0')
  const mm = String(((minutes % 60) + 60) % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function daySecond(startMinute: number, elapsedSeconds: number) {
  return (((startMinute * 60 + elapsedSeconds) % DAY_SEC) + DAY_SEC) % DAY_SEC
}

export function queryNextEntries<T extends { readonly depSec: number }>(
  entries: readonly T[],
  nowSec: number,
  count: number,
): readonly { readonly entry: T; readonly deltaSec: number }[] {
  if (!entries.length || count <= 0) return []
  const now = ((nowSec % DAY_SEC) + DAY_SEC) % DAY_SEC
  let lo = 0,
    hi = entries.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (entries[mid].depSec < now) lo = mid + 1
    else hi = mid
  }
  const result: { entry: T; deltaSec: number }[] = []
  for (let i = 0; i < Math.min(count, entries.length); i++) {
    const idx = (lo + i) % entries.length
    const entry = entries[idx]
    let deltaSec = entry.depSec - now
    if (deltaSec < 0) deltaSec += DAY_SEC
    result.push({ entry, deltaSec })
  }
  return result
}
