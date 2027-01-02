// Diagnostic build only. Freeze the actual opaque draws after Three.js batched them.
export function stationCapture(T, renderer, scene, cam) {
  const draw = renderer.renderBufferDirect,
    state = (globalThis.__clusters = { armed: false, rows: [], jobs: [], geo: {}, failures: [] })
  let row = null,
    colors = [],
    arrays = [],
    start = -1,
    next = 0.1,
    running = 0
  const send = (path, buf) => {
    const task = fetch('/__capture/' + path, { method: 'POST', body: buf })
      .then((r) => {
        if (!r.ok) throw Error(String(r.status))
      })
      .catch((e) => state.failures.push(String(e)))
    state.jobs.push(task)
  }
  const bin = (name, buffers) => send(name, new Blob(buffers, { type: 'application/octet-stream' }))
  const sources = new Map()
  state.textures = {}
  function collect(t) {
    if (!t) return
    const key = t.source.id
    if (!sources.has(key)) sources.set(key, t)
    state.textures[key] ??= {
      id: key,
      w: t.image?.width,
      h: t.image?.height,
      compressed: !!t.isCompressedTexture,
      format: t.format,
      srgb: t.colorSpace === T.SRGBColorSpace,
      flip: t.flipY,
    }
    return key
  }
  state.maps = async () => {
    const canvas = new OffscreenCanvas(256, 128),
      ctx = canvas.getContext('2d', { willReadFrequently: true })
    let sends = [],
      n = 0
    const flush = async () => {
      if (sends.length) {
        bin('t' + n++, sends)
        sends = []
        await state.jobs.at(-1)
      }
    }
    for (const [key, t] of sources) {
      const a = state.textures[key],
        img = t.image
      if (t.isCompressedTexture) {
        a.mips = t.mipmaps.map((m) => [m.width, m.height, m.data.byteLength])
        bin(
          'm' + key,
          t.mipmaps.map((m) => m.data),
        )
      } else if (t.colorSpace === T.SRGBColorSpace && img?.width && img.height) {
        try {
          ctx.clearRect(0, 0, 256, 128)
          ctx.drawImage(img, 0, 0, 256, 128)
          const data = ctx.getImageData(0, 0, 256, 128)
          a.sheet = n
          a.layer = sends.length
          sends.push(data.data)
          if (sends.length === 64) await flush()
        } catch (e) {
          a.error = String(e)
        }
      }
    }
    await flush()
  }
  state.begin = (f) => {
    if (!state.armed) return
    if (start < 0) start = f.time
    if (f.time - start < next) return
    next += 1.5
    row = {
      key: state.rows.length,
      id: f.id,
      t: f.time - start,
      player: [f.p.x, f.p.y, f.p.z],
      draws: [],
      index: 0,
      geo: [],
      ct: 0,
      tri: 0,
    }
    arrays = []
    colors = []
    row.lights = []
    scene.traverseVisible((l) => {
      if (l.isLight)
        row.lights.push({
          type: l.type,
          rgb: l.color.toArray(),
          ground: l.groundColor?.toArray(),
          power: l.intensity,
          pos: l.getWorldPosition(new T.Vector3()).toArray(),
          aim: l.target?.getWorldPosition(new T.Vector3()).toArray(),
          distance: l.distance,
          decay: l.decay,
        })
    })
    const env = scene.environment?.image
    row.ambient = {
      fog: scene.fog?.color.toArray(),
      density: scene.fog?.density,
      env: scene.environmentIntensity,
      width: env?.width,
      height: env?.height,
    }
    if (!row.key && env?.data) bin('e0', [env.data])
  }
  state.end = () => {
    if (!row) return
    row.actual = [renderer.info.render.calls, renderer.info.render.triangles]
    row.eye = cam.position.toArray()
    row.view = cam.matrixWorldInverse.toArray()
    row.proj = cam.projectionMatrix.toArray()
    row.rev = renderer.capabilities.reversedDepthBuffer
    bin('c' + row.key, colors)
    colors = []
    if ([0, 4, 8, 12, 16, 20, 24, 28, 31].includes(row.key)) {
      const gl = renderer.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight,
        rgba = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
      bin('p' + row.key, [rgba])
      row.webgl = [w, h]
    }
    state.rows.push(row)
    bin('s' + row.key, arrays)
    arrays = []
    row = null
  }
  renderer.renderBufferDirect = function (...args) {
    if (!row || running) return draw.apply(this, args)
    const [eye, sc, g, m, o, group] = args,
      r = renderer.info.render,
      pc = r.calls,
      pt = r.triangles
    running++
    const res = draw.apply(this, args)
    running--
    const dc = r.calls - pc,
      dn = r.triangles - pt
    if (!dc) return res
    const camera = eye === cam && sc === scene,
      inst = !!o.isInstancedMesh,
      n = inst ? o.count : 1,
      base = (g.index?.count ?? g.attributes.position?.count) / 3
    const merged = o.name === 'View instances',
      dynamic =
        o.userData.vertexMotion ||
        o.userData.dynamicMotion ||
        o.isSkinnedMesh ||
        !!o.morphTexture ||
        (inst && o.instanceMatrix.usage !== T.StaticDrawUsage && !merged)
    const kind = !camera
      ? 'other'
      : m.transparent
        ? 'transparent'
        : dynamic
          ? 'animated'
          : !m.depthWrite ||
              !m.depthTest ||
              m.alphaTest > 0 ||
              m.alphaHash ||
              m.displacementMap ||
              m.isShaderMaterial ||
              m.wireframe ||
              m.polygonOffset ||
              o.matrixWorld.determinant() < 0 ||
              g.attributes.skinWeight ||
              group ||
              base * n !== dn ||
              dc !== 1
            ? inst
              ? 'special'
              : 'single'
            : 'replay'
    const rec = {
      kind,
      dc,
      dn,
      base,
      n,
      geo: g.id,
      type: g.type,
      mat: m.id,
      style: m.type,
      source: merged ? 'merged' : o.parent?.name || o.name || 'other',
      id: o.id,
      side: m.side,
      inst,
    }
    row.draws.push(rec)
    row.ct += dc
    row.tri += dn
    if (kind === 'replay') {
      rec.at = row.index
      rec.world = o.matrixWorld.toArray()
      row.index += n
      arrays.push(inst ? o.instanceMatrix.array.subarray(0, n * 16) : new Float32Array(new T.Matrix4().elements))
      colors.push(o.instanceColor?.array.subarray(0, n * 3) ?? new Float32Array(n * 3).fill(1))
      rec.surface = {
        base: m.color?.toArray() ?? [1, 1, 1],
        rough: m.roughness ?? 1,
        metal: m.metalness ?? 0,
        emit: m.emissive?.toArray() ?? [0, 0, 0],
        power: m.emissiveIntensity ?? 0,
        receive: o.receiveShadow,
        vcol: m.vertexColors,
        maps: ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'bumpMap'].filter(
          (k) => m[k],
        ),
        instColor: o.instanceColor?.array.constructor.name,
      }
      rec.surface.scale = m.normalScale?.toArray()
      rec.surface.ao = m.aoMapIntensity
      rec.surface.uv = m.map?.matrix.toArray()
      rec.surface.diff = collect(m.map)
      rec.surface.norm = collect(m.normalMap)
      rec.surface.arm = collect(m.roughnessMap)
      if (!state.geo[g.id]) {
        const a = g.attributes.position,
          p = new Float32Array(3 * a.count)
        for (let k = 0; k < a.count; k++) {
          p[3 * k] = a.getX(k)
          p[3 * k + 1] = a.getY(k)
          p[3 * k + 2] = a.getZ(k)
        }
        const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: a.count }, (_, i) => i)
        state.geo[g.id] = {
          id: g.id,
          type: g.type,
          xyz: p.length,
          idx: idx.length,
          params: g.type.startsWith('Sphere') ? g.parameters : null,
        }
        row.geo.push(g.id) // geometry is exported once for all frames
        const copy = (a, fallback) => {
          const out = new Float32Array(p.length)
          if (!a) return out.fill(fallback)
          for (let k = 0; k < a.count; k++) {
            out[3 * k] = a.getX(k)
            out[3 * k + 1] = a.getY(k)
            out[3 * k + 2] = a.getZ(k)
          }
          return out
        }
        state.geo[g.id].norm = !!g.attributes.normal
        const uv = new Float32Array(a.count * 2),
          u = g.attributes.uv
        if (u)
          for (let k = 0; k < a.count; k++) {
            uv[2 * k] = u.getX(k)
            uv[2 * k + 1] = u.getY(k)
          }
        bin('g' + g.id, [p, idx, copy(g.attributes.normal, 0), copy(g.attributes.color, 1), uv])
      }
    }
    return res
  }
}
