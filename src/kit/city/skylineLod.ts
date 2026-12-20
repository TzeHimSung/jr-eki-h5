import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import type { Pos } from '../../core/world.ts'

type Cluster = { pending: number; children: T.Group[]; proxy?: T.Group }
export const parentKey = (key: string) =>
  key
    .split(':')
    .map((i) => Math.floor(Number(i) / 2))
    .join(':')

// The survey meshes already use world coordinates. Keep their atlas, facade
// attributes and clipped podium edges intact when combining four adjacent cells.
export function mergeSkyline(geometries: T.BufferGeometry[]) {
  let geo = geometries[0]
  if (geometries.length > 1) {
    geo = mergeGeometries(geometries)
    const original = geo.index!
    const [indices] = MeshoptSimplifier.simplify(
      new Uint32Array(original.array),
      geo.getAttribute('position').array as Float32Array,
      3,
      Math.floor((original.count * 0.65) / 3) * 3,
      0.15,
      ['LockBorder', 'ErrorAbsolute'],
    )
    geo.setIndex(
      new T.BufferAttribute(
        geo.getAttribute('position').count > 65535 ? indices : new Uint16Array(indices),
        1,
      ),
    )
  }
  return geo
}

function farModel(cells: T.Group[]) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  for (const cell of cells) {
    for (const child of cell.children) {
      if (!(child instanceof T.Mesh)) continue
      if (!parts.has(child.material)) parts.set(child.material, [])
      parts.get(child.material)!.push(child.geometry)
    }
  }
  const group = new T.Group()
  group.name = 'skyline-proxy'
  group.userData.cameraIgnore = true
  for (const [mat, geometries] of parts) {
    const geo = mergeSkyline(geometries)
    const mesh = new T.Mesh(geo, mat)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}

export function skylineLod(scene: T.Scene, keys: Iterable<string>, prepared?: (key: string) => T.Group) {
  const clusters = new Map<string, Cluster>()
  for (const key of keys) {
    const parent = parentKey(key)
    if (!clusters.has(parent)) clusters.set(parent, { pending: 0, children: [] })
    clusters.get(parent)!.pending++
  }
  function add(key: string, cell: T.Group) {
    const group = clusters.get(parentKey(key))!
    group.pending--
    group.children.push(cell)
    scene.add(cell)
  }
  function update(p: Pos, above: boolean) {
    let built = false
    for (const [key, cluster] of clusters) {
      const cells = cluster.children
      const near = cluster.proxy?.visible ? 420 : 460
      let distant = above && cluster.pending === 0 && cells.length > 1
      for (const g of cells) {
        const d = Math.hypot(p.x - g.userData.x, p.z - g.userData.z)
        g.visible = above && d < 1110
        if (!g.visible || d < near) distant = false
      }
      // Limit streaming spikes and keep individual tiles until the entire
      // group is ready. A partial group never shows a missing or duplicate tower.
      if (distant && !cluster.proxy && !built) {
        cluster.proxy = prepared ? prepared(key) : farModel(cells)
        scene.add(cluster.proxy)
        built = true
      }
      if (!cluster.proxy) continue
      cluster.proxy.visible = distant
      if (distant) for (const g of cells) g.visible = false
    }
  }
  return { add, update }
}
