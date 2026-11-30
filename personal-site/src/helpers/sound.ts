import { TOTAL_WARP_MS } from '../constants'

/**
 * Soundtrack for the intro, synthesised on the fly (no audio files).
 *
 * Berlin dub techno, heard from outside the club: a round four-on-the-floor
 * kick and one static minor-seventh chord stab drowning in tape-style echo,
 * all behind a low-pass "door" that opens as the warp builds. At the landing
 * the drums stop dead and a single stab is left echoing over the page.
 *
 * Browsers only allow audio after a user gesture, so this is started from
 * the replay click — the first, automatic run of the intro is silent.
 */
export interface WarpSound {
  /** The name lands: cut the drums, leave one chord echoing. */
  land: () => void
  /** Fade everything out quickly (e.g. a new replay starts over this one). */
  stop: () => void
}

const BEATS = 6 // ≈138 BPM across the warp; the landing is the next downbeat
const CHORD = [53, 56, 60, 63] // Fm7 — one chord, never resolves
const SUB = 29 // F1
// Sixteenth-note steps the stab falls on (syncopated, never on the kick) and how hard
const STABS: Array<[step: number, level: number]> = [
  [3, 0.6], [10, 0.8], [14, 0.55], [19, 1], [22, 0.7],
]

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

let ctx: AudioContext | null = null

function noiseBuffer(ac: AudioContext, seconds: number) {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** Gain node with a click-free envelope: fast attack, exponential decay. */
function pluck(ac: AudioContext, at: number, level: number, decay: number, attack = 0.004) {
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(level, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  return gain
}

/** Deep, round kick: mostly sub, no click. */
function kick(ac: AudioContext, out: AudioNode, at: number, level: number) {
  const osc = ac.createOscillator()
  osc.frequency.setValueAtTime(115, at)
  osc.frequency.exponentialRampToValueAtTime(44, at + 0.12)
  const gain = pluck(ac, at, level, 0.38, 0.005)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + 0.45)
}

function hat(ac: AudioContext, out: AudioNode, noise: AudioBuffer, at: number, level: number, decay: number) {
  const src = ac.createBufferSource()
  src.buffer = noise
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 8500
  filter.Q.value = 1.5
  const gain = pluck(ac, at, level, decay, 0.002)
  src.connect(filter).connect(gain).connect(out)
  src.start(at, Math.random())
  src.stop(at + decay + 0.05)
}

/**
 * The dub chord: detuned saws through a resonant low-pass that snaps shut.
 * `open` is the filter's starting cutoff, `ring` how long the note lasts.
 */
function stab(ac: AudioContext, outs: AudioNode[], at: number, level: number, open: number, ring: number) {
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = 4
  filter.frequency.setValueAtTime(open, at)
  filter.frequency.exponentialRampToValueAtTime(260, at + ring)
  const env = pluck(ac, at, level, ring, 0.006)
  filter.connect(env)
  for (const out of outs) env.connect(out)
  for (const midi of CHORD) {
    for (const cents of [-6, 6]) {
      const osc = ac.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = hz(midi)
      osc.detune.value = cents
      osc.connect(filter)
      osc.start(at)
      osc.stop(at + ring + 0.05)
    }
  }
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
  const step = beat / 4
  const dropAt = t0 + dur

  const master = ac.createGain()
  master.gain.value = 0.5
  const limiter = ac.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 6
  master.connect(limiter).connect(ac.destination)

  // Tape-style echo: three sixteenths, each repeat duller and thinner
  const echo = ac.createDelay(1)
  echo.delayTime.value = step * 3
  const echoLow = ac.createBiquadFilter()
  echoLow.type = 'lowpass'
  echoLow.frequency.value = 1700
  const echoHigh = ac.createBiquadFilter()
  echoHigh.type = 'highpass'
  echoHigh.frequency.value = 280
  const echoFeedback = ac.createGain()
  echoFeedback.gain.value = 0.58
  const echoSend = ac.createGain()
  echoSend.gain.value = 0.55
  echoSend.connect(echo).connect(echoLow).connect(echoHigh).connect(echoFeedback).connect(echo)
  echoHigh.connect(master)

  // The door: everything in the build is heard through a low-pass that
  // opens from "through the wall" to "in the room"
  const door = ac.createBiquadFilter()
  door.type = 'lowpass'
  door.Q.value = 0.7
  door.frequency.setValueAtTime(170, t0)
  door.frequency.exponentialRampToValueAtTime(9000, dropAt)
  const build = ac.createGain()
  build.gain.setValueAtTime(0.55, t0)
  build.gain.linearRampToValueAtTime(1, t0 + beat * 3)
  build.connect(door).connect(master)

  const noise = noiseBuffer(ac, 2)

  // Room hiss, barely there
  const hiss = ac.createBufferSource()
  hiss.buffer = noise
  hiss.loop = true
  const hissTone = ac.createBiquadFilter()
  hissTone.type = 'bandpass'
  hissTone.frequency.value = 3200
  hissTone.Q.value = 0.4
  const hissGain = ac.createGain()
  hissGain.gain.value = 0.018
  hiss.connect(hissTone).connect(hissGain).connect(build)
  hiss.start(t0)
  hiss.stop(dropAt + 0.5)

  for (let b = 0; b < BEATS; b++) {
    const at = t0 + b * beat
    kick(ac, build, at, 1)

    // Offbeat: a low sub pulse answering the kick, and a soft hat once the door is ajar
    const off = at + beat / 2
    const sub = ac.createOscillator()
    sub.frequency.value = hz(SUB)
    const subEnv = pluck(ac, off, 0.4, 0.17, 0.01)
    sub.connect(subEnv).connect(build)
    sub.start(off)
    sub.stop(off + 0.25)
    if (b >= 2) hat(ac, build, noise, off, 0.1, 0.05)
  }

  // Only the chord feeds the echo (the drums stay dry and tight)
  for (const [s, level] of STABS) {
    stab(ac, [build, echoSend], t0 + s * step, 0.085 * level, 1500, 0.24)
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

      build.gain.cancelScheduledValues(at)
      build.gain.setTargetAtTime(0, at, 0.006)

      // One last kick, then a single open stab left to dissolve in the echo
      kick(ac, master, at, 1)
      stab(ac, [master, echoSend], at, 0.11, 2600, 0.9)
      echoFeedback.gain.setValueAtTime(0.66, at)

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
