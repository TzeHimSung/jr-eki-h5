import * as T from 'three'
import { Batch, canvas, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { signMaterial, umedaHangingSign } from '../signage/index.ts'
import { EAST_PASSAGE_BOUNDS, INTERIOR_FLOOR_Y, eastPassagePanels } from './centralServiceLayout.ts'
import { midoCorner, midoNorthRecess } from './jrGateLayout.ts'
import { courtDiningArt } from './courtDiningArt.ts'
import { eastDiningArt } from './eastDiningArt.ts'
import { jrNorthShopsArt } from './jrNorthShopsArt.ts'
import { courtPharmacyArt } from './courtPharmacyArt.ts'
import { southCourtArt } from './southCourtArt.ts'
import { laPaletteArt } from './laPaletteArt.ts'
import { entreeArt } from './entreeArt.ts'

const pi = Math.PI
const charcoal = 0x2a2c31

function eastPassageFloorMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#dbd7ce'
    c.fillRect(0, 0, 512, 512)
    // Dark architectural runner border accents on edges
    c.fillStyle = '#33363c'
    c.fillRect(22, 0, 18, 512)
    c.fillRect(472, 0, 18, 512)
    c.strokeStyle = '#b4b0a7'
    c.lineWidth = 2.5
    for (let y = 0; y <= 512; y += 128) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(512, y)
      c.stroke()
    }
    for (let x = 64; x < 512; x += 128) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 512)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.08 })
}

function drawFloorPlane(
  group: T.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mat: T.Material,
  name: string,
) {
  const mesh = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat)
  mesh.name = name
  mesh.rotation.x = -pi / 2
  mesh.position.set((x0 + x1) / 2, INTERIOR_FLOOR_Y, (z0 + z1) / 2)
  mesh.receiveShadow = true
  group.add(mesh)
}

