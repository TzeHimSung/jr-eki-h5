import * as T from 'three'
import type { ExhibitCue } from '../../../core/exhibit.ts'
import type { RenderSettings } from '../../../core/resolution.ts'
import { tessellate } from '../../../core/surface.ts'
import { lostFlight } from './lostPropertyLayout.ts'
import { contains, localPoint, onRamp, rampY } from '../../../core/world.ts'
import {
  areas,
  obstacles,
  levels,
  fixtures,
  surfaces,
  clocks,
  start,
  floorIndex,
  localRamps,
  type Pos,
} from '../world.ts'
import { m16, t20, y11, jr44 } from '../districts/underground/transferLayout.ts'
import type { Site } from '../../../kit/floorplan.ts'
import { express } from './jrStandsLayout.ts'
import { deli } from './eastCourtLayout.ts'
import { linksC, visionSite } from '../districts/east/linksLayout.ts'
import { arcade } from '../districts/east/eastLayout.ts'
import { furniture } from '../districts/south/sunLayout.ts'
import { atriumFlights, umekita } from '../layout.ts'
import { platformAt, platforms } from '../rail/railProfiles.ts'
import {
  fillDirection,
  indoorKey,
  isUmekitaLighting,
  laboPoint,
  lampHeightLimit,
  landmarkLighting,
  litAreas,
  resolveLightingZone,
} from './lightingZones.ts'
import { hourglassPosts, lampPlanters, TOKI_Y, turfZones } from './tokiPlazaLayout.ts'
import { laboPiers, UMEKITA_B1_Y } from './umekitaLaboLayout.ts'
import { fountainBoySpec } from './westGateLayout.ts'
import { linkHall, liftWall, westBank } from './westTransferLayout.ts'
import { canvas, floorLighting, random } from '../../../core/art.ts'
import { satinCeilingBacksideMat } from './plenumKit.ts'

function bakeFloor(y: number, bounds: T.Box3) {
  // Preserve the city-wide texel grid and its first four mip levels. Only
  // allocate the rectangle covered by this slab, with a gutter for filtering.
  const scale = 2048 / 1536
  if (bounds.isEmpty() || !Number.isFinite(bounds.min.x) || !Number.isFinite(bounds.max.x)) {
    const texture = canvas(16, 16, (c) => {
      c.fillStyle = y < 0 ? '#c0b8b3' : y === 0 ? '#b7b2b5' : '#c1c5c9'
      c.fillRect(0, 0, 16, 16)
    })
    texture.colorSpace = T.NoColorSpace
    texture.flipY = false
    return { texture, transform: new T.Vector3(8, 8, scale) }
  }
  const start = (v: number) => 16 * Math.floor((v * scale) / 16) - 16
  const end = (v: number) => 16 * Math.ceil((v * scale) / 16) + 16
  // The slab is tessellated in local XY, with local Y equal to -world Z.
  const x = -start(bounds.min.x)
  const z = -start(-bounds.max.y)
  const width = x + end(bounds.max.x)
  const height = z + end(-bounds.min.y)
  const texture = canvas(width, height, (c) => {
    c.fillStyle = y < 0 ? '#c0b8b3' : y === 0 ? '#b7b2b5' : '#c1c5c9'
    c.fillRect(0, 0, width, height)
    c.setTransform(scale, 0, 0, scale, x, z)
    for (const a of [...obstacles, ...fixtures].filter((a) => a.y === y)) {
      c.fillStyle = '#4a4240'
      c.shadowColor = 'directory' in a ? '#ffb261' : '#1b1d2a'
      c.shadowBlur = 'directory' in a ? 16 : 4
      if (a.ring) {
        c.beginPath()
        for (const [x, z] of a.ring) c.lineTo(x, z)
        c.closePath()
        c.fill()
      } else c.fillRect(a.x0, a.z0, a.x1 - a.x0, a.z1 - a.z0)
    }
    c.shadowBlur = 0
    function wash(x: number, z: number, r: number, color: string) {
      const g = c.createRadialGradient(x, z, 0, x, z, r)
      g.addColorStop(0, color)
      g.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(x - r, z - r, 2 * r, 2 * r)
    }
    for (const a of litAreas) {
      if (a.y !== y || a.style === 'platform' || a.style === 'cinema') continue
      for (let x = a.x0 + 3; x < a.x1; x += 6)
        for (let z = a.z0 + 4; z < a.z1; z += 8) {
          if (!contains(a, x, z)) continue
          if (y < 0 && isUmekitaLighting(x, a)) wash(x, z, 4.8, '#dceeff92')
          else if (a.style === 'plaza') wash(x, z, 5.4, '#fff2dc70')
          else if (a.style === 'square') wash(x, z, 5.1, '#fff0d692')
          else if (y === 0) wash(x, z, 4.8, '#fff6e68a')
          else if (y === 3) wash(x, z, 4.8, '#fcf5ea8a')
          else wash(x, z, 4.8, '#ffe9c28a')
        }
    }
    // Follow each curved island's two canopy rows, not its bounding box.
    for (const island of platforms) {
      if (island.y !== y) continue
      const pitch = y < 0 ? 5.6 : 6.2
      for (let x = island.from + pitch / 2; x < island.to; ) {
        const { width, yaw, z } = platformAt(island, x)
        for (const side of [-1, 1]) {
          const [u, v] = localPoint(x, z, yaw, 0, side * width * 0.24)
          wash(u, v, Math.min(4.3, width * 0.47), y < 0 ? '#d6f0ff9a' : '#eaf3ff90')
        }
        x += pitch * Math.cos(yaw)
      }
    }
    if (y === UMEKITA_B1_Y) {
      for (const pier of laboPiers) {
        const p = laboPoint(pier.u + 0.85, pier.v)
        wash(p.x, p.z, 3.6, '#ffe2b888')
      }
    }
    if (y === 0) {
      // Central's longitudinal coves and the transverse vault at East Passage.
      for (let z = -58; z < 46; z += 4) {
        for (const x of [-11, 6.2]) wash(x, z, 4.3, '#ffebbe76')
        for (const x of [-227.8, -216.5, -205.2]) wash(x, z, 3.2, '#ffe4bc74')
        for (const x of [113, 120, 127]) wash(x, z, 3.5, '#fff8e96c')
      }
      for (let x = 11; x < 46; x += 4)
        for (const z of [-13, 9]) wash(x, z, 4.5, '#ffe9bf76')
      const boy = fountainBoySpec
      for (const [u, color] of [[-1.1, '#78caff76'], [0, '#ffca7390'], [1.1, '#ff87a571']] as const) {
        const [x, z] = localPoint(boy.x, boy.z, boy.yaw, u, boy.plaqueOffset)
        wash(x, z, 2.65, color)
      }
    }
    if (y === TOKI_Y) {
      for (const clock of clocks) wash(clock.x, clock.z, 10, clock.gold ? '#ffd781' : '#c3e1ffcb')
      for (const post of hourglassPosts) wash(post.x, post.z, 6.8, '#d49cffaa')
      for (const lamp of lampPlanters) wash(lamp.x, lamp.z, 4.3, '#ffdc99a4')
      for (const terrace of turfZones) {
        if (terrace.kind !== 'cafe') continue
        for (let x = terrace.x0; x < terrace.x1; x += 4)
          for (const z of [terrace.z0, terrace.z1]) wash(x, z, 4.2, '#ffca7a94')
      }
    }
    if (y >= 60)
      for (const item of furniture) {
        if (y === item.y && item.kind !== 'table') wash(item.x, item.z, item.size * 1.96 + 1.16, '#ff9d42cd')
      }
    if (y === 6) {
      for (const { to } of atriumFlights) if (to.y === y) wash(to.x, to.z - 0.6, 13, '#fbe0b2c2')
    }
  })
  texture.colorSpace = T.NoColorSpace
  texture.flipY = false
  return { texture, transform: new T.Vector3(x, z, scale) }
}

