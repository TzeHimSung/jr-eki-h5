// Pack the four CC0 Poly Haven shrub variations into one local binary.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { NodeIO } from '@gltf-transform/core'

function download(url, digest) {
  if (!/^https:\/\/(api\.polyhaven\.com|dl\.polyhaven\.org)\//.test(url))
    throw Error('Invalid Poly Haven URL')
  const bytes = execFileSync(
    'curl',
    [
      '--fail',
      '--silent',
      '--show-error',
      '--retry',
      '2',
      '--max-time',
      '45',
      '--user-agent',
      'jr-eki-h5 public scenery / offline assets',
      url,
    ],
    { maxBuffer: 12 * 1024 * 1024 },
  )
  if (digest && createHash('md5').update(bytes).digest('hex') !== digest)
    throw Error('Checksum mismatch: ' + url)
  return bytes
}

const file = JSON.parse(download('https://api.polyhaven.com/files/shrub_03')).gltf['1k'].gltf
const json = JSON.parse(download(file.url, file.md5))
const resources = Object.fromEntries(
  Object.entries(file.include).map(([path, { url, md5 }]) => [path, download(url, md5)]),
)
const io = new NodeIO()
await io.write('public/shared/models/shrubs.glb', await io.readJSON({ json, resources }))
