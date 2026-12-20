import type * as T from 'three'
import { bindCarsWithLength, bindGates, createGpuCarBatches } from '../../../kit/rail/motion.ts'
import { carLength, jrVariants, tracks } from './rail.ts'

export function gpuCarBatches() {
  // At most a body, a distant shell and two moving door sets per consist variant.
  const slots = tracks.reduce(
    (sum, t) => sum + (jrVariants.get(t.number)?.reduce((s, v) => s + v.cars * 4, 0) ?? t.cars * 4),
    0,
  )
  return createGpuCarBatches(slots, carLength)
}

export function bindCars(group: T.Group, cars: number) {
  return bindCarsWithLength(group, cars, carLength)
}

export { bindGates }
