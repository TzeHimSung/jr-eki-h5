// Official 2026-12-15 real-world color, badge and theme tokens for Osaka Station
// and the surrounding Umeda interchange and commercial districts.

export type JrLineCode = 'O' | 'A' | 'B' | 'G' | 'F' | 'H' | 'P' | 'Q' | 'R' | 'S' | 'T'

export type LineSpec = {
  readonly code: JrLineCode
  readonly bg: string
  readonly fg: string
  readonly band: string
  readonly bandLo: string
  readonly bandInk: string
  readonly jp: string
  readonly en: string
}

export const JR = {
  exitBg: '#ffd400',
  exitBgHi: '#ffdf33',
  exitInk: '#14161a',
  darkBg: '#181b20',
  darkBgHi: '#22262e',
  darkInk: '#f8f7f2',
  darkMuted: '#c8cdd4',
  whiteBg: '#faf9f2',
  whiteBgLo: '#f2efe2',
  whiteInk: '#14161a',
  whiteRule: '#1d2026',
  green: '#007a3d',
  greenHi: '#008c47',
  pickupGreen: '#00685b',
  jrBlue: '#173b84',
  frame: 0x262930,
  cabinet: 0x3b3e46,
  rod: 0x454a52,
  diffuser: 0xdbd9cf,
  led: {
    express: '#ff4b45',
    specialRapid: '#35a3ff',
    rapid: '#ffa033',
    local: '#7be06b',
    amber: '#ffba42',
    clock: '#e8ecff',
    bezel: '#15171b',
    grid: '#0c0d10',
  },
} as const

export const JR_LINES: Record<JrLineCode, LineSpec> = {
  O: {
    code: 'O',
    bg: '#d62a20',
    fg: '#ffffff',
    band: '#ce3320',
    bandLo: '#bb2919',
    bandInk: '#fff8e9',
    jp: '大阪環状線',
    en: 'Osaka Loop Line',
  },
  A: {
    code: 'A',
    bg: '#0072bc',
    fg: '#ffffff',
    band: '#0072bc',
    bandLo: '#005d9b',
    bandInk: '#fff9ee',
    jp: 'JR京都線・JR神戸線',
    en: 'JR Kyoto / Kobe Line',
  },
  B: {
    code: 'B',
    bg: '#00acd1',
    fg: '#ffffff',
    band: '#00acd1',
    bandLo: '#008fae',
    bandInk: '#ffffff',
    jp: '湖西線',
    en: 'Kosei Line',
  },
  G: {
    code: 'G',
    bg: '#f3c11d',
    fg: '#14161a',
    band: '#f3c11d',
    bandLo: '#dfb010',
    bandInk: '#14161a',
    jp: 'JR宝塚線',
    en: 'JR Takarazuka Line',
  },
  F: {
    code: 'F',
    bg: '#476f8f',
    fg: '#ffffff',
    band: '#476f8f',
    bandLo: '#395b77',
    bandInk: '#fff9ee',
    jp: 'おおさか東線',
    en: 'Osaka Higashi Line',
  },
  H: {
    code: 'H',
    bg: '#e4007f',
    fg: '#ffffff',
    band: '#e4007f',
    bandLo: '#c4006d',
    bandInk: '#ffffff',
    jp: 'JR東西線',
    en: 'JR Tozai Line',
  },
  P: {
    code: 'P',
    bg: '#003d7c',
    fg: '#ffffff',
    band: '#003d7c',
    bandLo: '#002e5e',
    bandInk: '#ffffff',
    jp: 'JRゆめ咲線',
    en: 'JR Yumesaki Line',
  },
  Q: {
    code: 'Q',
    bg: '#00a650',
    fg: '#ffffff',
    band: '#00a650',
    bandLo: '#008a42',
    bandInk: '#ffffff',
    jp: '大和路線',
    en: 'Yamatoji Line',
  },
  R: {
    code: 'R',
    bg: '#f39800',
    fg: '#14161a',
    band: '#f39800',
    bandLo: '#d98700',
    bandInk: '#14161a',
    jp: '阪和線',
    en: 'Hanwa Line',
  },
  S: {
    code: 'S',
    bg: '#0068b7',
    fg: '#ffffff',
    band: '#0068b7',
    bandLo: '#005596',
    bandInk: '#ffffff',
    jp: '関西空港線',
    en: 'Kansai Airport Line',
  },
  T: {
    code: 'T',
    bg: '#d87a96',
    fg: '#ffffff',
    band: '#d87a96',
    bandLo: '#bc627e',
    bandInk: '#ffffff',
    jp: '和歌山線',
    en: 'Wakayama Line',
  },
}

