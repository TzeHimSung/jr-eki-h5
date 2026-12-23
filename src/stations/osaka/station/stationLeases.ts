import type { Lease } from '../districts/interiors/retail-print.ts'

// Directory-facing order, by building wing and floor. The exact dimensions
// of individual leases are inferred; IDs are stable across geometry changes.
type Directory = {
  y: number
  face: number
  faces?: readonly number[]
  sideStores?: Partial<Record<number, Lease[]>>
  backFinish?: 'warmStone'
  stores: Lease[]
}
export const stationLeases = {
  northWest: {
    y: 6,
    face: 2,
    backFinish: 'warmStone',
    stores: [
      ['KALDI COFFEE FARM', 'grocery', '#1d3353'],
      ['H&F BELX', 'coffee'],
      ['TRUFFLE mini', 'bakery'],
      ['meeth', 'perfume'],
      ['miramira', 'bags'],
      ['Aiam', 'perfume'],
      ['GOLDY', 'bags'],
      ['AND THE FRIET', 'grocery'],
      ['G Butters’', 'patisserie'],
      ['伊右衛門カフェ', 'coffee'],
    ],
  },
  northWestCosmetics: {
    y: 6,
    face: 0,
    backFinish: 'warmStone',
    stores: [
      ['STARBUCKS COFFEE', 'coffee'],
      ['OSAJI', 'perfume', '#ebe6db', '#3d3830'],
      ['SuiSavon', 'perfume'],
      ['Laline', 'perfume', '#f8f4f3', '#6f4f43'],
      ['IPSA', 'perfume', '#e8e8e8', '#1d1d1d'],
      ['john masters organics', 'perfume', '#403a31', '#fcf2e0'],
      ['hince', 'perfume'],
      ['DIPTYQUE', 'perfume', '#1f2122', '#fff'],
      ['SABON', 'perfume', '#67695e', '#eadca4'],
      ['JO MALONE LONDON', 'perfume', '#f7f3eb', '#202022'],
    ],
  },
  northEast: {
    y: 6,
    face: 2,
    backFinish: 'warmStone',
    stores: [
      ['ROKU OSAKA', 'dress', '#48403c'],
      ['365', 'bags', '#b5a992', '#262323'],
      ['CLANE', 'dress', '#e9e4db', '#363634'],
      ['MAISON SPECIAL', 'dress', '#332f2d'],
    ],
  },
  northEastDoor: {
    y: 6,
    face: 0,
    stores: [['lululemon', 'knit', '#b63442']],
  },
  lucuaFacing: {
    y: 6,
    face: 0,
    stores: [
      ['PAPABUBBLE', 'chocolate', '#352b32'],
      ['BYREDO', 'perfume', '#eeeae6', '#151515'],
      ['Ameri VINTAGE', 'dress'],
      ['CITYSHOP', 'dress', '#25464f'],
      ['OMMO', 'knit'],
      ['DECOUVERTE', 'bags'],
      ['FRAY I.D', 'tailor', '#514940'],
      ['ATTISESSION', 'knit', '#161616'],
      ['Mila Owen', 'dress', '#f8ede2', '#684342'],
    ],
  },
  southCosmetics: {
    y: 6,
    face: 2,
    stores: [
      ['RMK', 'perfume', '#fff', '#2c3030'],
      ['IPSA', 'perfume'],
      ['YSL BEAUTY', 'perfume', '#151516', '#ebceb1'],
      ['SK-II', 'perfume', '#922031', '#fff'],
      ['KANEBO', 'perfume', '#eee', '#111'],
      ['CLARINS', 'perfume'],
      ['CLINIQUE', 'perfume', '#b5cfba', '#141e18'],
      ['SHISEIDO', 'perfume', '#b20e2b', '#fff'],
      ['Dior', 'perfume', '#201f22', '#fff'],
      ['NARS', 'perfume', '#111', '#fff'],
      ['LANCÔME', 'perfume', '#17161b', '#ecd9ca'],
    ],
  },
  links: {
    y: 6,
    face: 0,
    stores: [
      ['AINZ & TULPE', 'perfume', '#dc2f5b', '#fff'],
      ['UNIQLO', 'knit', '#be2226', '#fff'],
      ['BURGER KING', 'takeaway', '#9d2620', '#ffe8b1'],
    ],
  },
  yodobashi: {
    y: 6,
    face: 3,
    stores: [
      ['ヨドバシカメラ', 'camera', '#b92329', '#fff'],
      ['デジタル一眼', 'camera'],
      ['交換レンズ', 'camera'],
      ['写真用品', 'camera'],
    ],
  },
  barchica: { y: 6, face: 0, stores: [['猿田彦珈琲', 'coffee', '#163751']] },
  umest: {
    y: 0,
    face: 1,
    faces: [1, 3],
    backFinish: 'warmStone',
    stores: [
      ['串かつ 松葉', 'bento', '#7c2b1e'],
      ['HUB', 'coffee', '#1e3528'],
      ['たこ家道頓堀くくる', 'bento', '#9e2524'],
      ['焼肉さつま', 'bento', '#42261e'],
      ['赤福', 'wagashi', '#7a332d'],
      ['ビアードパパ', 'bakery', '#c48b22'],
      ['7-ELEVEN Heart-in', 'grocery', '#ecf3ee', '#127349'],
    ],
    sideStores: {
      3: [
        ['串かつ 松葉', 'bento', '#7c2b1e'],
        ['HUB', 'coffee', '#1e3528'],
        ['たこ家道頓堀くくる', 'bento', '#9e2524'],
        ['焼肉さつま', 'bento', '#42261e'],
      ],
    },
  },
  southTimepieces: {
    y: 0,
    face: 2,
    stores: [
      ['ROLEX', 'watches', '#25483a', '#e0bc66'],
      ['OMEGA', 'watches', '#88222b', '#fff'],
      ['FREDERIQUE CONSTANT', 'watches'],
      ['BULOVA', 'watches'],
      ['Cartier', 'watches', '#97252d'],
      ['LeSportsac', 'bags'],
    ],
  },
  shinSouth: {
    y: 0,
    face: 2,
    stores: [
      ['はなだこ', 'bento'],
      ['釜たけうどん', 'bento'],
      ['笑卵', 'bento'],
      ['御座候', 'wagashi'],
      ['A-1 BAKERY', 'bakery'],
      ['しんきょう', 'bento'],
    ],
  },
  shinNorth: {
    y: 0,
    face: 0,
    stores: [
      ['PRONTO', 'coffee'],
      ['おおさかぐりる', 'bento'],
      ['洋食＆ビール 自由亭', 'bento'],
      ['しおや', 'bento'],
      ['えき亭', 'bento'],
    ],
  },
  crost: {
    y: -6,
    face: 0,
    stores: [
      ['TOKYO SHIRTS', 'tailor'],
      ['SUIT SELECT', 'tailor'],
      ['フォルクス', 'watches'],
      ['八百富写真機店', 'camera'],
      ['Anker Store', 'electronics'],
      ['7-ELEVEN Heart-in', 'grocery', '#ecf3ee', '#127349'],
    ],
  },
  hanshinNorth: {
    y: -6,
    face: 0,
    backFinish: 'warmStone',
    stores: [
      ['551蓬莱', 'bento', '#bb1c31'],
      ['RF1', 'bento', '#2c5c3b'],
      ['喜八洲総本舗', 'wagashi', '#6b3a24'],
      ['ケーニヒスクローネ', 'bakery', '#8b5e2c'],
    ],
  },
  hanshinSouth: {
    y: -6,
    face: 2,
    backFinish: 'warmStone',
    stores: [
      ['堂島ロール Canvas', 'bakery', '#c48636'],
      ['＆アールグレイ', 'coffee', '#234257'],
      ['CHIHIRO the FINANCIER', 'wagashi', '#7a5a38'],
      ['ニュー太陽ノ塔パーラー', 'coffee', '#8c362e'],
    ],
  },
} satisfies Record<string, Directory>
export type DirectoryKey = keyof typeof stationLeases
