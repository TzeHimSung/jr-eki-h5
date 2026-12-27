import { STEP, type Point } from './mapCamera.ts'

interface GestureHandlers {
  move(from: Point, to: Point, factor: number, elastic: boolean): void
  release(): void
  zoom(point: Point, factor: number): void
  interrupt(): void
  dismiss(): void
}

export function bindMapGestures(surface: HTMLElement, handlers: GestureHandlers) {
  const pointers = new Map<number, Point>()
  let dragged = false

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
    if (!pointers.size) dragged = false
    const target = event.target as Element
    if (target.closest('a')) return
    handlers.interrupt()
    pointers.set(event.pointerId, local(event))
    // Capture on the real hit target, so a tap still activates the button.
    target.setPointerCapture(event.pointerId)
    if (pointers.size === 2) dragged = true
  })
  surface.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return
    const before = measure()
    const point = local(event)
    if (!dragged && Math.hypot(before.center.x - point.x, before.center.y - point.y) < 5) return
    dragged = true
    if (!surface.hasPointerCapture(event.pointerId)) surface.setPointerCapture(event.pointerId)
    surface.classList.add('dragging')
    pointers.set(event.pointerId, point)
    const after = measure()
    handlers.move(before.center, after.center, after.distance / before.distance, true)
  })
  function release(event: PointerEvent) {
    if (event.type === 'lostpointercapture' && surface.hasPointerCapture(event.pointerId)) return
    if (!pointers.delete(event.pointerId) || pointers.size) return
    surface.classList.remove('dragging')
    if (dragged) handlers.release()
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
    const dy = event.deltaY * (event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? surface.clientHeight : 1)
    if (!dy) return
    const point = local(event)
    if (event.ctrlKey) handlers.move(point, point, Math.exp(-dy * 0.01), false)
    else handlers.zoom(point, STEP ** (-dy / 120))
  }, { passive: false })
}
