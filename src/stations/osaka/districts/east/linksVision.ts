import * as T from 'three'
import { canvas } from '../../../../core/art.ts'
import { boardPainter, type BoardRequest } from '../../../../core/runtime/boardQueue.ts'
import type { Pos } from '../../../../core/world.ts'
import { localMinutes } from '../../rail/rail.ts'
import { buildingScreens } from '../../station/serviceScreens.ts'
import type { OsakaBoardFace } from '../../workers/boards.worker.ts'
import { visionSite } from './linksLayout.ts'
import { linksSizes, linksSpotCount, paintLinksVision, type LinksVisionFrame } from './linksVisionPainter.ts'

export function linksVision(boards: BoardRequest<OsakaBoardFace> | undefined = buildingScreens?.boards) {
  const visit = buildingScreens
  const redraw: ((slot: number, distance: number) => void)[] = []
  function screen(name: LinksVisionFrame['screen']) {
    const phase = redraw.length
    const { w, h, copies } = linksSizes[name]
    const frame = (slot: number): LinksVisionFrame => ({
      kind: 'linksVision', screen: name, index: (slot + phase) % linksSpotCount,
    })
    const map = canvas(w, h, (c) => paintLinksVision(c, frame(0)))
    if (copies > 1) map.wrapS = T.RepeatWrapping
    const paint = boardPainter(map, paintLinksVision)
    redraw.push((slot, distance) => paint(frame(slot), boards, distance, 2))
    return new T.MeshBasicMaterial({ map, toneMapped: false })
  }

  const atrium = screen('atrium')
  const curve = screen('curve')
  const column = screen('column')
  const portrait = screen('portrait')
  const displays = [atrium, curve, column, portrait]
  let current = 0
  let lit = true
  function update(seconds: number, p: Pos | undefined = visit?.viewer) {
    // Yodobashi Media Space, Umeda: 07:00-24:00 JST, 15-second spots.
    // The original stills start one slot apart at the walk's 18:18 opening.
    const open = localMinutes(seconds) >= 7 * 60
    if (open !== lit) {
      lit = open
      for (const panel of displays) panel.color.setScalar(open ? 1 : 0)
    }
    if (!open) return
    const slot = T.MathUtils.euclideanModulo(Math.floor(seconds / 15), linksSpotCount)
    if (slot === current) return
    const distance = p ? Math.hypot(p.x - visionSite.x, p.z - visionSite.z) : 0
    if (p && (p.y < -1 || p.y >= 10.1 || distance >= 111)) return
    current = slot
    for (const draw of redraw) draw(slot, distance)
  }
  return { atrium, curve, column, portrait, update }
}
