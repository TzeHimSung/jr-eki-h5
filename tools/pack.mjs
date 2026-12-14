import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions'
import { meshopt, simplify, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const bin =
  './node_modules/@gpu-tex-enc/basis/bin/' +
  process.platform +
  '-' +
  process.arch +
  '/basisu' +
  (process.platform === 'win32' ? '.exe' : '')
for (const name of ['traveller', 'pedestrian', 'office']) {
  const doc = await io.read('.cache/' + name + '.glb')
  doc.createExtension(KHRTextureBasisu).setRequired(true)
  const hero = name === 'traveller'
  for (const tex of doc.getRoot().listTextures()) {
    const path = '.cache/' + tex.getName()
    console.log(name, path)
    const size = hero ? 1024 : 512
    await sharp(tex.getImage())
      .resize(size, size, { fit: 'fill' })
      .png()
      .toFile(path + '.png')
    execFileSync(bin, [
      '-file',
      path + '.png',
      '-output_file',
      path + '.ktx2',
      '-ktx2',
      '-mipmap',
      '-q',
      '175',
      '-comp_level',
      '1',
    ])
    tex.setImage(readFileSync(path + '.ktx2')).setMimeType('image/ktx2')
  }
  if (!hero) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.24, error: 0.012 }))
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14 }))
  await io.write('public/' + name + '.glb', doc)
}
