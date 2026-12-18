// 高度以脚下可通行面为基准，楼梯和扶梯仍由原来的地面碰撞控制。
const gravity = 9.81
export const jumpPeak = 0.6
const recovery = 0.23

export class Jump {
  stage: 'gather' | 'flight' | 'land' = 'gather'
  progress = 0
  height = 0
  private elapsed = 0
  private gather: number
  private peak: number
  private halfFlight: number

  constructor(clearance: number, speed: number) {
    this.gather = 0.14 - 0.05 * Math.min(1, speed / 5.8)
    this.peak = Math.min(jumpPeak, clearance)
    this.halfFlight = Math.sqrt(2 * this.peak / gravity)
  }

  // 帧跨过蹬地或触地时，剩余时间留给下一段，避免低帧率下延长滞空。
  advance(dt: number, clearance: number) {
    this.elapsed += dt
    if (this.stage === 'gather') {
      this.progress = this.elapsed / this.gather
      if (this.progress < 1) return
      this.elapsed -= this.gather
      this.stage = 'flight'
    }
    if (this.stage === 'flight') {
      const fromApex = this.elapsed - this.halfFlight
      this.height = this.peak - 0.5 * gravity * fromApex ** 2
      // 移动到较低的梁下时，碰顶即停止上升，随后从该高度自由下落。
      if (this.height > clearance) {
        this.height = this.peak = clearance
        this.halfFlight = Math.sqrt(2 * clearance / gravity)
        this.elapsed = this.halfFlight
      }
      if (this.elapsed < 2 * this.halfFlight) {
        this.progress = this.elapsed / (2 * this.halfFlight)
        return
      }
      this.height = 0
      this.elapsed -= 2 * this.halfFlight
      this.stage = 'land'
      this.progress = this.elapsed / recovery
      return 'land'
    }
    this.progress = this.elapsed / recovery
    if (this.progress >= 1) return 'done'
  }
}
