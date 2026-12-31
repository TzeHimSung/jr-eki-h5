import * as T from 'three'
import type { RenderSettings } from '../../../core/resolution.ts'
import { cabinLayer } from '../../../core/lift.ts'
import { tessellate } from '../../../core/surface.ts'
import { contains, inRing, onRamp, rampY, within, type Point, type Pos } from '../../../core/world.ts'
import { canvas, random } from '../../../core/art.ts'
import soffits from '../generated/soffits.json' with { type: 'json' }
import {
  areas,
  fixtures,
  floorIndex,
  levels,
  localRamps,
  obstacles,
  surfaces,
} from '../world.ts'
import { CONCOURSE_ZONES, MARUNOUCHI_BUILDING } from './concourseLayout.ts'
import { platforms } from '../rail/railProfiles.ts'

// =============================================================================
// 1. BAKED FLOOR LIGHTMAP & AMBIENT OCCLUSION (per elevation level)
// =============================================================================
function bakeFloor(y: number, bounds: T.Box3) {
  // Preserve a consistent texel grid across slabs with a 16 px filter gutter.
  const scale = 2048 / 1536
  if (bounds.isEmpty() || !Number.isFinite(bounds.min.x) || !Number.isFinite(bounds.max.x)) {
    const texture = canvas(16, 16, (c) => {
      c.fillStyle = y < 0 ? '#bdb5ad' : y === 0 ? '#b7b2ae' : '#bfc4c9'
      c.fillRect(0, 0, 16, 16)
    })
    texture.colorSpace = T.NoColorSpace
    texture.flipY = false
    return { texture, transform: new T.Vector3(8, 8, scale) }
  }
  const start = (v: number) => 16 * Math.floor((v * scale) / 16) - 16
  const end = (v: number) => 16 * Math.ceil((v * scale) / 16) + 16
  // Tessellated floor geometry lies in local XY with local Y = -world Z.
  const x = -start(bounds.min.x)
  const z = -start(-bounds.max.y)
  const width = x + end(bounds.max.x)
  const height = z + end(-bounds.min.y)

  const texture = canvas(width, height, (c) => {
    c.fillStyle = y < 0 ? '#bdb5ad' : y === 0 ? '#b5b0ac' : '#bfc5cb'
    c.fillRect(0, 0, width, height)
    c.setTransform(scale, 0, 0, scale, x, z)

    // Soft ambient occlusion shadows under solid fixtures and retail blocks.
    for (const a of [...obstacles, ...fixtures].filter((item) => item.y === y)) {
      c.fillStyle = '#48403d'
      c.shadowColor = '#191c28'
      c.shadowBlur = 4
      if (a.ring) {
        c.beginPath()
        for (const [rx, rz] of a.ring) c.lineTo(rx, rz)
        c.closePath()
        c.fill()
      } else {
        c.fillRect(a.x0, a.z0, a.x1 - a.x0, a.z1 - a.z0)
      }
    }
    c.shadowBlur = 0

    function wash(wx: number, wz: number, r: number, color: string) {
      const g = c.createRadialGradient(wx, wz, 0, wx, wz, r)
      g.addColorStop(0, color)
      g.addColorStop(1, '#ffaa4400')
      c.fillStyle = g
      c.fillRect(wx - r, wz - r, 2 * r, 2 * r)
    }

    if (y === 0) {
      // Golden architectural floodlight spill along the 335 m Marunouchi west facade
      for (let wz = -162; wz <= 162; wz += 12) {
        wash(-25.5, wz, 11.5, '#ffca7e8a')
      }
      // Signature bright warm rings beneath the North & South Octagonal Domes + Phase 7 Gallery & Hotel 1F Wings
      const nd = MARUNOUCHI_BUILDING.northDome
      const sd = MARUNOUCHI_BUILDING.southDome
      wash(nd.x, nd.z, 17, '#ffe8b8cc')
      wash(sd.x, sd.z, 17, '#ffe8b8cc')
      wash(-13, -138, 16, '#ffe4c4b4')
      wash(-13, -156, 16, '#ffe4c4b4')
      wash(-13, 138, 18, '#ffebc0cc')
      wash(-13, 156, 18, '#ffebc0cc')
      // Warm glow framing the Central Royal Portico, Central Gate Hall & 1F Tokaido Shinkansen Grand Waiting Lounge
      wash(-28, 0, 15, '#ffd48eb4')
      wash(-12, 0, 14, '#ffe5b8a0')
      wash(149, -43, 14, '#fff2d8b4')
      // Luminous Yaesu GrandRoof white sail canopy spill along x in [184, 198]
      for (let wz = -124; wz <= 124; wz += 14) {
        wash(191, wz, 12, '#f4eedf92')
      }
      // Subtle Marunouchi Plaza lantern warmth along the ceremonial central axis & west square
      for (let wx = -110; wx <= -34; wx += 14) {
        wash(wx, -16, 11, '#ffd89a56')
        wash(wx, 16, 11, '#ffd89a56')
      }
      wash(-94, 0, 14, '#ffe5b864')
      // KITTE Marunouchi 1F & TOKIA 1F Galleria warm washes
      wash(-105, 116, 22, '#fff0d0b8')
      wash(-112, 168, 22, '#ffdfb0a8')
      wash(-84, 168, 20, '#ffe8c496')
      // Phase 4 Marunouchi West: Gyoko West, Shin-Maru, Maru Cube, Nakadori Illumination, OAZO, Brick Square & Intl Forum
      for (const gx of [-136, -162, -186]) wash(gx, 0, 16, '#ffe4b470')
      wash(-168, -62, 24, '#ffeec8b0')
      wash(-168, 62, 24, '#fff2d2c0')
      for (let nz = -168; nz <= 232; nz += 36) wash(-204, nz, 18, '#ffdc9886')
      // Phase 8 Gyoko West Royal Axis, Wadakura Fountain Park, Marunouchi Terrace & Nijubashi Square washes
      for (const gx of [-234, -264, -294, -322]) wash(gx, 0, 18, '#ffe4b47c')
      wash(-339, -39, 26, '#90dcff9a')
      wash(-356, 0, 22, '#ffe0a488')
      wash(-339, 39, 22, '#ffe2b076')
      wash(-228, -64, 24, '#ffd2a4a8')
      wash(-228, 64, 24, '#ffecd0b0')
      wash(-166, -157, 24, '#eef4ffb0')
      wash(-168, 209, 22, '#ffe0a888')
      wash(-102, 221, 28, '#e8f4ffc0')
      // East Yaesu Promenade, Daimaru 1F, GranTokyo South 1F, TOFROM 1F Penetration Passageway, & Tokyo Midtown Yaesu 1F
      wash(248, -100, 26, '#fff2d6c0')
      wash(248, 100, 26, '#eaf4ffc0')
      for (let wz = -96; wz <= 116; wz += 24) wash(305, wz, 13, '#ffe8c870')
      wash(342, -52, 22, '#fff0d8b0')
      wash(342, 54, 22, '#fff0d8b0')
      // Nihombashi Exit, Sapia Tower, TOKYO TORCH Park Koi Pond, Otemachi Forest & Tokiwabashi 1F Lobby warm washes
      for (let wz = -342; wz <= -146; wz += 26) wash(218, wz, 16, '#ffe4be74')
      wash(221, -296, 18, '#ffdfb096')
      wash(268, -304, 24, '#ffe6b8b0')
      wash(-172, -202, 24, '#d8f2d896')
    }

    if (y === -6) {
      // Highlight Tokyo Station's three iconic B1F meeting plazas + First Ave & Yaechika hubs
      const sb = CONCOURSE_ZONES.silverBell
      const sq = CONCOURSE_ZONES.squareZero
      const wp = CONCOURSE_ZONES.wheelPlaza
      wash(sb.x, sb.z, 15, '#ffe6abd0')
      wash(sq.x, sq.z, 16, '#fff0cbc4')
      wash(wp.x, wp.z, 13, '#ffe0a8c2')
      // First Ave Nozomi Plaza, Character Street & Ramen Street warm accents
      wash(188, 0, 16, '#fff0c8b8')
      wash(182, -74, 15, '#ffe6a8b0')
      wash(182, 74, 15, '#ffcca0a8')
      // Yaechika Main Avenue, Daimaru B1 Hoppe Town & Metro M17 / Gyoko Gallery / KITTE B1 / Bus Terminal Area A & B washes
      wash(238, -96, 24, '#fff0d0b8')
      for (const yx of [226, 252, 278]) wash(yx, 0, 14, '#ffecd0b0')
      wash(-56, 0, 16, '#ffe4e0a0')
      for (const gx of [-102, -120, -136]) wash(gx, 0, 12, '#fff0d8a8')
      wash(-104, 106, 22, '#fff0d4b0')
      wash(-98, 168, 26, '#ffe4b8b8')
      wash(-168, -62, 24, '#ffeed2a8')
      wash(-168, -110, 16, '#e6f2ffa8')
      wash(-166, -157, 22, '#fff0d8a8')
      wash(-168, 62, 24, '#ffeed2a8')
      wash(-102, 216, 24, '#e8f4ffa8')
      wash(342, -52, 22, '#e6f4ffa8')
      wash(342, 54, 22, '#e6fff4a8')
      // Phase 10 Tokyo Metro 6-Station B1 Mega-Interchange washes (Otemachi, Nijubashimae C10, Yurakucho Y18, Nihombashi, Kyobashi)
      wash(-168, -216, 28, '#ddf0ffb8')
      wash(-170, 130, 26, '#d4ffeeb0')
      wash(-160, 196, 22, '#ffeed4a8')
      wash(-110, 260, 24, '#fff2c8b0')
      wash(336, -96, 24, '#ffe8c4b0')
      wash(336, 98, 24, '#ffe2b8b0')
    }

    if (y === -12) {
      wash(342, -52, 22, '#e0f0ffa8')
      wash(342, 54, 22, '#e0f8f4a8')
    }

    // Regular warm overhead concourse washes on indoor & deep underground areas
    for (const a of areas.filter(
      (area) => area.y === y && ['hall', 'paid', 'underground'].includes(area.style),
    )) {
      for (let gx = a.x0 + 3; gx < a.x1; gx += 6) {
        for (let gz = a.z0 + 4; gz < a.z1; gz += 8) {
          if (contains(a, gx, gz)) wash(gx, gz, 4.8, '#ffe9c682')
        }
      }
    }

    // Elevated platform canopy, 2F GrandRoof Deck, and deep underground platform overhead lighting washes
    if (y === 6 || y === 10) {
      for (const p of platforms) {
        if (p.y !== y) continue
        for (let gz = p.zFrom + 8; gz <= p.zTo - 8; gz += 12) {
          wash(p.x, gz, 6.2, '#f8f2e488')
        }
      }
      if (y === 6) {
        for (let gz = -112; gz <= 112; gz += 13) {
          wash(196, gz, 12, '#fff0d49a')
        }
        wash(-104, 116, 24, '#fff0d498')
        wash(214, -124, 18, '#fff2d8a8')
        wash(255, -100, 26, '#fff2d8b8')
        wash(214, 124, 18, '#eaf4ffa8')
        wash(255, 100, 26, '#eaf4ffb8')
        wash(342, -52, 22, '#fff0d8a8')
        wash(342, 54, 22, '#ffebd0b8')
        // Phase 7 2F Marunouchi Heritage Interiors (Gallery 2F & Hotel 2F + Dome Overlook Balconies)
        wash(-13, -136, 16, '#ffe4c0b8')
        wash(-13, -155, 16, '#ffe4c0b8')
        wash(-14, -121, 10, '#ffecc6c4')
        wash(-13, 136, 18, '#ffedc4cc')
        wash(-13, 155, 18, '#ffedc4cc')
        wash(-14, 121, 10, '#ffedc4cc')
        // Phase 11 186 m Marunouchi 2F Grand Heritage Spine (Toraya Tokyo, Imperial Axis Grand Lounge, Bar Oak & Inner Dome Balconies)
        for (let sz = -84; sz <= 84; sz += 14) {
          wash(-12, sz, 15, Math.abs(sz) <= 24 ? '#ffefc8d0' : '#ffe4bcb8')
        }
        wash(-14, -95, 10, '#ffebc4c4')
        wash(-14, 95, 10, '#ffebc4c4')
      }
    }
    if (y === 22) {
      // 6F KITTE Garden & 5F Marunouchi Building Observatory Terrace warm boardwalk glow
      for (const [gx, gz] of [
        [-84, 96],
        [-84, 122],
        [-84, 140],
        [-106, 94],
        [-124, 116],
        [-148, 48],
        [-148, 76],
        [-174, 62],
      ] as const) {
        wash(gx, gz, 15, '#ffe2b086')
      }
    }
    if (y === 26) {
      // 7F Shin-Marunouchi Marunouchi House & East Panoramic Terrace warm evening glow
      for (const [gx, gz] of [
        [-148, -76],
        [-148, -48],
        [-174, -62],
      ] as const) {
        wash(gx, gz, 18, '#ffe4b496')
      }
    }
    if (y === -24) {
      for (const sx of [-20, -1]) {
        for (let gz = -94; gz <= 94; gz += 12) wash(sx, gz, 7.2, '#eef5ff90')
      }
    }
    if (y === -18) {
      for (const kz of [216, 236]) {
        for (let gx = -50; gx <= 108; gx += 12) wash(gx, kz, 7.2, '#fff4ea90')
      }
    }
  })

  texture.colorSpace = T.NoColorSpace
  texture.flipY = false
  return { texture, transform: new T.Vector3(x, z, scale) }
}

