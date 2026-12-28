import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  earthDistanceBounds,
  INTRO_DURATION_MS,
  INTRO_END_FOV_Y_DEG,
  INTRO_SPIN_DEG,
  INTRO_START_FOV_Y_DEG,
  sampleEarthIntro,
  TARGET_LAT_DEG,
  TARGET_LON_DEG,
} from '../../src/menu/earthCamera.ts'
import { camera, frame } from '../../src/menu/mapCamera.ts'

const DEG = Math.PI / 180
const ATLAS_LON_PER_RAD = (11100 / 9000) / DEG
const ATLAS_LAT_PER_RAD = 1 / DEG
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function targetBasis() {
  const lon0 = TARGET_LON_DEG * DEG
  const lat0 = TARGET_LAT_DEG * DEG
  const C = [Math.cos(lat0) * Math.sin(lon0), Math.sin(lat0), Math.cos(lat0) * Math.cos(lon0)]
  const E = [Math.cos(lon0), 0, -Math.sin(lon0)]
  const U = [-Math.sin(lat0) * Math.sin(lon0), Math.cos(lat0), -Math.sin(lat0) * Math.cos(lon0)]
  return { C, E, U }
}

test('Offline Earth data map exists as a crisp 2048x1024 RGB PNG with land, shelf and depth channels', async () => {
  const path = fileURLToPath(new URL('../../public/shared/maps/earth.png', import.meta.url))
  assert.ok(existsSync(path), 'public/shared/maps/earth.png must exist offline')
  const meta = await sharp(path).metadata()
  assert.equal(meta.width, 2048)
  assert.equal(meta.height, 1024)
  assert.equal(meta.channels, 3)
  const stats = await sharp(path).stats()
  for (let ch = 0; ch < 3; ch++) {
    assert.ok(stats.channels[ch].max > 200, `Channel ${ch} should contain active signal`)
    assert.ok(stats.channels[ch].mean > 10, `Channel ${ch} should not be empty`)
  }
})

