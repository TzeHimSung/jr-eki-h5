import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { tessellate } from '../../core/surface.ts'
import { areas, obstacles, levels, fixtures, surfaces, clocks, floorIndex, type Pos } from './world.ts'
import { canvas } from '../../core/art.ts'

function bakeFloor(y: number) {
  const t = canvas(2048, 2048, (c) => {
    c.fillStyle = y < 0 ? '#c0b8b3' : y === 0 ? '#b7b2b5' : '#c1c5c9'
    c.fillRect(0, 0, 2048, 2048)
    c.scale(2, 2)
    c.translate(512, 512)
    for (const a of [...obstacles, ...fixtures].filter((a) => a.y === y)) {
      c.fillStyle = '#4a4240'
      c.shadowColor = obstacles.includes(a) ? '#ffb261' : '#1b1d2a'
      c.shadowBlur = obstacles.includes(a) ? 16 : 4
      c.fillRect(a.x0, a.z0, a.x1 - a.x0, a.z1 - a.z0)
    }
    c.shadowBlur = 0
    function wash(x: number, z: number, r: number, color: string) {
      const g = c.createRadialGradient(x, z, 0, x, z, r)
      g.addColorStop(0, color)
      g.addColorStop(1, '#ffaa4400')
      c.fillStyle = g
      c.fillRect(x - r, z - r, 2 * r, 2 * r)
    }
    if (y === 18) for (const clock of clocks) wash(clock.x, clock.z, 10, '#ffd781')
    for (const a of areas.filter(
      (a) => a.y === y && ['hall', 'mall', 'underground', 'paid'].includes(a.style),
    ))
      for (let x = a.x0 + 3; x < a.x1; x += 6)
        for (let z = a.z0 + 4; z < a.z1; z += 8) wash(x, z, 4.8, '#ffe9c28a')
  })
  t.colorSpace = T.NoColorSpace
  t.flipY = false
  return t
}

