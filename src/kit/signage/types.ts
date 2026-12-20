export type Ink = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export type ArrowDir =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'upLeft'
  | 'upRight'
  | 'downLeft'
  | 'downRight'
  | 'turnLeft'
  | 'turnRight'
  | 'uturnLeft'
  | 'uturnRight'

export type PictogramKind =
  | 'train'
  | 'shinkansen'
  | 'stairs'
  | 'escalatorUp'
  | 'escalatorDown'
  | 'elevator'
  | 'wheelchair'
  | 'restroom'
  | 'restroomM'
  | 'restroomF'
  | 'restroomMulti'
  | 'locker'
  | 'info'
  | 'ticket'
  | 'airplane'
  | 'bus'
  | 'taxi'
  | 'ic'
  | 'exit'
  | 'noEntry'

export interface SignHardwareTheme {
  readonly frame: number
  readonly cabinet: number
  readonly rod: number
}

export interface SignTheme extends SignHardwareTheme {
  readonly bg: string
  readonly bgLo: string
  readonly fg: string
  readonly sub: string
  readonly accent: string
  readonly accentInk: string
  readonly rule: string
  readonly topStripe?: string
}

export interface LineBadgeSpec {
  readonly code: string
  readonly bg: string
  readonly fg: string
  readonly band: string
  readonly bandLo: string
  readonly bandInk: string
  readonly jp: string
  readonly en: string
}

export interface OperatorBadgeSpec {
  readonly label: string
  readonly bg: string
  readonly fg: string
  readonly shape: 'square' | 'circle' | 'pill'
  readonly ring?: string
  readonly monogram?: 'jr'
}
