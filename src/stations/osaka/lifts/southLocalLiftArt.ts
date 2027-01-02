import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { southLocalLift, southLocalLiftYaw } from './southLocalLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const stone = 0xdfd6c7
const charcoal = 0x2c2825
const brass = 0xc29e68

const doorMat = new T.MeshStandardMaterial({
  color: brass,
  roughness: 0.3,
  metalness: 0.76,
  emissive: 0x2f2519,
  emissiveIntensity: 0.22,
})

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#201c1a'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#c29e68'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd27a'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(44, 34)
        c.lineTo(72, 86)
        c.lineTo(16, 86)
      } else {
        c.moveTo(44, 94)
        c.lineTo(72, 42)
        c.lineTo(16, 42)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff1ce', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { draw, material }
}

function cabinDirectory() {
  const map = canvas(384, 480, (c) => {
    c.fillStyle = '#1e1a18'
    c.fillRect(0, 0, 384, 480)
    c.fillStyle = '#c29e68'
    c.fillRect(0, 0, 384, 8)
    label(c, 'SOUTH GATE BLDG.', 192, 42, 23, '#eedcc0', 700, 'center')
    label(c, '太陽の広場 エレベーター', 192, 76, 21, '#fff8ec', 600, 'center')
    const rows = [
      ['16F', 'LUCUA 南館ダイニング・東テラス'],
      ['15F', '太陽の広場・ガチャワールド'],
      ['14F', 'LUCUA 南館ダイニング'],
      ['2F', 'サウスゲート 2F 連絡通路'],
      ['1F', '南ゲート広場・大丸梅田店'],
    ] as const
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 136 + i * 68
      c.fillStyle = '#4e443d'
      c.fillRect(24, y - 18, 336, 2)
      label(c, fl, 36, y + 14, 32, '#ffd482', 760, 'left')
      label(c, desc, 114, y + 14, 19, '#f4efe6', 540, 'left', 250)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

export function southLocalLiftArt(scene: T.Scene) {
  const led = floorDisplay('15F')
  const pbr = oscRetailPbr()
  const stoneMat = pbr.champagneLimestone
  const floorMat = jrPbr().flamedGranite
  const { width: w, depth: d } = southLocalLift.shaft
  const hw = w / 2
  const hd = d / 2
  const doorHalf = 0.86
  const doorH = 2.38

  const portals = southLocalLift.levels.map((y, idx) => {
    const code = liftFloor(southLocalLift.numbers[idx])
    const g = new T.Group()
    g.name = `South Gate Sun Plaza lift ${code}`
    g.position.set(southLocalLift.x, y, southLocalLift.z)
    g.rotation.y = southLocalLiftYaw
    scene.add(g)

    const b = new Batch(g)
    const h = y === 56 ? 3.64 : 4.44
    const pierW = hw - doorHalf

    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, stone, stoneMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, brass, steel)
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, stone, stoneMat)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, brass, steel)

    const sideD = d - 0.58
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, stone, stoneMat)
      for (const v of [-0.66, 0, 0.66]) {
        b.block(s * (hw + 0.024), h / 2, v - 0.14, 0.048, h - 0.52, 0.075, charcoal, steel)
      }
    }
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, stone, stoneMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, charcoal, pbr.darkCharcoalFrame)

    b.block(0, 0.14, -0.14, w + 0.08, 0.28, d - 0.44, charcoal, steel)
    b.block(0, h - 0.22, 0, w + 0.1, 0.4, d + 0.1, charcoal, steel)
    b.block(0, h - 0.44, 0, w + 0.06, 0.046, d + 0.06, 0xffedc8, glow)

    b.block(0, doorH + 0.26, hd + 0.02, 0.48, 0.2, 0.028, charcoal, steel)
    b.wall(0, doorH + 0.26, hd + 0.04, 0.42, 0.16, 0, led.material)

    b.block(doorHalf + 0.24, 1.16, hd + 0.015, 0.16, 0.42, 0.045, charcoal, steel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.24, 1.16 + off, hd + 0.044, 0.064, 0.064, 0.016, warm, glow)
    }

    const headerY = y === 56 ? 3.04 : 3.42
    b.block(0, headerY, hd + 0.02, 2.54, 0.56, 0.06, charcoal, steel)
    b.wall(
      0,
      headerY,
      hd + 0.056,
      2.44,
      0.48,
      0,
      umedaFaceMaterial(
        {
          jp: '太陽の広場 エレベーター',
          en: 'Sun Plaza Lift · 1F/2F/14F–16F',
          floor: code,
          icons: ['elevator'],
        },
        2.44,
        0.48,
        'daimaru',
        `South Gate Sun Plaza Lift ${code}`,
      ),
    )

    // Tactile warning pad
    b.block(0, 0.016, hd + 0.48, 1.56, 0.018, 0.34, 0xf0f331, jrPbr().tactilePbr)
    b.finish(105)

    const leafGeo = new T.BoxGeometry(0.86, doorH - 0.04, 0.046)
    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(leafGeo, doorMat)
      leaf.position.set(s * 0.432, doorH / 2, hd - 0.18)
      g.add(leaf)
      return leaf
    })
    return {
      g,
      y,
      slide(open: number) {
        const q = 0.432 + Math.max(0, Math.min(1, open)) * 0.78
        leaves[0].position.x = -q
        leaves[1].position.x = q
      },
    }
  })

  const cabinG = new T.Group()
  cabinG.name = 'South Gate Sun Plaza lift cabin'
  cabinG.position.set(southLocalLift.x, 76.0, southLocalLift.z)
  cabinG.rotation.y = southLocalLiftYaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.12
  const cd = 2.12
  const ch = 2.56
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x35312c, floorMat)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, charcoal, steel)
  for (const s of sides) {
    cb.block(s * 0.56, ch - 0.09, 0, 0.14, 0.024, cd - 0.38, 0xffefd0, glow)
  }
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, stone, stoneMat)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0x9aa4a9, steel)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, brass, steel)
  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, stone, stoneMat)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, charcoal, steel)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, brass, steel)
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, brass, steel)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, charcoal, steel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.44, 0.04, 0.88, 0.22, charcoal, steel)
  for (let i = 0; i < 5; i++) {
    cb.block(chw - 0.124, 0.86 + i * 0.13, 0.44, 0.014, 0.058, 0.058, warm, glow)
  }
  cb.wall(chw - 0.1, 1.5, -0.14, 0.56, 0.68, -pi / 2, cabinDirectory())
  cb.finish()

  const innerGeo = new T.BoxGeometry(0.84, 2.32, 0.036)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMat)
    m.position.set(s * 0.422, 1.19, chd - 0.05)
    cabinG.add(m)
    return m
  })
  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - southLocalLift.x, p.z - southLocalLift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0
    for (const { g, y, slide } of portals) {
      g.visible = dist < 110 && Math.abs(p.y - y) < 8.5
      slide(docked && ride.y === y ? open : 0)
    }
    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(southLocalLift.x, 76.0, southLocalLift.z)
      if (dist < 48) {
        const nearest = southLocalLift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(southLocalLift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(southLocalLift.numbers[nearest]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(southLocalLift.x, ride.y, southLocalLift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}
