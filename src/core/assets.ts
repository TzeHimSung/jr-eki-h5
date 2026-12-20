// Centralized paths for shared and station-scoped static assets under public/.
export const SHARED_MODELS_DIR = 'shared/models/'
export const SHARED_SURFACES_DIR = 'shared/surfaces/'

export function sharedModelPath(name: string) {
  return `./${SHARED_MODELS_DIR}${name}.glb`
}

export function sharedSurfacePath(name: string, layer: 'diff' | 'nor_gl' | 'arm') {
  return `./${SHARED_SURFACES_DIR}${name}-${layer}.ktx2`
}

export function stationAssetPath(stationId: string, file: string) {
  return `./stations/${stationId}/${file}`
}
