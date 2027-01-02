import type { InstancedMesh } from 'three'

// Rigid instance shaders encode a slot in the unused bottom row of the
// affine transform. Each pose is (cos, sin, translation X, translation Z).
export const rigidPalette = new WeakMap<InstancedMesh, Float32Array>()