const paving: Record<string, number> = {
  park: 0x658047,
  sidewalk: 0xb1aba3,
  cross: 0x525559,
  deck: 0x999b9d,
  footbridge: 0xc3c6c3,
  mall: 0xe0d7c8,
  hall: 0xccc8bc,
  paid: 0xbfc4c1,
  bridge: 0xd3cbbb,
  plaza: 0x767c87,
  underground: 0xdecfb9,
  square: 0xbcada1,
  gallery: 0xcac6be,
  roofGarden: 0xc8beaa,
  cinema: 0x79332c,
  subway: 0xc8bfac,
  platform: 0xbab7ad,
}
// Each historic passage has its own setting-out line. Project the same
// survey frames used for gate locations onto the uninterrupted floor mesh.
function floorAxis({ x, z, yaw }: Site) {
  const c = Math.cos(yaw).toFixed(7),
    sn = Math.sin(yaw).toFixed(7)
  return `mat2(${c},${sn},${-Math.sin(yaw)},${c})*(groundPos-vec2(${x.toFixed(3)},${z.toFixed(3)}))`
}
// Continuous oak strips at both window counters. Light ceramic squares
// replace the timber only in the bakery's serving aisle.
function cafeFloor(site: typeof express | typeof deli, lower = false) {
  return `
    vec2 cafe=${floorAxis(site)};
    if(abs(cafe.x)<${(site.width / 2).toFixed(3)} && cafe.y<-.165 && cafe.y>-${site.depth}){
      tile=cafe/vec2(.166,1.419);
      tile.y+=fract(floor(tile.x)*.3688);
      float strip=fract(dot(floor(tile),vec2(.7573,.3672)));
      float fiber=sin(tile.x*18.+strip*2.+sin(tile.y*2.41+tile.x*2.3));
      diffuseColor.rgb*=vec3(.778,.392,.18)*(.725+.413*strip+.055*fiber);
      glaze=0.;
      grout=.48;
      trim=0.;
      ${
        lower
          ? `
      if(cafe.x< -1.021 && cafe.y< -2.262 && (cafe.y> -8.351 || cafe.x< -6.636)){
        tile=cafe/.385;
        diffuseColor.rgb=vec3(.726,.653,.517)*(.897+strip*.075);
        glaze=.338;
        grout=.516;
      }`
          : ''
      }
    }else `
}
// Set out the stone from the north shop glazing. It has much less
// polish than the electronics floor, and a separate neutral grout.
const linksFloor = `
    vec2 avenue=${floorAxis(linksC)};
    if(avenue.x> -3.6&&avenue.x<86.4&&avenue.y>0.05&&avenue.y<6.12&&finish>.8){
      tile=avenue/vec2(.762,.371);
      float grain=fract(dot(floor(tile),vec2(.5513,.4678)));
      diffuseColor.rgb*=vec3(.67,.704,.758)*(.92+.132*grain);
      trim=0.;
      grout=.914;
      glaze=.21;
    }
    `
const OSC_UPPER_LEVELS = new Set([22, 29.5, 51, 76])
const CUSTOM_FINISH_LEVELS = new Set([-12, -6, 0, 3, 6, 12, 18, 33, 39, 45, 56, 60, 65, 70])

export function floorProgramCacheKey(y: number): string {
  if (OSC_UPPER_LEVELS.has(y)) return 'station-paving-osc-upper'
  return CUSTOM_FINISH_LEVELS.has(y) ? 'station-paving-' + y : 'station-paving'
}

