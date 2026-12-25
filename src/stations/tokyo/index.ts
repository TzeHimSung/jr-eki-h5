import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import { tokyoManifest } from './manifest.ts'
import { installTokyoRailHooks } from './rail/rail.ts'
import { tokyoClockText } from './rail/timetable.ts'
import { openGraphics } from './runtime.ts'
import { tokyoWorld } from './world.ts'

export function enter(visit: Visit) {
  installTokyoRailHooks()
  return startGame(visit, {
    world: tokyoWorld,
    japanese: tokyoManifest.japanese,
    mapTitle: tokyoManifest.mapTitle,
    area: tokyoManifest.region,
    home: tokyoManifest.home,
    audio: tokyoManifest.audio,
    clockText: tokyoClockText,
    openGraphics,
  })
}
