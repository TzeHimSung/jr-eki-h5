import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import { formatClock } from '../../kit/rail/timetable.ts'
import { shinjukuManifest } from './manifest.ts'
import { shinjukuWorld } from './world.ts'
import { openGraphics } from './runtime.ts'

export function enter(visit: Visit) {
  return startGame(visit, {
    world: shinjukuWorld,
    japanese: shinjukuManifest.japanese,
    mapTitle: shinjukuManifest.mapTitle,
    area: shinjukuManifest.region,
    home: shinjukuManifest.home,
    audio: shinjukuManifest.audio,
    clockText: (time) => formatClock(18 * 60 + 18, time),
    openGraphics,
  })
}
