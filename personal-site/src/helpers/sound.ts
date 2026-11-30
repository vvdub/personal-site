import { TOTAL_WARP_MS } from '../constants'

/**
 * Soundtrack for the intro, synthesised on the fly (no audio files).
 *
 * The Cure, played in a Berlin club: a techno floor (round four-on-the-floor
 * kick, offbeat hat) under the things that make a Cure record — a driving
 * eighth-note picked bass, a chiming chorused guitar figure that never
 * changes while the bass moves beneath it (Am → F), a string-machine pad
 * and a lot of reverb. At the landing the rhythm section stops and one
 * strummed A-minor-add9 is left ringing.
 *
 * Browsers only allow audio after a user gesture, so this is started from
 * the replay click — the first, automatic run of the intro is silent.
 */
export interface WarpSound {
  /** The name lands: rhythm section out, one chord left ringing. */
  land: () => void
  /** Fade everything out quickly (e.g. a new replay starts over this one). */
  stop: () => void
}

const BEATS = 6 // ≈138 BPM: a 2-beat pickup plus one bar; the landing is the next downbeat

// Eighth notes (MIDI), twelve to the build
const GUITAR = [69, 76, 72, 76, 71, 76, 72, 76, 69, 76, 72, 76] // A E C E / B E C E — the add9 is the ache
const BASS = [45, 45, 45, 45, 45, 45, 45, 48, 41, 41, 41, 43] // A … up to C, down to F, G leading back
const PAD = [57, 60, 64] // A minor; over the F bass it reads as Fmaj7
const STRUM = [45, 52, 57, 59, 60, 64] // Am(add9), low string to high

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

let ctx: AudioContext | null = null

