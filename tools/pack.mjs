import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions'
import { join, meshopt, prune, simplify, weld } from '@gltf-transform/functions'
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
const people = ['traveller', 'pedestrian', 'office', 'commuter', 'tailored', 'visitor']
for (const name of people) {
  const doc = await io.read('.cache/' + name + '.glb')
  const root = doc.getRoot(),
    hero = name === 'traveller'
  const cell = hero ? 1024 : 512
  const mat = doc
    .createMaterial('winter')
    .setRoughnessFactor(0.76)
    .setMetallicFactor(0)
    .setAlphaMode('MASK')
    .setAlphaCutoff(0.38)
    .setDoubleSided(true)
  const cells = []
  for (const mesh of root.listMeshes()) {
    const id = mesh.getName()
    const slot = id.includes('suit')
      ? 0
      : id === 'base'
        ? 1
        : id.startsWith('shoes')
          ? 3
          : id === 'low-poly'
            ? 4
            : id.startsWith('eyebrow')
              ? 5
              : 2
    const prim = mesh.listPrimitives()[0]
    const uv = prim.getAttribute('TEXCOORD_0')
    const left = slot % 3,
      top = Math.floor(slot / 3)
    for (let i = 0; i < uv.getCount(); i++) {
      const [u, v] = uv.getElement(i, [])
      // Hair cards can overrun the source UV rectangle by a few texels.
      const inset = (t) => Math.max(0.003, Math.min(0.997, t))
      uv.setElement(i, [(left + inset(u)) / 3, (top + inset(v)) / 2])
    }
    const tex = prim.getMaterial().getBaseColorTexture()
    const input = await sharp(tex.getImage()).resize(cell, cell, { fit: 'fill' }).png().toBuffer()
    cells.push({ input, left: left * cell, top: top * cell })
    prim.setMaterial(mat)
  }
  if (cells.length !== 6) throw Error('Unknown body type: ' + name)
  // One mesh and one material; the shader varies the clothing and hair
  // by their atlas coordinates instead of cloning six skinned objects.
  const png = '.cache/' + name + '-atlas.png',
    ktx = '.cache/' + name + '-atlas.ktx2'
  await sharp({ create: { width: cell * 3, height: cell * 2, channels: 4, background: '#00000000' } })
    .composite(cells)
    .png()
    .toFile(png)
  execFileSync(bin, [
    '-file',
    png,
    '-output_file',
    ktx,
    '-ktx2',
    '-mipmap',
    '-q',
    hero ? '211' : '190',
    '-comp_level',
    '1',
  ])
  doc.createExtension(KHRTextureBasisu).setRequired(true)
  mat.setBaseColorTexture(doc.createTexture('winter').setImage(readFileSync(ktx)).setMimeType('image/ktx2'))
  if (!hero)
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.36, error: 0.009 }))
  await doc.transform(
    join({ keepNamed: false }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14 }),
  )
  if (root.listMeshes().length !== 1) throw Error('Unjoined profile ' + name)
  await io.write('public/shared/models/' + name + '.glb', doc)
}
