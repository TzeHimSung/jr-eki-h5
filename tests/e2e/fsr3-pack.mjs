// node tests/e2e/fsr3-pack.mjs [--timings]
// End-to-end browser verification of:
//  1. WebGL2 -> WebGPU opaque 3-Tile RGB9E5 linear HDR + bfloat24 depth + dual masks
//     across vertical, horizontal, and split layouts (zero premultiply / alpha-0 loss).
//  2. Full 8-pass AMD FidelityFX FSR 3.1 Upscaler WGSL pipeline:
//     temporal convergence, ACES Filmic + sRGB accuracy, RCAS sharpening & zero-sharpness path,
//     optional GPU timestamp timings at 4K across presets.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const app = await createServer({
  server: { host: '127.0.0.1', port: 5274, watch: null },
  optimizeDeps: { entries: [], include: ['three'] },
})
let browser
try {
  await app.listen()
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/fsr3-probe.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
  )
  await page.goto(app.resolvedUrls.local[0] + 'fsr3-probe.html')

  const result = await page.evaluate(async (timings) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { fsrHandoffLayout, renderPlan } = await import('/src/core/renderPlan.ts')
    const { fsrHandoffFragmentShader } = await import('/src/core/film.ts')
    const { fsr3Pipelines } = await import('/src/core/runtime/fsr3/pipeline.ts')
    const { default: unpackCode } = await import('/src/core/runtime/fsr3/unpackAndVelocity.wgsl?raw')

    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter) throw Error('WebGPU adapter required')
    if (timings && !adapter.features.has('timestamp-query')) throw Error('--timings requires timestamp-query')
    const device = await adapter.requestDevice({ requiredFeatures: timings ? ['timestamp-query'] : [] })
    device.pushErrorScope('validation')
    const format = navigator.gpu.getPreferredCanvasFormat()
    const check = (ok, msg) => {
      if (!ok) throw Error(msg)
    }

    // --- Part 1: WebGL2 -> WebGPU 3-Tile RGB9E5 + bfloat24 + dual masks precision test ---
    const samples = [
      { rgb: [0.0, 0.0, 0.0], depth: 0.0, r: 0.0, t: 0.0 },
      { rgb: [0.001, 0.015, 0.125], depth: 0.00004815, r: 0.0, t: 0.25 },
      { rgb: [0.5, 0.75, 1.0], depth: 0.012345, r: 0.5, t: 0.5 },
      { rgb: [4.25, 12.5, 0.25], depth: 0.25, r: 0.85, t: 0.75 },
      { rgb: [64.0, 128.5, 1024.0], depth: 0.9995, r: 1.0, t: 1.0 },
      { rgb: [0.0, 0.0, 32000.0], depth: 1.0, r: 0.35, t: 0.0 },
    ]
    const unpackMod = device.createShaderModule({ code: unpackCode })
    const unpackPipe = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: unpackMod, entryPoint: 'main' },
    })

    const packChecks = []
    for (const [rw, rh, maxDim, expectedKind] of [
      [8, 4, 8192, 'vertical'],
      [4, 8, 8192, 'horizontal'],
      [8, 4, 10, 'split'],
    ]) {
      const layout = fsrHandoffLayout(rw, rh, maxDim)
      check(layout.kind === expectedKind, `Expected ${expectedKind}, got ${layout.kind}`)

      const glCanvas = new OffscreenCanvas(layout.canvasWidth, layout.canvasHeight)
      const renderer = new T.WebGLRenderer({
        canvas: glCanvas,
        alpha: true,
        depth: false,
        premultipliedAlpha: true,
      })
      renderer.setSize(layout.canvasWidth, layout.canvasHeight, false)

      const hdrData = new Float32Array(rw * rh * 4)
      const depthData = new Float32Array(rw * rh * 4)
      const reactData = new Uint8Array(rw * rh * 4)
      for (let y = 0; y < rh; y++) {
        for (let x = 0; x < rw; x++) {
          const s = samples[(x + y * rw) % samples.length]
          // WebGL DataTexture row 0 = bottom; align WebGPU top-down row y to GL row (rh - 1 - y).
          const glY = rh - 1 - y
          const k = (glY * rw + x) * 4
          hdrData[k] = s.rgb[0]
          hdrData[k + 1] = s.rgb[1]
          hdrData[k + 2] = s.rgb[2]
          hdrData[k + 3] = 0
          depthData[k] = s.depth
          reactData[k] = Math.round(s.r * 255)
          reactData[k + 1] = Math.round(s.t * 255)
          reactData[k + 3] = 255
        }
      }
      const hdrTex = new T.DataTexture(hdrData, rw, rh, T.RGBAFormat, T.FloatType)
      const depthTex = new T.DataTexture(depthData, rw, rh, T.RGBAFormat, T.FloatType)
      const reactTex = new T.DataTexture(reactData, rw, rh, T.RGBAFormat, T.UnsignedByteType)
      hdrTex.needsUpdate = depthTex.needsUpdate = reactTex.needsUpdate = true

      const handoffMat = new T.ShaderMaterial({
        vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: fsrHandoffFragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          hdrComposed: { value: hdrTex },
          depthMap: { value: depthTex },
          reactiveMap: { value: reactTex },
          renderSize: { value: new T.Vector2(rw, rh) },
          layoutKind: { value: layout.kind === 'vertical' ? 0 : layout.kind === 'horizontal' ? 1 : 2 },
          singleTile: { value: 0 },
        },
      })
      const screenScene = new T.Scene()
      const screenCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
      screenScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), handoffMat))

      const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
      const t0 = device.createTexture({
        size: [layout.canvasWidth, layout.canvasHeight],
        format: 'rgba8unorm',
        usage,
      })
      const t1 = device.createTexture({
        size: layout.kind === 'split' ? [rw, rh] : [1, 1],
        format: 'rgba8unorm',
        usage,
      })
      const t2 = device.createTexture({
        size: layout.kind === 'split' ? [rw, rh] : [1, 1],
        format: 'rgba8unorm',
        usage,
      })
      if (layout.kind === 'split') {
        for (const [idx, dst] of [t0, t1, t2].entries()) {
          handoffMat.uniforms.singleTile.value = idx
          renderer.render(screenScene, screenCam)
          device.queue.copyExternalImageToTexture({ source: glCanvas }, { texture: dst, premultipliedAlpha: true }, [
            rw,
            rh,
          ])
        }
      } else {
        renderer.render(screenScene, screenCam)
        device.queue.copyExternalImageToTexture({ source: glCanvas }, { texture: t0, premultipliedAlpha: true }, [
          layout.canvasWidth,
          layout.canvasHeight,
        ])
      }

      const dynVel = device.createTexture({
        size: [rw, rh],
        format: 'rgba16float',
        usage: GPUTextureUsage.TEXTURE_BINDING,
      })
      const dynDepth = device.createTexture({
        size: [rw, rh],
        format: 'depth32float',
        usage: GPUTextureUsage.TEXTURE_BINDING,
      })
      const outColor = device.createTexture({
        size: [rw, rh],
        format: 'rgba16float',
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_SRC,
      })
      const outDepth = device.createTexture({
        size: [rw, rh],
        format: 'r32float',
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_SRC,
      })
      const outMasks = device.createTexture({
        size: [rw, rh],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.COPY_SRC,
      })
      const outMotion = device.createTexture({
        size: [rw, rh],
        format: 'rgba16float',
        usage: GPUTextureUsage.STORAGE_BINDING,
      })

      const uBuf = device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      const cfg = new Float32Array(48)
      new T.Matrix4().toArray(cfg, 0)
      cfg.set(
        [
          rw, rh, rw, rh,
          1 / rw, 1 / rh, 1 / rw, 1 / rh,
          0, 0, 1, 1,
          1 / 60, 1, 0, 1.03,
          0.065, 1350, 1, 1,
          layout.kind === 'vertical' ? 0 : layout.kind === 'horizontal' ? 1 : 2,
          rw, rh, 0,
          4, 1, 1, 0,
          0, 0, 0, 0,
        ],
        16,
      )
      device.queue.writeBuffer(uBuf, 0, cfg)

      const bg = device.createBindGroup({
        layout: unpackPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uBuf } },
          { binding: 1, resource: t0.createView() },
          { binding: 2, resource: t1.createView() },
          { binding: 3, resource: t2.createView() },
          { binding: 4, resource: dynVel.createView() },
          { binding: 5, resource: dynDepth.createView() },
          { binding: 6, resource: outColor.createView() },
          { binding: 7, resource: outDepth.createView() },
          { binding: 8, resource: outMasks.createView() },
          { binding: 9, resource: outMotion.createView() },
        ],
      })

      const colorPitch = Math.ceil((rw * 8) / 256) * 256
      const depthPitch = Math.ceil((rw * 4) / 256) * 256
      const maskPitch = Math.ceil((rw * 4) / 256) * 256
      const colorRead = device.createBuffer({
        size: colorPitch * rh,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
      const depthRead = device.createBuffer({
        size: depthPitch * rh,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
      const maskRead = device.createBuffer({
        size: maskPitch * rh,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })

      const enc = device.createCommandEncoder()
      const pass = enc.beginComputePass()
      pass.setPipeline(unpackPipe)
      pass.setBindGroup(0, bg)
      pass.dispatchWorkgroups(Math.ceil(rw / 8), Math.ceil(rh / 8))
      pass.end()
      enc.copyTextureToBuffer({ texture: outColor }, { buffer: colorRead, bytesPerRow: colorPitch }, [rw, rh])
      enc.copyTextureToBuffer({ texture: outDepth }, { buffer: depthRead, bytesPerRow: depthPitch }, [rw, rh])
      enc.copyTextureToBuffer({ texture: outMasks }, { buffer: maskRead, bytesPerRow: maskPitch }, [rw, rh])
      device.queue.submit([enc.finish()])

      await Promise.all([
        colorRead.mapAsync(GPUMapMode.READ),
        depthRead.mapAsync(GPUMapMode.READ),
        maskRead.mapAsync(GPUMapMode.READ),
      ])
      const cArr = new Float16Array(colorRead.getMappedRange())
      const dArr = new Float32Array(depthRead.getMappedRange())
      const mArr = new Uint8Array(maskRead.getMappedRange())

      let maxHdrRelErr = 0
      let maxDepthRelErr = 0
      let maxMaskErr = 0
      for (let y = 0; y < rh; y++) {
        for (let x = 0; x < rw; x++) {
          const s = samples[(x + y * rw) % samples.length]
          const ck = (y * (colorPitch / 2)) + x * 4
          const dk = (y * (depthPitch / 4)) + x
          const mk = y * maskPitch + x * 4
          for (let ch = 0; ch < 3; ch++) {
            const got = cArr[ck + ch]
            const exp = s.rgb[ch]
            const denom = Math.max(exp, 0.01)
            maxHdrRelErr = Math.max(maxHdrRelErr, Math.abs(got - exp) / denom)
          }
          const dGot = dArr[dk]
          const dExp = s.depth
          const dDenom = Math.max(dExp, 1e-6)
          maxDepthRelErr = Math.max(maxDepthRelErr, Math.abs(dGot - dExp) / dDenom)
          maxMaskErr = Math.max(
            maxMaskErr,
            Math.abs(mArr[mk] - Math.round(s.r * 255)),
            Math.abs(mArr[mk + 1] - Math.round(s.t * 255)),
          )
        }
      }
      // RGB9E5 relative error is <= 1/256 (~0.4%); bfloat24 relative error is <= 2^-15 (~0.003%).
      check(maxHdrRelErr < 0.01, `${expectedKind} HDR rel err too high: ${maxHdrRelErr}`)
      check(maxDepthRelErr < 0.0002, `${expectedKind} depth rel err too high: ${maxDepthRelErr}`)
      check(maxMaskErr === 0, `${expectedKind} mask byte err: ${maxMaskErr}`)
      packChecks.push({
        layout: expectedKind,
        maxHdrRelErr: +maxHdrRelErr.toFixed(5),
        maxDepthRelErr: +maxDepthRelErr.toFixed(6),
        maxMaskErr,
      })

      colorRead.unmap()
      depthRead.unmap()
      maskRead.unmap()
      for (const res of [
        t0, t1, t2, dynVel, dynDepth, outColor, outDepth, outMasks, outMotion, uBuf, colorRead, depthRead, maskRead,
      ])
        res.destroy()
      hdrTex.dispose()
      depthTex.dispose()
      reactTex.dispose()
      handoffMat.dispose()
      renderer.dispose()
    }

    // --- Part 2: Full 8-pass AMD FSR 3.1 pipeline verification & optional 4K timings ---
    const world = new T.Scene()
    const build = await fsr3Pipelines(device, format, world, (err) => {
      throw Error(String(err))
    })
    const outCanvas = new OffscreenCanvas(1, 1)
    const ctx = outCanvas.getContext('webgpu')
    ctx.configure({
      device,
      format,
      alphaMode: 'opaque',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    const fsr3 = build(ctx, outCanvas)
    const gl = new T.WebGLRenderer({ canvas: fsr3.scene, alpha: true, depth: false, premultipliedAlpha: true })
    const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
    cam.position.set(0, 1.6, 5)
    cam.updateMatrixWorld()

    // Verify flat linear HDR -> ACES Filmic -> sRGB output matches Three.js exact formula at 0 sharpness.
    const rw = 64,
      rh = 36,
      ow = 96,
      oh = 54
    const flatHdr = new Float32Array(rw * rh * 4)
    const flatDepth = new Float32Array(rw * rh * 4)
    const flatReact = new Uint8Array(rw * rh * 4)
    for (let i = 0; i < rw * rh; i++) {
      flatHdr[i * 4] = 0.45
      flatHdr[i * 4 + 1] = 0.25
      flatHdr[i * 4 + 2] = 0.85
      flatDepth[i * 4] = 0.25
      flatReact[i * 4 + 3] = 255
    }
    const flatHdrTex = new T.DataTexture(flatHdr, rw, rh, T.RGBAFormat, T.FloatType)
    const flatDepthTex = new T.DataTexture(flatDepth, rw, rh, T.RGBAFormat, T.FloatType)
    const flatReactTex = new T.DataTexture(flatReact, rw, rh, T.RGBAFormat, T.UnsignedByteType)
    flatHdrTex.needsUpdate = flatDepthTex.needsUpdate = flatReactTex.needsUpdate = true

    const flatMat = new T.ShaderMaterial({
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: fsrHandoffFragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        hdrComposed: { value: flatHdrTex },
        depthMap: { value: flatDepthTex },
        reactiveMap: { value: flatReactTex },
        renderSize: { value: new T.Vector2(rw, rh) },
        layoutKind: { value: 0 },
        singleTile: { value: 0 },
      },
    })
    const flatScene = new T.Scene()
    const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    flatScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), flatMat))

    const flatLayout = fsrHandoffLayout(rw, rh, fsr3.maxTexDim)
    gl.setSize(flatLayout.canvasWidth, flatLayout.canvasHeight, false)
    for (let f = 0; f < 18; f++) {
      fsr3.render({
        camera: cam,
        renderWidth: rw,
        renderHeight: rh,
        displayWidth: ow,
        displayHeight: oh,
        state: 'flat',
        sharpness: 0,
        toneMappingExposure: 1.03,
        draw: () => gl.render(flatScene, flatCam),
      })
    }
    check(fsr3.stats.algorithm === 'fsr3.1', 'Wrong algorithm tag')
    check(fsr3.stats.resets === 1 && fsr3.stats.reused === 17, 'Unexpected temporal reset count')
    check(fsr3.stats.jitterPhaseCount === 18, 'Expected 18 Halton phases for 1.5x')
    check(fsr3.stats.memoryBytes > 0, 'Missing VRAM accounting')

    const readPitch = Math.ceil((ow * 4) / 256) * 256
    const readBuf = device.createBuffer({
      size: readPitch * oh,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const enc2 = device.createCommandEncoder()
    enc2.copyTextureToBuffer({ texture: ctx.getCurrentTexture() }, { buffer: readBuf, bytesPerRow: readPitch }, [
      ow,
      oh,
    ])
    device.queue.submit([enc2.finish()])
    await readBuf.mapAsync(GPUMapMode.READ)
    const outBytes = new Uint8Array(readBuf.getMappedRange())
    const mid = Math.floor(oh / 2) * readPitch + Math.floor(ow / 2) * 4
    const gotRgb =
      format === 'bgra8unorm'
        ? [outBytes[mid + 2], outBytes[mid + 1], outBytes[mid]]
        : [outBytes[mid], outBytes[mid + 1], outBytes[mid + 2]]
    check(outBytes[mid + 3] === 255, 'Final output must be opaque')
    // Reference ACESFilmicToneMapping([0.45, 0.25, 0.85], exposure=1.03) -> sRGB (~[167, 130, 211]).
    function refAces(r, g, b, exp) {
      const s = exp / 0.6
      r *= s; g *= s; b *= s
      const a0 = 0.59719 * r + 0.35458 * g + 0.04823 * b
      const a1 = 0.076 * r + 0.90834 * g + 0.01566 * b
      const a2 = 0.0284 * r + 0.13383 * g + 0.83777 * b
      const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081)
      const f0 = fit(a0), f1 = fit(a1), f2 = fit(a2)
      const o = [
        1.60475 * f0 - 0.53108 * f1 - 0.07367 * f2,
        -0.10208 * f0 + 1.10813 * f1 - 0.00605 * f2,
        -0.00327 * f0 - 0.07276 * f1 + 1.07602 * f2,
      ].map((v) => Math.max(0, Math.min(1, v)))
      return o.map((v) => Math.round((v <= 0.0031308 ? v * 12.92 : Math.pow(v, 0.41666) * 1.055 - 0.055) * 255))
    }
    const expRgb = refAces(0.45, 0.25, 0.85, 1.03)
    const maxToneDiff = Math.max(...gotRgb.map((v, i) => Math.abs(v - expRgb[i])))
    check(maxToneDiff <= 2, `ACES/sRGB mismatch: got ${gotRgb} vs expected ${expRgb}`)
    readBuf.unmap()

    // --- Part 2b: Stationary thin mullion + bright HDR background depth-edge stability test ---
    // Simulates a 1-px dark foreground mullion (depth=0.05) in front of bright HDR ceiling light (2.3, depth=0.005)
    // behind static glazing (transparency=0.45) oscillating under Halton jitter; verifies convergence without boiling!
    const edgeHdr = new Float32Array(rw * rh * 4)
    const edgeDepth = new Float32Array(rw * rh * 4)
    const edgeReact = new Uint8Array(rw * rh * 4)
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const k = (y * rw + x) * 4
        const mullion = x % 3 === 0
        const val = mullion ? 0.04 : 2.3
        edgeHdr[k] = val
        edgeHdr[k + 1] = val
        edgeHdr[k + 2] = val
        edgeDepth[k] = mullion ? 0.05 : 0.005
        edgeReact[k] = 0
        edgeReact[k + 1] = Math.round(0.45 * 255)
        edgeReact[k + 3] = 255
      }
    }
    flatHdrTex.image.data.set(edgeHdr)
    flatDepthTex.image.data.set(edgeDepth)
    flatReactTex.image.data.set(edgeReact)
    flatHdrTex.needsUpdate = flatDepthTex.needsUpdate = flatReactTex.needsUpdate = true
    const edgeFrames = []
    for (let f = 0; f < 28; f++) {
      fsr3.render({
        camera: cam,
        renderWidth: rw,
        renderHeight: rh,
        displayWidth: ow,
        displayHeight: oh,
        state: 'edge-stability',
        sharpness: 2 ** -0.6,
        toneMappingExposure: 1.03,
        draw: () => gl.render(flatScene, flatCam),
      })
      if (f >= 20) {
        const encEdge = device.createCommandEncoder()
        encEdge.copyTextureToBuffer({ texture: ctx.getCurrentTexture() }, { buffer: readBuf, bytesPerRow: readPitch }, [
          ow,
          oh,
        ])
        device.queue.submit([encEdge.finish()])
        await readBuf.mapAsync(GPUMapMode.READ)
        edgeFrames.push(new Uint8Array(readBuf.getMappedRange()).slice())
        readBuf.unmap()
      }
    }
    let maxEdgeSwing = 0
    for (let y = 4; y < oh - 4; y++) {
      for (let x = 4; x < ow - 4; x++) {
        const off = y * readPitch + x * 4
        let lo = 255
        let hi = 0
        for (const fr of edgeFrames) {
          const l = 0.2126 * fr[off] + 0.7152 * fr[off + 1] + 0.0722 * fr[off + 2]
          if (l < lo) lo = l
          if (l > hi) hi = l
        }
        maxEdgeSwing = Math.max(maxEdgeSwing, hi - lo)
      }
    }
    check(maxEdgeSwing < 18, `Stationary mullion+glow edge oscillated too much: ${maxEdgeSwing.toFixed(1)}/255`)
    readBuf.destroy()

    // Optional GPU timings at 4K across FSR 3.1 presets.
    const timingRows = []
    if (timings) {
      let passCount = 0
      let querySet
      const origCompute = GPUCommandEncoder.prototype.beginComputePass
      const origRender = GPUCommandEncoder.prototype.beginRenderPass
      GPUCommandEncoder.prototype.beginComputePass = function (desc = {}) {
        if (querySet && passCount < 16) {
          desc.timestampWrites = {
            querySet,
            beginningOfPassWriteIndex: passCount * 2,
            endOfPassWriteIndex: passCount * 2 + 1,
          }
          passCount++
        }
        return origCompute.call(this, desc)
      }
      GPUCommandEncoder.prototype.beginRenderPass = function (desc) {
        if (querySet && passCount < 16) {
          desc.timestampWrites = {
            querySet,
            beginningOfPassWriteIndex: passCount * 2,
            endOfPassWriteIndex: passCount * 2 + 1,
          }
          passCount++
        }
        return origRender.call(this, desc)
      }
      querySet = device.createQuerySet({ type: 'timestamp', count: 32 })
      const resolve = device.createBuffer({ size: 256, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC })
      const readTs = device.createBuffer({ size: 256, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      for (const preset of ['native', 'quality', 'balanced', 'performance', 'ultraPerformance']) {
        const plan = renderPlan({ width: 3840, height: 2160, fsrQuality: preset }, 'fsr', true)
        const ly = fsrHandoffLayout(plan.width, plan.height, fsr3.maxTexDim)
        gl.setSize(ly.canvasWidth, ly.canvasHeight, false)
        const samplesMs = []
        for (let f = -4; f < 24; f++) {
          passCount = 0
          fsr3.render({
            camera: cam,
            renderWidth: plan.width,
            renderHeight: plan.height,
            displayWidth: 3840,
            displayHeight: 2160,
            state: 'bench-' + preset,
            sharpness: 2 ** -0.6,
            draw: () => {},
          })
          const cmd = device.createCommandEncoder()
          cmd.resolveQuerySet(querySet, 0, passCount * 2, resolve, 0)
          cmd.copyBufferToBuffer(resolve, 0, readTs, 0, passCount * 16)
          device.queue.submit([cmd.finish()])
          await readTs.mapAsync(GPUMapMode.READ)
          const ns = new BigUint64Array(readTs.getMappedRange())
          let sum = 0
          for (let i = 0; i < passCount; i++) sum += Number(ns[i * 2 + 1] - ns[i * 2]) / 1e6
          readTs.unmap()
          if (f >= 0) samplesMs.push(sum)
        }
        const avgMs = samplesMs.reduce((a, b) => a + b, 0) / samplesMs.length
        timingRows.push({
          preset,
          input: `${plan.width}x${plan.height}`,
          output: '3840x2160',
          fsr3GpuMs: +avgMs.toFixed(3),
          vramMiB: +(fsr3.stats.memoryBytes / (1024 * 1024)).toFixed(1),
        })
      }
      GPUCommandEncoder.prototype.beginComputePass = origCompute
      GPUCommandEncoder.prototype.beginRenderPass = origRender
      querySet.destroy()
      resolve.destroy()
      readTs.destroy()
    }

    const valErr = await device.popErrorScope()
    if (valErr) throw Error('WebGPU validation: ' + valErr.message)

    flatHdrTex.dispose()
    flatDepthTex.dispose()
    flatReactTex.dispose()
    flatMat.dispose()
    gl.dispose()
    fsr3.dispose()

    return {
      vendor: adapter.info.vendor,
      architecture: adapter.info.architecture,
      format,
      packChecks,
      toneCheck: { gotRgb, expRgb, maxToneDiff },
      timingRows,
    }
  }, process.argv.includes('--timings'))

  assert.deepEqual(errors, [])
  console.log(result.vendor, result.architecture, result.format)
  console.table(result.packChecks)
  console.log('ACES Filmic + sRGB parity:', result.toneCheck)
  if (result.timingRows.length) console.table(result.timingRows)
} finally {
  await browser?.close()
  await app.close()
}
