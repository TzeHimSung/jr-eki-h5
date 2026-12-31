import { footprint, type CityEnvelope, type Point, type StreetMap } from '../../../core/world.ts'

function boxRing(x0: number, z0: number, x1: number, z1: number): Point[] {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}

function octagonRing(cx: number, cz: number, r: number): Point[] {
  const pts: Point[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8
    pts.push([+(cx + Math.cos(a) * r).toFixed(2), +(cz + Math.sin(a) * r).toFixed(2)])
  }
  return pts
}

function boatHullRing(cx: number, cz: number, rx: number, rz: number, n = 14): Point[] {
  const pts: Point[] = []
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n
    // Pointed eye/boat-hull plan honoring Rafael Vinoly's Tokyo International Forum Glass Hall
    const x = cx + Math.cos(a) * rx
    const z = cz + Math.sin(a) * rz * (0.86 + 0.14 * Math.abs(Math.sin(a)))
    pts.push([+x.toFixed(2), +z.toFixed(2)])
  }
  return pts
}

// Use base y = 25 so controller.ts skips Rapier camera-boom extrusion (if (y > 24) continue)
// while src/core/map.ts renders every architectural footprint cleanly on the 2D Atlas and Minimap.
function envelope(id: string, top: number, ring: Point[]): CityEnvelope {
  return { ...footprint(25, ring), ring, top, id }
}

function rectEnvelope(id: string, x0: number, z0: number, x1: number, z1: number, top: number): CityEnvelope {
  return envelope(id, top, boxRing(x0, z0, x1, z1))
}

function centerRect(id: string, cx: number, cz: number, w: number, d: number, top: number): CityEnvelope {
  return rectEnvelope(id, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, top)
}

export const tokyoBuildings: CityEnvelope[] = [
  // --- Tokyo Station Historic 335 m Marunouchi Red-Brick Building & Twin Domes ---
  rectEnvelope('marunouchi-brick-station', -24, -167.5, 0, 167.5, 28),
  envelope('marunouchi-north-dome', 35, octagonRing(-14, -108, 13.8)),
  envelope('marunouchi-south-dome', 35, octagonRing(-14, 108, 13.8)),

  // --- Marunouchi West District Landmarks (Walkable Podiums + Towers) ---
  rectEnvelope('shin-marunouchi-bldg', -194, -88, -142, -36, 198),
  rectEnvelope('marunouchi-bldg', -194, 36, -142, 88, 180),
  rectEnvelope('marunouchi-terrace', -246, -84, -214, -44, 92),
  rectEnvelope('nijubashi-square', -246, 44, -214, 84, 150),
  rectEnvelope('marunouchi-oazo', -194, -184, -138, -130, 160),
  rectEnvelope('kitte-marunouchi-podium', -130, 84, -76, 148, 31),
  rectEnvelope('tokyo-bldg-tokia', -130, 148, -68, 186, 164),
  centerRect('jp-tower-shaft', -168, 152, 46, 50, 200),
  rectEnvelope('brick-square-ichigokan', -194, 182, -136, 236, 26),
  envelope('tokyo-intl-forum', 60, boatHullRing(-102, 221, 31, 33)),
  rectEnvelope('marunouchi-3-1-redevelopment', -214, 249, -162, 295, 18),

  // --- Yaesu & Tokiwabashi East Landmarks (including 2026-12 Real Construction Status!) ---
  rectEnvelope('grantokyo-north-daimaru', 234, -126, 276, -76, 205),
  rectEnvelope('grantokyo-south-tower', 234, 76, 276, 126, 205),
  centerRect('tekko-building', 268, -162, 40, 42, 120),
  centerRect('sapia-tower', 258, -218, 38, 44, 166),
  centerRect('tokiwabashi-tower', 272, -304, 48, 52, 212),
  centerRect('torch-tower-2026', 232, -392, 64, 64, 277),
  centerRect('tofrom-yaesu-tower', 342, -52, 54, 52, 250),
  centerRect('tofrom-yaesu-front', 332, -108, 32, 34, 52),
  centerRect('midtown-yaesu', 342, 54, 54, 52, 240),
  centerRect('yaesu-core-2026', 347, 152, 64, 76, 38),

  // --- Surrounding Otemachi / Marunouchi / Nihombashi / Kyobashi Metropolitan Blocks ---
  centerRect('otemachi-west-1', -268, -190, 48, 48, 195),
  centerRect('otemachi-west-2', -272, -108, 46, 52, 178),
  centerRect('marunouchi-west-3', -278, 108, 48, 48, 172),
  centerRect('yurakucho-west-4', -264, 210, 44, 52, 168),
  centerRect('otemachi-north-5', -168, -248, 46, 48, 174),
  centerRect('yurakucho-south-6', -168, 272, 48, 46, 165),
  centerRect('nihombashi-east-1', 438, -220, 50, 50, 185),
  centerRect('nihombashi-east-2', 448, -110, 48, 54, 168),
  centerRect('yaesu-east-3', 452, 6, 48, 52, 176),
  centerRect('kyobashi-east-4', 444, 118, 50, 52, 162),
  centerRect('kyobashi-east-5', 436, 232, 48, 50, 148),
]

