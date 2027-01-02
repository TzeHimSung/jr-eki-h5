import * as T from 'three'
import { Batch, canvas, dark, glass, glow, label, steel, steelGray, warm } from '../../../core/art.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { satinCeilingBacksideMat } from '../station/plenumKit.ts'
import { packSignQuads } from '../../../kit/signage/canvas.ts'
import { mezzanineFootprints } from '../station/jrMezzanine.ts'
import { ramps, fareWalls, exposed, platformExits, walkY, type Pos } from '../world.ts'
import { localPoint } from '../../../core/world.ts'
import { westGreyStoneMaterial } from '../station/westGateDetail.ts'
import { platforms, stationSign, tracks } from '../rail/rail.ts'
import { escalatorOf } from '../station/midoBeltsLayout.ts'
import { accessMode, accessSigns, exitTurn } from '../station/platformAccess.ts'
import { seesWestHall } from '../station/westTransferLayout.ts'
import { bankOf } from '../station/midoLandingLayout.ts'
import { linksRail } from '../districts/east/linksDeck.ts'
import { forecourtRail } from '../city/forecourt.ts'
import { hiramekiRail } from '../districts/umekita/parkDeck.ts'
import { onHerbisTerrace } from '../lifts/herbisLiftLayout.ts'
import { onHirameki } from '../districts/umekita/greenLayout.ts'
import { onCarillonBow } from '../station/skyCorridorArt.ts'
import { westPlatformSigns } from './westPlatformSigns.ts'
import { platformDirection } from './platformDirections.ts'
import { onward } from './jrWaymarks.ts'
import {
  JR,
  drawJrMonogram,
  signMaterial,
  jrPlatformEntryBoard,
  jrSplitBoard,
  jrSuspension,
  umedaHangingSign,
  type JrTrackRow,
} from './index.ts'
import soffits from '../generated/soffits.json' with { type: 'json' }
import subgrade from '../generated/subgrade.json' with { type: 'json' }

function platformBoard(n: number, w: number, h: number, goingUp: boolean) {
  const t = tracks.find((t) => t.number === n)!
  const next = tracks.find((t) => t.number === n + 1)
  const list = next ? [t, next] : [t]
  const rows: JrTrackRow[] = list.map((r) => {
    const { lineJp, extraLine, to: [destJp, destEn] } = platformDirection(r.number)
    return { number: String(r.number), line: stationSign(r).line, extraLine, lineJp: lineJp ?? r.line, destJp, destEn }
  })
  return jrPlatformEntryBoard(
    `plat-entry-${n}-${goingUp ? 'up' : 'dn'}`,
    w,
    h,
    rows,
    goingUp ? 'up' : 'down',
    `JR platform ${n} entry`,
  )
}
function galleryScreen() {
  const map = canvas(2048, 512, (c) => {
    const wash = c.createLinearGradient(0, 0, 1800, 400)
    wash.addColorStop(0, '#042343')
    wash.addColorStop(0.39, '#14628a')
    wash.addColorStop(1, '#4fa198')
    c.fillStyle = wash
    c.fillRect(0, 0, 2048, 512)
    for (let i = 0; i < 50; i++) {
      c.lineWidth = 1 + i * 0.05
      c.strokeStyle = i % 6 ? '#8fdac482' : '#fff4c1'
      c.beginPath()
      for (let x = 0; x <= 2050; x += 8)
        c.lineTo(
          x,
          285 + (i - 25) * 5 + Math.sin(x * 0.006 + i * 0.04) * 102 + Math.sin(x * 0.012 + i * 0.03) * 33,
        )
      c.stroke()
    }
    c.fillStyle = '#072838a6'
    c.fillRect(110, 80, 820, 354)
    label(c, '水の都、大阪。', 156, 206, 105, '#fffcde')
    label(c, 'UMEKITA   /   OSAKA', 159, 334, 62, '#b5f4f4')
  })
  return new T.MeshBasicMaterial({ map })
}
const highWindow = glass.clone()
highWindow.opacity = 0.308
highWindow.roughness = 0.48

