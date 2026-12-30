import { floorplan } from '../../../kit/floorplan.ts'
import type { SurveySpot } from '../surveySpots.ts'

// The recessed 1F entrance is not the open passage beside the steps at z=61.9.
export const centralSouthDoorOpening = {
  x: -5.5,
  y: 0,
  z: 96.5,
  width: 15.6,
  head: 2.736,
  transomTop: 3.906,
  outerHinge: 5.1,
  stoneWidth: 0.62,
} as const

const { x, y, z, width, head, transomTop, outerHinge, stoneWidth } = centralSouthDoorOpening
const centerHalf = 1.86, post = 0.24
const sideHalf = (outerHinge - centerHalf - post) / 2
const offset = outerHinge - sideHalf
export const centralSouthBays = [
  { x: x - offset, half: sideHalf },
  { x, half: centerHalf },
  { x: x + offset, half: sideHalf },
]

// All six hand-pulled leaves are held at 90 degrees towards the plaza.
// Keep the floor sweep and handles inside their own narrow collision strips.
export const centralSouthLeaves = centralSouthBays.flatMap((bay) => {
  const tip = z + bay.half - 0.02
  return [-1, 1].map((side) => ({ x: bay.x + side * bay.half, hinge: z + 0.057, tip, handle: tip - 0.186 }))
})
export const centralSouthJambs = [-1, 1].map((side) => x + side * (centerHalf + post / 2))
export const centralSouthReturns = [-1, 1].map((side) => {
  const inner = outerHinge + 0.025, outer = width / 2 - stoneWidth
  return {
    stone: x + side * (width - stoneWidth) / 2,
    pane: x + side * (inner + outer) / 2,
    span: outer - inner,
  }
})

export const centralSouthDoorPlan = floorplan()
const g = centralSouthDoorPlan.at()
for (const { x: pivot, hinge, tip } of centralSouthLeaves)
  g.block(y, pivot, (hinge + tip) / 2, 0.19, tip - hinge + 0.068, 0, head)
for (const jamb of centralSouthJambs) g.block(y, jamb, z, post + 0.07, 0.19, 0, transomTop)
for (const { stone, pane, span } of centralSouthReturns) {
  g.block(y, stone, z, stoneWidth, 0.42, 0, 4.92)
  g.block(y, pane, z, span + 0.114, 0.19, 0, 4.48)
}

export const centralSouthDoorViews: readonly SurveySpot[] = [
  ['south-central-in', x, y, 102.2, x, z, -0.13, 3.2],
  ['south-central-out', x, y, 90.3, x, z, -0.13, 3.2],
  ['south-central-pulls', x - offset, y, 100.1, x, z + 0.42, 0.018, 2],
  ['south-central-leaves', x + offset, y, 93.75, x - 0.86, z + 1.2, -0.044, 2],
]