// =============================================================================
// 2. TOKYO PAVING PALETTE & PROCEDURAL SHADER FINISHES
// =============================================================================
const paving: Record<string, number> = {
  square: 0xd0c2ae, // Marunouchi warm granite & Yaesu promenade
  hall: 0xd5cfc3, // Domes, Central Gate Hall, North Free Passage, GrandRoof
  paid: 0xc9c6bc, // 1F JR East concourse, B1 GRANSTA TOKYO & deep paid concourses
  underground: 0xd8ccb8, // B1 Marunouchi UG, Metro M17, Gyoko, First Avenue & Yaechika
  platform: 0xb1b4b6, // 2F/3F elevated & B4/B5 deep underground island platforms
  deck: 0xbec2c6, // Yaesu GrandRoof 2F elevated slate pedestrian deck
}

const CUSTOM_FINISH_LEVELS = new Set([-24, -18, -12, -6, 0, 6, 10, 22, 26])

export function floorProgramCacheKey(y: number): string {
  return CUSTOM_FINISH_LEVELS.has(y) ? 'tokyo-paving-' + y : 'tokyo-paving'
}

// Build GLSL platform tactile-edge strip helper for 2F (9 islands) & 3F (1 island).
function platformFinishGlsl(y: number) {
  const islands = platforms.filter((p) => p.y === y)
  const checks = islands
    .map(
      (p) =>
        `edgeDist=min(edgeDist,max(abs(p.x-(${p.x.toFixed(2)}))-(${(p.width / 2).toFixed(2)}),0.)>0.01?99.:(${(
          p.width / 2
        ).toFixed(2)})-abs(p.x-(${p.x.toFixed(2)})));`,
    )
    .join('\n')
  return `
    vec2 p=groundPos;
    tile=p/vec2(.48,.48);
    float grain=fract(dot(floor(tile),vec2(.4713,.6817)));
    float edgeDist=99.;
    ${checks}
    vec3 deckCol=mix(vec3(.78,.80,.82),vec3(.88,.89,.90),grain);
    // Crisp light granite outer coping stone along the track lip
    if(edgeDist<.44){
      tile=p/vec2(.44,.90);
      deckCol=vec3(.96,.95,.92)*(.95+.07*grain);
    }else if(edgeDist>=.68 && edgeDist<=1.04){
      // Authentic JR yellow tactile warning tiles (tenji blocks)
      vec2 dotUv=fract(p*11.5)-.5;
      float bump=1.-smoothstep(.16,.34,length(dotUv));
      deckCol=mix(vec3(1.18,.94,.16),vec3(1.30,1.06,.24),bump*.5);
    }else if(abs(edgeDist-1.08)<.045){
      // Subtle dark alignment pinstripe inside the yellow tactile strip
      deckCol*=vec3(.48,.50,.53);
    }
    diffuseColor.rgb*=deckCol;
    glaze=.05;
    grout=.58;
    trim=0.;`
}