const paving: Record<string, number> = {
  park: 0x658047,
  sidewalk: 0xb1aba3,
  cross: 0x525559,
  deck: 0x999b9d,
  footbridge: 0xc3c6c3,
  mall: 0xe0d7c8,
  hall: 0xccc8bc,
  paid: 0xbfc4c1,
  bridge: 0xd3cbbb,
  plaza: 0xb2a9a2,
  underground: 0xdecfb9,
  square: 0xbcada1,
  subway: 0xc8bfac,
  platform: 0xbab7ad,
}
export function ground(scene: T.Scene, stone: T.MeshStandardMaterial) {
  const mirrors = levels.map((y) => {
    const pos: number[] = [],
      uv: number[] = [],
      colors: number[] = [],
      ix: number[] = [],
      polish: number[] = []
    for (const a of surfaces.filter((s) => s.y === y)) {
      const { faces, points } = tessellate(a)
      const i = pos.length / 3
      for (const [a, b, c] of faces) ix.push(i + a, i + b, i + c)
      const color = new T.Color(paving[a.style] ?? 0xb4b6b6)
      for (const v of points) {
        pos.push(v.x, v.y, 0)
        colors.push(color.r, color.g, color.b)
        polish.push(
          ['park', 'sidewalk', 'cross', 'platform', 'footbridge', 'deck'].includes(a.style) ? 0.04 : 1,
        )
        uv.push(v.x / 3.6, v.y / 3.6)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('polish', new T.Float32BufferAttribute(polish, 1))
    geo.setIndex(ix)
    geo.computeVertexNormals()
    if (y >= 0) {
      const soffit = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x8a8c8d, side: T.BackSide }))
      soffit.rotation.x = -Math.PI / 2
      soffit.position.y = y - 0.16
      scene.add(soffit)
    }
    const mirror = new Reflector(geo, { textureWidth: 1, textureHeight: 1, multisample: 0, clipBias: 0.001 })
    mirror.rotation.x = -Math.PI / 2
    mirror.position.y = y + 0.003
    mirror.receiveShadow = true
    const old = mirror.material as T.ShaderMaterial
    const m = stone.clone()
    m.vertexColors = true
    const lights = bakeFloor(y)
    const active = { value: 0 }
    mirror.userData.bake = lights
    // Retain the Reflector camera projection, but shade the actual stone with
    // the same lights, tangent normals and shadow map as the architecture.
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        projection: old.uniforms.textureMatrix,
        reflected: old.uniforms.tDiffuse,
        spill: { value: lights },
        strength: active,
      })
      const vars = 'varying vec4 mirrorUV;varying vec2 groundPos;varying float finish;'
      shader.vertexShader =
        vars +
        'uniform mat4 projection;attribute float polish;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        groundPos=vec2(position.x,-position.y);
        mirrorUV=projection*vec4(position,1.);
        finish=polish;`,
        )
      shader.fragmentShader =
        vars +
        'uniform float strength;uniform sampler2D reflected,spill;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
        vec2 tile=groundPos/vec2(.9,.6);
        vec2 edge=abs(fract(tile+.5)-.5);
        float seam=1.-smoothstep(.0,.006+length(fwidth(tile)),min(edge.x,edge.y));
        float trim=step(5.45,abs(mod(groundPos.x+5.7,11.4)-5.7));
        diffuseColor.rgb*=1.-finish*(.26*seam+.24*trim);
        diffuseColor.rgb*=texture2D(spill,groundPos/1024.+.5).rgb*1.52;`,
          )
          .replace(
            '#include <opaque_fragment>',
            `
        if(strength>.0 && finish>.1){
          vec2 lookup=mirrorUV.xy/mirrorUV.w;
          vec2 jitter=(texture2D(normalMap,vNormalMapUv).xy-.5)*.011;
          vec2 blur=vec2(.0014,.0023)*(1.+roughnessFactor);
          vec3 refl=texture2D(reflected,lookup+jitter).rgb*2.;
          refl+=texture2D(reflected,lookup+jitter+blur).rgb+texture2D(reflected,lookup+jitter-blur).rgb;
          float fresnel=pow(1.-abs(normalize(vViewPosition).z),2.);
          outgoingLight=mix(outgoingLight,refl*.25,clamp(.27+.2*fresnel-.23*roughnessFactor,.07,.4));
        }
        #include <opaque_fragment>`,
          )
    }
    mirror.material = m
    old.dispose()
    scene.add(mirror)
    return { mirror, active, draw: mirror.onBeforeRender, y }
  })
  const skip = () => {}
  return (p: Pos) => {
    for (const { mirror, active, draw, y } of mirrors) {
      const on =
        y === levels[floorIndex(p.y)] &&
        Math.abs(p.y - y) < 2.9 &&
        (y !== 6 || Math.abs(p.z) > 50) &&
        (y !== -12 || p.x > -123) &&
        (y !== 0 ||
          (Math.abs(p.x) < 162 && Math.abs(p.z) < 112) ||
          (p.x > 192 && p.x < 325 && Math.abs(p.z) < 63))
      mirror.onBeforeRender = on ? draw : skip
      active.value = on ? 1 : 0
      if (on) mirror.getRenderTarget().setSize(1920, 1080)
    }
  }
}
export function light(scene: T.Scene) {
  scene.fog = new T.FogExp2(0x657999, 0.00175)
  const hemi = new T.HemisphereLight(0xbacfef, 0xd4ad9f, 1.45)
  const sun = new T.DirectionalLight(0xffce99, 1.48)
  sun.position.set(-86, 60, -43)
  const fill = new T.DirectionalLight(0x9bbdff, 0.87)
  fill.position.set(34, 68, 57)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 0.3, far: 95 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00013
  sun.shadow.normalBias = 0.026
  sun.shadow.radius = 2.7
  sun.shadow.intensity = 0.84
  scene.add(hemi, sun, sun.target, fill)
  const sky = new T.Mesh(
    new T.SphereGeometry(1000, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){
    dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 dir;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.8,93.1)))*1937.32);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 v=normalize(dir);
      float h=max(0.,v.y);
      vec3 col=mix(vec3(.95,.59,.45),vec3(.25,.48,.83),smoothstep(-.04,.22,h));
      col=mix(col,vec3(.042,.12,.32),sqrt(h));
      vec2 uv=v.xz/(h+.12)*vec2(1.,3.4);
      float cloud=noise(uv*2.)*.52+noise(uv*5.)*.25+noise(uv*12.)*.13+noise(uv*24.)*.06;
      col+=vec3(.16,.1,.08)*smoothstep(.44,.75,cloud);
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  )
  sky.renderOrder = -20
  sky.frustumCulled = false
  scene.add(sky)
  const env = canvas(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    ;['#3866b1', '#badcff', '#ebcba6', '#505079', '#271f21'].forEach((s, i) => g.addColorStop(i / 4, s))
    c.fillStyle = g
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#333947'
      c.fillRect(i * 41, 53, 18, 100)
    }
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 0.42
  let inside = 0,
    prev = 0
  return (time: number, p: Pos) => {
    const closed =
      p.y < 0 ||
      (p.y < 4.4 && Math.abs(p.z) < 67) ||
      (p.y === 6 && Math.abs(p.z) > 145) ||
      p.y === 12 ||
      (p.y === 6 && p.z < -53 && p.z > -108)
    inside = T.MathUtils.damp(inside, Number(closed), 5, Math.max(0, time - prev))
    prev = time
    hemi.intensity = 1.25 + inside * 0.35
    hemi.color.set(0xc6d9ff).lerp(new T.Color(0xffedd6), inside)
    fill.intensity = 0.77 + inside * 0.2
    sun.intensity = 2.05 - inside * 0.94
    sun.color.set(0xffcc91).lerp(new T.Color(0xffecd3), inside)
    // Snap to shadow texels and restrict the indoor key to the current floor.
    const x = Math.round(p.x * 64) / 64,
      z = Math.round(p.z * 64) / 64
    sun.target.position.set(x, p.y, z)
    sun.position.set(x - 31 + inside * 23, p.y + 26, z - 13 + inside * 8)
    sun.shadow.camera.near = 0.3 + inside * 23.55
    sun.shadow.camera.updateProjectionMatrix()
  }
}