// On the cross-hall walls the lower lining stops at the mezzanine
// underside. Fit clerestories only where the floor above is absent.
function transoms(b:Batch,x:number,z:number,length:number,alongX:boolean,base:number) {
  const l=(alongX?x:z)-length/2, r=l+length
  const intervals=mezzanineFootprints.filter(p=>alongX ? p.z0<z+0.19&&p.z1>z-0.19 :
    p.x0<x+0.19&&p.x1>x-0.19).map(p=>alongX?[p.x0,p.x1]:[p.z0,p.z1]).sort(([a],[c])=>a-c)
  const top=4.014, h=top-base, yaw=alongX?0:Math.PI/2
  let start=l
  for(const [a,c] of [...intervals,[r,r]]) {
    const w=Math.min(a,r)-start
    if(w>0.1){
      const cx=alongX?start+w/2:x, cz=alongX?z:start+w/2
      b.block(cx,base+h/2,cz,w,h,0.037,0xc9d9de,highWindow,yaw)
      for(const yy of [base+0.042,top-0.067])
        b.block(cx,yy,cz,w,0.082,0.224,0x717b7a,steel,yaw)
      const bays=Math.ceil(w/1.997)
      for(let i=0;i<=bays;i++){
        const u=start+0.033+(w-0.066)*i/bays
        b.block(alongX?u:x,base+h/2,alongX?z:u,0.047,h-0.056,0.195,0x909b9f,steel,yaw)
      }
    }
    start=Math.max(start,c)
    if(start>=r)break
  }
}

const satin = new T.MeshStandardMaterial({ roughness: 0.46, metalness: 0.21 })

const posterThemes = [
  ['水の都、大阪', 'OSAKA  /  CITY OF WATER', '#133364', '#e89776', '#26305b'],
  ['時空の広場', 'OSAKA STATION CITY  /  5F', '#137a91', '#efe6b1', '#155464'],
  ['エキマルシェ大阪', 'EKI MARCHÉ OSAKA  /  1F', '#204a42', '#d9b583', '#1c332f'],
  ['うめきた・桜橋口', 'UMEKITA  &  SAKURABASHI', '#1b3d6d', '#93c5d9', '#1e324a'],
] as const

