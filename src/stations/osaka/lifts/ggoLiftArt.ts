import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, warm } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { cabinLayer, liftFloor, type LiftBank, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { oscRetailPbr } from '../districts/oscSharedArt.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addShaftCollar } from '../station/plenumKit.ts'
import { ggoLift, ggoParkTowerLift } from './ggoLiftLayout.ts'
import { umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const travertineTint = 0xf2ece0
const warmStoneTint = 0xe4dac8
const marketCharcoal = 0x242320
const bronze = 0x7d654e
const bronzePbrTint = 0xe2ccb2
const cedarPbrTint = 0xdec09e
const oakSlatPbrTint = 0xf6e8d4
const darkBase = 0x2e2b28
const champagne = 0xb8aa96
const idleParkY = 24.0

const doorMetal = new T.MeshStandardMaterial({
  color: champagne,
  roughness: 0.34,
  metalness: 0.72,
  emissive: 0x2c261f,
  emissiveIntensity: 0.22,
  side: T.FrontSide,
})
const edgeMat = new T.MeshStandardMaterial({
  color: bronze,
  roughness: 0.35,
  metalness: 0.7,
  side: T.FrontSide,
})

function floorDisplay(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#1b201c'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9c835c'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#ffd178'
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
    label(c, text, dir === 0 ? 128 : 156, 66, 62, '#fff0c8', 740, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return { draw, material }
}

function cabinDirectory(subtitle: string, rows: readonly [string, string][]) {
  const map = canvas(384, 448, (c) => {
    c.fillStyle = '#1b211c'
    c.fillRect(0, 0, 384, 448)
    c.fillStyle = '#b99662'
    c.fillRect(0, 0, 384, 8)
    label(c, 'GRAND GREEN OSAKA', 192, 42, 24, '#e5d4b6', 700, 'center')
    label(c, subtitle, 192, 76, 21, '#fff8ec', 600, 'center')
    const step = Math.floor(308 / rows.length)
    for (const [i, [fl, desc]] of rows.entries()) {
      const y = 132 + i * step
      c.fillStyle = '#3c4a40'
      c.fillRect(24, y - 22, 336, 2)
      label(c, fl, 38, y + 12, 34, '#ffd482', 760, 'left')
      label(c, desc, 110, y + 12, 19, '#f3efe6', 540, 'left', 252)
    }
  })
  const material = new T.MeshBasicMaterial({ map, side: T.FrontSide, toneMapped: false })
  onResetArt(() => {
    map.dispose()
    releaseDrawingSurface(map.image)
    material.dispose()
  })
  return material
}

type GgoBankConfig = {
  lift: LiftBank & { shaft: NonNullable<LiftBank['shaft']> }
  labelPrefix: string
  cabinName: string
  directorySubtitle: string
  directoryRows: readonly [string, string][]
  headerText: (y: number) => { jp: string; en: string }
  oakSlat3f?: boolean
}

function buildGgoBank(
  scene: T.Scene,
  cfg: GgoBankConfig,
  sharedGeos: { leafGeo: T.BoxGeometry; edgeGeo: T.BoxGeometry; innerGeo: T.BoxGeometry },
) {
  const { lift } = cfg
  const pbr = oscRetailPbr()
  const jr = jrPbr()
  const isPark = lift === ggoParkTowerLift
  const led = floorDisplay('1F')
  const w = lift.shaft.width // 2.66
  const d = lift.shaft.depth // 2.66
  const hw = w / 2 // 1.33
  const hd = d / 2 // 1.33
  const doorHalf = 0.86
  const doorH = 2.4

  const portals = lift.levels.map((y, idx) => {
    const num = lift.numbers[idx]
    const code = liftFloor(num)
    const g = new T.Group()
    g.name = `${cfg.labelPrefix} ${code}`
    g.position.set(lift.x, y, lift.z)
    g.rotation.y = lift.shaft.yaw
    scene.add(g)

    const b = new Batch(g)
    const isB1 = y === -6
    const isRen3f = !!cfg.oakSlat3f && y === 12
    // Align shaft portal cleanly to each floor's finished ceiling elevation:
    // B1 vestibule (-1.80) / market corridor (-1.83), 1F (5.45), 2F (Park 11.42 / Gate 11.45), 3F (17.40).
    const h = isB1 ? (isPark ? 4.22 : 4.18) : y === 12 ? 5.41 : y === 6 && isPark ? 5.43 : 5.46
    const shellTint = isB1 ? marketCharcoal : travertineTint
    const shellMat = isB1 ? jr.paintedSteel : pbr.travertine
    const trimTint = isB1 ? cedarPbrTint : bronzePbrTint
    const trimMat = isB1 ? pbr.warmOak : pbr.brushedBronze

    // Front piers cleanly flanking the doorway + transom header
    const pierW = hw - doorHalf // 0.47
    for (const s of sides) {
      b.block(s * (doorHalf + pierW / 2), h / 2, hd - 0.14, pierW, h - 0.04, 0.28, shellTint, shellMat)
      b.block(s * (doorHalf + 0.055), doorH / 2 + 0.01, hd - 0.02, 0.11, doorH - 0.02, 0.08, trimTint, trimMat)
      // Warm vertical oak slats on Gate Tower 3F matching S1 Umekita Onsen Ren foyer
      if (isRen3f) {
        for (const sl of [0.15, 0.27, 0.39]) {
          b.block(s * (doorHalf + sl), h / 2, hd + 0.022, 0.046, h - 0.36, 0.044, oakSlatPbrTint, pbr.warmOak)
        }
      }
    }
    b.block(0, doorH + (h - 0.02 - doorH) / 2, hd - 0.14, doorHalf * 2, h - 0.02 - doorH, 0.28, shellTint, shellMat)
    b.block(0, doorH + 0.12, hd - 0.02, doorHalf * 2 + 0.22, 0.24, 0.08, trimTint, trimMat)

    // Side walls strictly behind the front piers (zero overlapping faces on y = 0 or y = h)
    const sideD = d - 0.58 // 2.08
    for (const s of sides) {
      b.block(s * (hw - 0.12), h / 2, -0.14, 0.24, h - 0.04, sideD, shellTint, shellMat)
      const finOffsets = isRen3f ? [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9] : [-0.7, 0, 0.7]
      for (const v of finOffsets) {
        b.block(
          s * (hw + 0.025),
          h / 2,
          v - 0.14,
          0.05,
          h - 0.4,
          isRen3f ? 0.05 : 0.08,
          isRen3f ? oakSlatPbrTint : trimTint,
          isB1 || isRen3f ? pbr.warmOak : pbr.brushedBronze,
        )
      }
    }
    // Solid rear wall + recessed interior shaft lining
    b.block(0, h / 2, -hd + 0.14, w - 0.04, h - 0.04, 0.28, shellTint, shellMat)
    b.block(0, h / 2, -hd + 0.34, w - 0.56, h - 0.2, 0.08, darkBase, jr.paintedSteel)

    // Ground plinth & warm luminous cornice halo matching Grand Green pillars
    b.block(0, 0.11, -0.14, w + 0.08, 0.22, d - 0.44, darkBase, jr.paintedSteel)
    b.block(0, h - 0.14, 0, w + 0.1, 0.24, d + 0.1, bronzePbrTint, pbr.brushedBronze)
    b.block(0, h - 0.3, 0, w + 0.06, 0.045, d + 0.06, warm, glow)

    // Interlayer slab collar sealing the plenum between ceiling and upper floor on 1F & 2F
    if (y === 0 || y === 6) {
      addShaftCollar(b, {
        cx: 0,
        cz: 0,
        width: w,
        depth: d,
        yLo: h - 0.018,
        yHi: 5.99,
        wallColor: 0x3b3834,
        accentColor: champagne,
        wallMaterial: jr.paintedSteel,
      })
    }

    // Live LED floor indicator + glowing call button + bilingual Grand Green fascia header
    const ledZ = isRen3f ? hd + 0.056 : hd + 0.02
    b.block(0, doorH + 0.27, ledZ, 0.48, 0.2, 0.028, darkBase, jr.paintedSteel)
    b.wall(0, doorH + 0.27, ledZ + 0.02, 0.42, 0.16, 0, led.material)

    const btnZ = isRen3f ? hd + 0.054 : hd + 0.015
    b.block(doorHalf + 0.24, 1.16, btnZ, 0.16, 0.42, 0.045, darkBase, jr.paintedSteel)
    for (const off of [-0.078, 0.078]) {
      b.block(doorHalf + 0.24, 1.16 + off, btnZ + 0.029, 0.064, 0.064, 0.016, warm, glow)
    }

    const headerY = isB1 ? 3.44 : 3.68
    const headerZ = isRen3f ? hd + 0.056 : hd + 0.02
    const copy = cfg.headerText(y)
    b.block(0, headerY, headerZ, 2.52, 0.64, 0.06, darkBase, jr.paintedSteel)
    b.wall(
      0,
      headerY,
      headerZ + 0.036,
      2.42,
      0.56,
      0,
      umedaFaceMaterial(
        {
          jp: copy.jp,
          en: copy.en,
          floor: code,
          icons: ['elevator'],
        },
        2.42,
        0.56,
        'grandGreen',
        `${cfg.labelPrefix} ${code}`,
      ),
    )

    b.finish(96)

    // Sliding landing door leaves tucked cleanly behind front jamb
    const leaves = sides.map((s) => {
      const leaf = new T.Mesh(sharedGeos.leafGeo, doorMetal)
      leaf.position.set(s * 0.432, doorH / 2, hd - 0.18)
      const edge = new T.Mesh(sharedGeos.edgeGeo, edgeMat)
      edge.position.set(-s * 0.415, 0, 0)
      leaf.add(edge)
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

  // Cabin parked cleanly above 3F roof (y = 24.0) when idle
  const cabinG = new T.Group()
  cabinG.name = cfg.cabinName
  cabinG.position.set(lift.x, idleParkY, lift.z)
  cabinG.rotation.y = lift.shaft.yaw
  scene.add(cabinG)

  const cb = new Batch(cabinG)
  const cw = 2.12
  const cd = 2.12
  const ch = 2.58
  const chw = cw / 2
  const chd = cd / 2

  cb.block(0, 0.04, 0, cw, 0.08, cd, 0x787066, jr.flamedGranite)
  cb.block(0, ch - 0.04, 0, cw, 0.08, cd, darkBase, jr.paintedSteel)
  for (const s of sides) {
    cb.block(s * 0.56, ch - 0.09, 0, 0.14, 0.024, cd - 0.38, 0xffefd0, glow)
  }

  // Rear mirror + stone backing + bronze handrail
  cb.block(0, ch / 2, -chd + 0.04, cw, ch - 0.08, 0.08, warmStoneTint, pbr.travertine)
  cb.block(0, 1.44, -chd + 0.095, cw - 0.34, 1.24, 0.018, 0xc8d2d8, pbr.brushedAluminum)
  cb.block(0, 0.9, -chd + 0.15, cw - 0.28, 0.045, 0.045, bronzePbrTint, pbr.brushedBronze)

  // Cedar & limestone side walls
  for (const s of sides) {
    cb.block(s * (chw - 0.04), ch / 2, 0, 0.08, ch - 0.08, cd - 0.12, cedarPbrTint, pbr.warmOak)
    cb.block(s * (chw - 0.09), 0.38, 0, 0.028, 0.68, cd - 0.22, warmStoneTint, pbr.travertine)
    cb.block(s * (chw - 0.13), 0.9, 0, 0.042, 0.042, cd - 0.3, bronzePbrTint, pbr.brushedBronze)
  }

  // Front return mullions + interior floor display + 4-button COP & 4-row directory
  for (const s of sides) {
    cb.block(s * (chw - 0.09), ch / 2, chd - 0.05, 0.18, ch - 0.08, 0.09, bronzePbrTint, pbr.brushedBronze)
  }
  cb.block(0, ch - 0.13, chd - 0.05, cw - 0.34, 0.18, 0.09, darkBase, jr.paintedSteel)
  cb.wall(0, ch - 0.13, chd - 0.11, 0.44, 0.15, pi, led.material)

  cb.block(chw - 0.1, 1.18, 0.44, 0.04, 0.86, 0.22, darkBase, jr.paintedSteel)
  for (let i = 0; i < lift.levels.length; i++) {
    cb.block(chw - 0.124, 0.95 + i * 0.13, 0.44, 0.014, 0.068, 0.068, warm, glow)
  }
  cb.wall(
    chw - 0.1,
    1.46,
    -0.1,
    0.56,
    0.64,
    -pi / 2,
    cabinDirectory(cfg.directorySubtitle, cfg.directoryRows),
  )

  cb.finish()

  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(sharedGeos.innerGeo, doorMetal)
    m.position.set(s * 0.422, 1.2, chd - 0.05)
    cabinG.add(m)
    return m
  })

  cabinG.traverse((o) => o.layers.set(cabinLayer))
  cabinG.visible = false

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - lift.x, p.z - lift.z)
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = (dist < 110 && Math.abs(p.y - y) < 8.5) || !!ride
      slide(docked && ride.y === y ? open : 0)
    }

    cabinG.visible = !!ride
    if (!ride) {
      cabinG.position.set(lift.x, idleParkY, lift.z)
      if (dist < 40) {
        const nearest = lift.levels.reduce(
          (best, lv, i) => (Math.abs(lv - p.y) < Math.abs(lift.levels[best] - p.y) ? i : best),
          0,
        )
        led.draw(liftFloor(lift.numbers[nearest]), 0)
      }
      return
    }

    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabinG.position.set(lift.x, ride.y, lift.z)
    const q = 0.422 + Math.max(0, Math.min(1, open)) * 0.76
    innerDoors[0].position.x = -q
    innerDoors[1].position.x = q
  }
}

export function ggoLiftArt(scene: T.Scene) {
  const sharedGeos = {
    leafGeo: new T.BoxGeometry(0.86, 2.36, 0.046),
    edgeGeo: new T.BoxGeometry(0.032, 2.36, 0.056),
    innerGeo: new T.BoxGeometry(0.84, 2.34, 0.036),
  }
  onResetArt(() => {
    sharedGeos.leafGeo.dispose()
    sharedGeos.edgeGeo.dispose()
    sharedGeos.innerGeo.dispose()
  })

  const gateBank = buildGgoBank(
    scene,
    {
      lift: ggoLift,
      labelPrefix: 'Grand Green South lift',
      cabinName: 'Grand Green South lift cabin',
      directorySubtitle: '南館 東エレベーター · B1–3F',
      directoryRows: [
        ['3F', 'Umekita Onsen Ren · Skybridge'],
        ['2F', 'Park Promenade · Inogate Link'],
        ['1F', 'Sunken Garden · Umekita Park'],
        ['B1', 'Time Out Market · BIO-RAL'],
      ],
      headerText: (y) => ({
        jp: y === 12 ? 'エレベーター · 南館 3F 蓮' : 'エレベーター · 南館 東',
        en:
          y === -6
            ? 'Elevators · 1F–3F · Onsen Ren'
            : y === 12
              ? 'Elevators · B1–3F · Skybridge'
              : 'Elevators · B1–3F · Time Out / Ren',
      }),
      oakSlat3f: true,
    },
    sharedGeos,
  )

  const parkBank = buildGgoBank(
    scene,
    {
      lift: ggoParkTowerLift,
      labelPrefix: 'Grand Green Park Tower lift',
      cabinName: 'Grand Green Park Tower lift cabin',
      directorySubtitle: 'パークタワー 西1 · B1–3F',
      directoryRows: [
        ['3F', 'UMEKITA GRANDTABLES · Skybridge'],
        ['2F', 'Park Tower Office Lobby'],
        ['1F', 'Park Tower · Waldorf · Park'],
        ['B1', 'Time Out Market Vestibule'],
      ],
      headerText: (y) => ({
        jp: 'エレベーター · パークタワー 西1',
        en:
          y === -6
            ? 'Park Tower West 1 · 1F–3F'
            : y === 12
              ? 'Park Tower West 1 · GRANDTABLES'
              : 'Park Tower West 1 · B1–3F',
      }),
    },
    sharedGeos,
  )

  return (time: number, p: Pos, ride?: LiftRide) => {
    gateBank(time, p, ride?.lift === ggoLift ? ride : undefined)
    parkBank(time, p, ride?.lift === ggoParkTowerLift ? ride : undefined)
  }
}
