import * as T from 'three'
import { Batch, canvas } from '../../../../core/art.ts'
import { context2D, drawingSurface, releaseDrawingSurface } from '../../../../core/canvas.ts'
import type { BoardRequest } from '../../../../core/runtime/boardQueue.ts'
import { localMinutes } from '../../rail/rail.ts'
import { durations, paintVision, visionSize, type VisionFrame } from './grandVisionPainter.ts'

const period = durations.reduce((sum, seconds) => sum + seconds, 0)
const fade = 2
const { w, h } = visionSize

function localSurface(map: T.Texture) {
  const image = map.image as HTMLCanvasElement | OffscreenCanvas | ImageBitmap | null
  return image && 'getContext' in image ? image : undefined
}

function repaint(map: T.Texture, poster: number) {
  const surface = localSurface(map) ?? drawingSurface(w, h)
  paintVision(context2D(surface), poster)
  map.image = surface
  map.needsUpdate = true
}

export function grandVision(g: T.Group, request?: BoardRequest<VisionFrame>): (seconds: number) => void {
  // Begin on the first full-brightness travel frame at the walk's 18:18 start.
  let current = 1
  const map = canvas(w, h, (c) => paintVision(c, current))
  const display = new T.MeshBasicMaterial({ map, toneMapped: false })
  display.name = 'Midosuji Grand Vision'
  display.userData.reactive = 0.85
  const black = new T.MeshBasicMaterial({ color: 0, toneMapped: false })
  const b = new Batch(g)
  b.wall(0, 0, 0.004, 4.8, 2.7, 0, display)
  for (const d of [-1, 1]) b.wall(0, d * 1.395, 0.004, 4.8, 0.09, 0, black)
  b.finish()

  // Use the station's bitmap queue during the fade-out. Only the back
  // texture can receive a worker reply. Never expose it before upload.
  let spare: T.Texture | undefined
  let queued = -1
  let ready = false
  if (request) {
    spare = new T.Texture()
    spare.colorSpace = map.colorSpace
    spare.anisotropy = map.anisotropy
    map.onUpdate = spare.onUpdate = (texture) => {
      if (texture === spare && queued >= 0) ready = true
    }
    display.addEventListener('dispose', () => {
      spare?.dispose()
      // Bitmap lifetime belongs to the board queue. Local fallback
      // canvases can occupy either slot after a missed deadline.
      for (const slot of [display.map, spare]) {
        const surface = slot && localSurface(slot)
        if (surface) releaseDrawingSurface(surface)
      }
    })
  }

  return (seconds) => {
    if (localMinutes(seconds) < 6 * 60) {
      display.color.setScalar(0)
      return
    }
    let elapsed = T.MathUtils.euclideanModulo(seconds + durations[0] + fade, period)
    let next = 0
    while (elapsed >= durations[next]) {
      elapsed -= durations[next]
      next++
    }
    if (next !== current) {
      current = next
      if (spare && queued === next && ready) {
        const old = display.map!
        display.map = spare
        spare = old
        old.dispose()
      } else {
        // A seek, a late reply or a direct caller must show the correct
        // programme immediately. An outstanding job still owns only spare.
        repaint(display.map!, next)
      }
      queued = -1
      ready = false
    }
    const remaining = durations[next] - elapsed
    display.color.setScalar(Math.min(1, elapsed / fade, remaining / fade))
    if (request && spare && remaining <= fade && queued < 0) {
      const poster = (next + 1) % durations.length
      const target = spare
      queued = poster
      // Nearby departure boards retain priority over the next poster.
      request(target, { poster }, Infinity, () => repaint(target, poster))
    }
  }
}