function buildEastPassage(parent: T.Object3D) {
  const g = new T.Group()
  g.name = 'JR Central East 7m Passage 1F'
  parent.add(g)
  const b = new Batch(g)

  // 1. Clean walkable architectural floor runner + central tactile guide strip (x=49.5)
  drawFloorPlane(
    g,
    EAST_PASSAGE_BOUNDS.x0 + 0.04,
    EAST_PASSAGE_BOUNDS.x1 - 0.16,
    EAST_PASSAGE_BOUNDS.z0 + 0.4,
    EAST_PASSAGE_BOUNDS.z1 - 0.4,
    eastPassageFloorMaterial(1, 22),
    'East Passage Stone Floor',
  )
  // The locker entrance and ATM vestibule project beyond the old
  // display wall. Run the tactile course on the clear side of both.
  for (const [x,z,w,d] of [[49.5,-50.25,0.34,15.5],[48.7,-42.33,1.94,0.34],
    [47.9,-29,0.34,26.32],[48.7,-15.67,1.94,0.34],[49.5,14.25,0.34,59.5]]) {
    b.block(x,0.036,z,w,0.016,d,0xe1a629)
    for (const u of [-0.103,0,0.103])
      b.block(x+(w<d?u:0),0.047,z+(w<d?0:u),w<d?0.028:w,0.008,w<d?d:0.028,0xfeda56)
  }

  // The fare boundary returns east behind the restaurants. Stop the
  // skirting and sconces here rather than running across their doors.
  const end = midoNorthRecess.z1
  b.block(52.78,0.16,(midoCorner.z0+end)/2,0.12,0.32,midoCorner.z0-end,0x383a40,steel)
  for (let z = -42; z < midoCorner.z0; z += 12) {
    b.block(52.78, 2.24, z, 0.1, 0.64, 0.18, 0x6b402c, steel)
    b.block(52.72, 2.24, z, 0.04, 0.46, 0.12, 0xffecc6, glow)
  }
  for (const panel of eastPassagePanels) {
    b.block(52.68, 1.18, panel.z, 0.24, 2.34, 2.52, charcoal, steel)
    b.block(52.68, 0.12, panel.z, 0.3, 0.24, 2.58, 0x202226, steel)
    b.wall(
      52.53,
      1.32,
      panel.z,
      2.32,
      1.68,
      -pi / 2,
      signMaterial(
        `ep-dir-${panel.id}`,
        2.32,
        1.68,
        (c, w, h) => {
          c.fillStyle = '#24272d'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#e5b822'
          c.fillRect(0, 0, w, h * 0.22)
          label(c, panel.jp, w * 0.5, h * 0.11, h * 0.11, '#181a1e', 800, 'center', w * 0.92)
          label(c, panel.en, w * 0.5, h * 0.3, h * 0.072, '#e2e6ee', 600, 'center', w * 0.92)
          // Schematic 1F East Passage orientation diagram (generous box widths & explicit maxWidth padding)
          c.fillStyle = '#323740'
          c.fillRect(w * 0.06, h * 0.38, w * 0.88, h * 0.48)
          c.fillStyle = '#4e94d4'
          c.fillRect(w * 0.09, h * 0.46, w * 0.21, h * 0.32)
          label(c, '中央口', w * 0.195, h * 0.62, h * 0.072, '#ffffff', 760, 'center', w * 0.18)
          c.fillStyle = '#2d7a4e'
          c.fillRect(w * 0.34, h * 0.46, w * 0.32, h * 0.14)
          label(c, 'みどりの窓口', w * 0.5, h * 0.53, h * 0.052, '#ffffff', 720, 'center', w * 0.28)
          c.fillStyle = '#9e4c36'
          c.fillRect(w * 0.34, h * 0.64, w * 0.32, h * 0.14)
          label(c, 'セントラルコート', w * 0.5, h * 0.71, h * 0.048, '#ffffff', 720, 'center', w * 0.28)
          c.fillStyle = '#d4a62a'
          c.fillRect(w * 0.7, h * 0.46, w * 0.21, h * 0.32)
          label(c, '御堂筋', w * 0.805, h * 0.62, h * 0.072, '#181a1e', 760, 'center', w * 0.18)
          label(c, '↑ LUCUA / North     ·     ↓ Daimaru / South', w * 0.5, h * 0.93, h * 0.06, '#cfd5de', 600, 'center', w * 0.9)
        },
        { pxPerMeter: 240, lit: true, name: `East Passage directory ${panel.id}`, theme: 'jrDark', role: 'directory' },
      ),
    )
  }

  // 3. 4 Overhead Bilingual Directional Hanging Signs along x=49.5 (strictly FrontSide pairs, ceilingY=4.18)
  const eastSigns: readonly {
    z: number
    northJp: string
    northEn: string
    southJp: string
    southEn: string
  }[] = [
    {
      z: -46.0,
      northJp: '中央北口・ルクア・アトリウム広場',
      northEn: 'Central North Gate · LUCUA · Atrium',
      southJp: '中央きっぷうりば・アントレマルシェ・南口',
      southEn: 'Ticket Office · Entree Marche · South Gate',
    },
    {
      z: -8.0,
      northJp: 'Crosta大阪・お手洗い・ルクア',
      northEn: 'Crosta Baggage · Restrooms · LUCUA',
      southJp: 'セントラルコート・大丸梅田店・御堂筋方面',
      southEn: 'Central Court · Daimaru · Midosuji',
    },
    {
      z: 14.0,
      northJp: '中央きっぷうりば・観光案内所・ルクア',
      northEn: 'JR Ticket Office · Info Center · LUCUA',
      southJp: '中央南口・大丸梅田店・阪神電車',
      southEn: 'Central South Gate · Daimaru · Hanshin',
    },
    {
      z: 38.0,
      northJp: 'セントラルコート・中央口・ルクア',
      northEn: 'Central Court · Central Gate · LUCUA',
      southJp: '南口・大丸梅田店・地下街・御堂筋線',
      southEn: 'South Gate · Daimaru · Subway Midosuji',
    },
  ]

  for (const s of eastSigns) {
    umedaHangingSign(b, {
      x: 49.5,
      y: 3.16,
      z: s.z,
      w: 4.4,
      h: 0.6,
      rot: 0,
      ceilingY: 4.18,
      theme: 'jrDark',
      front: { jp: s.northJp, en: s.northEn, arrow: 'up', floor: '1F' },
      back: { jp: s.southJp, en: s.southEn, arrow: 'up', floor: '1F' },
      name: `East Passage hanging z=${s.z}`,
    })
  }

  b.finish(96)
  return g
}

export function centralCourtArcades(scene: T.Scene) {
  const east = buildEastPassage(scene)
  const cafes = courtDiningArt(scene)
  const restaurants = eastDiningArt(scene)
  const north = jrNorthShopsArt(scene)
  const pharmacy = courtPharmacyArt(scene)
  const south = southCourtArt(scene)
  const palette = laPaletteArt(scene)
  const entree = entreeArt(scene)
  return (p: Pos, time = 0) => {
    east.visible = p.y >= -4.5 && p.y <= 11.5 && p.x > -20 && p.x < 125 && Math.abs(p.z + 7) < 115
    cafes(p,time)
    restaurants(p,time)
    north(p,time)
    pharmacy(p,time)
    south(p)
    palette(p,time)
    entree(p,time)
  }
}
