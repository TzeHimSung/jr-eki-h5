import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import {
  TORCH_KOI_POND,
  TORCH_LAWNS,
  torchParkBenches,
} from './torchNihombashiLayout.ts'

class TorchAtlas {
  private pos: number[] = []
  private norm: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  private W: number
  private H: number

  constructor(width: number, height: number) {
    this.W = width
    this.H = height
  }

  addWall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rot: number,
    px: number,
    py: number,
    pw: number,
    ph: number,
  ) {
    const base = this.pos.length / 3
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    const hw = w * 0.5
    const hh = h * 0.5
    const u0 = (px + 0.5) / this.W
    const u1 = (px + pw - 0.5) / this.W
    const v1 = 1 - (py + 0.5) / this.H
    const v0 = 1 - (py + ph - 0.5) / this.H
    const pts: readonly [number, number, number, number][] = [
      [-hw, -hh, u0, v0],
      [hw, -hh, u1, v0],
      [hw, hh, u1, v1],
      [-hw, hh, u0, v1],
    ]
    for (const [lx, ly, u, v] of pts) {
      this.pos.push(x + lx * c, y + ly, z - lx * s)
      this.norm.push(s, 0, c)
      this.uv.push(u, v)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  build(map: T.CanvasTexture, name: string) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    return mesh
  }
}

function buildTorchTexture() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = '#181f28'
    c.fillRect(0, 0, 2048, 1024)

    // 1. [0, 0, 1024, 512] Torch Tower 2026-12 Official Construction Notice Board (385 m / 62F / 2028)
    {
      c.fillStyle = '#faf8f2'
      c.fillRect(0, 0, 1024, 512)
      c.fillStyle = '#12365c'
      c.fillRect(0, 0, 1024, 108)
      label(c, '建築計画のお知らせ  ·  TOKYO TORCH  Torch Tower', 512, 54, 40, '#ffffff', 900, 'center', 940)
      const lines = [
        '計画名称：東京駅前常盤橋プロジェクト B棟（Torch Tower）',
        '規模・高さ：地上 62 階・地下 4 階  ／  最高高さ 約 385.0 m（日本一）',
        '主要用途：オフィス・商業・ホテル（Dorchester Collection）・展望施設',
        '2026年12月現況：地上約 50 階（約 277 m）鉄骨建方・外装カーテンウォール施工中',
        '事業主：三菱地所株式会社  ／  設計：三菱地所設計  ／  竣工予定：2028年5月',
      ]
      lines.forEach((ln, i) => {
        label(c, ln, 48, 166 + i * 62, 25, '#182430', 700, 'left', 930)
      })
      c.fillStyle = '#c83e2b'
      c.fillRect(0, 466, 1024, 46)
      label(c, 'JAPAN’S FUTURE TALLEST SKYSCRAPER · 385m / 62F · UNDER CONSTRUCTION 2026', 512, 490, 22, '#ffffff', 800, 'center')
    }

    // 2. [1024, 0, 1024, 240] TOKYO TORCH Park & Tokiwabashi Tower Emblem Sign
    {
      const x = 1024
      c.fillStyle = '#141e28'
      c.fillRect(x, 0, 1024, 240)
      c.fillStyle = '#e88b32'
      c.fillRect(x, 0, 1024, 14)
      c.fillRect(x, 226, 1024, 14)
      label(c, 'TOKYO TORCH  ·  常盤橋タワー', x + 512, 92, 60, '#ffffff', 900, 'center', 940)
      label(c, 'TOKIWABASHI TOWER  ·  TOKYO TORCH PARK & KOI POND', x + 512, 168, 28, '#ffd498', 700, 'center', 940)
    }

    // 3. [1024, 260, 1024, 240] Nihombashi Exit & Sapia Tower Header
    {
      const x = 1024
      const y = 260
      c.fillStyle = '#1a2430'
      c.fillRect(x, y, 1024, 240)
      c.fillStyle = '#009944'
      c.fillRect(x, y, 1024, 14)
      label(c, '東京駅 日本橋口  ·  サピアタワー', x + 512, y + 96, 58, '#ffffff', 900, 'center', 940)
      label(c, 'NIHOMBASHI EXIT  ·  SAPIA TOWER  ·  SHINKANSEN NORTH GATEWAY', x + 512, y + 174, 26, '#c2e8d4', 700, 'center', 940)
    }

    // 4. [0, 540, 1024, 240] Tekko Building Header
    {
      const y = 540
      c.fillStyle = '#20262e'
      c.fillRect(0, y, 1024, 240)
      c.fillStyle = '#b89452'
      c.fillRect(0, y, 1024, 14)
      label(c, '鉄鋼ビルディング  ·  TEKKO BUILDING', 512, y + 96, 56, '#ffffff', 900, 'center', 940)
      label(c, 'AIRPORT LIMOUSINE BUS  ·  YAESU NORTH SHOPPING & DINING', 512, y + 174, 26, '#ebd2a0', 700, 'center', 940)
    }
  })
}