function localFinish(y: number) {
  if (y === 0) {
    const nd = MARUNOUCHI_BUILDING.northDome
    const sd = MARUNOUCHI_BUILDING.southDome
    return `
    vec2 p=groundPos;
    // 1. Marunouchi North & South Octagonal Dome Star-Inlay Marble/Granite
    vec2 dN=p-vec2(${nd.x.toFixed(2)},${nd.z.toFixed(2)});
    vec2 dS=p-vec2(${sd.x.toFixed(2)},${sd.z.toFixed(2)});
    vec2 dDome=length(dN)<length(dS)?dN:dS;
    float rDome=length(dDome);
    if(rDome<13.4 && p.x>-24.2 && p.x<0.02){
      float ang=atan(dDome.y,dDome.x);
      float sector=mod(floor((ang+3.14159265)/(3.14159265/8.)),2.);
      float spoke=abs(fract((ang+3.14159265)/(3.14159265/8.))-.5);
      vec3 cream=vec3(1.04,1.00,.91);
      vec3 charcoal=vec3(.24,.25,.28);
      vec3 warmGray=vec3(.76,.72,.65);
      vec3 col=cream;
      if(rDome<3.6){
        col=cream*1.03;
      }else if(rDome<4.45){
        col=charcoal;
      }else if(rDome<7.85){
        col=mix(charcoal,cream,sector);
        if(spoke<.045) col=warmGray;
      }else if(rDome<8.35){
        col=charcoal;
      }else{
        vec2 radial=vec2(rDome/1.15,(ang+3.14159265)*4.5);
        float checker=mod(floor(radial.x)+floor(radial.y),2.);
        col=mix(warmGray,cream*.96,checker);
        if(abs(fract(radial.x)-.5)>.47) col=charcoal*.9;
      }
      tile=p/.62;
      float speck=fract(dot(floor(tile),vec2(.391,.713)));
      diffuseColor.rgb*=col*(.95+.08*speck);
      glaze=.76;
      grout=.42;
      trim=0.;
    }else if(p.x<= -318.){
      // 1a-0. Imperial Palace Outer Garden — Wadakura Fountain Park & Moat Waterfront Granite/Gravel
      tile=p/vec2(1.1,.75);
      tile.x+=.5*mod(floor(tile.y),2.);
      float wSpeck=fract(dot(floor(tile),vec2(.431,.673)));
      vec3 col=mix(vec3(.82,.80,.76),vec3(.92,.90,.86),wSpeck);
      if(p.x< -362.5) col=vec3(.94,.91,.85);
      else if(abs(p.y)<18. && abs(abs(p.y)-12.5)<.26) col*=vec3(.74,.72,.70);
      diffuseColor.rgb*=col;
      glaze=.12;
      grout=.62;
      trim=0.;
    }else if(p.x< -214. && abs(p.y)<=19.5){
      // 1a-1. Gyoko-dori West Imperial Ceremonial Boulevard: grand pale-cream ashlar granite with royal runners
      tile=p/vec2(1.2,.65);
      tile.x+=.5*mod(floor(tile.y),2.);
      float gSpeck=fract(dot(floor(tile),vec2(.517,.691)));
      vec3 col=mix(vec3(.91,.88,.82),vec3(1.01,.97,.90),gSpeck);
      if(abs(abs(p.y)-12.5)<.32) col*=vec3(.42,.44,.48);
      diffuseColor.rgb*=col;
      glaze=.14;
      grout=.60;
      trim=0.;
    }else if(p.x< -214. && p.y<= -44.){
      // 1a-2. Marunouchi Terrace Outdoor Pergola: crisp architectural light limestone pavers
      tile=p/vec2(.75,.75);
      float tSpeck=fract(dot(floor(tile),vec2(.419,.731)));
      diffuseColor.rgb*=mix(vec3(.88,.86,.82),vec3(.97,.95,.91),tSpeck);
      glaze=.24;
      grout=.56;
      trim=0.;
    }else if(p.x< -214. && p.y>=44.){
      // 1a-3. Marunouchi Nijubashi Square: polished European cream travertine arcade
      tile=p/vec2(.86,.86);
      float nSpeck=fract(dot(floor(tile),vec2(.391,.743)));
      diffuseColor.rgb*=vec3(1.02,.98,.91)*(.95+.08*nSpeck);
      glaze=.64;
      grout=.42;
      trim=0.;
    }else if(p.x<= -194.){
      // 1a. Marunouchi Nakadori: iconic multi-tone European Belgian cobblestone porphyry pavers (matching 1f_marunouchi_nakadori_01.jpg!)
      tile=p/vec2(.32,.26);
      tile.x+=.5*mod(floor(tile.y),2.);
      float cobble=fract(dot(floor(tile),vec2(.617,.439)));
      vec3 col=mix(vec3(.68,.63,.60),vec3(.88,.80,.74),cobble);
      if(abs(p.x+204.)>6.8) col=mix(vec3(.82,.80,.77),vec3(.92,.90,.87),cobble);
      diffuseColor.rgb*=col;
      glaze=.16;
      grout=.74;
      trim=0.;
    }else if(p.x<= -138. && p.y<= -130.){
      // 1b. Marunouchi OAZO OO Plaza: dark timber plank gallery strip beside pale grey granite tiles (matching 1f_oazo_official_01.webp!)
      bool timberStrip=p.x< -172.;
      tile=timberStrip?p/vec2(.24,1.6):p/vec2(.55,.55);
      float oSpeck=fract(dot(floor(tile),vec2(.471,.683)));
      vec3 col=timberStrip?mix(vec3(.44,.34,.27),vec3(.56,.44,.35),oSpeck):mix(vec3(.82,.84,.86),vec3(.94,.95,.96),oSpeck);
      diffuseColor.rgb*=col;
      glaze=.48;
      grout=.56;
      trim=0.;
    }else if(p.x<= -142. && p.y>= -88. && p.y<= -36.){
      // 1c. Shin-Marunouchi Building 1F Atrium: signature warm terracotta ceramic floor tiles (matching 1f_7f_shinmaru_official_02.webp!)
      tile=p/vec2(.34,.68);
      float tSpeck=fract(dot(floor(tile),vec2(.523,.619)));
      diffuseColor.rgb*=mix(vec3(.94,.76,.58),vec3(1.04,.86,.68),tSpeck);
      glaze=.52;
      grout=.54;
      trim=0.;
    }else if(p.x<= -142. && p.y>=36. && p.y<=88.){
      // 1d. Marunouchi Building 1F Maru Cube: grand cream-gold polished marble floor
      tile=p/vec2(.92,.92);
      float mSpeck=fract(dot(floor(tile),vec2(.391,.743)));
      vec3 col=vec3(1.03,.99,.92)*(.95+.08*mSpeck);
      if(abs(abs(p.x+168.)-12.)<.24 || abs(abs(p.y-62.)-14.)<.24) col*=vec3(.74,.66,.54);
      diffuseColor.rgb*=col;
      glaze=.66;
      grout=.42;
      trim=0.;
    }else if(p.x<= -136. && p.y>=182.){
      // 1e. Mitsubishi Ichigokan & Brick Square courtyard granite pavers
      tile=p/vec2(.75,.45);
      tile.x+=.5*mod(floor(tile.y),2.);
      float bSpeck=fract(dot(floor(tile),vec2(.431,.673)));
      diffuseColor.rgb*=mix(vec3(.84,.80,.75),vec3(.95,.91,.86),bSpeck);
      glaze=.14;
      grout=.62;
      trim=0.;
    }else if(p.x>= -136. && p.x<= -68. && p.y>=186.){
      // 1f. Tokyo International Forum 1F Glass Hall crisp light architectural granite
      tile=p/vec2(.95,.95);
      float fSpeck=fract(dot(floor(tile),vec2(.419,.731)));
      diffuseColor.rgb*=vec3(.93,.95,.98)*(.95+.08*fSpeck);
      glaze=.58;
      grout=.48;
      trim=0.;
    }else if(p.x>= -130. && p.x<= -68. && p.y>=148. && p.y<=186.){
      // 1f-tokia. Tokyo Building TOKIA 1F Galleria & Sunken Plaza Terrace: crisp pale European limestone
      tile=p/vec2(.78,.52);
      tile.x+=.5*mod(floor(tile.y),2.);
      float tkSpeck=fract(dot(floor(tile),vec2(.471,.691)));
      diffuseColor.rgb*=mix(vec3(.88,.86,.82),vec3(.98,.96,.92),tkSpeck);
      glaze=.34;
      grout=.56;
      trim=0.;
    }else if(p.x<= -76. && p.y>=84.){
      // 1g. KITTE Marunouchi 1F Sunlit Atrium: pale cream Japanese limestone terrazzo with subtle geometric framing
      tile=p/vec2(.88,.88);
      float kSpeck=fract(dot(floor(tile),vec2(.431,.673)));
      vec3 col=vec3(1.02,.98,.91)*(.95+.08*kSpeck);
      bool frame=abs(abs(p.x+105.)-13.)<.24 || abs(abs(p.y-115.)-19.)<.24;
      if(frame) col*=vec3(.72,.66,.58);
      diffuseColor.rgb*=col;
      glaze=.62;
      grout=.44;
      trim=0.;
    }else if(p.x< -24.){
      // 2. Marunouchi Forecourt Promenade: warm pale granite slabs + red-brick edge apron
      tile=p/vec2(1.2,.6);
      tile.x+=.5*mod(floor(tile.y),2.);
      float speck=fract(dot(floor(tile),vec2(.517,.691)));
      vec3 granite=mix(vec3(.93,.89,.83),vec3(1.03,.98,.91),speck);
      // Warm terracotta brick border band edging the 335 m brick building & Royal Portico apron
      bool brickBand=(p.x> -26.2 && abs(p.y)<166.) || (p.x> -37.5 && p.x< -27.8 && abs(p.y)<16.5 && (abs(p.y)>14.6 || p.x< -35.8));
      if(brickBand){
        tile=p/vec2(.28,.14);
        tile.x+=.5*mod(floor(tile.y),2.);
        float bNoise=fract(dot(floor(tile),vec2(.631,.417)));
        granite=mix(vec3(.74,.38,.29),vec3(.88,.48,.36),bNoise);
        grout=.82;
      }else{
        // Crisp dark granite cross-plaza joint grid along Gyoko-dori axis
        bool band=abs(mod(p.y+9.,18.)-9.)<.28 || abs(mod(p.x+10.,20.)-10.)<.28;
        if(band) granite*=vec3(.76,.75,.74);
        grout=.68;
      }
      diffuseColor.rgb*=granite;
      glaze=.08;
      trim=0.;
    }else if(p.x>= -24. && p.x<=0. && p.y>=123.){
      // 2a. The Tokyo Station Hotel 1F Classic Lobby: diagonal checkered cream & warm-ochre travertine marble!
      vec2 rot=vec2(p.x+p.y,p.x-p.y)*.7071;
      tile=rot/vec2(1.15,1.15);
      vec2 f=abs(fract(tile)-.5);
      float vein=fract(dot(floor(tile),vec2(.391,.743)));
      bool goldBand=f.x>.44 || f.y>.44;
      vec3 col=goldBand?vec3(.78,.65,.46):vec3(1.04,.99,.90)*(.95+.08*vein);
      diffuseColor.rgb*=col;
      glaze=.76;
      grout=.32;
      trim=0.;
    }else if(p.x>= -24. && p.x<=0. && p.y<= -123.){
      // 2b. Tokyo Station Gallery 1F Brick Atrium: honed charcoal museum basalt slate
      tile=p/vec2(.75,.75);
      float gSpeck=fract(dot(floor(tile),vec2(.431,.673)));
      diffuseColor.rgb*=mix(vec3(.42,.41,.40),vec3(.50,.48,.46),gSpeck);
      glaze=.46;
      grout=.52;
      trim=0.;
    }else if(p.x>=0. && p.x<=184. && p.y< -108.){
      // 3. North Free Passage: sleek light limestone with twin dark granite runner guides
      tile=p/vec2(.85,.45);
      float speck=fract(dot(floor(tile),vec2(.419,.731)));
      bool runner=abs(abs(p.y+116.)-5.8)<.32;
      vec3 col=runner?vec3(.34,.36,.40):vec3(.96,.95,.92)*(.95+.08*speck);
      diffuseColor.rgb*=col;
      glaze=.52;
      grout=.56;
      trim=0.;
    }else if(p.x>=0. && p.x<=184.){
      // 4. 1F Paid Concourse: warm granite west (JR East / GRANSTA) & sleek silver-grey east (Shinkansen)
      bool shinkansen=p.x>=95.;
      tile=p/vec2(.62,.62);
      float speck=fract(dot(floor(tile),vec2(.473,.619)));
      vec3 base=shinkansen?vec3(.88,.91,.95):vec3(.97,.94,.89);
      // Dark architectural runner borders framing the Central (z=0) and North/South (z=+/-83) main passages
      bool passageEdge=abs(abs(p.y)-11.4)<.28 || abs(abs(p.y+83.)-8.6)<.24 || abs(abs(p.y-83.)-8.6)<.24;
      if(passageEdge) base*=vec3(.36,.38,.41);
      // Warm ceramic promenade surround near GRANSTA 1F retail zones
      if(!shinkansen && abs(p.y)>24. && abs(p.y)<62. && p.x>14. && p.x<84.){
        base=vec3(1.03,.95,.84);
      }
      diffuseColor.rgb*=base*(.94+.10*speck);
      glaze=shinkansen?.60:.54;
      grout=.54;
      trim=0.;
    }else if((p.x>=214. && p.x<234. && p.y>= -108. && p.y<= -76.) || (p.x>=234. && p.x<=276. && p.y>= -124. && p.y<= -76.)){
      // 5a-0. Daimaru Tokyo 1F Confectionery Gallery: polished warm champagne-ivory marble
      tile=p/vec2(.84,.84);
      float dSpeck=fract(dot(floor(tile),vec2(.431,.673)));
      vec3 col=vec3(1.03,.99,.92)*(.95+.08*dSpeck);
      if(abs(p.y+100.)<.22) col*=vec3(.78,.68,.52);
      diffuseColor.rgb*=col;
      glaze=.64;
      grout=.42;
      trim=0.;
    }else if((p.x>=214. && p.x<234. && p.y>=76. && p.y<=124.) || (p.x>=234. && p.x<=276. && p.y>=76. && p.y<=126.)){
      // 5a-1. GranTokyo South Tower 1F Lobby: crisp silver-grey architectural granite
      tile=p/vec2(.86,.86);
      float gSpeck=fract(dot(floor(tile),vec2(.419,.713)));
      vec3 col=vec3(.94,.96,.99)*(.95+.08*gSpeck);
      if(abs(p.y-100.)<.22) col*=vec3(.56,.68,.82);
      diffuseColor.rgb*=col;
      glaze=.62;
      grout=.44;
      trim=0.;
    }else if(p.x>=214. && p.x<=296. && abs(p.y)<66.){
      // 5a. Sotobori-dori Signalized Crosswalks: crisp dark asphalt + bright white zebra crosswalk bars!
      tile=p/vec2(2.4,1.2);
      float speck=fract(dot(floor(tile),vec2(.413,.619)));
      bool zebra=mod(p.y+200.,2.8)<1.4 && p.x>219. && p.x<291.;
      vec3 col=zebra?vec3(.96,.97,.99):vec3(.24,.26,.30)*(.92+.12*speck);
      diffuseColor.rgb*=col;
      glaze=.06;
      grout=.18;
      trim=0.;
    }else if(p.x>=314.){
      // 5b. TOFROM YAESU & Tokyo Midtown Yaesu 1F Architectural Stone Galleria
      tile=p/vec2(.76,.76);
      float speck=fract(dot(floor(tile),vec2(.471,.713)));
      vec3 col=p.y<0.?vec3(.96,.97,.99):vec3(1.00,.97,.92);
      diffuseColor.rgb*=col*(.95+.08*speck);
      glaze=.60;
      grout=.46;
      trim=0.;
    }else if(p.x>=194. && p.y< -130.){
      // 5c. Nihombashi Exit Promenade & TOKYO TORCH Park warm urban granite pavers
      tile=p/vec2(.95,.55);
      tile.x+=.5*mod(floor(tile.y),2.);
      float speck=fract(dot(floor(tile),vec2(.523,.413)));
      vec3 col=mix(vec3(.86,.85,.83),vec3(.96,.94,.91),speck);
      if(abs(mod(p.y+10.,20.)-10.)<.26) col*=vec3(.78,.79,.82);
      diffuseColor.rgb*=col;
      glaze=.12;
      grout=.62;
      trim=0.;
    }else{
      // 5d. Yaesu GrandRoof sheltered promenade, East Yaesu Promenade & open forecourt
      bool sheltered=p.x<198.;
      tile=p/vec2(.9,.45);
      float speck=fract(dot(floor(tile),vec2(.523,.413)));
      vec3 col=sheltered?vec3(.96,.97,.98):vec3(.88,.89,.91);
      if(abs(mod(p.y+12.,24.)-12.)<.3) col*=vec3(.78,.80,.83);
      diffuseColor.rgb*=col*(.95+.08*speck);
      glaze=sheltered?.44:.08;
      grout=.62;
      trim=0.;
    }`
  }

  if (y === -6) {
    const sb = CONCOURSE_ZONES.silverBell
    const sq = CONCOURSE_ZONES.squareZero
    const wp = CONCOURSE_ZONES.wheelPlaza
    return `
    vec2 p=groundPos;
    tile=p/.6;
    float speck=fract(dot(floor(tile),vec2(.483,.617)));
    if(p.x< -76. && p.y>=84.){
      // B1 KITTE Granché Gourmet Gallery: warm cedar-tinted cream limestone
      tile=p/vec2(.72,.72);
      float kSpeck=fract(dot(floor(tile),vec2(.431,.673)));
      diffuseColor.rgb*=vec3(1.01,.96,.88)*(.95+.08*kSpeck);
      glaze=.58;
      grout=.46;
      trim=0.;
    }else if(p.x< -88.){
      // B1 Gyoko Underground Gallery & Shin-Maru / Maru B1 Wings: warm museum limestone + art axis runner
      tile=p/vec2(.85,.85);
      float gSpeck=fract(dot(floor(tile),vec2(.419,.713)));
      vec3 col=vec3(.96,.93,.88)*(.95+.08*gSpeck);
      if(abs(p.y)<14. && abs(abs(p.y)-9.5)<.26) col*=vec3(.52,.48,.44);
      diffuseColor.rgb*=col;
      glaze=.56;
      grout=.48;
      trim=0.;
    }else if(p.x< -44.){
      // B1 Tokyo Metro Marunouchi Line M17 & KITTE B1 Link: crisp white terrazzo + crimson Marunouchi Line guide!
      tile=p/vec2(.60,.60);
      vec3 col=vec3(.97,.98,.99)*(.96+.06*speck);
      if(p.y<52. && abs(abs(p.y)-18.)<.24) col=vec3(.94,.22,.25);
      if(p.y>=64. && abs(p.x+60.)<.26) col=vec3(.78,.58,.38);
      diffuseColor.rgb*=col;
      glaze=.60;
      grout=.46;
      trim=0.;
    }else if(p.x< -8.){
      // B1 Marunouchi Underground Free Passage & Wheel Plaza
      vec3 col=vec3(.96,.94,.90);
      float rWheel=length(p-vec2(${wp.x.toFixed(2)},${wp.z.toFixed(2)}));
      if(rWheel<6.2){
        bool ring=abs(rWheel-5.6)<.28 || abs(rWheel-3.2)<.22;
        col=ring?vec3(.42,.36,.30):vec3(1.04,.97,.86);
      }else if(abs(p.x+26.)>14.5){
        col*=vec3(.84,.83,.82);
      }
      diffuseColor.rgb*=col*(.95+.08*speck);
      glaze=.52;
      grout=.56;
      trim=0.;
    }else if(p.x<=134.){
      // B1 Paid GRANSTA TOKYO, Square Zero & Silver Bell Plaza
      vec3 col=vec3(1.03,.97,.88);
      float rBell=length(p-vec2(${sb.x.toFixed(2)},${sb.z.toFixed(2)}));
      if(rBell<7.2){
        bool ring=abs(rBell-6.6)<.30 || abs(rBell-3.4)<.24;
        col=ring?vec3(.34,.35,.39):vec3(1.08,1.03,.94);
      }else if(p.x>=${sq.x0.toFixed(1)} && p.x<=${sq.x1.toFixed(1)} && p.y>=${sq.z0.toFixed(1)} && p.y<=${sq.z1.toFixed(1)}){
        tile=p/vec2(.85,.85);
        float chk=mod(floor(tile.x)+floor(tile.y),2.);
        col=mix(vec3(.84,.81,.76),vec3(1.06,1.02,.95),chk);
      }else if(abs(p.y)<5.6){
        // Main E-W B1 Gransta promenade warm brass-trimmed runner
        bool edge=abs(abs(p.y)-5.2)<.22;
        col=edge?vec3(.56,.46,.32):vec3(1.05,1.00,.92);
      }
      diffuseColor.rgb*=col*(.94+.09*speck);
      glaze=.58;
      grout=.52;
      trim=0.;
    }else if(p.x<=214.){
      // B1 First Avenue Tokyo Station (Character Street North, Nozomi/Okashi Central, Ramen Street South, Kurobei)
      tile=p/.62;
      vec3 col=vec3(.99,.96,.91);
      if(p.x<148. && p.y<-42.){
        // Kurobei Yokocho dark Japanese cobblestone lane
        tile=p/vec2(.38,.38);
        float kGrain=fract(dot(floor(tile),vec2(.613,.397)));
        col=mix(vec3(.42,.38,.34),vec3(.56,.50,.44),kGrain);
      }else if(p.y<-40.){
        // Tokyo Character Street bright glossy cream-amber gallery floor
        col=vec3(1.04,.99,.90)*(.96+.07*speck);
      }else if(p.y>40.){
        // Tokyo Ramen Street warm terracotta-ochre promenade
        col=vec3(1.00,.90,.78)*(.95+.08*speck);
      }else{
        // Central Forecourt / Nozomi Plaza & Okashi Land bright granite
        col=vec3(.97,.97,.98)*(.95+.08*speck);
      }
      diffuseColor.rgb*=col;
      glaze=.56;
      grout=.50;
      trim=0.;
    }else if(p.x>214. && p.x<=260. && p.y<= -80.){
      // B1 Daimaru Tokyo Hoppe Town: warm golden-ivory department depachika travertine
      tile=p/.66;
      float dSpeck=fract(dot(floor(tile),vec2(.419,.691)));
      vec3 col=vec3(1.03,.97,.88)*(.95+.08*dSpeck);
      if(abs(p.y+96.)<.24) col*=vec3(.76,.64,.46);
      diffuseColor.rgb*=col;
      glaze=.62;
      grout=.44;
      trim=0.;
    }else if(p.x>=304.){
      // B1 Bus Terminal Tokyo Yaesu Area A & B Concourse: crisp transit terrazzo + blue/teal guide runner
      tile=p/vec2(.65,.65);
      float bSpeck=fract(dot(floor(tile),vec2(.419,.691)));
      vec3 col=vec3(.95,.97,.99)*(.95+.08*bSpeck);
      if(abs(p.y+56.)<.28) col=vec3(.18,.62,.90);
      if(abs(p.y-56.)<.28) col=vec3(.04,.64,.54);
      diffuseColor.rgb*=col;
      glaze=.58;
      grout=.48;
      trim=0.;
    }else{
      // B1 Yaechika Underground Mall: iconic warm terracotta tile field + circular black-and-white mosaic medallions!
      tile=p/.58;
      float ySpeck=fract(dot(floor(tile),vec2(.431,.673)));
      vec3 col=mix(vec3(.96,.85,.72),vec3(1.04,.93,.80),ySpeck);
      // Iconic Yaechika Main Avenue circular radial black-and-white stone medallions (matching b1_yaechika_01.jpg!)
      float rMed=min(min(length(p-vec2(226.,0.)),length(p-vec2(252.,0.))),length(p-vec2(278.,0.)));
      if(rMed<5.2){
        vec2 cMed=length(p-vec2(226.,0.))<5.2?vec2(226.,0.):length(p-vec2(252.,0.))<5.2?vec2(252.,0.):vec2(278.,0.);
        vec2 dMed=p-cMed;
        float ang=atan(dMed.y,dMed.x);
        float checker=mod(floor(rMed/.78)+floor((ang+3.14159265)/(3.14159265/8.)),2.);
        col=mix(vec3(.24,.26,.30),vec3(1.02,1.00,.96),checker);
        if(abs(rMed-5.0)<.22 || abs(rMed-2.2)<.16) col=vec3(.20,.22,.26);
      }else if(abs(p.y)<14. && abs(abs(p.y)-11.8)<.3){
        col=vec3(.28,.30,.34);
      }
      diffuseColor.rgb*=col;
      glaze=.60;
      grout=.48;
      trim=0.;
    }`
  }

  if (y === -12) {
    return `
    vec2 p=groundPos;
    tile=p/.62;
    float speck=fract(dot(floor(tile),vec2(.491,.637)));
    vec3 col=vec3(.92,.94,.96)*(.95+.08*speck);
    if(p.x>=310.){
      // B2 Bus Terminal Tokyo Yaesu Area A & B Boarding Lounge: sleek cool-slate terrazzo + tactile safety strip
      col=mix(vec3(.78,.81,.85),vec3(.88,.90,.92),speck);
      if(p.x>367.8 && p.x<368.3) col=vec3(1.18,.94,.18);
      else if(abs(p.x-352.)<.24) col=p.y<0.?vec3(.18,.62,.90):vec3(.04,.64,.54);
    }
    // Crimson Keiyo Line transfer floor guide along B2 moving walkway center & B2 concourse
    if(p.y>94. && p.y<214. && abs(p.x-46.5)<.26) col=vec3(.88,.22,.26);
    if(p.y>=212. && p.y<=240. && abs(p.y-226.)<.26) col=vec3(.88,.22,.26);
    // Yokosuka-Sobu blue accent stripe inside Sobu B2 Mid-Hall
    if(p.x<40. && p.y<40. && abs(p.x-9.5)<.24) col=vec3(.14,.44,.82);
    diffuseColor.rgb*=col;
    glaze=.52;
    grout=.54;
    trim=0.;`
  }

  if (y === -18) {
    return `
    vec2 p=groundPos;
    tile=p/.52;
    float grain=fract(dot(floor(tile),vec2(.4713,.6817)));
    if(p.y<120.){
      // Sobu B4F Concourse: cool architectural granite with Yokosuka-Sobu blue wayfinding runner
      vec3 col=vec3(.90,.93,.96)*(.95+.08*grain);
      if(abs(p.x+10.5)<.28) col=vec3(.12,.42,.80);
      diffuseColor.rgb*=col;
      glaze=.54;
      grout=.52;
      trim=0.;
    }else{
      // Keiyo B4F Deep E-W Island Platforms 1-4 (z = 216 & 236, halfWidth = 4.8 m)
      float d12=4.8-abs(p.y-216.);
      float d34=4.8-abs(p.y-236.);
      float edgeDist=max(d12,d34);
      vec3 deckCol=mix(vec3(.80,.81,.83),vec3(.89,.90,.91),grain);
      if(edgeDist<.44){
        deckCol=vec3(.96,.95,.92)*(.95+.06*grain);
      }else if(edgeDist>=.68 && edgeDist<=1.04){
        vec2 dotUv=fract(p*11.5)-.5;
        float bump=1.-smoothstep(.16,.34,length(dotUv));
        deckCol=mix(vec3(1.18,.94,.16),vec3(1.30,1.06,.24),bump*.5);
      }else if(abs(edgeDist-1.08)<.045){
        deckCol=vec3(.82,.20,.24);
      }
      diffuseColor.rgb*=deckCol;
      glaze=.12;
      grout=.56;
      trim=0.;
    }`
  }

  if (y === -24) {
    return `
    vec2 p=groundPos;
    tile=p/.48;
    float grain=fract(dot(floor(tile),vec2(.4713,.6817)));
    // Sobu B5F Deep N-S Island Platforms 1-4 (x = -20 & -1, halfWidth = 4.8 m)
    float d12=4.8-abs(p.x+20.);
    float d34=4.8-abs(p.x+1.);
    float edgeDist=max(d12,d34);
    vec3 deckCol=mix(vec3(.79,.82,.85),vec3(.88,.90,.92),grain);
    if(edgeDist<.44){
      deckCol=vec3(.96,.95,.92)*(.95+.06*grain);
    }else if(edgeDist>=.68 && edgeDist<=1.04){
      vec2 dotUv=fract(p*11.5)-.5;
      float bump=1.-smoothstep(.16,.34,length(dotUv));
      deckCol=mix(vec3(1.18,.94,.16),vec3(1.30,1.06,.24),bump*.5);
    }else if(abs(edgeDist-1.08)<.045){
      deckCol=vec3(.12,.42,.80);
    }
    diffuseColor.rgb*=deckCol;
    glaze=.12;
    grout=.56;
    trim=0.;`
  }

  if (y === 6) {
    return `
    if(groundPos.x< -70.){
      // KITTE Marunouchi 2F Gallery Ring: warm Kengo Kuma cedar-toned terrazzo
      vec2 p=groundPos;
      tile=p/vec2(.75,.75);
      float tone=fract(dot(floor(tile),vec2(.413,.691)));
      diffuseColor.rgb*=vec3(1.01,.96,.88)*(.95+.08*tone);
      glaze=.56;
      grout=.46;
      trim=0.;
    }else if(groundPos.x>= -24. && groundPos.x<=0. && groundPos.y>=119.){
      // The Tokyo Station Hotel 2F Classic Gallery & South Dome Balcony: European walnut parquet & champagne carpet runner
      vec2 p=groundPos;
      bool runner=p.x> -17.2 && p.x< -10.8 && p.y>125.;
      tile=runner?p/vec2(.6,.6):p/vec2(.22,1.1);
      float hTone=fract(dot(floor(tile),vec2(.419,.691)));
      vec3 col=runner?mix(vec3(.88,.82,.70),vec3(.96,.90,.78),hTone):mix(vec3(.56,.40,.28),vec3(.68,.50,.36),hTone);
      if(runner && abs(abs(p.x+14.)-3.0)<.18) col=vec3(.22,.32,.52);
      diffuseColor.rgb*=col;
      glaze=runner?.14:.42;
      grout=.44;
      trim=0.;
    }else if(groundPos.x>= -24. && groundPos.x<=0. && groundPos.y<= -119.){
      // Tokyo Station Gallery 2F Exposed 1914 Brick Hall & North Dome Balcony: museum smoked-oak wide plank flooring
      vec2 p=groundPos;
      tile=p/vec2(.26,1.8);
      tile.y+=.5*mod(floor(tile.x),2.);
      float oTone=fract(dot(floor(tile),vec2(.523,.371)));
      diffuseColor.rgb*=mix(vec3(.48,.37,.28),vec3(.60,.47,.36),oTone);
      glaze=.34;
      grout=.52;
      trim=0.;
    }else if(groundPos.x>= -22.5 && groundPos.x<= -1.5 && abs(groundPos.y)<=97.){
      // Phase 11 Marunouchi 1914 2F Grand Heritage Spine: royal-navy European hotel carpet in Central Lounge & herringbone oak in Toraya / Bar Oak!
      vec2 p=groundPos;
      if(abs(p.y)<=28.){
        tile=p/vec2(1.0,1.0);
        vec2 f=abs(fract(tile)-.5);
        float cTone=fract(dot(floor(tile),vec2(.419,.731)));
        bool goldGrid=f.x>.44 || f.y>.44 || (f.x<.09 && f.y<.09);
        vec3 col=goldGrid?vec3(.86,.74,.48):mix(vec3(.16,.24,.40),vec3(.22,.32,.52),cTone);
        if(abs(p.x+14.)<7.2 && abs(abs(p.x+14.)-6.8)<.22) col=vec3(.92,.82,.58);
        diffuseColor.rgb*=col;
        glaze=.12;
        grout=.32;
      }else{
        bool runner=p.x> -17.0 && p.x< -11.0 && abs(p.y)<92.;
        tile=runner?p/vec2(.7,.7):p/vec2(.24,1.25);
        tile.y+=.5*mod(floor(tile.x),2.);
        float wTone=fract(dot(floor(tile),vec2(.471,.683)));
        vec3 col=runner?(p.y<0.?mix(vec3(.30,.24,.22),vec3(.38,.30,.26),wTone):mix(vec3(.42,.18,.20),vec3(.54,.24,.26),wTone)):mix(vec3(.54,.39,.27),vec3(.68,.50,.36),wTone);
        if(runner && abs(abs(p.x+14.)-2.85)<.16) col=vec3(.84,.72,.44);
        diffuseColor.rgb*=col;
        glaze=runner?.14:.40;
        grout=.46;
      }
      trim=0.;
    }else if(groundPos.x>=246. && groundPos.y<= -280.){
      // Tokiwabashi Tower 2F TOKYO TORCH Terrace: warm cedar timber planks on open-air West Deck, dark walnut-stone indoors!
      vec2 p=groundPos;
      if(p.x<262.){
        tile=p/vec2(.28,1.85);
        tile.y+=.45*mod(floor(tile.x),2.);
        float grain=fract(dot(floor(tile),vec2(.537,.719)));
        diffuseColor.rgb*=mix(vec3(.74,.55,.38),vec3(.92,.71,.50),grain);
        glaze=.14;
        grout=.72;
      }else{
        tile=p/vec2(.88,.88);
        float tTone=fract(dot(floor(tile),vec2(.419,.731)));
        diffuseColor.rgb*=vec3(.88,.84,.78)*(.95+.08*tTone);
        glaze=.52;
        grout=.42;
      }
      trim=0.;
    }else if(groundPos.x>=300.){
      // TOFROM YAESU 2F Lounge & Tokyo Midtown Yaesu 2F Yaesu Public: loft timber-stone tiles
      vec2 p=groundPos;
      tile=p/vec2(.42,1.6);
      float tone=fract(dot(floor(tile),vec2(.519,.373)));
      vec3 col=p.y>0.?mix(vec3(.74,.62,.48),vec3(.86,.74,.58),tone):vec3(.96,.95,.92)*(.95+.08*tone);
      diffuseColor.rgb*=col;
      glaze=.42;
      grout=.52;
      trim=0.;
    }else if(groundPos.x>=207.5 && groundPos.x<=276. && groundPos.y>=76. || (groundPos.x>=188. && groundPos.y>=118.)){
      // GranTokyo South Tower 2F Glazed Skybridge & Panorama Gallery: cool silver-ivory granite
      vec2 p=groundPos;
      tile=p/vec2(.88,.88);
      float gTone=fract(dot(floor(tile),vec2(.419,.731)));
      vec3 col=vec3(.95,.97,1.00)*(.95+.08*gTone);
      if(abs(p.y-124.)<.22) col*=vec3(.56,.68,.82);
      diffuseColor.rgb*=col;
      glaze=.66;
      grout=.40;
      trim=0.;
    }else if((groundPos.x>=207.5 && groundPos.x<=276.) || (groundPos.x>=188. && groundPos.y<= -118.)){
      // Daimaru Tokyo 2F Glazed Skybridge & Luxury Cosmetics Gallery: gleaming champagne marble
      vec2 p=groundPos;
      tile=p/vec2(.88,.88);
      float dTone=fract(dot(floor(tile),vec2(.419,.731)));
      vec3 col=vec3(1.02,.98,.91)*(.95+.08*dTone);
      if(abs(p.y+124.)<.22) col*=vec3(.76,.66,.50);
      diffuseColor.rgb*=col;
      glaze=.66;
      grout=.40;
      trim=0.;
    }else if(groundPos.x>=184.){
      // Yaesu GrandRoof 2F Pedestrian Deck: multi-tone charcoal/silver rectangular stone pavers (matching 1f_2f_granroof_04.jpg!)
      vec2 p=groundPos;
      tile=p/vec2(.55,1.1);
      tile.y+=.5*mod(floor(tile.x),2.);
      float tone=fract(dot(floor(tile),vec2(.391,.743)));
      vec3 col=mix(vec3(.62,.64,.67),vec3(.86,.87,.89),tone);
      // Warm tactile guide strip down the center of the GrandRoof 2F promenade
      if(abs(p.x-194.2)<.19){
        vec2 dotUv=fract(p*11.5)-.5;
        float bump=1.-smoothstep(.16,.34,length(dotUv));
        col=mix(vec3(1.10,.90,.28),vec3(1.22,1.02,.36),bump*.45);
      }
      diffuseColor.rgb*=col;
      glaze=.22;
      grout=.62;
      trim=0.;
    }else{
      ${platformFinishGlsl(6)}
    }`
  }

  if (y === 10) return platformFinishGlsl(10)

  if (y === 22) {
    // 6F KITTE Garden & 5F Marunouchi Building Terrace: iconic warm cedar wooden boardwalk planking!
    return `
    vec2 p=groundPos;
    tile=p/vec2(.28,1.9);
    tile.y+=.45*mod(floor(tile.x),2.);
    float grain=fract(dot(floor(tile),vec2(.537,.719)));
    vec3 cedar=mix(vec3(.74,.55,.38),vec3(.92,.71,.50),grain);
    diffuseColor.rgb*=cedar;
    glaze=.12;
    grout=.72;
    trim=0.;`
  }

  if (y === 26) {
    // 7F Shin-Marunouchi Marunouchi House & East Panoramic Terrace: rich dark walnut/teak timber planks (matching 7f_shinmaru_official_03.webp!)
    return `
    vec2 p=groundPos;
    tile=p/vec2(.26,1.8);
    tile.y+=.5*mod(floor(tile.x),2.);
    float grain=fract(dot(floor(tile),vec2(.483,.713)));
    vec3 walnut=mix(vec3(.64,.46,.32),vec3(.82,.61,.44),grain);
    diffuseColor.rgb*=walnut;
    glaze=.24;
    grout=.68;
    trim=0.;`
  }

  return ''
}

