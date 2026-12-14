import type { Ramp, Pos } from './world.ts'

// A local soundscape. No station recordings, external voices or network requests.
function build(ramps: Ramp[], announcement: string) {
  let announcementTimer: number | undefined
  let speaking: SpeechSynthesisUtterance | undefined
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0.44
  master.connect(ctx.destination)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const pan = ctx.createStereoPanner()
  pan.connect(master)
  function wash(freq: number, q: number, out: AudioNode) {
    const source = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      volume = ctx.createGain()
    source.buffer = noise
    source.loop = true
    band.type = 'bandpass'
    band.frequency.value = freq
    band.Q.value = q
    source.connect(band).connect(volume).connect(out)
    volume.gain.value = 0
    source.start(0, Math.random() * 4)
    return volume.gain
  }
  const rumble = wash(130, 0.66, pan),
    air = wash(1200, 0.78, pan),
    concourse = wash(465, 1.5, master),
    belt = wash(232, 4, master)
  function note(freq: number, at: number, len: number, level: number) {
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain()
    oscillator.frequency.value = freq
    oscillator.connect(gain).connect(master)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + len)
    oscillator.start(at)
    oscillator.stop(at + len)
  }
  function step(t: number) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    source.buffer = noise
    filter.type = 'lowpass'
    filter.frequency.value = 540 + Math.random() * 200
    source.connect(filter).connect(gain).connect(master)
    gain.gain.setValueAtTime(0.64, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    source.start(t, Math.random() * 5, 0.2)
    note(104 + Math.random() * 17, t, 0.085, 0.045)
  }
  let distance = 0,
    next = 1.4,
    previous: Pos | undefined
  function tick(dt: number, p: Pos, moving: boolean) {
    const t = ctx.currentTime
    const metro = Math.max(0, 1 - Math.hypot(p.x * 0.45, p.z) / 93)
    const nearLift = ramps.some((r) => Math.hypot(p.x - r.x, p.z - (r.to + r.from) / 2, p.y - r.y - 3) < 9)
    const passing = Math.pow(0.5 + 0.5 * Math.sin(t * 0.55), 4)
    pan.pan.setTargetAtTime(Math.cos(t * 0.55) * 0.85, t, 0.15)
    rumble.setTargetAtTime(0.12 + metro * (0.3 + 0.65 * passing), t, 0.3)
    air.setTargetAtTime(0.028 + metro * (0.045 + 0.15 * passing), t, 0.24)
    belt.setTargetAtTime(nearLift ? 0.25 : 0.012, t, 0.19)
    concourse.setTargetAtTime(p.y === 0 && p.z < -55 ? 0.045 : 0.18, t, 0.4)
    if (previous && moving) distance += Math.min(6 * dt, Math.hypot(previous.x - p.x, previous.z - p.z))
    previous = { x: p.x, y: p.y, z: p.z }
    if (distance > 0.83) {
      step(t)
      distance = 0
    }
    if (t > next && metro > 0.4) {
      ;[659.26, 493.88, 554.37, 830.61, 740, 659.26].forEach((f, i) => {
        note(f, t + i * 0.245, 0.83, 0.074)
        note(f * 2, t + i * 0.245, 0.38, 0.011)
      })
      next = t + 32
      // Only a locally-installed Japanese system voice is eligible.
      const synth = window.speechSynthesis
      const voice = synth?.getVoices().find((v) => v.localService && v.lang.startsWith('ja'))
      if (voice)
        announcementTimer = window.setTimeout(() => {
          if (ctx.state !== 'running' || synth.speaking) return
          const msg = new SpeechSynthesisUtterance(announcement)
          speaking = msg
          msg.onend = msg.onerror = () => {
            speaking = undefined
          }
          msg.voice = voice
          msg.volume = 0.24
          msg.rate = 0.93
          synth.speak(msg)
        }, 1900)
    }
  }
  function silence() {
    clearTimeout(announcementTimer)
    if (speaking) window.speechSynthesis.cancel()
    speaking = undefined
  }
  return { ctx, tick, silence }
}
export function soundscape(ramps: Ramp[], announcement: string) {
  let audio: ReturnType<typeof build> | undefined,
    on = false
  return {
    dispose() {
      audio?.silence()
      if (audio) void audio.ctx.close()
      audio = undefined
      on = false
    },
    toggle() {
      audio ??= build(ramps, announcement)
      on = !on
      if (on) void audio.ctx.resume()
      else {
        audio.silence()
        void audio.ctx.suspend()
      }
      return on
    },
    tick(dt: number, p: Pos, moving: boolean) {
      if (on) audio?.tick(dt, p, moving)
    },
  }
}
