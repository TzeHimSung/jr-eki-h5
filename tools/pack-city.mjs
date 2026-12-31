import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { NodeIO, PropertyType } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRTextureBasisu } from '@gltf-transform/extensions'
import { prune } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import { read } from 'three/addons/libs/ktx-parse.module.js'
import { loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId, rest } = parseStationArgs()
const { values } = parseArgs({
  args: rest,
  options: { 'compact-shared': { type: 'boolean' }, 'dry-run': { type: 'boolean' } },
})
if (values['compact-shared']) await compactShared(values['dry-run'])
else if (values['dry-run']) throw Error('--dry-run requires --compact-shared')
else await packCity(stationId)

async function packCity(stationId) {
  const { assetsDir } = await loadStationTools(stationId)
  const city = join(assetsDir, 'city')
  const basisu = join(
    'node_modules/@gpu-tex-enc/basis/bin',
    process.platform + '-' + process.arch,
    process.platform === 'win32' ? 'basisu.exe' : 'basisu',
  )
  const flags = ['-ktx2', '-mipmap', '-mip_clamp', '-y_flip', '-q', '235', '-comp_level', '2']
  const image = /\.(?:jpe?g|png)$/i
  const files = readdirSync(city).filter((name) => image.test(name)).sort()
  let before = 0
  let after = 0
  for (const name of files) {
    const input = join(city, name)
    const output = input.replace(image, '.ktx2')
    const { width, height } = await sharp(input).metadata()
    // Survey UVs expect the old flipY upload. Compressed blocks cannot flip on upload.
    execFileSync(
      basisu,
      ['-file', input, '-output_file', output, ...flags],
      { stdio: ['ignore', 'ignore', 'inherit'], windowsHide: true },
    )
    const bytes = readFileSync(output)
    const atlas = read(bytes)
    const levels = 1 + Math.floor(Math.log2(Math.max(width, height)))
    if (atlas.pixelWidth !== width || atlas.pixelHeight !== height || atlas.levels.length !== levels)
      throw Error('Invalid atlas dimensions or mip chain: ' + output)
    const size = statSync(input).size
    before += size
    after += bytes.length
    console.log(`${name}: ${width}x${height}, ${levels} levels, ${size} -> ${bytes.length} bytes`)
  }
  console.log(`${stationId}: ${files.length} atlases, ${before} -> ${after} bytes`)
}

// Only after all GLTFLoader and offline readers support Meshopt and Basis.
// The meshes are already quantized. Re-quantizing POSITION would move their
// metre scale and pivot onto nodes that street and park batches do not use.
async function compactShared(dryRun) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  })
  const outputs = new Map()
  for (const name of ['fixtures', 'shrubs']) {
    const path = join('public/shared/models', name + '.glb')
    const doc = await io.read(path)
    if (!doc.hasExtension('EXT_meshopt_compression')) throw Error('Expected a packed model: ' + path)
    doc.createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
    if (name === 'shrubs') {
      if (!doc.hasExtension('KHR_texture_basisu')) throw Error('Expected Basis textures: ' + path)
      doc.createExtension(KHRTextureBasisu).setRequired(true)
      await doc.transform(prune({ propertyTypes: [PropertyType.TEXTURE], keepSolidTextures: true }))
    }
    const bytes = await io.writeBinary(doc)
    await io.readBinary(bytes)
    outputs.set(path, bytes)
    console.log(`${path}: ${statSync(path).size} -> ${bytes.length} bytes`)
  }
  if (dryRun) return
  for (const [path, bytes] of outputs) writeFileSync(path, bytes)
}