// =============================================================================
// 3. GROUND & SOFFIT BUILDER + SSR FLOOR REFLECTION HOOK
// =============================================================================
export function ground(scene: T.Object3D, stone: T.MeshStandardMaterial, display?: RenderSettings) {
  const soffitMat = new T.MeshStandardMaterial({
    color: 0x7e8186,
    roughness: 0.85,
    metalness: 0.04,
    side: T.BackSide,
  })

  // Tessellate generated/soffits.json as the continuous B1 underside ceiling slab
  // (punched around all 7 B1<->1F stair/escalator wells, placed at y = -1.52 m so
  // suspended concourseArt lighting fixtures below -1.6 m remain fully visible).
  const b1SoffitPolys = soffits as Point[][][]
  if (b1SoffitPolys.length > 0) {
    const pos: number[] = []
    const ix: number[] = []
    for (const rings of b1SoffitPolys) {
      const { faces, points } = tessellate({ rings })
      const base = pos.length / 3
      for (const [a, b, c] of faces) ix.push(base + a, base + b, base + c)
      for (const v of points) pos.push(v.x, v.y, 0)
    }
    if (pos.length > 0) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setIndex(ix)
      geo.computeVertexNormals()
      const b1CeilingMat = new T.MeshStandardMaterial({
        color: 0xc2bcb3,
        roughness: 0.82,
        metalness: 0.04,
        side: T.BackSide,
      })
      const b1Soffit = new T.Mesh(geo, b1CeilingMat)
      b1Soffit.rotation.x = -Math.PI / 2
      b1Soffit.position.y = -1.52
      scene.add(b1Soffit)
    }
  }

  const floors = levels.map((y) => {
    const pos: number[] = []
    const uv: number[] = []
    const colors: number[] = []
    const ix: number[] = []
    const polish: number[] = []

    for (const a of surfaces.filter((s) => s.y === y)) {
      const { faces, points } = tessellate(a)
      const i = pos.length / 3
      for (const [f0, f1, f2] of faces) ix.push(i + f0, i + f1, i + f2)
      const color = new T.Color(paving[a.style] ?? 0xb8b6b0)
      const glossy = a.style === 'platform' || a.style === 'square' ? 0.08 : 1
      for (const v of points) {
        pos.push(v.x, v.y, 0)
        colors.push(color.r, color.g, color.b)
        polish.push(glossy)
        uv.push(v.x / 3.6, v.y / 3.6)
      }
    }

    if (pos.length === 0) return { active: { value: 0 }, y }

    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('polish', new T.Float32BufferAttribute(polish, 1))
    geo.setIndex(ix)
    geo.computeVertexNormals()

    // Structural underside soffit beneath 1F, 2F, and 3F slabs
    if (y >= 0) {
      const soffit = new T.Mesh(geo, soffitMat)
      soffit.rotation.x = -Math.PI / 2
      soffit.position.y = y - 0.16
      scene.add(soffit)
    }

    const m = stone.clone()
    m.vertexColors = true
    const floor = new T.Mesh(geo, m)
    floor.rotation.x = -Math.PI / 2
    floor.position.y = y + 0.003
    floor.receiveShadow = true
    geo.computeBoundingBox()

    const lights = bakeFloor(y, geo.boundingBox!)
    const active = { value: 0 }
    floor.userData.bake = lights.texture
    m.customProgramCacheKey = () => floorProgramCacheKey(y)

    // Inject local Tokyo floor patterns, baked AO/warm lighting washes, and SSR negative-alpha tagging.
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
        vec2 width=max(vec2(.0001),fwidth(tile));
        vec2 mortar=(1.-smoothstep(vec2(0.),vec2(.006)+width,edge))*(.006/(.006+width));
        mortar=mix(mortar,vec2(.006),smoothstep(.4,1.,width));
        float seam=max(mortar.x,mortar.y);
        diffuseColor.rgb*=1.-grout*.28*seam-.18*finish*glaze*trim;
        vec2 spillUV=(groundPos*spillTransform.z+spillTransform.xy)/vec2(textureSize(spill,0));
        diffuseColor.rgb*=texture2D(spill,spillUV).rgb*1.52;`,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        #include <opaque_fragment>
        if(strength>.0 && finish>.1 && glaze>0.){
          float fresnel=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
          gl_FragColor.a=-glaze*clamp(.27+.2*fresnel-.23*roughnessFactor,.07,.4);
        }`,
          )
    }
    scene.add(floor)
    return { active, y }
  })

  const reflectiveZones = areas.filter((a) => ['hall', 'paid', 'underground'].includes(a.style))
  return (pos: Pos): number | null => {
    const y = levels[floorIndex(pos.y, pos)]
    const on =
      !display?.fast &&
      Math.abs(pos.y - y) < 2.9 &&
      y <= 0 &&
      (y < 0 || reflectiveZones.some((a) => a.y === y && contains(a, pos.x, pos.z, 12)))
    for (const floor of floors) floor.active.value = on && floor.y === y ? 1 : 0
    return on ? y : null
  }
}

