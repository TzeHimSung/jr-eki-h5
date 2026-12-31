import type * as T from 'three'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { createSkyline } from '../../../kit/city/skyline.ts'
import type { CityAssets } from '../../../kit/city/types.ts'
import { osakaCityProfile } from './cityProfile.ts'
import { onDiamorStair } from '../districts/underground/diamorLayout.ts'
import { osakaManifest } from '../manifest.ts'
import { residences } from './residences.ts'

export type { CityAssets }

export function skyline(
  scene: T.Scene,
  road: T.MeshStandardMaterial,
  signal: AbortSignal,
  prepared?: CityAssets,
  textures?: KTX2Loader,
) {
  return createSkyline(scene, road, signal, {
    assets: osakaManifest.assets,
    profile: osakaCityProfile,
    prepared,
    textures,
    extraTowers: residences,
    aboveGround: (p) => p.y > -2.45 || onDiamorStair(p) || (p.y >= -6 && Math.hypot(p.x + 82, p.z + 145) < 30),
  })
}
