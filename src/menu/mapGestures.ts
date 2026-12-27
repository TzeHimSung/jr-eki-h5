import type { Point } from './mapCamera.ts'

interface GestureHandlers {
  move(from: Point, to: Point, factor: number): void
  finishPan(): void
  dismiss(): void
}

export function bindMapGestures(surface: HTMLElement, handlers: GestureHandlers) {
  const pointers = new Map<number, Point>()
  let dragged = false
  let pinched = false

  function local(event: MouseEvent): Point {
    const rect = surface.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function measure() {
    const [a, b] = pointers.values()
    if (!b) return { center: a, distance: 1 }
    return {
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }

  surface.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointers.size >= 2) return
    if (!pointers.size) dragged = pinched = false
    const target = event.target as Element
    if (target.closest('a')) return
    pointers.set(event.pointerId, local(event))
    // Capture on the real hit target, so a tap still activates the button.
    target.setPointerCapture(event.pointerId)
    if (pointers.size === 2) dragged = pinched = true
  })
  surface.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return
    const before = measure()
    const point = local(event)
    if (!dragged && Math.hypot(before.center.x - point.x, before.center.y - point.y) < 5) return
    dragged = true
    surface.classList.add('dragging')
    pointers.set(event.pointerId, point)
    const after = measure()
    handlers.move(before.center, after.center, after.distance / before.distance)
  })
  function release(event: PointerEvent) {
    if (!pointers.delete(event.pointerId) || pointers.size) return
    surface.classList.remove('dragging')
    if (dragged && !pinched && event.type === 'pointerup') handlers.finishPan()
  }
  surface.addEventListener('pointerup', release)
  surface.addEventListener('pointercancel', release)
  surface.addEventListener('lostpointercapture', release)
  surface.addEventListener('click', (event) => {
    if (dragged && event.detail) {
      event.preventDefault()
      event.stopImmediatePropagation()
    } else if (!(event.target as Element).closest('button, [role=button], a')) {
      handlers.dismiss()
    }
  }, true)
  surface.addEventListener('wheel', (event) => {
    event.preventDefault()
    const point = local(event)
    // A fixed-size city caption can sit kilometres away from its dot at low zoom.
    const hub = (event.target as Element).closest('.city-node')
    if (event.deltaY < 0 && hub) {
      const dot = hub.querySelector('.city-core')!.getBoundingClientRect()
      point.x += dot.left + dot.width / 2 - event.clientX
      point.y += dot.top + dot.height / 2 - event.clientY
    }
    const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? surface.clientHeight : 1)
    handlers.move(point, point, Math.exp(-dy * (event.ctrlKey ? 0.01 : 0.0026)))
  }, { passive: false })
}