function localFinish(y: number) {
  if (OSC_UPPER_LEVELS.has(y))
    return `
    // Shared OSC upper commercial floor finish (6F/8F/13F/19F):
    // 600 mm architectural stone tile with subtle tonal variation;
    // wing-specific inlays are layered inside each district's art module.
    tile=groundPos/.6;
    float grain=fract(dot(floor(tile),vec2(.413,.629)));
    diffuseColor.rgb*=.965+.07*grain;
    glaze=.44;
    grout=.62;
    trim=0.;`
  if (y === 0)
    return `
    // Different settings of the same stone: diagrammatic interlocking
    // bands, checkerboards and small single inlays on the JR concourses.
    vec2 p=groundPos;
    ${linksFloor}${cafeFloor(deli, true)}if(p.x>19.46&&p.x<107.88&&p.y> -82.16&&p.y< -60.0){
      bool interior=p.y< -69.52;
      tile=(p-vec2(19.47,-69.52))/(interior?vec2(.834,.765):vec2(.607,.607));
      float shade=.953+.092*fract(dot(floor(tile),vec2(.472,.7139)));
      diffuseColor.rgb*=shade*(interior?vec3(.861,.886,.922):vec3(.902,.925,.966));
      glaze=interior?.454:.343;
      trim=0.;
    }else if(p.x>=148. && p.x<158.4 && p.y>36.36 && p.y<56.4 && finish>.9){
      tile=(p-vec2(148.,36.4))/.479;
      float inlayKey=mod(floor(tile.x),6.)+mod(floor(tile.y),6.);
      vec3 base=mix(vec3(1.05,1.057,1.03),vec3(.24,.25,.259),float(inlayKey==0.));
      diffuseColor.rgb*=base;
      trim=0.;
      glaze=.427;
    }else if((p.y> -60. || (p.y> -76.5 && p.x> -108. && p.x<=19.46)) && p.y<62. && p.x> -232. && p.x<148. && finish>.9){
      vec3 lightStone=vec3(.945,.967,.957);
      vec3 charcoal=vec3(.102,.116,.137);
      vec3 stone=lightStone;
      float inlay=0.;
      tile=p/.557;
      glaze=.62;
      if(p.x> -17. && p.x<10. && p.y<46.){
        vec2 wing=(p-vec2(-3.25,1.))/.487;
        tile=wing;
        vec2 key=mod(floor(wing),vec2(10.,12.));
        if(key.y>5.5) key=vec2(9.-key.x,11.-key.y);
        // Opposing L's alternate at half-pitch along the central route.
        inlay=float((key.x==1.&&key.y<=4.)||(key.x>=1.&&key.x<=6.&&key.y==4.)||
          (key.x>=5.&&key.x<=8.&&key.y==1.)||(key.x==8.&&key.y<=1.));
        float margin=abs(p.x+3.25);
        if(margin>9.84)inlay=float(mod(floor(tile.x),4.)==0.&&mod(floor(tile.y),4.)==0.);
        if(abs(margin-9.82)<.2)inlay=1.;
        stone=vec3(.955,.942,.887);
        charcoal=vec3(.142,.151,.148);
      }else if(p.x> -17. && p.x<10. && p.y>=46. && p.y<62.){
        // Central South Colonnade: warm ivory stone with subtle transverse terracotta inlays
        tile=(p-vec2(-3.25,46.))/.60;
        inlay=float(mod(floor(tile.y),5.)==0. && abs(p.x+3.25)<9.8);
        stone=vec3(.952,.930,.874);
        charcoal=vec3(.65,.40,.29);
        glaze=.52;
      }else if(p.x> -201.&&p.x< -172. && p.y<40.8){
        vec2 west = p-vec2(-190.,-5.);
        tile=west/.604;
        if(west.x>3.51 && abs(west.y)<7.1){
          tile=mat2(.7071068,.7071068,-.7071068,.7071068)*west/.614;
          vec2 anchor=abs(mod(west+2.35,4.7)-2.35);
          inlay=step(.245,anchor.x+anchor.y);
        }else if(abs(west.y)<2.74 && west.x<3.51){
          inlay=mod(dot(floor(tile),vec2(1.)),2.);
        }else if(west.x>2.71||west.x< -7.571){
          inlay=1.;
        }else{
          vec2 edge=mod(floor(tile),vec2(8.,6.));
          inlay=float(edge.x==4.&&edge.y==2.);
        }
        stone=vec3(.842,.878,.907);
        charcoal=vec3(.073,.083,.099);
        glaze=.82;
      }else if(p.x< -201.){
        tile=p/.637;
        vec2 k=mod(floor(tile),vec2(4.,6.));
        inlay=float((k.x<2.&&k.y==1.)||(k.x>=2.&&k.y==4.));
        charcoal=vec3(.337,.35,.351);
      }else if(p.x>54.&&p.x<148.&&p.y<46.){
        tile=(p-vec2(108.,-9.))/.479;
        bool checked=(p.x>105.&&p.x<128.&&
          (abs(p.y+9.)<6.754||p.y< -49.93 || p.y>37.3))||
          (p.x>84.5&&p.x<99.&&(abs(p.y+9.)<5.3||abs(p.y-26.)<3.931));
        inlay=checked?mod(dot(floor(tile),vec2(1.)),2.):
          float(mod(floor(tile.x),5.)==0.&&mod(floor(tile.y),5.)==0.);
        charcoal=vec3(.149,.157,.163);
      }else if(p.x> -150.&&p.x<129.){
        tile=(p-vec2(-102.,37.))/.446;
        vec2 dots=mod(floor(tile),vec2(5.));
        inlay=float(dots.x==0.&&dots.y==0.);
      }
      vec2 tileId=floor(tile);
      float noise=fract(dot(tileId,vec2(.7631,.5413)));
      diffuseColor.rgb*=mix(stone,charcoal,inlay)*(.945+.114*noise);
      trim=0.;
    }else if(finish>.5){
      // Indoor 1F commercial floors (KITTE, INOGATE, Grand Front, Grand Green, Dept Stores)
      tile=p/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.42;
      grout=.64;
      trim=0.;
    }`
  if (y === 3)
    return `
    ${cafeFloor(deli)}if(groundPos.y> -58.1&&groundPos.y<45.1){
      tile=groundPos/.389;
      vec2 stone=mod(floor(tile),vec2(6.));
      bool accent=stone.x==0.&&stone.y==0.;
      diffuseColor.rgb*=accent?vec3(.112,.119,.128):vec3(.924,.921,.923);
      glaze=.46;
      trim=0.;
    }`
  if (y === 6)
    return `
    // The outdoor return and adjoining tea bar meet at a glazed threshold.
    vec2 deck=groundPos-vec2(126.9,-65.16);
    ${linksFloor}if(groundPos.x>139.&&groundPos.x<198.1&&groundPos.y>48.&&groundPos.y<134.&&finish<.1){
      vec2 uv=mat2(.98,-.2,.2,.98)*(groundPos-vec2(163.,54.));
      tile=uv/.278;
      float paver=fract(dot(floor(tile),vec2(.52871,.69103)));
      diffuseColor.rgb*=mix(vec3(.528,.409,.363),vec3(1.017,.661,.495),paver)*1.19;
      grout=.78;
      trim=0.;
    }else if(deck.x<=0.&&deck.x>=-13.1122&&abs(deck.y)<5.08){
      tile=deck/vec2(.826,.812);
      float stone=.945+.1*fract(dot(floor(tile),vec2(.21,.329)));
      diffuseColor.rgb*=vec3(1.03,.926,.804)*stone;
      trim=0.;
      glaze=.32;
    }else if(groundPos.x>=114.37&&groundPos.x<160.5&&groundPos.y> -87.74&&groundPos.y < -56.5){
      tile=deck/vec2(.382,.379);
      grout=.91;
      float band=mod(floor(tile.x),11.);
      float stripe=step(3.,band+0.01);
      if(deck.x>14.82)stripe*=.67;
      if(deck.x>4.1 && deck.x<5.04)stripe=0.;
      float dust=fract(dot(floor(tile),vec2(.41,.553)));
      diffuseColor.rgb*=mix(vec3(1.536,1.42,1.19),vec3(1.122,.771,.543),stripe)*(.859+.181*dust);
      if(groundPos.x <126.915&&groundPos.y> -75.68)diffuseColor.rgb*=vec3(.926,1.178,1.419);
      trim=0.;
      glaze=.17;
    }else if(groundPos.x>=41.1&&groundPos.x<114.37&&groundPos.y>= -87.85&&groundPos.y<= -82.06){
      tile=(groundPos-vec2(41.1,-87.6))/vec2(.55,.38);
      float band=mod(floor((groundPos.x-41.1)/3.3),2.);
      float stripe=float(fract((groundPos.x-41.1)/3.3)<.22);
      float curb=float(groundPos.y< -86.60||groundPos.y> -82.55);
      float grain=fract(dot(floor(tile),vec2(.471,.613)));
      vec3 limestone=vec3(.96,.92,.85);
      vec3 slateBand=vec3(.66,.67,.70);
      vec3 warmAccent=vec3(.87,.81,.73);
      vec3 tone=mix(limestone,warmAccent,band*.35);
      tone=mix(tone,slateBand,max(stripe*.72,curb*.55));
      diffuseColor.rgb*=tone*(.93+.11*grain);
      grout=.82;
      trim=0.;
      glaze=.20;
    }else if(groundPos.x>20.36&&groundPos.x<115.71&&groundPos.y> -82.06&&groundPos.y< -60.){
      tile=(groundPos-vec2(20.36,-76.61))/vec2(.81,.81);
      float shade=.953+.088*fract(dot(floor(tile),vec2(.727,.312)));
      float edge=min(abs(groundPos.y+76.24),abs(groundPos.y+68.39));
      diffuseColor.rgb*=vec3(.842,.881,.949)*shade;
      diffuseColor.rgb*=mix(vec3(.604,.538,.411),vec3(1.),smoothstep(.009,.023+fwidth(edge),edge));
      glaze=.432;
      trim=0.;
    }else if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.42;
      grout=.64;
      trim=0.;
    }`
  if (y === 12)
    return `
    ${cafeFloor(express)}if(groundPos.x> -12.&&groundPos.x<34.&&groundPos.y> -59.&&groundPos.y<46.){
      vec2 bridge=groundPos-vec2(6.,1.);
      tile=bridge/vec2(.806,.403);
      float run=mod(floor(tile.y),4.);
      float darkBand=float((run==0.&&bridge.x> -10.66&&bridge.x<9.6)||
            (run==1.&&bridge.x>9.59&&bridge.x<22.4));
      if(bridge.x>11.&&bridge.x<12.4)darkBand=1.;
      diffuseColor.rgb*=mix(vec3(.91,.929,.951),vec3(.154,.163,.168),darkBand);
      glaze=.546;
      trim=0.;
    }else if(groundPos.y> -69.8&&groundPos.y< -49.2&&(groundPos.x< -11.5||groundPos.x>15.5)){
      // North Gate 3F exterior sky corridor: light-grey rectangular paving
      // with darker grey transverse accent bands (san-tatsu / osaka-news photos).
      tile=groundPos/vec2(.6,.3);
      float band=float(mod(floor(groundPos.x/6.),2.)==0.&&fract(groundPos.x/6.)<.12);
      float grain=.95+.07*fract(dot(floor(tile),vec2(.613,.287)));
      diffuseColor.rgb*=mix(vec3(.86,.88,.91)*grain,vec3(.42,.45,.48),band);
      glaze=0.;
      trim=0.;
    }else if(groundPos.x>= -64.0&&groundPos.x<=52.0&&groundPos.y>=56.5&&groundPos.y<=112.0&&!(groundPos.x> -12.0&&groundPos.x<6.0&&groundPos.y<62.0)){
      // South Gate Daimaru 3F: pale champagne-limestone salon tiles (#dfd7ca)
      tile=groundPos/.75;
      float grain=fract(dot(floor(tile),vec2(.3817,.6413)));
      float vein=smoothstep(.45,.95,abs(sin(groundPos.x*1.1+groundPos.y*.85+sin(groundPos.y*1.7)*.6)));
      diffuseColor.rgb*=mix(vec3(1.07,1.035,.97),vec3(1.13,1.095,1.03),vein)*(.965+.06*grain);
      glaze=.56;
      grout=.48;
      trim=0.;
    }else if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.42;
      grout=.64;
      trim=0.;
    }`
  if (y === 18)
    return `
    if(groundPos.x> -18.6 && groundPos.x<18.6 && groundPos.y> -41.55 && groundPos.y<62.6){
      // 5F Toki-no-Hiroba & South Promenade (2026 Nomura dark/light granite paving)
      vec2 p=groundPos;
      if(abs(p.x)>11.0 && p.y<41.5){
        // West & east overlook walkways: alternating dark/light transverse stone bands
        tile=p/vec2(1.2,.45);
        float stripe=mod(floor(tile.y),2.);
        float grain=.95+.07*fract(dot(floor(tile),vec2(.513,.387)));
        diffuseColor.rgb*=mix(vec3(.44,.47,.51),vec3(.82,.84,.85),stripe)*grain;
        glaze=.34;
        grout=.56;
        trim=0.;
      }else{
        // Central & south plaza: polished charcoal-slate tiles framed by pale grey structural bands
        tile=p/.9;
        float grain=.94+.09*fract(dot(floor(tile),vec2(.431,.617)));
        bool paleBand=abs(mod(p.x+5.2,10.4)-5.2)<.42 || abs(mod(p.y+3.,6.)-3.)<.36;
        if(p.y>34.){
          paleBand=abs(mod(p.x+4.5,9.)-4.5)<.48 || abs(mod(p.y-37.5,8.9))<.48;
        }
        diffuseColor.rgb*=mix(vec3(.43,.46,.51),vec3(.92,.93,.91),float(paleBand))*grain;
        glaze=paleBand?.46:.78;
        grout=.52;
        trim=0.;
      }
    }else if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.42;
      grout=.64;
      trim=0.;
    }`
  if (y === 56 || y === 60 || y === 65 || y === 70)
    return `
    bool patio=${y === 60 ? 'groundPos.y>105.32 && (groundPos.x> -17.04||groundPos.y>111.04||groundPos.x< -24.29)' : y === 65 ? '(groundPos.x>=22.24&&groundPos.y>104.6)||(groundPos.x>=17.89&&groundPos.y>109.13)' : y === 70 ? 'true' : 'false'};
    if(patio){
      tile=groundPos/vec2(2.007,.154);
      tile.x+=.25*mod(floor(tile.y),4.);
      if(groundPos.y>114.34&&groundPos.x>45.){
        vec2 corner=groundPos-vec2(44.88,103.78);
        tile=vec2(atan(corner.x,corner.y)*6.46,length(corner)/.152);
      }
      vec2 plank=floor(tile);
      float seam=fract(dot(plank,vec2(.2811,.236)));
      float grain=sin(groundPos.y*76.4+sin(groundPos.x*3.1))*(1.-smoothstep(.019,.046,fwidth(groundPos.y)));
      diffuseColor.rgb*=mix(vec3(.24,.115,.064),vec3(.54,.323,.211),seam*.72+.19+.059*grain);
      glaze=0.;
    }else{
      tile=groundPos/vec2(.572,.586);
      float stone=fract(dot(floor(tile),vec2(.18,.357)));
      diffuseColor.rgb*=vec3(.974,.862,.747)*(.953+.086*stone);
      glaze=.57;
      if(groundPos.x>14.4 && groundPos.y<83.1 && ${y === 65 ? 'true' : 'false'}){
        tile=groundPos/vec2(.145,1.26);
        tile.y+=.333*mod(floor(tile.x),3.);
        diffuseColor.rgb*=mix(vec3(.389,.136,.081),vec3(.76,.335,.155),fract(dot(floor(tile),vec2(.414,.265))));
        glaze=0.;
      }
    }`
  if (y === 45)
    return `
    if(groundPos.x> -13.6&&groundPos.x<20.4&&groundPos.y> -86.4&&groundPos.y< -57.){
      vec2 yarn=groundPos/vec2(.345,.282);
      yarn.x+=.5*mod(floor(yarn.y),2.);
      vec2 p=fract(yarn)-.5;
      float dash=step(1.,mod(floor(yarn.y)+floor(yarn.x),3.))*.216;
      float stitch=length(vec2(max(0.,abs(p.x)-dash),p.y*.817));
      float band=1.-smoothstep(.013,.026+fwidth(stitch),abs(stitch-.095));
      float margin=smoothstep(2.93,4.18,abs(groundPos.x-3.4));
      float weave=step(.33,fract(.427*floor(yarn.y)+.731*floor(yarn.x)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.534,.291,.095),band*margin*(.34+.27*weave));
      glaze=0.;
    }else if(groundPos.y< -95.2&&groundPos.x< -32.){
      tile=groundPos/vec2(.205,1.88);
      tile.y+=mod(floor(tile.x),3.)*.333;
      diffuseColor.rgb*=vec3(.825,.604,.44);
      glaze=0.;
    }else if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.44;
      grout=.62;
      trim=0.;
    }`
  if (y === 33)
    return `
    if(groundPos.x>165.&&groundPos.y>25.){
      vec2 hk=${floorAxis(arcade)};
      bool inPlaza=hk.x>= -39.2&&hk.x<= -10.8&&hk.y>=37.8&&hk.y<=86.2;
      if(inPlaza){
        // Hankyu 9F Festival Plaza: warm honey sandstone flagstone with cream travertine divider bands
        float border=min(min(abs(hk.x+39.0),abs(hk.x+11.0)),min(abs(hk.y-38.0),abs(hk.y-86.0)));
        float band=min(abs(hk.x+25.0),abs(hk.y-66.0));
        if(border<1.25||band<0.55){
          tile=hk/.68;
          float grain=fract(dot(floor(tile),vec2(.413,.629)));
          diffuseColor.rgb*=vec3(1.07,1.01,.89)*(.95+.08*grain);
          glaze=.42;
          grout=.62;
        }else{
          tile=hk/vec2(.74,.58);
          tile.x+=fract(floor(tile.y)*.3819);
          float flag=fract(dot(floor(tile),vec2(.5231,.7193)));
          diffuseColor.rgb*=mix(vec3(.92,.78,.56),vec3(1.08,.95,.72),flag);
          glaze=.30;
          grout=.74;
        }
        trim=0.;
      }else{
        // 9F surrounding Event Hall, cafes & cultural wing: warm cream limestone tile
        tile=hk/.68;
        float grain=fract(dot(floor(tile),vec2(.371,.613)));
        diffuseColor.rgb*=vec3(1.07,1.02,.93)*(.96+.07*grain);
        glaze=.38;
        grout=.68;
        trim=0.;
      }
    }else if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.44;
      grout=.62;
      trim=0.;
    }`
  if (y === 39)
    return `
    if(groundPos.x<160.&&groundPos.y> -99.75&&groundPos.y< -50.){
      tile=groundPos/vec2(.64,.428);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 uv=floor(tile);
      float tint=fract(sin(dot(uv,vec2(3.21,79.055)))*218.54);
      diffuseColor.rgb*=mix(vec3(.43,.363,.293),vec3(.91,.773,.584),tint);
      glaze=.27;
      trim=0.;
    }else if(groundPos.x>=160.){
      vec2 hk=${floorAxis(arcade)};
      if(hk.y<89.0){
        // Hankyu 10F Umeda SOUQ & Gift Salon: warm honey birch long-plank wood floor (#dcc194)
        tile=hk/vec2(.18,1.35);
        tile.y+=fract(floor(tile.x)*.3819);
        float plank=fract(dot(floor(tile),vec2(.6137,.4219)));
        float fiber=sin(hk.x*54.+sin(hk.y*2.2+plank*4.));
        diffuseColor.rgb*=mix(vec3(.92,.77,.56),vec3(1.09,.95,.73),plank*.7+.2+.05*fiber);
        glaze=0.;
        grout=.56;
        trim=0.;
      }else{
        // Hankyu 10F HANKYU BEAUTY MAISON (2026-11 renovation): luminous warm white marble
        tile=hk/.78;
        float grain=fract(dot(floor(tile),vec2(.419,.673)));
        float vein=smoothstep(.45,.95,abs(sin(hk.x*1.6+hk.y*1.1+sin(hk.y*2.4)*.8)));
        diffuseColor.rgb*=mix(vec3(1.10,1.08,1.04),vec3(1.16,1.14,1.10),vein)*(.96+.06*grain);
        glaze=.68;
        grout=.42;
        trim=0.;
      }
    }else if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.44;
      grout=.62;
      trim=0.;
    }`
  if (y === linkHall.y)
    return `
    if(groundPos.x>${linkHall.x0.toFixed(2)}&&groundPos.x<${linkHall.x1.toFixed(2)}
       &&groundPos.y>${linkHall.z0.toFixed(2)}&&groundPos.y<${linkHall.z1.toFixed(2)}
       &&(groundPos.y<${westBank.from.z.toFixed(2)}||groundPos.x<${liftWall.toFixed(2)})){
      tile=groundPos/.60;
      diffuseColor.rgb*=vec3(.78,.79,.80);
      glaze=.34;
      grout=.74;
      trim=0.;
    }else if(groundPos.x>= -112.2&&groundPos.x<=126.2&&groundPos.y>= -104.2&&groundPos.y<= -63.8){
      if(groundPos.x< -73.8){
        // Kitchen & Market warm brown European crazy-paving flagstone (#a89074)
        tile=groundPos/vec2(.66,.52);
        tile.x+=fract(floor(tile.y)*.417);
        vec2 flag=floor(tile);
        float stone=fract(dot(flag,vec2(.5231,.7193)));
        diffuseColor.rgb*=mix(vec3(.74,.61,.47),vec3(.92,.79,.63),stone);
        glaze=.18;
        grout=.84;
        trim=0.;
      }else if(groundPos.x< -16.){
        // LUCUA Food Hall east concourse large pale beige-grey stone tiles (#d8d2c7)
        tile=groundPos/.72;
        tile.x+=.5*mod(floor(tile.y),2.);
        float grain=fract(dot(floor(tile),vec2(.3817,.6413)));
        diffuseColor.rgb*=vec3(1.06,1.03,.98)*(.955+.075*grain);
        glaze=.36;
        grout=.78;
        trim=0.;
      }else{
        // LUCUA Barchica warm honey oak long-plank wood-grain tile laid E-W (#a98155)
        tile=groundPos/vec2(1.38,.185);
        tile.x+=fract(floor(tile.y)*.3819);
        float plank=fract(dot(floor(tile),vec2(.6137,.4219)));
        float grain=sin(groundPos.y*58.+sin(groundPos.x*2.4+plank*4.));
        diffuseColor.rgb*=mix(vec3(.72,.52,.33),vec3(.93,.71,.46),plank*.72+.18+.05*grain);
        glaze=0.;
        grout=.62;
        trim=0.;
      }
    }else if(groundPos.x>= -58.5&&groundPos.x<=52.0&&groundPos.y>=63.5&&groundPos.y<=110.0){
      // Daimaru Umeda B2F (Yamada Store Osaka Umeda): pale grey terrazzo tiles (#bebbb5)
      tile=groundPos/.60;
      float grain=fract(dot(floor(tile),vec2(.4317,.6193)));
      float chip=fract(sin(dot(floor(groundPos*14.),vec2(12.9898,78.233)))*43758.5453);
      diffuseColor.rgb*=vec3(.92,.915,.905)*(.955+.065*grain+.03*step(.86,chip));
      glaze=.34;
      grout=.68;
      trim=0.;
    }else if(groundPos.x>180.){
      vec2 market=${floorAxis(arcade)};
      tile=market/.646;
      glaze=.49;
      if(market.y>66.7&&market.x< -22.){
        tile=market/vec2(.174,1.144);
        tile.y+=.5*mod(floor(tile.x),2.);
        diffuseColor.rgb*=vec3(.827,.564,.334);
        glaze=0.;
      }
    }else if(groundPos.x>100.){
      tile=groundPos/vec2(.601,.407);
      tile.x+=mod(floor(tile.y),2.)*.5;
      diffuseColor.rgb*=vec3(.49,.554,.626);
      glaze=.28;
    }`
  if (y !== -6)
    return `
    if(finish>.5){
      tile=groundPos/.6;
      float grain=fract(dot(floor(tile),vec2(.413,.629)));
      diffuseColor.rgb*=.965+.07*grain;
      glaze=.44;
      grout=.62;
      trim=0.;
    }`
  return `
    vec2 passage=${floorAxis(m16)};
    vec2 valley=${floorAxis(t20)};
    vec2 terminal=${floorAxis(y11)};
    vec2 tozai=${floorAxis(jr44)};
    vec2 hankyu=${floorAxis(arcade)};
    vec2 apron=${floorAxis(umekita)};
    vec2 links=${floorAxis(visionSite)};
    if(groundPos.x>=18.8&&groundPos.x<=118.2&&groundPos.y>= -93.2&&groundPos.y<= -75.2){
      // LUCUA East B1F warm cream polished terrazzo (#d6cec0)
      tile=(groundPos-vec2(19.,-84.5))/.64;
      diffuseColor.rgb*=vec3(1.07,1.045,.995);
      glaze=.58;
      grout=.88;
      trim=0.;
    }else if(groundPos.x>= -112.2&&groundPos.x<= -22.4&&groundPos.y>= -104.2&&groundPos.y<= -63.8){
      // LUCUA 1100 B1F cool light-grey matte retail tile (#cfd2d5)
      tile=(groundPos-vec2(-112.,-104.))/.60;
      diffuseColor.rgb*=vec3(.99,1.03,1.08);
      glaze=0.;
      grout=.84;
      trim=0.;
    }else if(groundPos.x>= -16.0&&groundPos.x<=10.0&&groundPos.y>=56.4&&groundPos.y<=136.3){
      // CROST / Daimaru B1 Central South Hall: warm cream terrazzo with subtle terracotta accents
      tile=groundPos/.60;
      float diagBand=step(.44,abs(fract((groundPos.x+groundPos.y)*.072)-.5))*step(abs(groundPos.x+3.),7.8);
      float grain=fract(dot(floor(tile),vec2(.3817,.6413)));
      diffuseColor.rgb*=mix(vec3(1.05,1.01,.94),vec3(.86,.67,.56),diagBand*.42)*(.96+.06*grain);
      glaze=.54;
      grout=.62;
      trim=0.;
    }else if(groundPos.x>= -58.5&&groundPos.x< -16.0&&groundPos.y>=63.5&&groundPos.y<=122.5){
      // Daimaru Umeda B1F West Sweets Hall: polished white marble (#eceae4) with subtle warm-beige/grey tile accents
      tile=groundPos/.72;
      vec2 mcell=floor(tile);
      float acc=step(.84,fract(sin(dot(mcell,vec2(17.31,59.17)))*219.43));
      float vein=smoothstep(.48,.96,abs(sin(groundPos.x*1.5+groundPos.y*1.2+sin(groundPos.y*2.1)*.7)));
      vec3 marble=mix(vec3(1.14,1.13,1.10),vec3(1.20,1.19,1.16),vein);
      diffuseColor.rgb*=mix(marble,vec3(1.02,.99,.94),acc*.55);
      glaze=.72;
      grout=.44;
      trim=0.;
    }else if(groundPos.x>10.0&&groundPos.x<=52.0&&groundPos.y>=63.5&&groundPos.y<=112.5&&
      (groundPos.x<43.0-max(0.,groundPos.y-68.0)*.3721-4.45||(groundPos.x>=44.5&&groundPos.y>=87.0&&groundPos.y<=104.5))){
      // Daimaru Umeda B1F East Deli/Bakery & Starbucks Reserve Lobby (outside Crost Central Hall & East Diagonal):
      // warm taupe-beige-grey rectangular patchwork stone (#b9afa2 / #8e867c)
      tile=groundPos/vec2(.76,.44);
      tile.x+=.5*mod(floor(tile.y),2.);
      float patchVal=fract(sin(dot(floor(tile),vec2(11.73,47.29)))*173.91);
      diffuseColor.rgb*=mix(vec3(.76,.72,.67),vec3(.98,.93,.87),patchVal);
      glaze=.34;
      grout=.78;
      trim=0.;
    }else if(links.x> -12.07&&links.x<8.18&&links.y> -18.63&&links.y<29.1){
      tile=links/.602;
      vec2 layer=floor(tile);
      float speck=fract(dot(layer,vec2(.428,.737)));
      float shade=mix(.892,1.063,speck);
      float edge=step(4.763,abs(links.x+1.317));
      diffuseColor.rgb*=mix(vec3(.372,.412,.46),vec3(.512,.555,.606),edge)*shade;
      grout=.85;
      glaze=.352;
      trim=0.;
    }else if(apron.x> -68.&&apron.x<36.&&apron.y> -24.&&apron.y<40.){
      tile=apron/.60;
      vec2 k=floor(tile);
      float variation=fract(dot(k,vec2(.3113,.4329)));
      diffuseColor.rgb*=mix(vec3(.65,.66,.67),vec3(.84,.84,.83),variation);
      glaze=.32;
      trim=0.;
    }else if(abs(passage.x)<26.&&passage.y> -129.&&passage.y<113.){
      tile=passage/vec2(.447,.447);
      diffuseColor.rgb*=vec3(.84,.86,.89);
      glaze=.44;
      trim=0.;
    }else if(abs(valley.x)<11.1&&valley.y> -121.33&&valley.y<48.){
      tile=valley/vec2(.441,.44);
      float edgeBand=step(6.83,abs(valley.x));
      diffuseColor.rgb*=mix(vec3(.78,.82,.87),vec3(.56,.54,.59),edgeBand);
      glaze=.40;
      trim=0.;
    }else if(abs(terminal.x)<15.9&&abs(terminal.y)<91.){
      // Sakurabashi Underground Ave / Nishi-Umeda: neutral light grey-white granite with dark edge trim
      tile=terminal/vec2(.56,.44);
      float strip=step(4.6,abs(terminal.x))*step(abs(terminal.x),5.15);
      diffuseColor.rgb*=mix(vec3(.89,.90,.91),vec3(.42,.44,.46),strip);
      glaze=.46;
      trim=0.;
    }else if(abs(tozai.x)<88.&&abs(tozai.y)<13.81){
      tile=tozai/vec2(.60,.60);
      diffuseColor.rgb*=vec3(.88,.90,.91);
      glaze=.52;
      trim=0.;
    }else if(groundPos.x>199.&&groundPos.x<344.&&abs(groundPos.y-29.45-max(0.,groundPos.x-296.)*.224)<4.79){
      vec2 lane=vec2(groundPos.x,groundPos.y-29.45-max(0.,groundPos.x-296.)*.224);
      tile=lane/.608;
      float laneTrim=max(step(.427,abs(fract(tile.x/7.)-.5)),step(3.21,abs(lane.y)));
      diffuseColor.rgb*=mix(vec3(.97,.959,.952),vec3(.265,.23,.212),laneTrim);
      glaze=.54*(1.-laneTrim);
    }else if(hankyu.x> -67.&&hankyu.x<42.&&hankyu.y>8.&&hankyu.y<138.&&groundPos.y>34.){
      tile=hankyu/vec2(.672,.672);
      diffuseColor.rgb*=vec3(1.052,.99,.942);
      glaze=.56;
    }else if(groundPos.x> -87.&&groundPos.x<163.&&groundPos.y>136.3&&groundPos.y<178.8){
      tile=groundPos/vec2(.653,.531);
      diffuseColor.rgb*=vec3(.53,.636,.736);
      glaze=.51;
    }
    vec2 code=floor(tile);
    float speckle=fract(17.81*fract(dot(code,vec2(.4831,.571))));
    diffuseColor.rgb*=.951+.092*speckle;`
}
function clusterFloorSurfaces<T extends (typeof surfaces)[number]>(list: readonly T[], y: number): T[][] {
  if (list.length <= 1 || y < 12) return list.length ? [[...list]] : []
  const pad = 16
  const boxes = list.map((a) => {
    if (a.ring) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
      for (const [x, z] of a.ring) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (z < z0) z0 = z
        if (z > z1) z1 = z
      }
      return { x0, x1, z0, z1 }
    }
    return { x0: a.x0, x1: a.x1, z0: a.z0, z1: a.z1 }
  })
  const parent = list.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  for (let i = 0; i < list.length; i++) {
    const a = boxes[i]
    for (let j = i + 1; j < list.length; j++) {
      const b = boxes[j]
      if (a.x0 <= b.x1 + pad && a.x1 + pad >= b.x0 && a.z0 <= b.z1 + pad && a.z1 + pad >= b.z0) {
        parent[find(i)] = find(j)
      }
    }
  }
  const groups = new Map<number, { items: T[]; minD2: number }>()
  for (let i = 0; i < list.length; i++) {
    const r = find(i)
    const b = boxes[i]
    const cx = Math.max(b.x0, Math.min(0, b.x1))
    const cz = Math.max(b.z0, Math.min(0, b.z1))
    const d2 = cx * cx + cz * cz
    const entry = groups.get(r)
    if (entry) {
      entry.items.push(list[i])
      if (d2 < entry.minD2) entry.minD2 = d2
    } else {
      groups.set(r, { items: [list[i]], minD2: d2 })
    }
  }
  return [...groups.values()].sort((a, b) => a.minD2 - b.minD2).map((g) => g.items)
}