export function torchNihombashiArt(scene: T.Object3D): (pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Nihombashi Exit & TOKYO TORCH Park'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new TorchAtlas(2048, 1024)

  // 1. Iconic TOKYO TORCH Park Illuminated Koi Pond Water Basin (strictly inside TORCH_KOI_POND!)
  const kp = TORCH_KOI_POND
  const kpx = (kp.x0 + kp.x1) * 0.5
  const kpz = (kp.z0 + kp.z1) * 0.5
  const kpw = kp.x1 - kp.x0
  const kpd = kp.z1 - kp.z0
  b.block(kpx, 0.16, kpz, kpw - 0.06, 0.32, kpd - 0.06, 0x54504a, solid)
  b.block(kpx, 0.30, kpz, kpw - 0.8, 0.06, kpd - 0.8, 0x1c3a4c, glass) // calm evening koi pond water
  // Warm perimeter underwater LED halo + bright Nishikigoi koi orange/white accent dots!
  b.block(kpx, 0.34, kp.z0 + 0.16, kpw - 0.4, 0.03, 0.08, 0xffe4a8, glow)
  b.block(kpx, 0.34, kp.z1 - 0.16, kpw - 0.4, 0.03, 0.08, 0xffe4a8, glow)
  b.block(kp.x0 + 0.16, 0.34, kpz, 0.08, 0.03, kpd - 0.4, 0xffe4a8, glow)
  b.block(kp.x1 - 0.16, 0.34, kpz, 0.08, 0.03, kpd - 0.4, 0xffe4a8, glow)
  for (const [kx, kz, col] of [
    [217, -295, 0xff6b2b],
    [223, -301, 0xfff0d4],
    [225, -293, 0xff4c24],
    [216, -303, 0xffa838],
  ] as const) {
    b.dot(kx, 0.34, kz, 0.55, 0.08, 0.24, col, glow)
  }

  // 2. Twin Manicured TOKYO TORCH Park Lawns & Japanese Zelkova Trees (strictly inside TORCH_LAWNS!)
  for (const lawn of TORCH_LAWNS) {
    const lx = (lawn.x0 + lawn.x1) * 0.5
    const lz = (lawn.z0 + lawn.z1) * 0.5
    const lw = lawn.x1 - lawn.x0
    const ld = lawn.z1 - lawn.z0
    b.block(lx, 0.2, lz, lw - 0.06, 0.4, ld - 0.06, 0xc8c2b6, solid)
    b.block(lx, 0.42, lz, lw - 0.64, 0.08, ld - 0.64, 0x3b6234, solid)
    for (const dz of [-3.6, 3.6]) {
      b.pipe(lx, 0.42, lz + dz, lx, 3.9, lz + dz, 0.24, 0x4b3b2d, solid)
      b.dot(lx, 5.2, lz + dz, 3.2, 3.0, 3.2, 0x527a3e, solid, true)
      b.dot(lx, 0.5, lz + dz + 0.6, 0.22, 0.08, 0.22, 0xffe4a8, glow)
    }
  }

  // 3. Torch Tower 2026-12 Authentic North Site Hoarding & Official 385m Notice Board (at z = -354.5, facing +Z South!)
  b.block(221, 2.5, -354.5, 52, 5.0, 0.32, 0xe8eaee, solid)
  b.block(221, 4.88, -354.32, 51, 0.14, 0.08, 0xffe6b0, glow)
  b.block(221, 2.4, -354.22, 6.4, 3.2, 0.16, 0x12365c, steel)
  atlas.addWall(221, 2.4, -354.12, 6.1, 3.04, 0, 0, 0, 1024, 512)

  // 4. Tokiwabashi Tower, Sapia Tower & Tekko Building Entrance Portals (strictly outside East walkable edge!)
  // Tokiwabashi Tower 1F Entrance Portal (x = 246.4, z = -304, facing -X West into TOKYO TORCH Park!)
  b.block(246.5, 2.6, -304, 0.32, 5.2, 16, 0x222a34, steel)
  b.block(246.32, 1.5, -304, 0.08, 3.0, 9.6, 0x8cb8c8, glass)
  atlas.addWall(246.28, 4.05, -304, 8.8, 1.9, -Math.PI * 0.5, 1024, 0, 1024, 240)

  // Sapia Tower & Nihombashi Exit Portal (x = 234.4, z = -218, facing -X West!)
  b.block(234.5, 2.6, -218, 0.32, 5.2, 14, 0x222c38, steel)
  b.block(234.32, 1.5, -218, 0.08, 3.0, 8.4, 0x8cb8c8, glass)
  atlas.addWall(234.28, 4.05, -218, 8.4, 1.85, -Math.PI * 0.5, 1024, 260, 1024, 240)

  // Tekko Building 1F Portal (x = 234.4, z = -162, facing -X West!)
  b.block(234.5, 2.6, -162, 0.32, 5.2, 14, 0x282d34, steel)
  b.block(234.32, 1.5, -162, 0.08, 3.0, 8.4, 0x8cb8c8, glass)
  atlas.addWall(234.28, 4.05, -162, 8.4, 1.85, -Math.PI * 0.5, 0, 540, 1024, 240)

  // 5. Sleek Modern Torch Park & Nihombashi Promenade Street Lamps (strictly outside West walkable rim!)
  for (let lz = -346; lz <= -142; lz += 24) {
    const lx = lz < -242 ? 195.4 : 193.4
    b.pipe(lx, 0, lz, lx, 6.2, lz, 0.14, 0x3b424c, steel)
    b.block(lx + 0.35, 6.32, lz, 0.9, 0.14, 0.32, 0xffebc4, glow)
  }

  // 6. Interactive Timber Viewing Benches (strictly inside torchNorthFixtures!)
  for (const bench of torchParkBenches) {
    b.block(bench.x, 0.42, bench.z, 3.5, 0.08, 0.62, 0xa87a4e, solid, bench.yaw)
    b.block(bench.x, 0.2, bench.z, 2.9, 0.36, 0.44, 0x3b4048, steel, bench.yaw)
    b.block(bench.x, 0.36, bench.z, 3.2, 0.03, 0.5, warm, glow, bench.yaw)
  }

  b.finish()

  const tex = buildTorchTexture()
  root.add(atlas.build(tex, 'Tokyo Nihombashi & TOKYO TORCH Atlas'))

  return (pos: Pos) => {
    // Visible from 1F up to 6F; cull when underground
    root.visible = pos.y > -4.2
  }
}