export type OperatorBadgeId =
  | JrLineCode
  | 'JR'
  | 'M16'
  | 'T20'
  | 'Y11'
  | 'METRO'
  | 'HK'
  | 'HK-K'
  | 'HK-T'
  | 'HK-Y'
  | 'HS'
  | 'H44'
  | 'BUS'
  | 'TAXI'

export type OperatorBadgeStyle = {
  readonly label: string
  readonly bg: string
  readonly fg: string
  readonly shape: 'square' | 'circle' | 'pill'
  readonly ring?: string
}

export const OPERATOR_BADGES: Record<OperatorBadgeId, OperatorBadgeStyle> = {
  O: { label: 'O', bg: JR_LINES.O.bg, fg: JR_LINES.O.fg, shape: 'square' },
  A: { label: 'A', bg: JR_LINES.A.bg, fg: JR_LINES.A.fg, shape: 'square' },
  B: { label: 'B', bg: JR_LINES.B.bg, fg: JR_LINES.B.fg, shape: 'square' },
  G: { label: 'G', bg: JR_LINES.G.bg, fg: JR_LINES.G.fg, shape: 'square' },
  F: { label: 'F', bg: JR_LINES.F.bg, fg: JR_LINES.F.fg, shape: 'square' },
  H: { label: 'H', bg: JR_LINES.H.bg, fg: JR_LINES.H.fg, shape: 'square' },
  P: { label: 'P', bg: JR_LINES.P.bg, fg: JR_LINES.P.fg, shape: 'square' },
  Q: { label: 'Q', bg: JR_LINES.Q.bg, fg: JR_LINES.Q.fg, shape: 'square' },
  R: { label: 'R', bg: JR_LINES.R.bg, fg: JR_LINES.R.fg, shape: 'square' },
  S: { label: 'S', bg: JR_LINES.S.bg, fg: JR_LINES.S.fg, shape: 'square' },
  T: { label: 'T', bg: JR_LINES.T.bg, fg: JR_LINES.T.fg, shape: 'square' },
  JR: { label: 'JR', bg: '#0072bc', fg: '#ffffff', shape: 'square' },
  M16: { label: 'M16', bg: '#e5171f', fg: '#ffffff', shape: 'circle', ring: '#ffffff' },
  T20: { label: 'T20', bg: '#522886', fg: '#ffffff', shape: 'circle', ring: '#ffffff' },
  Y11: { label: 'Y11', bg: '#0078ba', fg: '#ffffff', shape: 'circle', ring: '#ffffff' },
  METRO: { label: 'M', bg: '#1663b8', fg: '#ffffff', shape: 'circle', ring: '#ffffff' },
  HK: { label: 'HK', bg: '#5b1a29', fg: '#f8f2e4', shape: 'square' },
  'HK-K': { label: '神', bg: '#0075c2', fg: '#ffffff', shape: 'circle' },
  'HK-T': { label: '宝', bg: '#ee861c', fg: '#ffffff', shape: 'circle' },
  'HK-Y': { label: '京', bg: '#008f5d', fg: '#ffffff', shape: 'circle' },
  HS: { label: 'HS', bg: '#005bac', fg: '#ffffff', shape: 'square' },
  H44: { label: 'H44', bg: '#e4007f', fg: '#ffffff', shape: 'square' },
  BUS: { label: 'BUS', bg: '#0f4c81', fg: '#ffffff', shape: 'pill' },
  TAXI: { label: 'TAXI', bg: '#1e2228', fg: '#ffd400', shape: 'pill' },
}

export type SignThemeId =
  | 'jrDark'
  | 'jrExit'
  | 'jrWhite'
  | 'jrGreen'
  | 'umedaExit'
  | 'umedaTransit'
  | 'osc'
  | 'oscLight'
  | 'daimaru'
  | 'lucua'
  | 'metro'
  | 'hankyu'
  | 'hankyuDept'
  | 'hanshin'
  | 'hanshinDept'
  | 'whity'
  | 'diamor'
  | 'grandFront'
  | 'grandGreen'
  | 'links'
  | 'kitte'
  | 'inogate'
  | 'herbis'
  | 'hep'
  | 'sky'
  | 'bus'
  | 'alert'

export type SignTheme = {
  readonly bg: string
  readonly bgLo: string
  readonly fg: string
  readonly sub: string
  readonly accent: string
  readonly accentInk: string
  readonly rule: string
  readonly frame: number
  readonly cabinet: number
  readonly rod: number
  readonly topStripe?: string
}

