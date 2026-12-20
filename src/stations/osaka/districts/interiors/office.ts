import * as T from 'three'
import { Batch, steel, glow, solid, random, canvas } from '../../../../core/art.ts'
import type { Point } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
export { wallRuns }

export function glazedStrip(seed: number, night: number, hotel = false, stories = 8, columns = 24) {
  const rng = random(seed)
  const map = canvas(columns * 64, stories * 128, (c) => {
    c.fillStyle = '#' + night.toString(16).padStart(6, '0')
    c.fillRect(0, 0, columns * 64, stories * 128)
    for (let row = 0; row < stories; row++) {
      const r = row * 128
      const on = rng() < (hotel ? 0.57 : 0.84)
      let opened = false,
        amber = false
      for (let i = 0; i < columns; i++) {
        const x = i * 64
        if (i % (hotel ? 2 : 5) === 0) {
          opened = on && rng() < 0.74
          amber = hotel || rng() < 0.25
        }
        const glass = c.createLinearGradient(x, r + 112, x + 7, r + 1)
        glass.addColorStop(0, opened ? '#535560' : '#202833')
        glass.addColorStop(0.37, opened ? (amber ? '#9a775b' : '#617989') : '#192839')
        glass.addColorStop(0.83, opened ? (amber ? '#dec394' : '#99acb8') : '#314b63')
        glass.addColorStop(1, opened ? '#635d53' : '#1b2d3d')
        c.fillStyle = glass
        c.fillRect(x + 1, r + 2, 62, 100)
        if (opened) {
          c.fillStyle = amber ? '#fcd99f' : '#e6f4ff'
          c.fillRect(x + 6, r + 14, 54, 7)
          c.fillStyle = amber ? '#736153' : '#344754'
          c.fillRect(x + 20, r + 56, 21, 16)
          c.fillRect(x + 27, r + 70, 9, 10)
          c.fillRect(x, r + 79, 64, 23)
        }
        if (hotel) {
          c.fillStyle = opened ? '#ceb38e' : '#415065'
          for (let i = 0; i < 8; i++) c.fillRect(x + i * 3, r + 2, 1.8, 99)
        } else if (rng() < 0.54) {
          const rows = Math.floor(1 + rng() * 20)
          c.fillStyle = opened ? '#9ca0a1' : '#313e50'
          for (let j = 0; j < rows; j++) c.fillRect(x, r + 1 + j * 4, 62, 2)
        }
        c.fillStyle = '#8bacc541'
        c.beginPath()
        c.moveTo(x + 2, r + 2)
        c.lineTo(x + 24, r + 2)
        c.lineTo(x + 2, r + 72)
        c.fill()
        c.fillStyle = '#101c2a'
        c.fillRect(x, r + 102, 64, 6)
      }
    }
  })
  map.anisotropy = 8
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, color: new T.Color(0.86, 0.91, 0.97) })
}

export function roof(b: Batch, points: Point[], y: number, color: number) {
  const plane = new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z))))
  b.block(0, y, 0, 1, 1, 1, color, solid, 0, -Math.PI / 2, 0, plane)
}
export function curtainWall(
  b: Batch,
  outline: Point[],
  from: number,
  to: number,
  floors: number,
  material: T.Material,
  color: number,
) {
  const height = to - from
  wallRuns(outline, (x, z, angle, len) => {
    const u = Math.cos(angle),
      v = Math.sin(angle)
    const nx = Math.ceil(len / 42)
    for (let i = 0; i < nx; i++) {
      const t = len * ((i + 0.5) / nx - 0.5)
      b.wall(x + t * u, from + height / 2, z - t * v, len / nx + 0.014, height, angle, material)
    }
    for (let k = 0; k <= floors; k++) {
      const y = from + (k * height) / floors
      b.block(x, y, z, len + 0.05, 0.21, 0.33, color, steel, angle)
      if (k === 0 || k === floors) {
        b.block(x, y - 0.26, z, len + 0.06, 0.36, 0.42, color, steel, angle)
        b.block(x, y - 0.48, z, len, 0.065, 0.356, 0xe7dab8, glow, angle)
      }
    }
    const count = Math.ceil(len / 1.82)
    for (let i = 0; i <= count; i++) {
      const t = len * (i / count - 0.5)
      b.block(
        x + t * u,
        from + height / 2,
        z - t * v,
        i % 4 ? 0.072 : 0.14,
        height,
        i % 4 ? 0.26 : 0.42,
        color,
        steel,
        angle,
      )
    }
  })
  roof(b, outline, to, color)
}
