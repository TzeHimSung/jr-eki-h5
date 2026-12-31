import { Mesh, MeshStandardMaterial, type Object3D, type Scene } from 'three'

// Flat glazing gets almost no specular signal in the covered concourse.
// The reflected ceiling strips are an analytic approximation, not a second
// render of the station. Keep the view between them clear for train spotting.
const coat: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  const varying = 'varying vec2 vPaneUv; varying vec2 vPaneSpan;'
  shader.vertexShader =
    varying +
    '\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    vPaneUv = uv;
    vPaneSpan = vec2(1.0);
    #ifdef USE_INSTANCING
      vec3 span = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vPaneSpan = abs(normal.x) > .9 ? span.zy : abs(normal.y) > .9 ? span.xz : span.xy;
    #endif`,
    )
  shader.fragmentShader =
    varying +
    '\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 look = normalize(vViewPosition);
    vec3 ray = inverseTransformDirection(reflect(-look, normal), viewMatrix);
    float slant = 1.0 - clamp(abs(dot(look,normal)), 0.0, 1.0);
    float fresnel = slant * slant;
    vec2 rim = min(vPaneUv, 1.0 - vPaneUv) * vPaneSpan;
    float edge = min(rim.x, rim.y);
    float aa = max(.002, fwidth(edge));
    float bevel = 1.0 - smoothstep(.009, .011 + aa, edge);
    float mask = smoothstep(.19, .67, min(vPaneSpan.x,vPaneSpan.y));
    float band = ray.y + .18*ray.z - .086*ray.x;
    float spread = fwidth(band);
    float strip = 1.0 - smoothstep(.006, .016 + spread, abs(band-.312));
    strip += .49*(1.0-smoothstep(.004,.013+spread,abs(band-.267)));
    strip *= 1.0 - smoothstep(.016,.11,spread);
    // Both vectors are in view space. Column 1 is world up, even when looking overhead.
    strip *= 1.0 - smoothstep(0.65, 0.95, abs(dot(normal, viewMatrix[1].xyz)));
    float sky = smoothstep(-.09, .58, band);
    vec3 sheen = mix(vec3(.082,.138,.166),vec3(.41,.56,.65),sky);
    float reflection = .13 + .53*fresnel + .115*sky;
    outgoingLight = mix(outgoingLight,sheen,mask*reflection);
    outgoingLight += mask*(strip*vec3(.78,.72,.60) + bevel*vec3(.14,.29,.30));
    // Preserve the source opacity (including fades). A second layer at
    // grazing angles should not hide the interior or the opposite track.
    diffuseColor.a *= 1.0 + mask*(.88*fresnel + .47*bevel + .41*strip);
    float observation = 1.0 - smoothstep(.045,.13,opacity);
    diffuseColor.a += mask*observation*(.25*fresnel+.13*strip+.19*bevel+.055*sky)*smoothstep(0.0,.028,opacity);
    diffuseColor.a = min(.55,diffuseColor.a);
    #include <opaque_fragment>`,
    )
}

const glazingKey = () => 'station-glazing'

export function stationGlazing(scene: Scene, signal: AbortSignal) {
  const installed = new Map<MeshStandardMaterial, MeshStandardMaterial['customProgramCacheKey']>()
  let first = 0
  // Build stages append their roots. Register only authored glazing;
  // never recolour decals, frosted screens, shadows or light effects.
  const attach = (node: Object3D) => {
    if (!(node instanceof Mesh)) return
    const m = node.material
    if (
      !(m instanceof MeshStandardMaterial) ||
      !m.userData.glazing ||
      !m.transparent ||
      m.depthWrite ||
      m.map ||
      m.opacity > 0.4 ||
      m.onBeforeCompile !== MeshStandardMaterial.prototype.onBeforeCompile
    )
      return
    installed.set(m, m.customProgramCacheKey)
    m.onBeforeCompile = coat
    m.customProgramCacheKey = glazingKey
    m.needsUpdate = true
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const [m, originalKey] of installed) {
        if (m.onBeforeCompile === coat) m.onBeforeCompile = MeshStandardMaterial.prototype.onBeforeCompile
        if (m.customProgramCacheKey === glazingKey) m.customProgramCacheKey = originalKey
        m.needsUpdate = true
      }
      installed.clear()
    },
    { once: true },
  )
  return () => {
    if (signal.aborted) return
    for (; first < scene.children.length; first++) scene.children[first].traverse(attach)
  }
}