test('Earth startup trajectory locks alignment, telephoto zoom and palette BEFORE any cross-fade or backdrop reveal begins', () => {
  assert.ok(INTRO_DURATION_MS >= 2400 && INTRO_DURATION_MS <= 3200, 'Intro stays brisk and silky')
  assert.ok(INTRO_SPIN_DEG >= 260, 'Earth performs a fast dramatic spin before locking onto Japan')
  assert.ok(INTRO_END_FOV_Y_DEG < INTRO_START_FOV_Y_DEG, 'Optical telephoto zoom narrows FOV on approach')

  const viewports = [
    { width: 1920, height: 1080 },
    { width: 3840, height: 2160 },
    { width: 4087, height: 2029 },
    { width: 3440, height: 1440 },
    { width: 320, height: 720 },
    { width: 667, height: 320 },
  ]

  for (const size of viewports) {
    const start = sampleEarthIntro(0, size)
    const mid = sampleEarthIntro(0.5, size)
    const preHandoff = sampleEarthIntro(0.845, size)
    const end = sampleEarthIntro(1, size)
    const { startDistance, endDistance, endTanHalfFov } = earthDistanceBounds(size)

    // Start: complete Earth floating in deep starry space, backdrop and HUD hidden.
    assert.ok(start.globeSpan > 0.48 && start.globeSpan < 0.65, `Full globe span at ${size.width}x${size.height}`)
    assert.ok(Math.abs(start.distance - startDistance) < 1e-6)
    assert.equal(start.refDistance, endDistance)
    assert.equal(start.introOpacity, 1)
    assert.equal(start.backdropOpacity, 0)
    assert.equal(start.hudOpacity, 0)
    assert.equal(start.atlasMatch, 0)
    assert.equal(start.nonJapanFade, 1)
    assert.ok(start.tiltRad > 10 * DEG)

    // Fast west-to-east spin decelerating smoothly onto Japan, with strictly monotonic distance & span.
    const earlySpeed = sampleEarthIntro(0, size).camLonRad - sampleEarthIntro(0.15, size).camLonRad
    const lateSpeed = sampleEarthIntro(0.60, size).camLonRad - sampleEarthIntro(0.75, size).camLonRad
    assert.ok(earlySpeed > lateSpeed * 4, 'Earth spins fast initially then decelerates smoothly onto Japan')
    assert.ok(start.camLonRad > mid.camLonRad && mid.camLonRad >= end.camLonRad)

    let prevDist = Infinity
    let prevSpan = Infinity
    for (let i = 0; i <= 100; i++) {
      const p = sampleEarthIntro(i / 100, size)
      assert.ok(p.distance <= prevDist + 1e-9, `Monotonic distance at u=${i / 100}`)
      assert.ok(p.spanRatio <= prevSpan + 1e-9, `Monotonic spanRatio at u=${i / 100}`)
      prevDist = p.distance
      prevSpan = p.spanRatio
    }

    // Critical anti-ghosting invariant: BEFORE introOpacity drops or backdrop appears (u = 0.845),
    // spin, tilt, telephoto zoom, cloud clearing, neighbouring-continent fade, and atlas palette
    // convergence must ALL be 100% locked.
    assert.equal(preHandoff.introOpacity, 1, 'Globe stays fully opaque until 100% aligned')
    assert.equal(preHandoff.backdropOpacity, 0, 'Station backdrop never bleeds through the globe')
    assert.equal(preHandoff.hudOpacity, 0, 'HUD stays hidden until lock-on')
    assert.ok(Math.abs(preHandoff.camLonRad - TARGET_LON_DEG * DEG) < 1e-9, 'Spin locked before cross-fade')
    assert.ok(Math.abs(preHandoff.camLatRad - TARGET_LAT_DEG * DEG) < 1e-9, 'Lat locked before cross-fade')
    assert.equal(preHandoff.tiltRad, 0, 'Axial tilt levelled before cross-fade')
    assert.ok(Math.abs(preHandoff.tanHalfFov - endTanHalfFov) < 1e-9, 'Telephoto FOV locked before cross-fade')
    assert.ok(Math.abs(preHandoff.spanRatio - 1) < 1e-6, 'Angular span ratio locked to 1.0 before cross-fade')
    assert.equal(preHandoff.cloudOpacity, 0, 'Clouds completely cleared before cross-fade')
    assert.equal(preHandoff.nonJapanFade, 0, 'Neighbouring continents recessed before cross-fade')
    assert.equal(preHandoff.atlasMatch, 1, 'Atlas colors converged before cross-fade')

    // End: transparent handoff complete, backdrop and HUD fully revealed.
    assert.ok(Math.abs(end.distance - endDistance) < 1e-6)
    assert.equal(end.introOpacity, 0)
    assert.equal(end.backdropOpacity, 1)
    assert.equal(end.hudOpacity, 1)
  }
})

