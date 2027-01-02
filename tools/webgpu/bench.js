async function runLit(options) {
  const { repeat, limit, from, save } = options
  const get = async (f) => {
    const r = await fetch(f)
    if (!r.ok) throw Error(f)
    return f.endsWith('json') ? r.json() : f.endsWith('bin') ? r.arrayBuffer() : r.text()
  }
  const meta = await get('pack/meta.json'),
    W = options.width,
    H = options.height,
    U = GPUBufferUsage,
    V = GPUTextureUsage
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter || adapter.info.isFallbackAdapter) throw Error('Hardware WebGPU required')
  const dev = await adapter.requestDevice({
    requiredFeatures: ['timestamp-query', 'indirect-first-instance', 'texture-compression-bc'],
  })
  const errors = []
  dev.addEventListener('uncapturederror', (e) => {
    errors.push(e.error.message)
    console.error(e.error.message)
  })
  const validate = () => {
    if (errors.length) throw Error(errors[0])
  }
  const buf = (size, usage) => dev.createBuffer({ size, usage })
  const upload = (a, usage) => {
    const b = dev.createBuffer({ size: a.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(b.getMappedRange()).set(new Uint8Array(a.buffer ?? a, a.byteOffset ?? 0, a.byteLength))
    b.unmap()
    return b
  }
  const tex = (w, h, format, usage) => dev.createTexture({ size: [w, h], format, usage })
  const module = async (code) => {
    const m = dev.createShaderModule({ code })
    const info = await m.getCompilationInfo()
    for (const s of info.messages) {
      if (s.type === 'error') throw Error(s.message + ' L' + s.lineNum + '\n' + code.split('\n')[s.lineNum - 1])
    }
    return m
  }
  const compute = (module, constants = {}) =>
    dev.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'main', constants } })
  const bg = (pipe, ...res) =>
    dev.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: res.map((v, binding) => ({
        binding,
        resource:
          v instanceof GPUTexture
            ? v.createView()
            : v instanceof GPUSampler || v instanceof GPUTextureView
              ? v
              : { buffer: v },
      })),
    })
  const dp = 'depth32float',
    dt = () => tex(W, H, dp, V.RENDER_ATTACHMENT | V.TEXTURE_BINDING | V.COPY_SRC),
    reference = dt(),
    scratch = dt()

  const verts = upload(await get('pack/vertices.bin'), U.VERTEX),
    indices = upload(await get('pack/indices.bin'), U.INDEX)
  const ztex = [4, 16, 64].map((k) =>
    tex(Math.ceil(W / k), Math.ceil(H / k), 'r32float', V.TEXTURE_BINDING | V.STORAGE_BINDING),
  )
  const attrs = [0, 1, 2, 3].map((i) => ({
    shaderLocation: i,
    offset: i * 12,
    format: i === 3 ? 'float32x2' : 'float32x3',
  }))
  const depth = await dev.createRenderPipelineAsync({
    layout: 'auto',
    vertex: {
      module: await module(await get('depth.wgsl')),
      entryPoint: 'vs',
      buffers: [{ arrayStride: 44, attributes: [attrs[0]] }],
    },
    primitive: { cullMode: 'back' },
    depthStencil: { format: dp, depthWriteEnabled: true, depthCompare: 'greater' },
  })
  const minCode = await get('min.wgsl'),
    min0 = await compute(await module(minCode)),
    min1 = await compute(
      await module(minCode.replace('texture_depth_2d', 'texture_2d<f32>').replace('v=min(v,z);', 'v=min(v,z.r);')),
    )
  const levels = ztex.map((texture, i) => {
    const pipe = i ? min1 : min0
    return {
      pipe,
      bg: bg(pipe, i ? ztex[i - 1] : scratch, texture),
      x: Math.ceil(texture.width / 8),
      y: Math.ceil(texture.height / 8),
    }
  })
  const usage = V.TEXTURE_BINDING | V.COPY_DST,
    rt = V.RENDER_ATTACHMENT | V.TEXTURE_BINDING | V.COPY_SRC
  const hdr = 'rgba16float',
    sRGB = 'rgba8unorm-srgb',
    lit = await module((await get('atlas.wgsl')) + '\n' + (await get('color.wgsl'))),
    tone = await module(await get('tone.wgsl'))
  const pbr = await Promise.all(
    ['back', 'front', 'none'].map((cullMode) =>
      dev.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module: lit, entryPoint: 'vs', buffers: [{ arrayStride: 44, attributes: attrs }] },
        fragment: { module: lit, entryPoint: 'fs', targets: [{ format: hdr }] },
        primitive: { cullMode },
        depthStencil: { format: dp, depthWriteEnabled: true, depthCompare: 'greater-equal' },
      }),
    ),
  )
  const resolve = await dev.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: tone, entryPoint: 'vs' },
    fragment: { module: tone, entryPoint: 'fs', targets: [{ format: sRGB }] },
  })
  const targets = [reference, scratch].map((d) => {
    const color = tex(W, H, hdr, rt),
      sdr = dev.createTexture({ size: [W, H], format: 'rgba8unorm', viewFormats: [sRGB], usage: rt })
    return { d, color, sdr, tonemap: bg(resolve, color) }
  })
  const [a, b] = targets
  const compare = await compute(await module(await get('compare.wgsl'))),
    delta = buf(40, U.STORAGE | U.COPY_DST | U.COPY_SRC),
    diffGroup = bg(compare, reference, scratch, a.color, b.color, a.sdr, b.sdr, delta),
    selfGroup = bg(compare, reference, reference, a.color, a.color, a.sdr, a.sdr, delta)
  const mod = await module(await get('cull.wgsl')),
    pipelines = [await compute(mod, { occlusion: 0 }), await compute(mod, { occlusion: 1 })],
    scatter = await compute(await module(await get('compact.wgsl')))
  const sampler = dev.createSampler({ magFilter: 'linear', minFilter: 'linear' }),
    repeatUV = dev.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'repeat',
      maxAnisotropy: 8,
    })
  const { header: h, layout: l } = meta,
    [x, y, z] = h.key
  const atlas = upload(
    new Float32Array([
      ...h.origin,
      0,
      -x / y,
      -z / y,
      0,
      0,
      ...l.rows.flatMap((r) => [r.first, r.top, r.columns, r.scale]),
    ]),
    U.UNIFORM,
  )
  const map = async (key, format, size, stride) => {
    const texture = dev.createTexture({ size, format, usage, dimension: size.length === 3 ? '3d' : '2d' })
    dev.queue.writeTexture(
      { texture },
      await get('pack/' + key + '.bin'),
      { bytesPerRow: size[0] * stride, rowsPerImage: size[1] },
      size,
    )
    return texture
  }
  const pages = await map('pages', 'rgba8unorm', h.size, 4),
    depths = await map('depth', 'r8unorm', [l.width, l.height], 1),
    bounce = await map('bounce', 'rgba8unorm', [l.probeWidth, l.probeHeight], 4)
  const textures = []
  for (let j = 0; j < 3; j++) {
    const texture = dev.createTexture({
      usage,
      format: j ? 'bc7-rgba-unorm' : 'bc7-rgba-unorm-srgb',
      size: [2048, 2048, 4],
      mipLevelCount: 12,
    })
    for (let i = 0; i < 4; i++) {
      const block = await get('pack/m' + meta.pbr[i][j] + '.bin')
      let offset = 0
      meta.mips.forEach(([w, h, n], mipLevel) => {
        dev.queue.writeTexture(
          { texture, mipLevel, origin: [0, 0, i] },
          block,
          { offset, bytesPerRow: Math.max(4, w) * 4 },
          [Math.max(4, w), Math.max(4, h), 1],
        )
        offset += n
      })
    }
    textures.push(texture)
  }
  const boards = dev.createTexture({ usage, format: sRGB, size: [2048, 1024, meta.sheets] })
  for (let i = 0; i < meta.sheets; i++) {
    const data = await get('pack/t' + i + '.bin'),
      size = 256 * 128 * 4
    for (let j = 0; j < data.byteLength / size; j++)
      dev.queue.writeTexture(
        { texture: boards, origin: [(j % 8) * 256, (j >> 3) * 128, i] },
        data,
        { offset: j * size, bytesPerRow: 1024 },
        [256, 128],
      )
  }
  const sky = dev.createTexture({ usage, format: hdr, size: [512, 256], mipLevelCount: 8 })
  let base = new Float16Array(await get('pack/sky.bin'))
  for (let k = 0, w = 512, g = 256; k < 8; k++, w /= 2, g /= 2) {
    dev.queue.writeTexture({ texture: sky, mipLevel: k }, base, { bytesPerRow: w * 8 }, [w, g])
    const next = new Float16Array(w * g)
    for (let j = 0; j < g / 2; j++)
      for (let i = 0; i < w / 2; i++)
        for (let c = 0; c < 4; c++) {
          const ix = (j * w + i) * 8 + c
          next[((j * w) / 2 + i) * 4 + c] =
            0.25 * (base[ix] + base[ix + 4] + base[ix + 4 * w] + base[ix + 4 * w + 4])
        }
    base = next
  }
  const ambient = [atlas, pages, depths, bounce, sampler, ...textures, repeatUV, boards, sky]
  const clock = dev.createQuerySet({ type: 'timestamp', count: 16 }),
    times = buf(128, U.QUERY_RESOLVE | U.COPY_SRC)
  const modes = ['direct', 'frustum', 'hiz', 'unlitgi']
  const diffKeys = ['covered', 'depth', 'lost', 'extra', 'hdr', 'invalid', 'rgb', 'absSum', 'peak', 'over2']
  await saveRow({
    k: 'info',
    options,
    adapter: {
      vendor: adapter.info.vendor,
      arch: adapter.info.architecture,
      fallback: adapter.info.isFallbackAdapter,
    },
    modes,
    diffKeys,
  })
  const copyOut = async (cmd, source, size = source.size) => {
    const rb = buf(size, U.MAP_READ | U.COPY_DST)
    cmd.copyBufferToBuffer(source, 0, rb, 0, size)
    dev.queue.submit([cmd.finish()])
    await rb.mapAsync(GPUMapMode.READ)
    const a = rb.getMappedRange().slice(0)
    rb.unmap()
    rb.destroy()
    validate()
    return a
  }
  const shot = async (texture, key) => {
    const tmp = buf(W * H * 4, U.COPY_DST | U.COPY_SRC),
      cmd = dev.createCommandEncoder()
    cmd.copyTextureToBuffer({ texture }, { buffer: tmp, bytesPerRow: 4 * W }, [W, H])
    const raw = await copyOut(cmd, tmp)
    tmp.destroy()
    const el = document.createElement('canvas')
    el.width = W
    el.height = H
    el.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(raw), W, H), 0, 0)
    await saveImg(key, el.toDataURL())
  }
  validate()
  for (const info of meta.frames.slice(from, from + limit)) {
    const f = await get('pack/f' + info.k + '.json'),
      raw = await get('pack/f' + info.k + '.bin'),
      buffers = []
    const local = (b) => {
      buffers.push(b)
      return b
    }
    let ix = 0
    const [models, inst, surface, tiles, occ] = f.bytes.map((n) => {
      let a = local(upload(new Uint8Array(raw, ix, n), U.STORAGE))
      ix += n
      return a
    })
    const [hemi, ...lights] = f.lights
    const rgb = (l) => l.rgb.map((v) => v * l.power)
    const cameraData = (enabled) =>
      local(
        upload(
          new Float32Array([
            ...f.vp,
            ...f.eye,
            enabled,
            ...f.ambient.fog,
            f.ambient.density,
            ...rgb(hemi),
            f.ambient.env,
            ...hemi.ground.map((x) => x * hemi.power),
            0,
            ...lights.flatMap((l) => [
              ...l.pos.map((x, i) => x - (l.aim?.[i] ?? 0)),
              l.distance ?? 1,
              ...rgb(l),
              0,
            ]),
          ]),
          U.UNIFORM,
        ),
      )
    const camera = cameraData(1),
      noGi = cameraData(0)
    const visible = local(buf(f.n * 4, U.STORAGE)),
      ids = local(
        upload(
          Uint32Array.from({ length: f.n }, (_, i) => i),
          U.STORAGE,
        ),
      )
    const packets = f.packets,
      occBG = bg(depth, camera, models, occ)
    const args = local(upload(new Uint32Array(packets.flat()), U.INDIRECT | U.STORAGE | U.COPY_SRC))
    const flags = local(buf(16 * f.tiles, U.STORAGE))
    const compact = bg(scatter, tiles, flags, args, visible)
    const configs = {}
    for (const name of modes) {
      const direct = name === 'direct' || name === 'unlitgi',
        hier = name === 'hiz',
        pipe = pipelines[+hier]
      const draws = dev.createRenderBundleEncoder({ colorFormats: [hdr], depthStencilFormat: dp })
      draws.setVertexBuffer(0, verts)
      draws.setIndexBuffer(indices, 'uint32')
      const groups = pbr.map((p) =>
        bg(p, name === 'unlitgi' ? noGi : camera, models, direct ? ids : visible, surface, ...ambient),
      )
      let side = -1
      packets.forEach((packet, i) => {
        if (side !== f.sides[i]) {
          side = f.sides[i]
          draws.setPipeline(pbr[side])
          draws.setBindGroup(0, groups[side])
        }
        if (direct) draws.drawIndexed(...packet)
        else draws.drawIndexedIndirect(args, 20 * i)
      })
      configs[name] = {
        direct,
        hier,
        pipe,
        group: bg(pipe, camera, inst, tiles, flags, ...ztex),
        bundle: draws.finish(),
      }
    }
    const result = { k: f.k, info, runs: {}, counts: {}, diff: {}, report: {}, order: [] }
    const sorted = (a) => {
      const b = a.toSorted((x, y) => x - y)
      return (b[(a.length - 1) >> 1] + b[a.length >> 1]) / 2
    }
    const run = async (name, check = false) => {
      const { direct, hier, pipe, group, bundle } = configs[name]
      const cmd = dev.createCommandEncoder(),
        stages = [],
        ref = name === 'direct',
        target = ref ? a : b
      function timing(tag) {
        const i = stages.length * 2
        stages.push(tag)
        return { querySet: clock, beginningOfPassWriteIndex: i, endOfPassWriteIndex: i + 1 }
      }
      const depthAttachment = (t) => ({
        view: t.createView(),
        depthLoadOp: 'clear',
        depthClearValue: 0,
        depthStoreOp: 'store',
      })
      const colorAttachment = (view) => ({
        view,
        loadOp: 'clear',
        clearValue: [0.025, 0.035, 0.08, 1],
        storeOp: 'store',
      })
      const cpass = (pipeline, bindings, x, y, tag) => {
        const cp = cmd.beginComputePass({ timestampWrites: tag ? timing(tag) : undefined })
        cp.setPipeline(pipeline)
        cp.setBindGroup(0, bindings)
        cp.dispatchWorkgroups(x, y)
        cp.end()
      }
      if (hier) {
        const pre = cmd.beginRenderPass({
          colorAttachments: [],
          depthStencilAttachment: depthAttachment(scratch),
          timestampWrites: timing('pre'),
        })
        pre.setPipeline(depth)
        pre.setVertexBuffer(0, verts)
        pre.setIndexBuffer(indices, 'uint32')
        pre.setBindGroup(0, occBG)
        pre.drawIndexed(...f.occluders)
        pre.end()
        levels.forEach(({ pipe, bg, x, y }, i) => cpass(pipe, bg, x, y, 'mip' + i))
      }
      if (!direct) {
        cpass(pipe, group, f.tiles, 1, 'cull')
        cpass(scatter, compact, f.tiles, 1, 'compact')
      }
      const rp = cmd.beginRenderPass({
        colorAttachments: [colorAttachment(target.color.createView())],
        depthStencilAttachment: depthAttachment(target.d),
        timestampWrites: timing('draw'),
      })
      rp.executeBundles([bundle])
      rp.end()
      const ton = cmd.beginRenderPass({
        colorAttachments: [colorAttachment(target.sdr.createView({ format: sRGB }))],
        timestampWrites: timing('tone'),
      })
      ton.setPipeline(resolve)
      ton.setBindGroup(0, target.tonemap)
      ton.draw(3)
      ton.end()
      if (check) {
        cmd.clearBuffer(delta)
        cpass(compare, ref ? selfGroup : diffGroup, Math.ceil(W / 16), Math.ceil(H / 16))
        const report = local(buf(40 + packets.length * 20, U.COPY_DST | U.COPY_SRC))
        cmd.copyBufferToBuffer(delta, 0, report, 0, 40)
        if (!direct) cmd.copyBufferToBuffer(args, 0, report, 40, packets.length * 20)
        const numbers = new Uint32Array(await copyOut(cmd, report))
        const diff = Object.fromEntries(diffKeys.map((k, i) => [k, numbers[i]]))
        let tri = 0,
          draws = 0,
          items = 0
        packets.forEach(([count, cap], i) => {
          const n = direct ? cap : numbers[11 + 5 * i]
          if (n > cap) throw Error('overflow')
          if (n) draws++
          tri += (n * count) / 3
          items += n
        })
        const pre = hier ? (f.occluders[0] * f.occluders[1]) / 3 : 0
        result.counts[name] = {
          tri: tri + pre,
          pre,
          draws: draws + Number(hier),
          items: items + (hier ? f.occluders[1] : 0),
          commands: packets.length + Number(hier),
        }
        result.diff[name] = diff
        if (save && info.webgl && name !== 'frustum') await shot(target.sdr, f.k + '-' + name)
        return
      }
      const n = stages.length * 2
      cmd.resolveQuerySet(clock, 0, n, times, 0)
      const ticks = new BigUint64Array(await copyOut(cmd, times, n * 8))
      const m = { total: Number(ticks[n - 1] - ticks[0]) / 1e6 }
      if (!(m.total > 0 && m.total < 1000)) throw Error('bad time ' + m.total)
      stages.forEach((k, i) => {
        m[k] = Number(ticks[i * 2 + 1] - ticks[i * 2]) / 1e6
      })
      return m
    }
    for (const name of modes) {
      await run(name, true)
      result.runs[name] = []
    }
    for (let t = -2; t < repeat; t++) {
      const shift = (f.k + 3 * t + 8) % modes.length
      const sequence = [...modes.slice(shift), ...modes.slice(0, shift)]
      if ((Math.floor((t + 2) / 4) + f.k) % 2) sequence.reverse()
      if (t >= 0) result.order.push(sequence)
      for (const name of sequence) {
        const timing = await run(name)
        if (t >= 0) result.runs[name].push(timing)
      }
    }
    for (const name of modes)
      result.report[name] = [
        result.counts[name].tri,
        sorted(result.runs[name].map((a) => a.total)),
        result.diff[name].depth,
        result.diff[name].hdr,
        result.diff[name].rgb,
      ]
    await saveRow(result)
    for (const b of buffers) b.destroy()
    validate()
  }
  await dev.queue.onSubmittedWorkDone()
  validate()
  dev.destroy()
}
