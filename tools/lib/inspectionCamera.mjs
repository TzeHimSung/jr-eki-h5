// Runs in the page. Zoom is a relative wheel input, clamped to 2–9 m.
// Start at the near limit so a clamped shot cannot bias the following ones.
export function placeCamera({ x, y, z, yaw = 0, pitch = 0.135, d = 4.85 }) {
  const { c } = window.walk
  c.zoom(-2000)
  c.zoom((d - 2) / 0.005)
  c.warp(x, y, z, yaw)
  c.turn(0, (pitch - c.pitch) / 0.0025)
}