function noiseBuffer(ac: AudioContext, seconds: number) {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** Reverb impulse: stereo noise with a smooth decay — a big, soft 80s room. */
function roomImpulse(ac: AudioContext, seconds: number) {
  const length = Math.floor(ac.sampleRate * seconds)
  const buffer = ac.createBuffer(2, length, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3
  }
  return buffer
}

/**
 * A plucked string (Karplus–Strong): a burst of noise circulating in a
 * delay line one period long, averaged on every pass so it mellows as it
 * rings. Returns the buffer and the playback rate that corrects the
 * whole-sample period back to the exact pitch.
 */
function pluckedString(ac: AudioContext, midi: number, seconds: number) {
  const rate = ac.sampleRate
  const freq = hz(midi)
  const period = Math.round(rate / freq)
  const buffer = ac.createBuffer(1, Math.floor(rate * seconds), rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1
  // soften the pick: one smoothing pass over the initial burst
  for (let i = period - 1; i > 0; i--) data[i] = (data[i] + data[i - 1]) / 2
  for (let i = period; i < data.length; i++) {
    data[i] = 0.997 * 0.5 * (data[i - period] + data[i - period + 1])
  }
  return { buffer, playbackRate: freq / (rate / period) }
}

/** Gain node with a click-free envelope: fast attack, exponential decay. */
function pluck(ac: AudioContext, at: number, level: number, decay: number, attack = 0.004) {
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(level, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  return gain
}

function kick(ac: AudioContext, out: AudioNode, at: number, level: number) {
  const osc = ac.createOscillator()
  osc.frequency.setValueAtTime(120, at)
  osc.frequency.exponentialRampToValueAtTime(46, at + 0.11)
  const gain = pluck(ac, at, level, 0.3, 0.004)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + 0.36)
}

function noiseHit(
  ac: AudioContext, outs: AudioNode[], noise: AudioBuffer, at: number,
  freq: number, q: number, level: number, decay: number,
) {
  const src = ac.createBufferSource()
  src.buffer = noise
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = freq
  filter.Q.value = q
  const gain = pluck(ac, at, level, decay, 0.002)
  src.connect(filter).connect(gain)
  for (const out of outs) gain.connect(out)
  src.start(at, Math.random())
  src.stop(at + decay + 0.05)
}

export function startWarpSound(): WarpSound | null {
  let ac: AudioContext
  try {
    ctx ??= new AudioContext()
    ac = ctx
    void ac.resume()
  } catch {
    return null
  }

  const t0 = ac.currentTime + 0.03
  const dur = TOTAL_WARP_MS / 1000
  const beat = dur / BEATS
  const eighth = beat / 2
  const dropAt = t0 + dur

  const master = ac.createGain()
  master.gain.value = 0.42
  const limiter = ac.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 6
  master.connect(limiter).connect(ac.destination)

  // Reverb
  const reverb = ac.createConvolver()
  reverb.buffer = roomImpulse(ac, 2.6)
  const reverbSend = ac.createGain()
  reverbSend.gain.value = 0.5
  reverbSend.connect(reverb).connect(master)

  // Chorus: two short delays wobbling at different rates, beside the dry signal
  const chorusIn = ac.createGain()
  const chorusOut = ac.createGain()
  chorusIn.connect(chorusOut)
  for (const [base, depth, speed] of [[0.017, 0.0035, 0.65], [0.026, 0.0045, 0.9]]) {
    const delay = ac.createDelay(0.1)
    delay.delayTime.value = base
    const lfo = ac.createOscillator()
    lfo.frequency.value = speed
    const lfoDepth = ac.createGain()
    lfoDepth.gain.value = depth
    lfo.connect(lfoDepth).connect(delay.delayTime)
    lfo.start(t0)
    lfo.stop(dropAt + 8)
    const wet = ac.createGain()
    wet.gain.value = 0.6
    chorusIn.connect(delay).connect(wet).connect(chorusOut)
  }
  chorusOut.connect(master)
  chorusOut.connect(reverbSend)

  // Dotted-eighth echo on the guitar
  const echo = ac.createDelay(1)
  echo.delayTime.value = beat * 0.75
  const echoTone = ac.createBiquadFilter()
  echoTone.type = 'lowpass'
  echoTone.frequency.value = 2600
  const echoFeedback = ac.createGain()
  echoFeedback.gain.value = 0.38
  const echoSend = ac.createGain()
  echoSend.gain.value = 0.28
  echoSend.connect(echo).connect(echoTone).connect(echoFeedback).connect(echo)
  echoTone.connect(chorusIn)

  // Rhythm section: eases in behind a low-pass that opens, and is cut at the landing
  const door = ac.createBiquadFilter()
  door.type = 'lowpass'
  door.Q.value = 0.7
  door.frequency.setValueAtTime(500, t0)
  door.frequency.exponentialRampToValueAtTime(11000, t0 + beat * 4)
  const rhythm = ac.createGain()
  rhythm.gain.setValueAtTime(0.6, t0)
  rhythm.gain.linearRampToValueAtTime(1, t0 + beat * 2)
  rhythm.connect(door).connect(master)

  const noise = noiseBuffer(ac, 2)

  for (let b = 0; b < BEATS; b++) {
    const at = t0 + b * beat
    kick(ac, rhythm, at, 0.9)
    if (b >= 2) noiseHit(ac, [rhythm], noise, at + eighth, 8500, 1.5, 0.09, 0.05) // offbeat hat
    // Backbeat on 2 and 4 of the bar, soft and roomy
    if (b === 3 || b === 5) noiseHit(ac, [rhythm, reverbSend], noise, at, 1700, 0.8, 0.16, 0.13)
  }

  // Picked bass: straight eighths, a little chorus
  BASS.forEach((midi, i) => {
    const at = t0 + i * eighth
    const filter = ac.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1100, at)
    filter.frequency.exponentialRampToValueAtTime(350, at + 0.16)
    const env = pluck(ac, at, 0.3, eighth * 0.95, 0.005)
    filter.connect(env).connect(rhythm)
    for (const cents of [-5, 5]) {
      const osc = ac.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = hz(midi)
      osc.detune.value = cents
      osc.connect(filter)
      osc.start(at)
      osc.stop(at + eighth)
    }
  })

  // Guitar: plucked strings into chorus, echo and the room; fades up through the pickup
  const guitar = ac.createGain()
  guitar.gain.setValueAtTime(0.1, t0)
  guitar.gain.linearRampToValueAtTime(0.3, t0 + beat * 2)
  guitar.connect(chorusIn)
  guitar.connect(echoSend)
  const strings = new Map<number, ReturnType<typeof pluckedString>>()
  const string = (midi: number, at: number, level: number, ring: number) => {
    let s = strings.get(midi)
    if (!s) strings.set(midi, (s = pluckedString(ac, midi, 3)))
    const src = ac.createBufferSource()
    src.buffer = s.buffer
    src.playbackRate.value = s.playbackRate
    const gain = ac.createGain()
    gain.gain.setValueAtTime(level, at)
    gain.gain.setTargetAtTime(0, at + ring, 0.08) // lift the finger
    src.connect(gain).connect(guitar)
    src.start(at)
    src.stop(at + ring + 0.6)
  }
  GUITAR.forEach((midi, i) => string(midi, t0 + i * eighth, i % 2 ? 0.8 : 1, eighth * 2.5))

  // String machine: slow swell, through the same chorus
  const pad = ac.createGain()
  pad.gain.setValueAtTime(0.0001, t0)
  pad.gain.linearRampToValueAtTime(0.045, dropAt)
  const padTone = ac.createBiquadFilter()
  padTone.type = 'lowpass'
  padTone.frequency.value = 2200
  padTone.connect(pad).connect(chorusIn)
  for (const midi of PAD) {
    for (const [octave, cents] of [[0, -8], [0, 8], [12, 0]]) {
      const osc = ac.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = hz(midi + octave)
      osc.detune.value = cents
      osc.connect(padTone)
      osc.start(t0)
      osc.stop(dropAt + 6)
    }
  }

  let landed = false
  let stopped = false

  return {
    land() {
      if (landed || stopped) return
      landed = true
      const now = ac.currentTime
      // An un-skipped intro lands within a frame or two of the downbeat:
      // snap to the grid. A skip drops right away.
      const at = Math.abs(now - dropAt) < 0.12 ? Math.max(now, dropAt) : now + 0.01

      rhythm.gain.cancelScheduledValues(at)
      rhythm.gain.setTargetAtTime(0, at, 0.006)

      // One strummed chord, left to ring; the pad holds, then lets go
      guitar.gain.cancelScheduledValues(at)
      guitar.gain.setValueAtTime(0.3, at)
      STRUM.forEach((midi, i) => string(midi, at + i * 0.022, 0.9, 2.6))
      pad.gain.cancelScheduledValues(at)
      pad.gain.setTargetAtTime(0.045, at, 0.05)
      pad.gain.setTargetAtTime(0, at + 0.8, 0.9)

      // Everything has rung out by now; release the graph
      window.setTimeout(() => limiter.disconnect(), 9000)
    },
    stop() {
      if (stopped) return
      stopped = true
      master.gain.setTargetAtTime(0, ac.currentTime, 0.05)
      window.setTimeout(() => limiter.disconnect(), 600)
    },
  }
}
