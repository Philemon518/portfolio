export type Point = { x: number; y: number }

/** Heavier damping at rest, near-direct response during fast movement. */
export function createAdaptivePointer() {
  let position: Point | null = null
  let previous: Point | null = null
  let sampleTime = 0
  let renderTime = 0
  let speed = 0

  return {
    reset() {
      position = previous = null
      speed = 0
    },
    sample(point: Point, now: number) {
      if (previous) {
        const dt = Math.max(8, now - sampleTime)
        const velocity = Math.hypot(point.x - previous.x, point.y - previous.y) / dt
        speed += (velocity - speed) * (1 - Math.exp(-dt / 35))
      }
      sampleTime = now
      previous = point
      if (!position) {
        position = point
        renderTime = now
      }
    },
    render(now: number): Point | null {
      if (!previous || !position) return null
      const dt = Math.min(40, Math.max(0, now - renderTime))
      renderTime = now
      const tau = 12 + 46 / (1 + speed * speed * 2)
      const alpha = 1 - Math.exp(-dt / tau)
      position = {
        x: position.x + (previous.x - position.x) * alpha,
        y: position.y + (previous.y - position.y) * alpha,
      }
      return position
    },
  }
}