export function ground(scene: T.Scene, stone: T.MeshStandardMaterial, viewport?: RenderSettings) {
  const soffitMat = satinCeilingBacksideMat('Station Floor Slab Soffit', 0xbcb9b1, 1.8, 3.6, 0.56, 0.18)
  const skirtMat = new T.MeshStandardMaterial({
    name: 'Station Floor Slab Edge Fascia',
    color: 0xa9a69f,
    roughness: 0.54,
    metalness: 0.22,
    side: T.FrontSide,
  })
  const floors: { active: { value: number }; y: number }[] = []
  for (const y of levels) {
    const active = { value: 0 }
    const levelSurfaces = surfaces.filter((s) => s.y === y && s.style !== lostFlight.style)
    const clusters = clusterFloorSurfaces(levelSurfaces, y)
    if (!clusters.length) continue
    floors.push({ active, y })
    for (const cluster of clusters) {
      const pos: number[] = [],
        uv: number[] = [],
        colors: number[] = [],
        ix: number[] = [],
        polish: number[] = []
      const skirtPos: number[] = [],
        skirtNorm: number[] = [],
        skirtIx: number[] = []
      for (const a of cluster) {
        const { faces, points } = tessellate(a)
        const i = pos.length / 3
        for (const [a, b, c] of faces) ix.push(i + a, i + b, i + c)
        const color = new T.Color(paving[a.style] ?? 0xb4b6b6)
        for (const v of points) {
          pos.push(v.x, v.y, 0)
          colors.push(color.r, color.g, color.b)
          polish.push(
            a.style === 'cinema'
              ? 0
              : ['park', 'sidewalk', 'cross', 'platform', 'footbridge', 'deck', 'roofGarden'].includes(a.style)
                ? 0.04
                : 1,
          )
          uv.push(v.x / 3.6, v.y / 3.6)
        }
        // Seal exposed 0.16 m slab edges on all elevated slabs (outer + holes) and 1F indoor/well cutouts (holes only).
        if (y >= 0 && !['park', 'sidewalk', 'cross'].includes(a.style)) {
          const yLo = y - 0.16
          const yHi = y - 0.002
          const firstRing = y === 0 ? 1 : 0
          for (let rIdx = firstRing; rIdx < a.rings.length; rIdx++) {
            const ring = a.rings[rIdx]
            const n = ring.length - 1
            if (n < 3) continue
            let area2 = 0
            for (let k = 0; k < n; k++) {
              area2 += ring[k][0] * ring[k + 1][1] - ring[k + 1][0] * ring[k][1]
            }
            const wantPlusDz = rIdx === 0 ? area2 > 0 : area2 < 0
            for (let k = 0; k < n; k++) {
              const [x0, z0] = ring[k]
              const [x1, z1] = ring[k + 1]
              const dx = x1 - x0
              const dz = z1 - z0
              const len = Math.hypot(dx, dz)
              if (len < 1e-4) continue
              const nx = (wantPlusDz ? dz : -dz) / len
              const nz = (wantPlusDz ? -dx : dx) / len
              const base = skirtPos.length / 3
              skirtPos.push(x0, yLo, z0, x1, yLo, z1, x1, yHi, z1, x0, yHi, z0)
              skirtNorm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz)
              if (wantPlusDz) {
                skirtIx.push(base, base + 3, base + 2, base, base + 2, base + 1)
              } else {
                skirtIx.push(base, base + 1, base + 2, base, base + 2, base + 3)
              }
            }
          }
        }
      }
      if (pos.length === 0) continue
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.setAttribute('polish', new T.Float32BufferAttribute(polish, 1))
      geo.setIndex(ix)
      geo.computeVertexNormals()
      if (y >= 0) {
        const soffit = new T.Mesh(geo, soffitMat)
        soffit.rotation.x = -Math.PI / 2
        soffit.position.y = y - 0.16
        scene.add(soffit)
        if (skirtPos.length > 0) {
          const sGeo = new T.BufferGeometry()
          sGeo.setAttribute('position', new T.Float32BufferAttribute(skirtPos, 3))
          sGeo.setAttribute('normal', new T.Float32BufferAttribute(skirtNorm, 3))
          sGeo.setIndex(skirtIx)
          sGeo.computeBoundingSphere()
          const skirt = new T.Mesh(sGeo, skirtMat)
          skirt.name = `Floor slab skirt y=${y}`
          scene.add(skirt)
        }
      }
      const m = stone.clone()
      m.vertexColors = true
      const floor = new T.Mesh(geo, m)
      floor.rotation.x = -Math.PI / 2
      floor.position.y = y + 0.003
      floor.receiveShadow = true
      geo.computeBoundingBox()
      const lights = bakeFloor(y, geo.boundingBox!)
      floor.userData.bake = lights.texture
      floorLighting.set(m, {
        spill: lights.texture, transform: lights.transform,
        inlay: y === 6 ? [-3.75, -94.2, 23.9, -111.2, -80] : undefined,
      })
      m.customProgramCacheKey = () => floorProgramCacheKey(y)
      // The linear RGBA16F target has a spare alpha channel. A negative value
      // marks polished stone only; ordinary coverage and additive lights cannot
      // create a receiver. Keep the PBR environment as the fallback on misses.
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, {
          spill: { value: lights.texture },
          spillTransform: { value: lights.transform },
          strength: active,
        })
        const vars = 'varying vec2 groundPos;varying float finish;'
        shader.vertexShader =
          vars +
          'attribute float polish;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
        groundPos=vec2(position.x,-position.y);
        finish=polish;`,
          )
        shader.fragmentShader =
          vars +
          'uniform float strength;uniform sampler2D spill;uniform vec3 spillTransform;\n' +
          shader.fragmentShader
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
        float glaze=finish,grout=finish;
        float trimAA=max(.0001,.5*fwidth(groundPos.x));
        float trim=smoothstep(5.45-trimAA,5.45+trimAA,abs(mod(groundPos.x+5.7,11.4)-5.7));
        vec2 tile=groundPos/vec2(.9,.6);
        ${localFinish(y)}
        vec2 edge=abs(fract(tile+.5)-.5);
        // A pixel can span several rows but still be narrower than a
        // vertical grout line. Integrate each axis separately.
        vec2 width=max(vec2(.0001),fwidth(tile));
        vec2 mortar=(1.-smoothstep(vec2(0.),vec2(.006)+width,edge))*(.006/(.006+width));
        mortar=mix(mortar,vec2(.006),smoothstep(.4,1.,width));
        float seam=max(mortar.x,mortar.y);
        float tileRoughJitter = (fract(sin(dot(floor(tile), vec2(127.1, 311.7))) * 43758.5453) - 0.5) * 0.14;
        float floorRoughBias = tileRoughJitter;
        float floorSeam = seam * grout;
        diffuseColor.rgb*=1.-.31*floorSeam-.24*finish*glaze*trim;
        floorSeam = max(floorSeam, trim);
        vec2 spillUV=(groundPos*spillTransform.z+spillTransform.xy)/vec2(textureSize(spill,0));
        diffuseColor.rgb*=texture2D(spill,spillUV).rgb*1.52;
        ${
          y === 6
            ? `
        // Blue-grey stone setts on the North Gate landing; pale paired inlays
        // continue across the apron between the south mall and the bridge.
        vec2 apron=groundPos-vec2(-3.75,-94.2);
        if(abs(apron.x)<23.9 && groundPos.y < -80. && groundPos.y> -111.2){
          vec2 grid=apron/vec2(6.,5.4);
          vec2 line=abs(fract(grid+.5)-.5);
          vec2 extent=max(fwidth(grid),vec2(.0001));
          vec2 cut=(1.-smoothstep(vec2(.006),.017+extent,line))*(.023/(.023+extent));
          vec2 rim=(1.-smoothstep(vec2(.001),.003+extent,abs(line-.027)))*(.004/(.004+extent));
          float groove=max(cut.x,cut.y);
          float fine=max(rim.x,rim.y);
          vec3 slate=vec3(.109,.174,.267);
          diffuseColor.rgb*=mix(slate,vec3(.93,.91,.85),max(groove,fine*.74));
          glaze=.34;
        }`
            : ''
        }
        `,
            )
            .replace(
              '#include <roughnessmap_fragment>',
              `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + floorRoughBias * finish, 0.14, 0.96);
        roughnessFactor = mix(roughnessFactor, 0.94, clamp(floorSeam * 1.15, 0.0, 1.0));
        float stonePolish = smoothstep(0.08, 0.24, min(finish, glaze));
        roughnessFactor = mix(max(roughnessFactor, 0.78), roughnessFactor, stonePolish);`,
            )
            .replace(
              '#include <normal_fragment_maps>',
              T.ShaderChunk.normal_fragment_maps.replace('normalScale', '(normalScale * mix(0.12, 1.0, stonePolish))'),
            )
            .replace(
              '#include <opaque_fragment>',
              `
        #include <opaque_fragment>
        float reflectionMask = 1.0 - clamp(floorSeam * 1.25, 0.0, 1.0);
        if (strength > 0.0 && finish > 0.1 && glaze > 0.0 && (1.0 - floorSeam) > 0.15 && reflectionMask > 0.0) {
          float fresnel=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
          gl_FragColor.a=-glaze*clamp(.27+.2*fresnel-.23*roughnessFactor,.07,.4)*reflectionMask;
        }`,
            )
      }
      scene.add(floor)
    }
  }
  const islands = areas.filter((a) => a.style === 'platform')
  return (p: Pos) => {
    const y = levels[floorIndex(p.y, p)]
    const on =
      !viewport?.fast &&
      Math.abs(p.y - y) < 2.9 &&
      !islands.some((a) => a.y === y && contains(a, p.x, p.z, 1)) &&
      (y !== 0 ||
        areas.some(
          (a) =>
            a.y === y && ['mall', 'hall', 'gallery', 'paid'].includes(a.style) && contains(a, p.x, p.z, 14),
        ))
    for (const floor of floors) floor.active.value = on && floor.y === y ? 1 : 0
    return on ? y : null
  }
}