function stationPoster(variant: number, width: number, height: number) {
  const [title, sub, topTint, botTint, cityTint] = posterThemes[variant % posterThemes.length]
  const wide = width > height * 1.25
  return signMaterial(`concourse-poster-${variant % posterThemes.length}-${width.toFixed(2)}`, width, height, (c, w, h) => {
    if (wide) {
      // Wide horizontal illuminated display lightbox composition for tall concourse walls
      c.fillStyle = '#151920'
      c.fillRect(0, 0, w, h)
      const sky = c.createLinearGradient(0, 0, w * 0.62, h)
      sky.addColorStop(0, topTint)
      sky.addColorStop(1, botTint)
      c.fillStyle = sky
      c.fillRect(w * 0.025, h * 0.06, w * 0.54, h * 0.88)
      c.fillStyle = '#fff2be'
      c.beginPath()
      c.arc(w * 0.42, h * 0.34, h * 0.19, 0, 2 * Math.PI)
      c.fill()
      c.fillStyle = cityTint
      for (let i = 0; i < 16; i++) {
        const barH = (0.14 + ((i * 7 + variant * 3) % 11) * 0.028) * h
        c.fillRect(w * (0.04 + i * 0.032), h * 0.82 - barH, w * 0.026, barH)
      }
      c.fillStyle = '#faf7ee'
      c.fillRect(w * 0.585, h * 0.06, w * 0.39, h * 0.88)
      drawJrMonogram(c, w * 0.635, h * 0.145, h / 460)
      label(c, 'JR WEST', w * 0.945, h * 0.2, h * 0.09, JR.jrBlue, 760, 'right')
      c.fillStyle = '#d6cfc0'
      c.fillRect(w * 0.615, h * 0.31, w * 0.33, 3)
      label(c, title, w * 0.78, h * 0.54, h * 0.155, '#172838', 780, 'center', w * 0.35)
      label(c, sub, w * 0.78, h * 0.74, h * 0.082, '#3d5160', 620, 'center', w * 0.35)
      return
    }
    c.fillStyle = '#fffdf4'
    c.fillRect(0, 0, w, h)
    drawJrMonogram(c, w * 0.075, h * 0.055, w / 520)
    label(c, 'JR WEST', w * 0.93, h * 0.086, w * 0.048, JR.jrBlue, 760, 'right')
    const sky = c.createLinearGradient(0, h * 0.16, 0, h * 0.78)
    sky.addColorStop(0, topTint)
    sky.addColorStop(1, botTint)
    c.fillStyle = sky
    c.fillRect(w * 0.05, h * 0.16, w * 0.9, h * 0.62)
    c.fillStyle = '#fff1b3'
    c.beginPath()
    c.arc(w * 0.67, h * 0.35, w * 0.14, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = cityTint
    for (let i = 0; i < 15; i++) {
      const heightBar = (0.05 + ((i * 7 + variant * 3) % 13) * 0.012) * h
      c.fillRect((0.05 + i * 0.06) * w, h * 0.63 - heightBar, w * 0.06, heightBar)
      c.fillRect((0.056 + i * 0.06) * w, h * 0.635, w * 0.048, heightBar * 0.62)
    }
    label(c, title, w / 2, h * 0.855, w * 0.091, '#172b3d', 730, 'center', w * 0.9)
    label(c, sub, w / 2, h * 0.94, w * 0.039, '#405665', 600, 'center', w * 0.9)
  }, { theme: 'jrWhite', role: 'fare-vitrine', texts: [title, sub, 'JR WEST'], pxPerMeter: wide ? 240 : 320 })
}

function concourseLining(b: Batch, x: number, z: number, yaw: number, len: number, h: number) {
  const { flamedGranite, honedMarble, paintedSteel } = jrPbr()
  const bays = Math.round(len / 2.4), pitch = len / bays
  const at = (u: number, v: number) => localPoint(x, z, yaw, u, v)
  const tall = h >= 3.4
  const plinthH = 0.24
  const dadoH = tall ? 0.96 : 0.28
  const fasciaH = tall ? 0.36 : 0.34
  const panelH = h - dadoH - fasciaH
  // Keep every architectural layer strictly inside ±176 mm (within the 180 mm bumper envelope)
  // while elevating the 97 m Sakurabashi West east wall with charcoal granite plinth & wainscot belt,
  // warm travertine twin-fluted pilasters at ~5 m pitch, top cove wash & wide horizontal lightboxes.
  b.block(x, h / 2, z, len, h - 0.04, 0.222, 0x2f3134, steel, yaw)
  // Dark charcoal flamed-granite base plinth (half-depth 0.156 m, meets >= 0.149 m at y = 0.14)
  b.block(x, plinthH / 2, z, len - 0.012, plinthH, 0.312, 0x2e3135, flamedGranite, yaw)
  if (tall) {
    // Charcoal granite wainscot dado + sculpted chair-rail belt below bumper pipe
    b.block(x, plinthH + (dadoH - plinthH) / 2, z, len - 0.012, dadoH - plinthH, 0.296, 0x45484c, flamedGranite, yaw)
    b.block(x, dadoH - 0.025, z, len - 0.014, 0.052, 0.314, 0x2a2d32, steel, yaw)
  } else {
    b.block(x, dadoH / 2, z, len - 0.012, dadoH, 0.304, 0x484a4c, westGreyStoneMaterial(), yaw)
  }
  // Dark-charcoal ceiling fascia & brushed-aluminum shadow reveal
  b.block(x, h - fasciaH / 2, z, len - 0.02, fasciaH, 0.304, 0x2f3338, paintedSteel, yaw)
  b.block(x, h - fasciaH + 0.018, z, len - 0.024, 0.032, 0.318, 0x9aa0a4, steel, yaw)

  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) * pitch - len / 2
    const [X, Z] = at(u, 0)
    b.block(
      X,
      dadoH + panelH / 2,
      Z,
      pitch - 0.026,
      panelH,
      0.264,
      tall ? (i % 2 ? 0xe4ddd0 : 0xddd6c8) : i % 3 ? 0xe4dfd5 : 0xdcd7cd,
      tall ? honedMarble : satin,
      yaw,
    )
    // Horizontal stone joint reveals on tall travertine walls
    if (tall) {
      for (const jy of [dadoH + panelH * 0.33, dadoH + panelH * 0.67]) {
        b.block(X, jy, Z, pitch - 0.022, 0.016, 0.27, 0xb8b0a2, steel, yaw)
      }
    }
    // Warm beige travertine twin-fluted structural pilasters at ~4.8-5.0 m pitch
    if (tall && i > 0 && i % 2 === 0) {
      const pu = i * pitch - len / 2
      const [px, pz] = at(pu, 0)
      // Base pilaster pier + charcoal granite dado block
      b.block(px, plinthH + (dadoH - plinthH) / 2, pz, 0.48, dadoH - plinthH + 0.02, 0.318, 0x34373c, flamedGranite, yaw)
      b.block(px, dadoH + panelH / 2, pz, 0.46, panelH + 0.01, 0.296, 0xd8ceb9, honedMarble, yaw)
      // Twin projecting vertical travertine flutes (half-depth 0.162 m <= 0.176 m) with central dark shadow flute
      for (const fs of [-1, 1]) {
        const [fx, fz] = at(pu + fs * 0.125, 0)
        b.block(fx, dadoH + panelH / 2, fz, 0.12, panelH - 0.08, 0.324, 0xe5dcc9, honedMarble, yaw)
      }
      b.block(px, dadoH + panelH / 2, pz, 0.056, panelH - 0.08, 0.304, 0x3c3a37, steel, yaw)
      // Brushed stainless pilaster capital collar beneath the top fascia
      b.block(px, h - fasciaH - 0.045, pz, 0.5, 0.086, 0.328, 0xa8aeb2, steel, yaw)
    }
  }

  const posterW = tall ? 2.76 : 0.86
  const posterH = tall ? 1.44 : 1.16
  const posterY = tall ? 2.26 : 1.747
  const minSpacing = tall ? 9.0 : 9
  for (const side of [-1, 1]) {
    // Subtle top cove wash light tucked cleanly below the fascia lip (outer reach 0.163 m <= 0.176 m)
    const [X, Z] = at(0, side * 0.151)
    b.block(X, h - fasciaH - 0.022, Z, len - 0.09, 0.032, 0.024, 0xffebc2, glow, yaw)
    // Continuous brushed stainless bumper rail at y = 0.96 (outer reach 0.176 m, satisfies [0.164, 0.1801])
    const [ax, az] = at(-len / 2 + 0.16, side * 0.151)
    const [bx, bz] = at(len / 2 - 0.16, side * 0.151)
    b.pipe(ax, 0.96, az, bx, 0.96, bz, 0.05, steelGray, steel)
    // Select whole, accessible bays rather than hanging cases behind
    // lockers, adjoining shops or the platform stairs.
    let last = -Infinity
    let count = 0
    if (tall) {
      // Center wide horizontal lightboxes cleanly midway between ~5 m twin-fluted pilasters
      for (let i = 1; i < bays; i += 2) {
        const u = i * pitch - len / 2
        if (len < 12 || len / 2 - Math.abs(u) < 3.5 || u - last < minSpacing) continue
        if (![-1.1, 0, 1.1].every(offset => {
          const [a, c] = at(u + offset, side * 0.74)
          return walkY(a, 0, c, 0.31) === 0
        })) continue
        last = u
        const [fx, fz] = at(u, side * 0.146)
        const [px, pz] = at(u, side * 0.164)
        // Dark anodized aluminum outer lightbox housing (reach 0.164 m) + crisp inner trim (reach 0.172 m)
        b.block(fx, posterY, fz, posterW + 0.18, posterH + 0.18, 0.036, 0x22262b, steel, yaw)
        for (const s of [-1, 1]) {
          const [a, c] = at(u + s * (posterW / 2 + 0.048), side * 0.16)
          b.block(a, posterY, c, 0.056, posterH + 0.12, 0.024, 0x3a4046, steel, yaw)
          b.block(px, posterY + s * (posterH / 2 + 0.048), pz, posterW + 0.04, 0.056, 0.022, 0x3a4046, steel, yaw)
          b.block(px, posterY + s * (posterH / 2 + 0.012), pz, posterW - 0.04, 0.016, 0.012, 0xffefcc, glow, yaw)
        }
        b.wall(px, posterY, pz, posterW, posterH, yaw + (side < 0 ? Math.PI : 0), stationPoster(count++, posterW, posterH))
      }
    } else {
      for (let i = 0; i < bays; i++) {
        const u = (i + 0.5) * pitch - len / 2
        if (len < 12 || len / 2 - Math.abs(u) < 3.5 || u - last < minSpacing) continue
        if (![-0.6, 0, 0.6].every(offset => {
          const [a, c] = at(u + offset, side * 0.74)
          return walkY(a, 0, c, 0.31) === 0
        })) continue
        last = u
        const [fx, fz] = at(u, side * 0.136)
        const [px, pz] = at(u, side * 0.162)
        b.block(fx, posterY, fz, posterW + 0.12, posterH + 0.12, 0.022, 0x3b3631, steel, yaw)
        for (const s of [-1, 1]) {
          const [a, c] = at(u + s * (posterW / 2 + 0.036), side * 0.16)
          b.block(a, posterY, c, 0.048, posterH + 0.1, 0.034, steelGray, steel, yaw)
          b.block(px, posterY + s * (posterH / 2 + 0.036), pz, posterW + 0.01, 0.048, 0.034, steelGray, steel, yaw)
        }
        b.wall(px, posterY, pz, posterW, posterH, yaw + (side < 0 ? Math.PI : 0), stationPoster(count++, posterW, posterH))
      }
    }
  }
}

