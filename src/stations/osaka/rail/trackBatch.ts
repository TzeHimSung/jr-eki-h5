import * as T from 'three'
import { Batch, type Color } from '../../../core/art.ts'
import { trackAt, type Track } from './rail.ts'

// Author in track coordinates, but batch in world X/Z. Stretch long rails
// between adjacent samples instead of rotating the whole railway around zero.
export class TrackBatch extends Batch {
  track: Track
  constructor(parent: T.Group, track: Track) {
    super(parent)
    this.track = track
  }

  override block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    m?: T.Material,
    ry = 0,
    rx = 0,
    rz = 0,
    geo?: T.BufferGeometry,
  ) {
    if (w > 2 && !ry && !rx && !rz && !geo) {
      const end = x + w / 2
      let start = x - w / 2
      let a = trackAt(this.track, start, z)
      while (start < end - 0.0001) {
        let step = Math.min(end - start, this.track.y < 0 ? 6 : 28)
        let b = trackAt(this.track, start + step, z)
        // Straight approaches need only a handful of members. On curves
        // shorten the chord until its midpoint is within 18 mm of the arc.
        while (step > 3) {
          const mid = trackAt(this.track, start + step / 2, z)
          if (Math.hypot(mid.x - (a.x + b.x) / 2, mid.z - (a.z + b.z) / 2) < 0.018) break
          step /= 2
          b = mid
        }
        const yaw = Math.atan2(a.z - b.z, b.x - a.x)
        const length = Math.hypot(b.x - a.x, a.z - b.z)
        const overlap = 0.002 + d * Math.abs(b.yaw - a.yaw)
        super.block((a.x + b.x) / 2, y, (a.z + b.z) / 2, length + overlap, h, d, color, m, yaw)
        start += step
        a = b
      }
    } else {
      const p = trackAt(this.track, x, z)
      super.block(p.x, y, p.z, w, h, d, color, m, p.yaw + ry, rx, rz, geo)
    }
  }
}