function stationEnvironment() {
  const width = 512, height = 256
  const data = new Uint16Array(width * height * 4)
  const half = T.DataUtils.toHalfFloat
  const opaque = half(1)
  function pixel(x: number, y: number, r: number, g: number, b: number) {
    const i = (y * width + x) * 4
    data[i] = half(r)
    data[i + 1] = half(g)
    data[i + 2] = half(b)
    data[i + 3] = opaque
  }

  // DataTexture is unflipped: v=0 is the nadir, v=1 the zenith.
  const horizon = height / 2
  for (let y = 0; y < height; y++) {
    const elevation = Math.sin(Math.PI * ((y + 0.5) / height - 0.5))
    const glow = (1 - Math.abs(elevation)) ** (elevation > 0 ? 2 : 5)
    for (let x = 0; x < width; x++) {
      if (elevation > 0) pixel(x, y, 0.04 + 0.51 * glow, 0.08 + 0.4 * glow, 0.22 + 0.4 * glow)
      else {
        const bounce = 0.04 * (1 + elevation) * Math.cos(8 * Math.PI * (x + 0.5) / width)
        pixel(x, y, 0.12 + glow * 0.43 + bounce, 0.11 + glow * 0.37, 0.14 + glow * 0.48 - bounce)
      }
    }
  }

  const rng = random(141)
  for (let x = 0; x < width; x += 16) {
    const roof = horizon + 5 + Math.floor(21 * rng())
    const w = 7 + Math.floor(8 * rng())
    const gold = rng() < 0.58
    for (let y = horizon - 4; y < roof; y++) {
      const band = y % 3 === 0
      for (let col = 0; col < w; col++) {
        if (band && col % 3 && rng() < 0.76) {
          const l = 1.4 + 1.2 * rng()
          if (gold) pixel(x + col, y, l, l * 0.76, l * 0.42)
          else pixel(x + col, y, l * 0.51, l * 0.86, l)
        } else pixel(x + col, y, 0.045, 0.069, 0.12)
      }
    }
  }

  // Project straight canopy strips onto the sphere. The near and far
  // banks have different angular widths and alternate colour temperatures.
  for (let x = 0; x < width; x++) {
    const azimuth = (x % 128) - 63.5
    if (Math.abs(azimuth) > 54 || x % 32 < 2) continue
    const cos = Math.cos(azimuth * Math.PI / height)
    for (const slope of [0.66, 1.8]) {
      const y = horizon + Math.round(Math.atan(slope * cos) * height / Math.PI)
      const warm = (x < 128 || (x >= 256 && x < 384)) === (slope > 1)
      for (let dy = -1; dy <= (slope > 1 ? 2 : 1); dy++) {
        if (warm) pixel(x, y + dy, 6.5, 5.55, 4.12)
        else pixel(x, y + dy, 3.2, 4.12, 4.85)
      }
    }
  }
  const env = new T.DataTexture(data, width, height, T.RGBAFormat, T.HalfFloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.wrapS = T.RepeatWrapping
  env.colorSpace = T.LinearSRGBColorSpace
  env.minFilter = env.magFilter = T.LinearFilter
  env.generateMipmaps = false
  env.needsUpdate = true
  return env
}

export function light(scene: T.Scene, viewport?: RenderSettings, bakedKey?: readonly [number, number, number]) {
  const initial = resolveLightingZone(start, false)
  const fog = new T.FogExp2(initial.fogColor, initial.fogDensity)
  scene.fog = fog
  const hemi = new T.HemisphereLight(...initial.hemi)
  const sun = new T.DirectionalLight(...initial.sun)
  if (bakedKey) sun.position.set(...bakedKey)
  else sun.position.set(-86, 60, -43)
  const fill = new T.DirectionalLight(...initial.fill)
  fill.position.set(...fillDirection)
  sun.castShadow = !bakedKey
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 0.3, far: 95 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00013
  sun.shadow.normalBias = 0.026
  sun.shadow.radius = 2.7
  sun.shadow.intensity = 0.84
  scene.add(hemi, sun, sun.target, fill)
  const sky = new T.Mesh(
    new T.SphereGeometry(1000, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){
    dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 dir;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.8,93.1)))*1937.32);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 v=normalize(dir);
      float h=max(0.,v.y);
      vec3 col=mix(vec3(.048,.052,.10),vec3(.011,.025,.065),smoothstep(-.01,.20,h));
      col=mix(col,vec3(.0016,.004,.014),sqrt(h));
      vec2 uv=v.xz/(h+.125)*vec2(.75,2.9);
      float cloud=noise(uv*2.)*.52+noise(uv*5.)*.25+noise(uv*12.)*.13+noise(uv*24.)*.06;
      col+=vec3(.034,.026,.026)*smoothstep(.37,.78,cloud)*pow(1.-h,1.6);
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  )
  sky.userData.cameraIgnore = true
  sky.material.userData.nightSky = true
  sky.renderOrder = -20
  sky.frustumCulled = false
  scene.add(sky)
  scene.environment = stationEnvironment()
  scene.environmentIntensity = initial.envIntensity
  const lamps = Array.from({ length: 4 }, () => {
    const lamp = new T.PointLight(initial.point[0], 0, 12, 2)
    scene.add(lamp)
    return lamp
  })
  const accents = landmarkLighting(scene)
  const key = new T.Color(), alternate = new T.Color(), tint = new T.Color()
  let prev: number | undefined
  let shelter = 1, height = initial.pointHeight, power = initial.point[2]
  const lightOffset = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3()
  const indoor = new T.Vector3(...indoorKey)
  return (time: number, p: Pos, inCar = false, exhibit?: ExhibitCue) => {
    if (viewport && !bakedKey) {
      const size = viewport.fast ? 1024 : viewport.width * viewport.height > 4_000_000 ? 4096 : 2048
      sun.shadow.mapSize.set(size, size)
      sun.shadow.radius = 2.7 * size / 4096
    }
    const zone = resolveLightingZone(p, inCar)
    const dt = prev === undefined ? Infinity : Math.max(0, time - prev)
    prev = time
    const blend = T.MathUtils.damp(0, 1, 4.5, dt)
    hemi.color.lerp(tint.setHex(zone.hemi[0]), blend)
    hemi.groundColor.lerp(tint.setHex(zone.hemi[1]), blend)
    hemi.intensity = T.MathUtils.lerp(hemi.intensity, zone.hemi[2], blend)
    sun.color.lerp(tint.setHex(zone.sun[0]), blend)
    sun.intensity = T.MathUtils.lerp(sun.intensity, zone.sun[1], blend)
    fill.color.lerp(tint.setHex(zone.fill[0]), blend)
    fill.intensity = T.MathUtils.lerp(fill.intensity, zone.fill[1], blend)
    fog.color.lerp(tint.setHex(zone.fogColor), blend)
    fog.density = T.MathUtils.lerp(fog.density, zone.fogDensity, blend)
    scene.environmentIntensity = T.MathUtils.lerp(scene.environmentIntensity, zone.envIntensity, blend)
    key.lerp(tint.setHex(zone.point[0]), blend)
    alternate.lerp(tint.setHex(zone.point[1]), blend)
    power = T.MathUtils.lerp(power, zone.point[2], blend)
    height = T.MathUtils.lerp(height, zone.pointHeight, blend)
    accents(time, dt, p, inCar, exhibit)

    // A baked direction stays registered to the atlas. Real-time maps still
    // follow the visitor, snapping in light space at the actual texel size.
    if (!bakedKey) {
      const cover = zone.id === 'outdoorDusk' ? 0 : 1
      shelter = T.MathUtils.lerp(shelter, cover, blend)
      if (Math.abs(cover - shelter) < 1e-4) shelter = cover
      lightOffset.set(-19, 26, -14).lerp(indoor, shelter)
      right.crossVectors(sun.shadow.camera.up, lightOffset).normalize()
      up.crossVectors(lightOffset, right).normalize()
      const centre = sun.target.position.set(p.x, p.y, p.z)
      const pitch = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x
      const u = centre.dot(right), v = centre.dot(up)
      centre.addScaledVector(right, Math.round(u / pitch) * pitch - u)
      centre.addScaledVector(up, Math.round(v / pitch) * pitch - v)
      sun.position.copy(centre).add(lightOffset)
      const near = 1 + shelter * 22.9
      if (sun.shadow.camera.near !== near) {
        sun.shadow.camera.near = near
        sun.shadow.camera.far = 95 - shelter * 45
        sun.shadow.camera.updateProjectionMatrix()
      }
    }
    // Four active local pools. Blend away the trailing edge before changing
    // the grid cell, instead of creating a light for every luminaire.
    const gx = p.x / 6 - 0.5,
      gz = p.z / 8 - 0.5
    const ceiling = Math.min(height, lampHeightLimit(zone, p.x, p.z))
    for (let i = 0; i < lamps.length; i++) {
      const u = Math.floor(gx) + (i % 2), v = Math.floor(gz) + (i >> 1)
      const lamp = lamps[(u & 1) + 2 * (v & 1)]
      let weight = (1 - Math.abs(gx - u)) * (1 - Math.abs(gz - v))
      const x = 3 + 6 * u, z = 4 + 8 * v
      const h = Math.min(ceiling, lampHeightLimit(zone, x, z))
      lamp.position.set(x, p.y + h, z)
      // The next vertical cell can fall directly on a diagonal belt.
      // Fade its contribution before the metal treads intersect the lamp.
      const q = lamp.position
      for (const r of localRamps(q.x, q.z)) {
        if (!onRamp(r, q.x, q.z, 0.22)) continue
        weight *= T.MathUtils.smoothstep(Math.abs(q.y - rampY(r, q.x, q.z)), 0.67, 2.13)
      }
      lamp.color.copy((u + v) % 3 === 0 ? key : alternate)
      // Preserve illuminance when a low slab cuts the damped height short.
      lamp.intensity = weight * power * (h / height) ** 2
    }
  }
}