// The subgrade holes include the Cellar, LINKS and street stairs. Include
// the lower flights of split stairs and the walls just past each landing.
function streetOpenings() {
  const holes = subgrade.ground.flatMap((polygon) => polygon.slice(1).map((ring) =>
    new T.Box2().setFromPoints(ring.map(([x, z]) => new T.Vector2(x, z)))))
  for (const { from, to, w } of ramps) {
    if (from.y !== -6 || to.y >= 0) continue
    holes.push(new T.Box2().setFromPoints([
      new T.Vector2(from.x, from.z), new T.Vector2(to.x, to.z),
    ]).expandByScalar(w))
  }
  for (const hole of holes) hole.expandByScalar(6)
  return holes
}

export function wayfinding(scene: T.Scene) {
  const layers = new Map<number, T.Group>()
  const edgeLayers = new Map<number, T.Group>()
  const streetEdges = new T.Group()
  const openings = streetOpenings()
  scene.add(streetEdges)
  for (const y of [-12, -6, 0, 3, 6, 12]) {
    const g = new T.Group(),
      b = new Batch(g)
    scene.add(g)
    layers.set(y, g)
    for (const r of ramps) {
      const m = platforms.findIndex((p) => p.number === r.platform)
      if (m < 0 || bankOf.has(r) || escalatorOf.has(r)) continue
      // Underground portal headers carry both faces inside the smoke
      // enclosure; a generic hanging sign here would hide the lintel.
      if (y === -12 && r.from.y === -12) continue
      const atIsland = r.from.y === y && y === platforms[m].y
      const below = r.to.y === y && y === platforms[m].y
      if (!atIsland && !below && y !== r.from.y && y !== r.to.y) continue
      const bank = accessSigns.get(r)
      if (bank && !bank.first) continue
      const shift = bank?.shift ?? 0
      const mode = accessMode(r, y)
      if (below && platformExits.get(r)?.transfer) {
        westPlatformSigns(b, r, mode, shift)
        continue
      }
      const a = y === r.from.y ? r.from : r.to
      const d = a === r.from ? -1 : 1
      const angle = Math.atan2(r.dx * d, r.dz * d)
      const x = a.x + r.dx * d * 1.22 + shift * r.dz,
        z = a.z + r.dz * d * 1.22 - shift * r.dx
      const underM2 = y === 0 && r.to.y === 6 && r.from.x > -48 && r.from.x < -17
      const h = y === 3 || underM2 ? 2.43 : 2.86
      const w = y === 3 ? 2.52 : bank ? 4.62 : 3.7
      const faceH = y === 3 ? 0.382 : underM2 ? 0.5 : w * 0.18
      const onPlatform = atIsland || below
      let frontFace: T.Material
      let backFace: T.Material
      if (onPlatform) {
        const up = a === r.from
        const info = platformExits.get(r)
        const gateKey = info?.heading ?? '御堂筋口'
        const jp = info?.jp ?? '御堂筋出口'
        const en = info?.en ?? 'Midosuji Exit'
        const floor = info?.floor ?? '1F'
        const [destA, , destB] = onward[gateKey] ?? ['大阪駅', '', '']
        const destSub = destB ? `${destA}・${destB}` : destA
        const makeFace = (behind: boolean) => {
          const arrow = behind ? 'uturnLeft' : up ? 'up' : 'down'
          const subTag = behind ? `後方 Behind · ${destSub}` : destSub
          return jrSplitBoard(
            `plat-${mode}-${gateKey}-${behind ? 'back' : 'front'}`,
            w,
            faceH,
            [
              {
                tone: 'exit',
                weight: 1.45,
                arrow,
                floor,
                jp,
                en,
                sub: subTag,
                icons: mode === 'both' ? ['stairs', up ? 'escalatorUp' : 'escalatorDown']
                    : mode === 'esc' ? [up ? 'escalatorUp' : 'escalatorDown'] : ['stairs'],
              },
              {
                tone: 'transfer',
                weight: 0.9,
                arrow,
                jp: 'のりかえ',
                en: behind ? 'Behind' : 'Transfer',
                badges: ['O', 'G', 'A'],
              },
            ],
            `Platform exit sign ${gateKey}`,
          )
        }
        frontFace = makeFace(false)
        backFace = makeFace(true)
      } else {
        // Concourse side of a paid platform stairhead:
        // front faces approaching boarding passengers (charcoal track board),
        // back faces passengers alighting off the stairs (yellow exit banner).
        const goingUp = a === r.from
        frontFace = platformBoard(platforms[m].number, w, faceH, goingUp)
        const info = platformExits.get(r)
        const gateKey = y === -6 ? 'うめきた地下口' : (info?.heading ?? '中央口')
        const exitJp = y === -6 ? 'うめきた地下出口' : (info?.jp ?? '中央出口')
        const exitEn = y === -6 ? 'Umekita Underground Exit' : (info?.en ?? 'Central Exit')
        const floor = y === -6 ? 'B1' : (info?.floor ?? '1F')
        const turn = exitTurn.get(r) ?? 'up'
        backFace = jrSplitBoard(
          `concourse-stair-exit-${gateKey}-${y}-${turn}`,
          w,
          faceH,
          [
            {
              tone: 'exit',
              arrow: turn,
              floor,
              jp: exitJp,
              en: exitEn,
            },
          ],
          `Concourse exit ${gateKey}`,
        )
      }
      b.block(x, y + h, z, w + 0.08, faceH + 0.05, 0.12, JR.frame, steel, angle)
      for (const side of [-1, 1]) {
        b.wall(
          x + 0.066 * r.dx * d * side,
          y + h,
          z + 0.066 * r.dz * d * side,
          w,
          faceH,
          angle + (side < 0 ? Math.PI : 0),
          side > 0 ? frontFace : backFace,
        )
      }
      // The west light trays stop before the wells. Anchor the stems
      // directly to the underside of the 2F platform or footbridge.
      const deck = y === 0 && platformExits.get(r)?.transfer
      const beam = y + 4.606
      const ceiling = deck ? r.to.y - 0.16 : onPlatform ? beam - 0.071
        : y === 3 ? 5.68 : underM2 ? 2.814 : y === 12 ? 17.09 : y === -6 ? -1.715 : 3.994
      if (onPlatform) {
        // Span the stair opening to both trimmers where the centre
        // raceway has to stop at the upper deck.
        b.block(x, beam, z, w + 1.14, 0.142, 0.122, steelGray, steel, angle)
      }
      jrSuspension(b, {
        x, z, rot: angle, floor: y, top: y + h + (faceH + 0.05) / 2, ceiling,
        offsets: [-w * 0.38, w * 0.38],
      })
    }
    if (y === 0) {
      for (const a of fareWalls) {
        const w = a.x1 - a.x0,
          d = a.z1 - a.z0,
          x = (a.x0 + a.x1) / 2,
          z = (a.z0 + a.z1) / 2
        const yaw = w > d ? 0 : Math.PI / 2,
          len = Math.max(w, d)
        const mezz = a.x0 < -15 && a.x1 > -120
        const h = a.height ?? (mezz ? 2.77 : 3.98)
        if (a.finish === 'tenant') {
          // UMEST and the west paid hall share this core, but have their
          // own visible wall finishes on either side of it.
          b.block(x,h/2,z,len-0.108,h-0.018,0.126,0xd8d7d2,steel,yaw)
          continue
        }
        if(mezz && a.height===undefined)transoms(b,x,z,len,w>d,h)
        if (a.finish === 'concourse') {
          concourseLining(b, x, z, yaw, len, h)
          continue
        }
        b.block(x, h / 2, z, len, h, 0.26, 0xd8d7d2, steel, yaw)
        for (const y of [0.17, 1.08, h - 0.19])
          b.block(x, y, z, len - 0.012, 0.113, 0.29, 0x58636c, steel, yaw)
        for (let i = 1; i < len; i += 2)
          b.block(
            x + (w > d ? i - len / 2 : 0),
            h / 2,
            z + (d > w ? i - len / 2 : 0),
            0.026,
            h - 0.018,
            0.287,
            0x81919a,
            steel,
            yaw,
          )
      }
      umedaHangingSign(b, {
        x: 298,
        y: 3.09,
        z: -31,
        w: 4.8,
        h: 0.88,
        rot: 0,
        theme: 'hankyu',
        front: { jp: '阪急 大阪梅田駅', en: 'Hankyu Osaka-Umeda Sta.', arrow: 'up', badges: ['HK'] },
        back: { jp: 'JR 大阪駅・御堂筋口', en: 'JR Osaka Station', arrow: 'up', badges: ['JR'], theme: 'jrDark' },
        drop: 1.8,
        name: 'Hankyu north approach',
      })
    }
    if (y === -6) {
      const screen = galleryScreen()
      b.block(-119, -3.29, -144.86, 22.6, 3.87, 0.24, dark, steel)
      b.wall(-119, -3.29, -144.72, 22.4, 3.72, 0, screen)
      for (let i = 0; i < 22; i++) {
        const x = -141 + i * 4
        for (const z of [-135, -128]) {
          b.block(x, -1.78, z, 0.12, 0.09, 5.1, 0x45899c, steel)
          b.block(x, -1.85, z, 0.057, 0.04, 5, 0xbffff9, glow)
        }
      }
      umedaHangingSign(b, {
        x: 183,
        y: -2.59,
        z: 99,
        w: 5.2,
        h: 0.88,
        rot: -Math.PI / 2,
        theme: 'whity',
        front: { jp: '東梅田駅・ホワイティうめだ', en: 'Higashi-Umeda Sta. / Whity Umeda', arrow: 'up', badges: ['T20'] },
        back: {
          jp: 'JR 大阪駅・阪神電車',
          en: 'JR Osaka Station / Hanshin Railway',
          arrow: 'up',
          badges: ['JR', 'HS'],
          theme: 'umedaTransit',
        },
        ceilingY: -1.7,
        name: 'Whity west approach',
      })
      umedaHangingSign(b, {
        x: -101,
        y: -2.59,
        z: 231,
        w: 5.2,
        h: 0.88,
        rot: Math.PI,
        theme: 'metro',
        front: { jp: '西梅田駅・ドージマ地下センター', en: 'Nishi-Umeda Sta. / Dojima', arrow: 'up', badges: ['Y11'] },
        back: {
          jp: 'JR 大阪駅・桜橋口',
          en: 'JR Osaka Station / Sakurabashi Gate',
          arrow: 'up',
          badges: ['JR'],
          theme: 'umedaTransit',
        },
        ceilingY: -1.7,
        name: 'Nishi-Umeda approach',
      })
      umedaHangingSign(b, {
        x: 45,
        y: -2.59,
        z: 141,
        w: 5.2,
        h: 0.88,
        rot: -Math.PI / 2,
        theme: 'hanshinDept',
        front: { jp: '阪神梅田本店・阪神電車', en: 'Hanshin Dept. Store / Hanshin Railway', arrow: 'up', badges: ['HS'] },
        back: {
          jp: 'JR 大阪駅・ディアモール大阪',
          en: 'JR Osaka Station / DIAMOR Osaka',
          arrow: 'up',
          badges: ['JR'],
          theme: 'umedaTransit',
        },
        ceilingY: -1.7,
        name: 'Hanshin B1 passage',
      })
    }
    if (y === 12) {
      b.block(11, 12.59, -59, 10, 1.18, 0.22, 0x636a69, steel)
      b.block(11, 13.23, -59, 10, 0.11, 0.29, 0xbdc8cb, steel)
    }
    if (y === 6) {
      umedaHangingSign(b, {
        x: 46.5,
        y: 9.45,
        z: -84.1,
        w: 3.3,
        h: 0.78,
        rot: -Math.PI / 2,
        theme: 'osc',
        front: { jp: 'カリヨン広場・ヨドバシ梅田・阪急', en: 'Carillon Plaza / Yodobashi / Hankyu', arrow: 'up', badges: ['HK'] },
        back: { jp: 'アトリウム広場・JR大阪駅', en: 'Atrium Plaza / JR Osaka Sta.', arrow: 'up', badges: ['JR'] },
        ceilingY: 11.18,
        name: 'OSC 2F east walkway west',
      })
      umedaHangingSign(b, {
        x: 84,
        y: 9.45,
        z: -84.1,
        w: 3.3,
        h: 0.78,
        rot: -Math.PI / 2,
        theme: 'osc',
        front: { jp: '阪急 大阪梅田駅・カリヨン広場', en: 'Hankyu Railway / Carillon Plaza', arrow: 'up', badges: ['HK'] },
        back: { jp: 'アトリウム広場・JR大阪駅', en: 'Atrium Plaza / JR Osaka Sta.', arrow: 'up', badges: ['JR'] },
        ceilingY: 11.18,
        name: 'OSC 2F east deck',
      })
      umedaHangingSign(b, {
        x: -95,
        y: 9.4,
        z: -82,
        w: 5.0,
        h: 0.88,
        rot: Math.PI / 2,
        theme: 'inogate',
        front: { jp: 'イノゲート大阪・バルチカ03', en: 'INOGATE OSAKA / BARCHICA 03', arrow: 'up' },
        back: { jp: 'アトリウム広場・LUCUA', en: 'Atrium Plaza / LUCUA', arrow: 'up', theme: 'osc' },
        drop: 1.8,
        name: 'OSC 2F west deck',
      })
      umedaHangingSign(b, {
        x: 143.2,
        y: 9.4,
        z: -101,
        w: 5.0,
        h: 0.88,
        rot: 0,
        theme: 'links',
        front: { jp: 'ヨドバシ梅田・LINKS UMEDA', en: 'Yodobashi Umeda / LINKS UMEDA', arrow: 'up' },
        back: { jp: 'JR 大阪駅・アトリウム広場', en: 'JR Osaka Station / Atrium Plaza', arrow: 'up', badges: ['JR'], theme: 'jrDark' },
        drop: 1.8,
        name: 'LINKS 2F deck',
      })
      umedaHangingSign(b, {
        x: 0,
        y: 9.4,
        z: 79,
        w: 5.0,
        h: 0.88,
        rot: Math.PI,
        theme: 'daimaru',
        front: { jp: '大丸梅田店・サウスゲートビル', en: 'Daimaru Umeda / South Gate Bldg.', arrow: 'up' },
        back: { jp: 'JR 大阪駅・時空の広場', en: 'JR Osaka Station / Toki-no-Hiroba', arrow: 'up', badges: ['JR'], theme: 'osc' },
        drop: 1.8,
        name: 'South Gate 2F deck',
      })
    }
    if (y === 6 || y === -6 || y === 12 || y === 3) {
      const edges = new T.Group()
      scene.add(edges)
      edgeLayers.set(y, edges)
      const cells = new Map<string, { panels: Batch; park: Batch }>()
      if (y === -6) {
        const roofs = soffits.map((poly) => {
          const rings = poly.map((r) => r.slice(0, -1).map(([x, z]) => new T.Vector2(x, -z)))
          const roof = new T.Shape(rings[0])
          roof.holes = rings.slice(1).map((r) => new T.Path(r))
          return roof
        })
        const ceiling = new T.ShapeGeometry(roofs)
        ceiling.clearGroups()
        const m = new T.Mesh(ceiling, satinCeilingBacksideMat('B1 Shared Acoustic Soffit', 0xdcd9d0, 1.2, 1.0, 0.64, 0.12))
        m.rotation.x = -Math.PI / 2
        m.position.y = y + 4.3
        g.add(m)
      }
      for (const { x, z, X, Z, y: floor, h } of exposed) {
        if (floor !== y) continue
        const dx = X - x,
          dz = Z - z,
          len = Math.hypot(dx, dz),
          angle = Math.atan2(dx, dz)
        const n = Math.ceil(len / 2.65),
          pitch = len / n
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n,
            a = x + dx * t,
            c = z + dz * t
          const u = Math.floor(a / 80) * 80, v = Math.floor(c / 80) * 80
          const key = u + '/' + v
          let cell = cells.get(key)
          if (!cell) {
            const bounds = new T.Box2(new T.Vector2(u, v), new T.Vector2(u + 80, v + 80))
            const parent = y === -6 && openings.some((hole) => hole.intersectsBox(bounds)) ? streetEdges : edges
            cell = { panels: new Batch(parent), park: new Batch(parent) }
            cells.set(key, cell)
          }
          const { panels, park } = cell
          if (y === 6 && a > 139 && a < 198.1 && c > 48 && c < 134) {
            forecourtRail(park, a, c, angle, pitch)
            continue
          }
          if (y === 6 && onHerbisTerrace(a, c)) continue
          if (y === 6 && onCarillonBow(a, c)) continue
          if (y === 6 && linksRail(panels, a, c, angle, pitch)) continue
          if (y === 6 && onHirameki(a, c)) {
            hiramekiRail(park, a, c, angle, pitch)
            continue
          }
          panels.block(a, y + h / 2 + 0.003, c, 0.105, h - 0.006, pitch, y > 0 ? 0x677a83 : 0xd5ccbf, steel, angle)
          panels.block(a, y + h - 0.13, c, 0.14, 0.076, pitch * 0.996, warm, glow, angle)
          panels.block(a, y + 0.113, c, 0.176, 0.222, pitch * 0.996, dark, steel, angle)
          panels.block(a, y + h / 2, c, 0.148, h - 0.016, 0.041, steelGray, steel, angle)
        }
      }
      for (const { panels, park } of cells.values()) {
        panels.finish()
        park.finish(82)
      }
    }
    b.finish()
  }
  // The platform and gate builders have installed their static print faces
  // by this point. Keep each atlas under its own original visibility parent.
  const prints = packSignQuads(scene, new Set([
    'jr-split-board', 'jr-platform-entry', 'jr-pillar-directions', 'jr-pillar-strip',
    'jr-gate-header', 'jr-ticket-header', 'umeda-wayfinding', 'fare-vitrine',
  ]))
  return (p: Pos) => {
    prints(p)
    // Signs over landings are readable from the adjacent floor.
    for (const [y, g] of layers) g.visible = Math.abs(y - p.y) < 6.1 || (y === 0 && seesWestHall(p))
    const street = p.y >= -1 && p.y < 3
    for (const [y, g] of edgeLayers) g.visible = Math.abs(y - p.y) < 5.2 && !(street && y === -6)
    streetEdges.visible = street || edgeLayers.get(-6)!.visible
  }
}
