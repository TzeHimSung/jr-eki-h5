import type { Ramp, Pos, Ambience } from './world.ts'
import type { Footstep } from './locomotion.ts'
import type { LiftRide } from './lift.ts'
import type { StationAudioConfig } from './station.ts'

const defaultChime = [659.26, 493.88, 554.37, 830.61, 740, 659.26] as const

// A local soundscape. No station recordings, external voices or network requests.
function build(ramps: Ramp[], audio: StationAudioConfig) {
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
  const trafficPan = ctx.createStereoPanner()
  trafficPan.connect(master)
  const echo = ctx.createDelay(0.25),
    reverb = ctx.createGain()
  echo.delayTime.value = 0.115
  reverb.gain.value = 0
  master.connect(echo).connect(reverb).connect(ctx.destination)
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
    belt = wash(232, 4, master),
    brakes = wash(1460, 7, pan),
    slide = wash(2450, 0.44, pan),
    engines = wash(118, 2.1, trafficPan),
    tires = wash(1010, 1.16, trafficPan),
    wind = wash(376, 0.68, master),
    water = wash(4200, 0.63, master),
    spray = wash(1650, 0.78, master),
    skate = wash(3200, 2.4, master),
    murmur = wash(620, 1.9, master)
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
  function step(t: number, floor: Ambience['floor'], contact: Footstep) {
    const landing = contact === 'land'
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    source.buffer = noise
    filter.type = 'lowpass'
    const timbre = {
      asphalt: [936, 0.49],
      park: [351, 0.48],
      steps: [1280, 0.53],
      platform: [858, 0.56],
      stone: [688, 0.6],
      wood: [492, 0.54],
      carpet: [290, 0.26],
    }[floor]
    filter.frequency.value = timbre[0] + Math.random() * 180
    source.connect(filter).connect(gain).connect(master)
    gain.gain.setValueAtTime(timbre[1] * (landing ? 1.38 : contact === 'run' ? 1.21 : 1), t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    source.start(t, Math.random() * 5, 0.2)
    if (landing) note(floor === 'carpet' ? 68 : 76, t, 0.15, floor === 'carpet' ? 0.055 : 0.095)
    else if (floor === 'wood') {
      note(156 + Math.random() * 16, t, 0.095, 0.055)
      note(312 + Math.random() * 24, t + 0.012, 0.055, 0.018)
    } else if (floor === 'carpet') {
      note(74 + Math.random() * 8, t, 0.07, 0.022)
    } else note(104 + Math.random() * 17, t, 0.085, 0.045)
    if (floor === 'steps') note(242 + Math.random() * 24, t + 0.022, 0.096, 0.014)
    if (floor === 'park' || floor === 'asphalt') note(79 + Math.random() * 11, t + 0.032, 0.061, 0.019)
  }
  let next = 1.4
  let nextBell = 3.2
  let nextSparkle = 2.0
  let nextClink = 3.5
  let last: Ambience | undefined
  let traveling = false
  const winterNotes = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0]
  function tick(p: Pos, footstep: Footstep | undefined, local: Ambience, ride?: LiftRide) {
    const t = ctx.currentTime
    if (ride?.moving) {
      if (!traveling) silence()
      traveling = true
      for (const gain of [concourse, engines, tires, wind, water, spray, skate, murmur, brakes, slide, belt])
        gain.setTargetAtTime(0, t, 0.15)
      rumble.setTargetAtTime(0.145, t, 0.13)
      air.setTargetAtTime(0.032, t, 0.2)
      pan.pan.setTargetAtTime(0, t, 0.1)
      return
    }
    if (traveling && ride) {
      note(880, t, 0.71, 0.085)
      note(659.25, t + 0.153, 0.79, 0.072)
    }
    traveling = false
    const metro = audio.hubProximity?.(p) ?? 0
    const nearLift = ramps.some(
      (r) =>
        r.moving &&
        Math.hypot(
          p.x - (r.from.x + r.to.x) / 2,
          p.z - (r.from.z + r.to.z) / 2,
          p.y - (r.from.y + r.to.y) / 2,
        ) < 9,
    )
    const passing = Math.min(1, local.speed / 6)
    pan.pan.setTargetAtTime(local.pan, t, 0.15)
    trafficPan.pan.setTargetAtTime(local.trafficPan, t, 0.17)
    engines.setTargetAtTime(local.traffic * 0.64, t, 0.14)
    tires.setTargetAtTime(local.traffic * 0.205, t, 0.13)
    wind.setTargetAtTime(local.outside * (0.055 + 0.019 * Math.sin(t * 0.54)), t, 0.68)
    water.setTargetAtTime(local.water * (0.11 + 0.014 * Math.sin(t * 2.8)), t, 0.31)
    spray.setTargetAtTime(local.water * (0.14 + 0.02 * Math.sin(t * 1.7)), t, 0.18)
    const rink = local.rink ?? 0
    const glide = 0.4 + 0.6 * Math.sin(t * 1.15) ** 2
    skate.setTargetAtTime(rink * 0.085 * glide, t, 0.18)
    const dining = local.dining ?? 0
    murmur.setTargetAtTime(dining * (0.075 + 0.012 * Math.sin(t * 0.9)), t, 0.35)
    if (dining > 0.22 && t > nextClink) {
      const f = 2240 + Math.random() * 580
      note(f, t, 0.11, 0.009 * dining)
      note(f * 1.5, t + 0.006, 0.07, 0.004 * dining)
      nextClink = t + 3.2 + Math.random() * 4.5
    }
    const carillon = local.carillon ?? 0
    if (carillon > 0.25 && t > nextBell && !local.platform) {
      ;[659.25, 830.61, 739.99, 493.88].forEach((f, i) => {
        note(f, t + i * 0.46, 1.35, 0.036 * carillon)
        note(f * 2, t + i * 0.46, 0.62, 0.008 * carillon)
      })
      nextBell = t + 18 + Math.random() * 6
    }
    const festive = local.festive ?? 0
    if (festive > 0.2 && t > nextSparkle && !local.platform) {
      const base = winterNotes[Math.floor(Math.random() * winterNotes.length)]
      note(base, t, 1.05, 0.018 * festive)
      note(base * 1.25, t + 0.22, 0.85, 0.011 * festive)
      nextSparkle = t + 2.8 + Math.random() * 2.6
    }
    reverb.gain.setTargetAtTime(local.indoor ? 0.18 : 0.035, t, 0.4)
    rumble.setTargetAtTime(0.1 + metro * 0.21 + 0.92 * passing, t, 0.3)
    air.setTargetAtTime(0.028 + metro * 0.04 + 0.15 * passing, t, 0.24)
    brakes.setTargetAtTime(local.speed > 0.01 && local.speed < 2.6 ? 0.15 : 0, t, 0.19)
    const opening = ride?.open ?? local.doors
    slide.setTargetAtTime(opening > 0 && opening < 1 ? 0.14 : 0, t, 0.08)
    if (local.gate && !last?.gate) note(1160, t, 0.14, 0.09)
    if (local.platform && last?.platform === local.platform && local.doors < last.doors && last.doors === 1) {
      note(880, t, 0.22, 0.08)
      note(660, t + 0.23, 0.22, 0.08)
    }
    last = local
    belt.setTargetAtTime(nearLift ? 0.25 : 0.012, t, 0.19)
    concourse.setTargetAtTime(local.indoor ? 0.153 : 0.033, t, 0.4)
    if (footstep) step(t, local.floor, footstep)
    if (t > next && (metro > 0.4 || local.platform)) {
      ;(audio.chimeNotes ?? defaultChime).forEach((f, i) => {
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
          const msg = new SpeechSynthesisUtterance(
            local.platform
              ? audio.platformAnnouncement(local.platform, local.line ?? '')
              : audio.announcement,
          )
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
export function soundscape(ramps: Ramp[], config: StationAudioConfig) {
  let audio: ReturnType<typeof build> | undefined,
    on = false,
    paused = false
  async function power(current: ReturnType<typeof build>, enabled: boolean) {
    try {
      if (enabled) await current.ctx.resume()
      else await current.ctx.suspend()
    } catch (error) {
      // Leaving the station closes the context and rejects pending resumes.
      // Do not mask an error belonging to a still-active visit.
      if (audio === current && current.ctx.state !== 'closed') console.error(error)
    }
  }
  return {
    get enabled() {
      return on
    },
    dispose() {
      audio?.silence()
      if (audio && audio.ctx.state !== 'closed') void audio.ctx.close()
      audio = undefined
      on = false
    },
    pause(value: boolean) {
      if (paused === value) return
      paused = value
      if (!audio || !on) return
      if (paused) audio.silence()
      void power(audio, !paused)
    },
    toggle() {
      audio ??= build(ramps, config)
      on = !on
      if (!on) audio.silence()
      void power(audio, on && !paused)
      return on
    },
    tick(p: Pos, footstep: Footstep | undefined, local: Ambience, ride?: LiftRide) {
      if (on && !paused) audio?.tick(p, footstep, local, ride)
    },
  }
}