export const tokyoStreetMap: StreetMap = {
  roads: [
    // Gyoko-dori Imperial Ceremonial Avenue (Tokyo Station -> Imperial Palace)
    {
      width: 38,
      points: [
        [-480, 0],
        [-28, 0],
      ],
    },
    // Daimyo-Koji Avenue (separating Marunouchi Plaza/KITTE from Shin-Maru/Maru Bldg/OAZO)
    {
      width: 24,
      points: [
        [-128, -380],
        [-128, 360],
      ],
    },
    // Marunouchi Nakadori Illumination Boulevard (432 m+ north-south pedestrian avenue)
    {
      width: 18,
      points: [
        [-204, -380],
        [-204, 360],
      ],
    },
    // Uchibori-dori (Imperial Palace Moat Ring Road)
    {
      width: 34,
      points: [
        [-332, -380],
        [-332, 360],
      ],
    },
    // Marunouchi North & South Forecourt Transit Loops
    {
      width: 16,
      points: [
        [-128, -124],
        [-52, -124],
        [-52, -62],
        [-128, -62],
      ],
    },
    {
      width: 16,
      points: [
        [-128, 62],
        [-52, 62],
        [-52, 124],
        [-128, 124],
      ],
    },
    // Eitai-dori (North Arterial across Otemachi -> Nihombashi -> TOKYO TORCH)
    {
      width: 28,
      points: [
        [-480, -248],
        [520, -248],
      ],
    },
    // Kajibashi-dori (South Arterial past Tokyo International Forum & YAESU CORE)
    {
      width: 26,
      points: [
        [-480, 266],
        [520, 266],
      ],
    },
    // Sotobori-dori (Major Yaesu Boulevard with 3 Signalized Crosswalks)
    {
      width: 44,
      points: [
        [258, -420],
        [258, 360],
      ],
    },
    // Yaesu-dori (Eastbound Boulevard from Yaesu Central -> Nihombashi / Kyobashi)
    {
      width: 32,
      points: [
        [258, 0],
        [520, 0],
      ],
    },
    // Sakura-dori (North of TOFROM YAESU)
    {
      width: 18,
      points: [
        [258, -86],
        [520, -86],
      ],
    },
    // Chuo-dori (Nihombashi / Kyobashi Spine)
    {
      width: 26,
      points: [
        [404, -380],
        [404, 360],
      ],
    },
  ],
  parks: [
    // Imperial Palace Wadakura Moat (water)
    {
      type: 'water',
      points: boxRing(-520, -320, -366, 300),
    },
    // Wadakura Fountain Park & Outer Palace Garden
    {
      type: 'park',
      points: boxRing(-366, -150, -318, 150),
    },
    // Marunouchi Central Plaza Reflecting Pool (water)
    {
      type: 'water',
      points: boxRing(-103, -11, -85, 11),
    },
    // Marunouchi North & South Station Plaza Lawns
    {
      type: 'park',
      points: boxRing(-102, -48, -74, -22),
    },
    {
      type: 'park',
      points: boxRing(-102, 22, -74, 48),
    },
    // KITTE 6F Garden Rooftop Greenery
    {
      type: 'park',
      points: boxRing(-126, 88, -78, 144),
    },
    // Mitsubishi Ichigokan & Brick Square Red-Brick Courtyard Garden
    {
      type: 'park',
      points: boxRing(-184, 188, -158, 226),
    },
    // TOKYO TORCH Park Illuminated Koi Pond (water) & Twin Urban Lawns
    {
      type: 'water',
      points: boxRing(212, -308, 230, -288),
    },
    {
      type: 'park',
      points: boxRing(204, -272, 218, -256),
    },
    {
      type: 'park',
      points: boxRing(224, -336, 238, -320),
    },
  ],
}