// =============================================================================
// 4. TOKYO 18:18 TWILIGHT SKY, LIGHTING & MARUNOUCHI GOLDEN UPLIGHTS
// =============================================================================
export function light(scene: T.Scene, display?: RenderSettings) {
  scene.fog = new T.FogExp2(0x161f36, 0.00142)

  const hemi = new T.HemisphereLight(0xb2c9f2, 0xd9a88c, 1.35)
  const sun = new T.DirectionalLight(0xffcb94, 1.45)
  sun.position.set(-84, 56, 32)
  const fill = new T.DirectionalLight(0x90b6fa, 0.85)
  fill.position.set(42, 68, -48)

  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 0.3, far: 100 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00013
  sun.shadow.normalBias = 0.026
  sun.shadow.radius = 2.6
  sun.shadow.intensity = 0.82

  // Ensure lift cabin mirrors & cabinLayer rendering receive primary global lighting.
  for (const l of [hemi, sun, fill]) l.layers.enable(cabinLayer)
  scene.add(hemi, sun, sun.target, fill)

  // Tokyo 18:18 blue-hour twilight sky dome with subtle western Imperial Palace sunset afterglow
  const sky = new T.Mesh(
    new T.SphereGeometry(1050, 48, 24),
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
          // Deep indigo-cobalt evening sky transitioning to warm Tokyo urban horizon haze
          vec3 col=mix(vec3(.058,.062,.118),vec3(.014,.032,.082),smoothstep(-.01,.22,h));
          col=mix(col,vec3(.0022,.0052,.018),sqrt(h));
          // Subtle warm rose-amber dusk afterglow toward the western horizon (-X)
          float west=max(0.,-v.x);
          col+=vec3(.075,.038,.024)*pow(west,2.2)*pow(1.-h,3.2);
          // Soft high twilight cloud wisps catching residual sunset warmth
          vec2 uv=v.xz/(h+.13)*vec2(.8,2.6);
          float cloud=noise(uv*2.)*.52+noise(uv*5.)*.25+noise(uv*12.)*.13+noise(uv*24.)*.06;
          col+=vec3(.036,.028,.030)*smoothstep(.38,.78,cloud)*pow(1.-h,1.65);
          gl_FragColor=vec4(col,1.);
        }`,
    }),
  )
  sky.userData.cameraIgnore = true
  sky.renderOrder = -20
  sky.frustumCulled = false
  scene.add(sky)

  // Procedural Tokyo evening reflection environment map (lit Marunouchi/Yaesu towers + warm brick bounce)
  const env = canvas(1024, 512, (c) => {
    const rng = random(2026)
    const g = c.createLinearGradient(0, 0, 0, 512)
    ;['#07102a', '#1e3058', '#8d8c9d', '#4f4144', '#232028'].forEach((s, i) => g.addColorStop(i / 4, s))
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 512)
    for (let x = 0; x < 1024; x += 26) {
      const y = 84 + rng() * 140
      c.fillStyle = '#1b283d'
      c.fillRect(x, y, 25, 296 - y)
      for (let v = y + 5; v < 288; v += 9) {
        for (let dx = 1; dx < 24; dx += 7) {
          c.fillStyle = rng() < 0.58 ? '#fff0c8' : '#435068'
          c.fillRect(x + dx, v, 5, 4)
        }
      }
      if (rng() < 0.55) {
        c.fillStyle = rng() < 0.55 ? '#ffca88' : '#b2d2f0'
        c.fillRect(x, 268, 22, 24)
      }
    }
    // Warm architectural uplight bands reflected in concourse stone & train glazing
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#fff5d6'
      c.fillRect(28 + i * 256, 48, 120, 22)
      c.fillRect(198 + i * 256, 98, 20, 128)
    }
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 0.4

  // 4 sliding local luminaire pools (exact Osaka bilinear-fade grid to avoid many static lights)
  const lamps = Array.from({ length: 4 }, () => {
    const lamp = new T.PointLight(0xffe2ba, 0, 13, 2)
    scene.add(lamp)
    return lamp
  })

  // 2 dedicated golden architectural floodlights tracking near the player along the Marunouchi Brick Building
  const brickWash = new T.PointLight(0xffb862, 0, 42, 1.7)
  const domeGlow = new T.PointLight(0xffd89c, 0, 32, 1.6)
  scene.add(brickWash, domeGlow)

  const cool = new T.Color(0x90aef8)
  const warm = new T.Color(0xffeed8)
  const groundOut = new T.Color(0x8e6f68)
  const groundIn = new T.Color(0xc4b7a8)
  const sunOut = new T.Color(0xffcfa0)

  const interior = areas.filter((a) => ['hall', 'paid', 'underground', 'platform'].includes(a.style))
  let inside = 0
  let prev = 0
  const lightOffset = new T.Vector3()
  const right = new T.Vector3()
  const up = new T.Vector3()

  return (time: number, pos: Pos, inLift = false) => {
    if (display) {
      const size = display.fast ? 1024 : display.width * display.height > 4_000_000 ? 4096 : 2048
      sun.shadow.mapSize.set(size, size)
      sun.shadow.radius = (2.6 * size) / 4096
    }

    const floor = levels[floorIndex(pos.y, pos)]
    const closed =
      inLift ||
      pos.y < 0 ||
      interior.some((a) => a.y === floor && within(a, pos.x, pos.z) && (!a.ring || inRing(a.ring, pos.x, pos.z)))

    inside = T.MathUtils.damp(inside, Number(closed), 4.5, Math.max(0, time - prev))
    prev = time

    hemi.intensity = 0.7 + inside * 0.78
    hemi.color.copy(cool).lerp(warm, inside)
    hemi.groundColor.copy(groundOut).lerp(groundIn, inside)
    fill.intensity = 0.36 + inside * 0.3
    sun.intensity = 0.62 + inside * 0.6
    sun.color.copy(sunOut).lerp(warm, inside)

    // Snap shadow frustum in light space to eliminate texel crawl
    lightOffset.set(-22 + inside * 12, 26, 12 - inside * 18)
    right.crossVectors(sun.shadow.camera.up, lightOffset).normalize()
    up.crossVectors(lightOffset, right).normalize()
    const centre = sun.target.position.set(pos.x, pos.y, pos.z)
    const pitch = (sun.shadow.camera.right - sun.shadow.camera.left) / sun.shadow.mapSize.x
    const su = centre.dot(right)
    const sv = centre.dot(up)
    centre.addScaledVector(right, Math.round(su / pitch) * pitch - su)
    centre.addScaledVector(up, Math.round(sv / pitch) * pitch - sv)
    sun.position.copy(centre).add(lightOffset)
    sun.shadow.camera.near = 1 + inside * 22.5
    sun.shadow.camera.updateProjectionMatrix()

    // Sliding bilinear local pools (avoiding escalator treads)
    const gx = pos.x / 6 - 0.5
    const gz = pos.z / 8 - 0.5
    for (let i = 0; i < lamps.length; i++) {
      const lamp = lamps[i]
      const u = Math.floor(gx) + (i % 2)
      const v = Math.floor(gz) + (i >> 1)
      let weight = (1 - Math.abs(gx - u)) * (1 - Math.abs(gz - v))
      lamp.position.set(3 + 6 * u, pos.y + 3.46, 4 + 8 * v)
      const q = lamp.position
      for (const r of localRamps(q.x, q.z)) {
        if (!onRamp(r, q.x, q.z, 0.22)) continue
        weight *= T.MathUtils.smoothstep(Math.abs(q.y - rampY(r, q.x, q.z)), 0.67, 2.13)
      }
      lamp.color.set((u + v) % 3 === 0 ? 0xfff8e6 : 0xffdda6)
      lamp.intensity = weight * (12 + inside * 24)
    }

    // Warm golden architectural floodlight washing the Marunouchi red brick facade near player Z
    const clampedZ = Math.max(-162, Math.min(162, pos.z))
    const nearWestBrick = pos.y >= -1 && pos.x < 24 && Math.abs(pos.z) < 185
    if (nearWestBrick) {
      const eastSide = pos.x > -2
      brickWash.position.set(eastSide ? 4.5 : -29.5, eastSide ? 11.5 : 8.5, clampedZ)
      const distFactor = 1 - T.MathUtils.smoothstep(Math.abs(pos.x - (eastSide ? 4 : -34)), 14, 48)
      brickWash.intensity = 42 * distFactor
    } else {
      brickWash.intensity = 0
    }

    // Warm interior cupola uplight inside North or South Octagonal Dome (or Royal Portico)
    const nd = MARUNOUCHI_BUILDING.northDome
    const sd = MARUNOUCHI_BUILDING.southDome
    const dNorth = Math.hypot(pos.x - nd.x, pos.z - nd.z)
    const dSouth = Math.hypot(pos.x - sd.x, pos.z - sd.z)
    if (pos.y >= -1 && (dNorth < 44 || dSouth < 44)) {
      const dome = dNorth <= dSouth ? nd : sd
      const d = Math.min(dNorth, dSouth)
      domeGlow.position.set(dome.x, 15.5, dome.z)
      domeGlow.intensity = 52 * (1 - T.MathUtils.smoothstep(d, 16, 44))
    } else if (pos.y >= -1 && Math.hypot(pos.x + 26, pos.z) < 38) {
      domeGlow.position.set(-29, 7.5, 0)
      domeGlow.intensity = 34 * (1 - T.MathUtils.smoothstep(Math.hypot(pos.x + 26, pos.z), 12, 38))
    } else {
      domeGlow.intensity = 0
    }
  }
}
