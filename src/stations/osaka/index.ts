import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import { osakaManifest } from './manifest.ts'
import * as world from './world.ts'
import { placeText } from './places.ts'
import { clockText } from './rail/rail.ts'
import { openGraphics } from './runtime.ts'
import { laboExhibit } from './station/laboExhibit.ts'

export function enter(visit: Visit) {
  return startGame(visit, {
    world,
    japanese: osakaManifest.japanese,
    mapTitle: osakaManifest.mapTitle,
    area: osakaManifest.region,
    home: osakaManifest.home,
    shortcut: { name: placeText.tokiPlaza.name, position: world.tokiPlaza },
    audio: osakaManifest.audio,
    clockText,
    exhibit:laboExhibit,
    openGraphics,
  })
}
