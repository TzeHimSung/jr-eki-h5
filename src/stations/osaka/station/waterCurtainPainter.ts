export type WaterFrame = { kind: 'waterCurtain'; text: string }
export const waterSize = { w: 1536, h: 720 }

const digits = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abcdfg']
const lines = [
  [0, 0, 1, 0],
  [1, 0, 1, 1],
  [1, 1, 1, 2],
  [0, 2, 1, 2],
  [0, 1, 0, 2],
  [0, 0, 0, 1],
  [0, 1, 1, 1],
]

export function paintWaterCurtain(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, { text }: WaterFrame) {
  c.clearRect(0, 0, 1536, 720)
  c.lineCap = 'round'
  c.lineWidth = 31
  c.strokeStyle = '#fff'
  const x = [148, 431, 768, 889, 1172]
  for (const [i, value] of text.split('').entries()) {
    if (value === ':') {
      c.fillStyle = '#fff'
      for (const y of [268, 451]) c.fillRect(747, y - 21, 42, 42)
      continue
    }
    for (const part of digits[Number(value)]) {
      const [a, b, u, v] = lines[part.charCodeAt(0) - 97]
      c.beginPath()
      c.moveTo(x[i] + a * 203, 127 + b * 233)
      c.lineTo(x[i] + u * 203, 127 + v * 233)
      c.stroke()
    }
  }
}
