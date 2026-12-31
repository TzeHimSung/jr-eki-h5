import * as T from 'three'

type Entry = {
  mesh: T.Mesh
  reactive: number
  transparency: number
}

type Bucket = {
  reactive: number
  transparency: number
  entries: Entry[]
  savedMaterials: (T.Material | T.Material[])[]
}

function classifyMaterial(mesh: T.Mesh, material: T.Material): { reactive: number; transparency: number } | null {
  const mData = material.userData ?? {}
  const oData = mesh.userData ?? {}
  const explicitR =
    typeof oData.reactive === 'number' ? oData.reactive : typeof mData.reactive === 'number' ? mData.reactive : 0
  const explicitT =
    typeof oData.transparency === 'number'
      ? oData.transparency
      : typeof mData.transparency === 'number'
        ? mData.transparency
        : 0
  if (explicitR > 0 || explicitT > 0) {
    return {
      reactive: T.MathUtils.clamp(explicitR, 0, 1),
      transparency: T.MathUtils.clamp(explicitT, 0, 1),
    }
  }
  if (mData.glazing) return { reactive: 0, transparency: 0.45 }
  if (mData.serviceScreen) return { reactive: 0.8, transparency: 0 }
  return null
}

function isVisibleChain(node: T.Object3D | null) {
  for (let cur = node; cur; cur = cur.parent) {
    if (!cur.visible) return false
  }
  return true
}

// Lightweight FSR 3.1 Reactive & Transparency/Composition mask pass.
// Groups marked transparent / dynamic-screen meshes by (reactive, transparency)
// bucket so each frame needs only ~3-6 renderer.render() calls using 1 shared
// shader (instanced + non-instanced = at most 2 resident WebGL programs).
export function reactivePass(scene: T.Scene, camera: T.PerspectiveCamera, depthTexture: T.DepthTexture) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.UnsignedByteType,
    format: T.RGFormat,
    internalFormat: 'RG8',
    // r187 leaves ownership with the first target (HDR). Never clear or
    // write this attachment and never bind it as a sampler in this pass.
    depthTexture,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const savedClearColor = new T.Color()
  const maskValue = new T.Vector2(0, 0)
  const material = new T.ShaderMaterial({
    depthTest: true,
    // Three's reversed-depth state maps LessEqualDepth to GL_GEQUAL.
    depthFunc: T.LessEqualDepth,
    depthWrite: false,
    toneMapped: false,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendEquation: T.MaxEquation,
    blendSrc: T.OneFactor,
    blendDst: T.OneFactor,
    uniforms: {
      maskValue: { value: maskValue },
    },
    vertexShader: `
      void main() {
        vec4 mvPosition = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        gl_Position = projectionMatrix * (modelViewMatrix * mvPosition);
        // Match the original 0.000015 window-depth tolerance without
        // slope-dependent polygon offset or a late fragment discard.
        #ifdef USE_REVERSED_DEPTH_BUFFER
          gl_Position.z += 0.000015 * gl_Position.w;
        #else
          gl_Position.z -= 0.000030 * gl_Position.w;
        #endif
      }
    `,
    fragmentShader: `
      uniform vec2 maskValue;
      void main() {
        gl_FragColor = vec4(maskValue.x, maskValue.y, 0.0, 1.0);
      }
    `,
  })
  material.customProgramCacheKey = () => 'fsr3-reactive-mask'

  const tracked = new Set<T.Mesh>()
  const buckets = new Map<string, Bucket>()
  const bucketList: Bucket[] = []
  const frustum = new T.Frustum()
  const projScreen = new T.Matrix4()
  const sphere = new T.Sphere()
  const proxy = new T.Scene()
  proxy.matrixWorldAutoUpdate = false

  const stats = { tracked: 0, buckets: 0, draws: 0, passes: 0 }

  function collect() {
    scene.traverse((obj) => {
      if (!(obj instanceof T.Mesh) || obj instanceof T.SkinnedMesh) return
      // Skip vertex-shader-moved meshes (e.g. railPose articulated cars); their
      // raw geometry sits at local rest coordinates and they already provide
      // accurate rigid motion vectors via ObjectMotion.
      if (obj.userData.vertexMotion || tracked.has(obj)) return
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material
      if (!mat) return
      const classified = classifyMaterial(obj, mat)
      if (!classified) return
      tracked.add(obj)
      const key = `${Math.round(classified.reactive * 100)}:${Math.round(classified.transparency * 100)}`
      let bucket = buckets.get(key)
      if (!bucket) {
        bucket = { reactive: classified.reactive, transparency: classified.transparency, entries: [], savedMaterials: [] }
        buckets.set(key, bucket)
        bucketList.push(bucket)
      }
      bucket.entries.push({ mesh: obj, ...classified })
    })
    stats.tracked = tracked.size
    stats.buckets = bucketList.length
  }

  function render(renderer: T.WebGLRenderer, width: number, height: number) {
    if (target.width !== width || target.height !== height) target.setSize(width, height)
    const savedTarget = renderer.getRenderTarget()
    const savedAutoClear = renderer.autoClear
    const savedClearAlpha = renderer.getClearAlpha()
    renderer.getClearColor(savedClearColor)
    try {
      renderer.setRenderTarget(target)
      renderer.autoClear = false
      renderer.setClearColor(0x000000, 1)
      renderer.clear(true, false, false)
      drawBuckets(renderer)
    } finally {
      renderer.setClearColor(savedClearColor, savedClearAlpha)
      renderer.autoClear = savedAutoClear
      renderer.setRenderTarget(savedTarget)
    }
  }

  function drawBuckets(renderer: T.WebGLRenderer) {
    let draws = 0
    let passes = 0
    if (bucketList.length) {
      projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(projScreen, camera.coordinateSystem, camera.reversedDepth)
      for (let b = 0; b < bucketList.length; b++) {
        const bucket = bucketList[b]
        const { entries, savedMaterials } = bucket
        proxy.children.length = 0
        savedMaterials.length = 0
        for (let i = 0; i < entries.length; i++) {
          const { mesh } = entries[i]
          if (!camera.layers.test(mesh.layers) || !isVisibleChain(mesh)) continue
          if (mesh instanceof T.InstancedMesh && mesh.count === 0) continue
          if (mesh.frustumCulled) {
            const shape = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
            if (!shape.boundingSphere) shape.computeBoundingSphere()
            if (shape.boundingSphere) {
              sphere.copy(shape.boundingSphere).applyMatrix4(mesh.matrixWorld)
              if (!frustum.intersectsSphere(sphere)) continue
            }
          }
          savedMaterials.push(mesh.material)
          mesh.material = material
          proxy.children.push(mesh)
        }
        const count = proxy.children.length
        if (!count) continue
        maskValue.set(bucket.reactive, bucket.transparency)
        try {
          renderer.render(proxy, camera)
          draws += count
          passes++
        } finally {
          for (let i = 0; i < count; i++) {
            ;(proxy.children[i] as T.Mesh).material = savedMaterials[i]
          }
          proxy.children.length = 0
          savedMaterials.length = 0
        }
      }
    }
    stats.draws = draws
    stats.passes = passes
  }

  function dispose() {
    tracked.clear()
    buckets.clear()
    bucketList.length = 0
    material.dispose()
    target.dispose()
  }

  return { target, material, stats, collect, render, dispose }
}