test('Static perspective-tangent chart guarantees 0 px landing error and zero shape deformation on pure 3D sphere', () => {
  const { C, E, U } = targetBasis()
  const viewports = [
    { width: 1920, height: 1080 },
    { width: 3840, height: 2160 },
    { width: 4087, height: 2029 },
    { width: 3440, height: 1440 },
    { width: 320, height: 720 },
    { width: 667, height: 320 },
  ]
  const cities = [
    ['CapeSoya', 141.94, 45.52],
    ['Nemuro', 145.58, 43.33],
    ['Sapporo', 141.35, 43.06],
    ['Tokyo', 139.77, 35.68],
    ['Osaka', 135.50, 34.70],
    ['Fukuoka', 130.42, 33.59],
    ['Kagoshima', 130.54, 31.58],
    ['Naha', 127.68, 26.21],
  ]

  // 1. Exact pure-sphere 0 px alignment across all viewports (including Okinawa on portrait).
  for (const size of viewports) {
    const flat = frame(camera(), size)
    const pose = sampleEarthIntro(0.845, size)
    const aspect = size.width / size.height
    for (const [name, lon, lat] of cities) {
      const fx = ((lon - 122) * 9000 - flat.x) * flat.scale
      const fy = ((46 - lat) * 11100 - flat.y) * flat.scale
      const ndcX = (fx / size.width) * 2 - 1
      const ndcY = 1 - (fy / size.height) * 2
      const dx = ndcX * aspect * pose.tanHalfFov
      const dy = ndcY * pose.tanHalfFov
      const dz = -1
      const dl = Math.hypot(dx, dy, dz)
      const rdx = dx / dl
      const rdy = dy / dl
      const rdz = dz / dl
      const b = pose.distance * rdz
      const disc = b * b - (pose.distance * pose.distance - 1)
      assert.ok(disc > 0, `Ray must hit sphere for ${name} at ${size.width}x${size.height}`)
      const tHit = -b - Math.sqrt(disc)
      const tx = rdx * tHit
      const ty = rdy * tHit
      const tz = pose.distance + rdz * tHit
      const kRef = (pose.refDistance - 1) / Math.max(0.25, pose.refDistance - tz)
      const jLon = TARGET_LON_DEG + tx * kRef * ATLAS_LON_PER_RAD
      const jLat = TARGET_LAT_DEG + ty * kRef * ATLAS_LAT_PER_RAD
      const wChart = smoothstep(0.90, 0.968, tz)
      const Nx = C[0] * tz + E[0] * tx + U[0] * ty
      const Ny = C[1] * tz + E[1] * tx + U[1] * ty
      const Nz = C[2] * tz + E[2] * tx + U[2] * ty
      const sLon = Math.atan2(Nx, Nz) / DEG
      const sLat = Math.asin(Math.max(-1, Math.min(1, Ny))) / DEG
      const dLon = ((jLon - sLon + 540) % 360 + 360) % 360 - 180
      const effLon = sLon + dLon * wChart
      const effLat = sLat + (jLat - sLat) * wChart
      const errPx = Math.hypot((effLon - lon) * 9000 * flat.scale, (lat - effLat) * 11100 * flat.scale)
      assert.ok(errPx < 0.01, `${name} landing error ${errPx.toFixed(4)} px at ${size.width}x${size.height}`)
    }
  }

  // 2. Zero shape deformation during deceleration settle (u = 0.65..0.845) at 1920x1080.
  const size = { width: 1920, height: 1080 }
  const { endDistance } = earthDistanceBounds(size)
  const aspect = size.width / size.height
  function pointOnSphere(lon, lat) {
    const a = (lon - TARGET_LON_DEG) / ATLAS_LON_PER_RAD / (endDistance - 1)
    const b = (lat - TARGET_LAT_DEG) / ATLAS_LAT_PER_RAD / (endDistance - 1)
    const s2 = a * a + b * b
    const d = (endDistance - Math.sqrt(endDistance * endDistance - (s2 + 1) * (endDistance * endDistance - 1))) / (s2 + 1)
    const tz = endDistance - d
    const tx = a * d
    const ty = b * d
    return [C[0] * tz + E[0] * tx + U[0] * ty, C[1] * tz + E[1] * tx + U[1] * ty, C[2] * tz + E[2] * tx + U[2] * ty]
  }
  function project(P, pose) {
    const cLon = pose.camLonRad
    const cLat = pose.camLatRad
    const camDir = [Math.cos(cLat) * Math.sin(cLon), Math.sin(cLat), Math.cos(cLat) * Math.cos(cLon)]
    const camPos = camDir.map((v) => v * pose.distance)
    const fwd = camDir.map((v) => -v)
    const rx = -fwd[2]
    const rz = fwd[0]
    const rl = Math.hypot(rx, rz)
    const right0 = [rx / rl, 0, rz / rl]
    const up0 = [
      right0[1] * fwd[2] - right0[2] * fwd[1],
      right0[2] * fwd[0] - right0[0] * fwd[2],
      right0[0] * fwd[1] - right0[1] * fwd[0],
    ]
    const ct = Math.cos(pose.tiltRad)
    const st = Math.sin(pose.tiltRad)
    const right = [right0[0] * ct + up0[0] * st, right0[1] * ct + up0[1] * st, right0[2] * ct + up0[2] * st]
    const up = [-right0[0] * st + up0[0] * ct, -right0[1] * st + up0[1] * ct, -right0[2] * st + up0[2] * ct]
    const V = [P[0] - camPos[0], P[1] - camPos[1], P[2] - camPos[2]]
    const z = V[0] * fwd[0] + V[1] * fwd[1] + V[2] * fwd[2]
    const x = V[0] * right[0] + V[1] * right[1] + V[2] * right[2]
    const y = V[0] * up[0] + V[1] * up[1] + V[2] * up[2]
    return [((x / z) / (aspect * pose.tanHalfFov) * 0.5 + 0.5) * size.width, (0.5 - (y / z) / pose.tanHalfFov * 0.5) * size.height]
  }

  const pts = {
    nemuro: pointOnSphere(145.58, 43.33),
    sapporo: pointOnSphere(141.35, 43.06),
    tokyo: pointOnSphere(139.77, 35.68),
    osaka: pointOnSphere(135.50, 34.70),
    kagoshima: pointOnSphere(130.54, 31.58),
  }
  const endPose = sampleEarthIntro(0.845, size)
  const endP = Object.fromEntries(Object.entries(pts).map(([k, P]) => [k, project(P, endPose)]))
  const targetHokRatio = Math.hypot(endP.nemuro[0] - endP.sapporo[0], endP.nemuro[1] - endP.sapporo[1]) /
    Math.hypot(endP.tokyo[0] - endP.osaka[0], endP.tokyo[1] - endP.osaka[1])
  const targetCenterRatio = Math.hypot(endP.tokyo[0] - endP.osaka[0], endP.tokyo[1] - endP.osaka[1]) /
    Math.hypot(endP.nemuro[0] - endP.kagoshima[0], endP.nemuro[1] - endP.kagoshima[1])
  const targetAngle = Math.atan2(endP.nemuro[1] - endP.kagoshima[1], endP.nemuro[0] - endP.kagoshima[0]) / DEG

  let prevAngle = 0
  for (const u of [0.65, 0.70, 0.75, 0.80, 0.845]) {
    const pose = sampleEarthIntro(u, size)
    const p = Object.fromEntries(Object.entries(pts).map(([k, P]) => [k, project(P, pose)]))
    const lenNS = Math.hypot(p.nemuro[0] - p.sapporo[0], p.nemuro[1] - p.sapporo[1])
    const lenTO = Math.hypot(p.tokyo[0] - p.osaka[0], p.tokyo[1] - p.osaka[1])
    const lenNK = Math.hypot(p.nemuro[0] - p.kagoshima[0], p.nemuro[1] - p.kagoshima[1])
    const hokDrift = Math.abs(lenNS / lenTO - targetHokRatio) / targetHokRatio
    const centerDrift = Math.abs(lenTO / lenNK - targetCenterRatio) / targetCenterRatio
    const ang = Math.atan2(p.nemuro[1] - p.kagoshima[1], p.nemuro[0] - p.kagoshima[0]) / DEG
    assert.ok(hokDrift < 0.008, `Hokkaido W/H drift ${(hokDrift * 100).toFixed(2)}% at u=${u}`)
    assert.ok(centerDrift < 0.005, `Center/archipelago drift ${(centerDrift * 100).toFixed(2)}% at u=${u}`)
    assert.ok(ang >= targetAngle - 0.02, `No orientation overshoot at u=${u}: ${ang.toFixed(2)} vs ${targetAngle.toFixed(2)}`)
    if (u > 0.65) assert.ok(ang <= prevAngle + 0.01, `Monotonic orientation settle at u=${u}`)
    prevAngle = ang
  }

  // 3. East Asia blend region remains smooth and strictly injective (Jacobian det > 0.5).
  function evalChart(lon, lat) {
    const l = lon * DEG
    const p = lat * DEG
    const N = [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]
    const tz = N[0] * C[0] + N[1] * C[1] + N[2] * C[2]
    const wChart = smoothstep(0.90, 0.968, tz)
    if (wChart <= 0) return [lon, lat]
    const kRef = (endDistance - 1) / Math.max(0.25, endDistance - tz)
    const jLon = TARGET_LON_DEG + (N[0] * E[0] + N[1] * E[1] + N[2] * E[2]) * kRef * ATLAS_LON_PER_RAD
    const jLat = TARGET_LAT_DEG + (N[0] * U[0] + N[1] * U[1] + N[2] * U[2]) * kRef * ATLAS_LAT_PER_RAD
    const dLon = ((jLon - lon + 540) % 360 + 360) % 360 - 180
    return [lon + dLon * wChart, lat + (jLat - lat) * wChart]
  }
  for (let lat = 5; lat <= 70; lat += 2) {
    for (let lon = 100; lon <= 170; lon += 2) {
      const [a0, b0] = evalChart(lon, lat)
      const [aX, bX] = evalChart(lon + 0.1, lat)
      const [aY, bY] = evalChart(lon, lat + 0.1)
      const det = (aX - a0) * 10 * ((bY - b0) * 10) - (aY - a0) * 10 * ((bX - b0) * 10)
      assert.ok(det > 0.5, `Chart Jacobian folding at (${lon}, ${lat}): det=${det.toFixed(3)}`)
    }
  }
})