export const SIGN_THEMES: Record<SignThemeId, SignTheme> = {
  jrDark: {
    bg: '#181b20',
    bgLo: '#13161b',
    fg: '#f8f7f2',
    sub: '#cfd3da',
    accent: '#ffd400',
    accentInk: '#14161a',
    rule: '#4a505c',
    frame: 0x262930,
    cabinet: 0x383c44,
    rod: 0x454a52,
  },
  jrExit: {
    bg: '#ffd400',
    bgLo: '#f2c600',
    fg: '#14161a',
    sub: '#24272e',
    accent: '#14161a',
    accentInk: '#ffd400',
    rule: '#1c1f24',
    frame: 0x262930,
    cabinet: 0x383c44,
    rod: 0x454a52,
  },
  jrWhite: {
    bg: '#faf9f2',
    bgLo: '#f1eee2',
    fg: '#14161a',
    sub: '#393e46',
    accent: '#14161a',
    accentInk: '#faf9f2',
    rule: '#262930',
    frame: 0x262930,
    cabinet: 0x383c44,
    rod: 0x454a52,
  },
  jrGreen: {
    bg: '#007a3d',
    bgLo: '#006633',
    fg: '#ffffff',
    sub: '#dff4e8',
    accent: '#ffffff',
    accentInk: '#007a3d',
    rule: '#5db384',
    frame: 0x22382c,
    cabinet: 0x2c4537,
    rod: 0x454a52,
  },
  umedaExit: {
    bg: '#ffd200',
    bgLo: '#f0c200',
    fg: '#14161a',
    sub: '#23262c',
    accent: '#14161a',
    accentInk: '#ffd200',
    rule: '#1f2228',
    frame: 0x2a2d33,
    cabinet: 0x3c4048,
    rod: 0x4a4f58,
  },
  umedaTransit: {
    bg: '#1e2228',
    bgLo: '#171a20',
    fg: '#f7f7f2',
    sub: '#cbd0d8',
    accent: '#ffd200',
    accentInk: '#14161a',
    rule: '#49505c',
    frame: 0x2a2d33,
    cabinet: 0x3c4048,
    rod: 0x4a4f58,
  },
  osc: {
    bg: '#2b2928',
    bgLo: '#22201f',
    fg: '#f5f2ea',
    sub: '#cfc9bc',
    accent: '#d6b87c',
    accentInk: '#221f1c',
    rule: '#635c53',
    frame: 0x363331,
    cabinet: 0x46423f,
    rod: 0x56524e,
    topStripe: '#d6b87c',
  },
  oscLight: {
    bg: '#f4f1e8',
    bgLo: '#eae5d8',
    fg: '#23201e',
    sub: '#4f4943',
    accent: '#2b2928',
    accentInk: '#f4f1e8',
    rule: '#9c9487',
    frame: 0x3c3734,
    cabinet: 0x4e4844,
    rod: 0x5c5752,
    topStripe: '#7d6e5a',
  },
  daimaru: {
    bg: '#4e3f35',
    bgLo: '#3e322a',
    fg: '#fbf7ef',
    sub: '#e2d6c3',
    accent: '#e4c792',
    accentInk: '#2e241d',
    rule: '#8b7764',
    frame: 0x3b2f27,
    cabinet: 0x4b3d33,
    rod: 0x5c4f44,
    topStripe: '#d8b880',
  },
  lucua: {
    bg: '#191a1d',
    bgLo: '#121316',
    fg: '#ffffff',
    sub: '#d2d4d9',
    accent: '#ffffff',
    accentInk: '#191a1d',
    rule: '#50535a',
    frame: 0x232428,
    cabinet: 0x32343a,
    rod: 0x484b52,
  },
  metro: {
    bg: '#1c2026',
    bgLo: '#15191e',
    fg: '#ffffff',
    sub: '#ccd2db',
    accent: '#e5171f',
    accentInk: '#ffffff',
    rule: '#49525e',
    frame: 0x2b3038,
    cabinet: 0x3b414b,
    rod: 0x4b525e,
  },
  hankyu: {
    bg: '#5b1a29',
    bgLo: '#481320',
    fg: '#fbf7ee',
    sub: '#e7d5b7',
    accent: '#e6cd94',
    accentInk: '#3d101b',
    rule: '#98636d',
    frame: 0x3a141e,
    cabinet: 0x4c1b27,
    rod: 0x5a4648,
    topStripe: '#d9bc82',
  },
  hankyuDept: {
    bg: '#342722',
    bgLo: '#291e1a',
    fg: '#faf6ee',
    sub: '#dfd2be',
    accent: '#e4c890',
    accentInk: '#2a1e1a',
    rule: '#7b6659',
    frame: 0x2d221e,
    cabinet: 0x3d302a,
    rod: 0x584c45,
    topStripe: '#c9aa70',
  },
  hanshin: {
    bg: '#005bac',
    bgLo: '#00498c',
    fg: '#ffffff',
    sub: '#d9ebfc',
    accent: '#ffd200',
    accentInk: '#14161a',
    rule: '#5b99d4',
    frame: 0x1b3450,
    cabinet: 0x244468,
    rod: 0x4b5b6b,
  },
  hanshinDept: {
    bg: '#21483b',
    bgLo: '#19392e',
    fg: '#fbf8ef',
    sub: '#d7e5dc',
    accent: '#dec282',
    accentInk: '#1b352c',
    rule: '#5d8476',
    frame: 0x1d382f,
    cabinet: 0x294b40,
    rod: 0x4c5d56,
    topStripe: '#d8bc7e',
  },
  whity: {
    bg: '#f7f4ec',
    bgLo: '#ebe6d9',
    fg: '#1f2328',
    sub: '#4b5159',
    accent: '#0078ba',
    accentInk: '#ffffff',
    rule: '#a8a296',
    frame: 0x3a3e45,
    cabinet: 0x4b5058,
    rod: 0x5c626b,
    topStripe: '#0078ba',
  },
  diamor: {
    bg: '#f3efe4',
    bgLo: '#e7e0d0',
    fg: '#252930',
    sub: '#525761',
    accent: '#bfa46d',
    accentInk: '#201c16',
    rule: '#b4a58a',
    frame: 0x353942,
    cabinet: 0x464b56,
    rod: 0x5c616c,
    topStripe: '#bfa46d',
  },
  grandFront: {
    bg: '#26292e',
    bgLo: '#1e2126',
    fg: '#ffffff',
    sub: '#cfd4dc',
    accent: '#c8cdd2',
    accentInk: '#1c1f24',
    rule: '#5c626c',
    frame: 0x545a62,
    cabinet: 0x676e77,
    rod: 0x7a828c,
  },
  grandGreen: {
    bg: '#222524',
    bgLo: '#1a1d1c',
    fg: '#f8f8f4',
    sub: '#cbd1cc',
    accent: '#a8b84e',
    accentInk: '#181c14',
    rule: '#515954',
    frame: 0x2e3330,
    cabinet: 0x3f4542,
    rod: 0x545b57,
    topStripe: '#a8b84e',
  },
  links: {
    bg: '#1e2024',
    bgLo: '#16181c',
    fg: '#ffffff',
    sub: '#d2d5dc',
    accent: '#b51624',
    accentInk: '#ffffff',
    rule: '#52565e',
    frame: 0x292b30,
    cabinet: 0x3a3d44,
    rod: 0x4e525a,
    topStripe: '#b51624',
  },
  kitte: {
    bg: '#302a26',
    bgLo: '#25201d',
    fg: '#f7f3ea',
    sub: '#d6ccbc',
    accent: '#d4b886',
    accentInk: '#26201a',
    rule: '#726558',
    frame: 0x3c342f,
    cabinet: 0x4e443e,
    rod: 0x625850,
    topStripe: '#d4b886',
  },
  inogate: {
    bg: '#1d2024',
    bgLo: '#16181c',
    fg: '#f7f7f4',
    sub: '#cdd1d8',
    accent: '#ffd400',
    accentInk: '#14161a',
    rule: '#505660',
    frame: 0x2a2d32,
    cabinet: 0x3b3f46,
    rod: 0x4f545d,
  },
  herbis: {
    bg: '#2e2620',
    bgLo: '#241d18',
    fg: '#fbf7ee',
    sub: '#dfd0ba',
    accent: '#e5ca95',
    accentInk: '#261e17',
    rule: '#756250',
    frame: 0x3a3028,
    cabinet: 0x4c4036,
    rod: 0x605246,
    topStripe: '#c9aa72',
  },
  hep: {
    bg: '#cf232a',
    bgLo: '#b31b22',
    fg: '#ffffff',
    sub: '#ffdede',
    accent: '#ffffff',
    accentInk: '#cf232a',
    rule: '#eb8387',
    frame: 0x2c2d32,
    cabinet: 0x3c3e44,
    rod: 0x52555c,
  },
  sky: {
    bg: '#343b44',
    bgLo: '#292f37',
    fg: '#f5f7fa',
    sub: '#cbd4df',
    accent: '#b8c4d0',
    accentInk: '#1e242b',
    rule: '#687483',
    frame: 0x505a66,
    cabinet: 0x64707e,
    rod: 0x7b8896,
  },
  bus: {
    bg: '#0f4c81',
    bgLo: '#0b3c67',
    fg: '#ffffff',
    sub: '#d7e7f6',
    accent: '#ffd400',
    accentInk: '#14161a',
    rule: '#4f82b0',
    frame: 0x26323e,
    cabinet: 0x344352,
    rod: 0x4a5b6b,
  },
  alert: {
    bg: '#c2291f',
    bgLo: '#a32018',
    fg: '#ffffff',
    sub: '#ffe2dd',
    accent: '#ffffff',
    accentInk: '#c2291f',
    rule: '#e88b84',
    frame: 0x2a2526,
    cabinet: 0x3a3234,
    rod: 0x4d4648,
  },
}
