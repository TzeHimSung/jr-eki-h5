export async function fetchMesh(name: string, base = './') {
  const response = await fetch(base + name)
  if (!response.ok) throw Error('Navigation mesh: ' + response.status)
  const stream = response.body!.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
