import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import { formatClock } from '../../kit/rail/timetable.ts'
import { tokyoManifest } from './manifest.ts'
import { tokyoWorld } from './world.ts'
import { openGraphics } from './runtime.ts'

export function enter(visit: Visit) {
  return startGame(visit, {
    world: tokyoWorld,
    japanese: tokyoManifest.japanese,
    mapTitle: tokyoManifest.mapTitle,
    area: tokyoManifest.region,
    home: tokyoManifest.home,
    audio: tokyoManifest.audio,
    clockText: (time) => formatClock(18 * 60 + 18, time),
    openGraphics,
  })
}
