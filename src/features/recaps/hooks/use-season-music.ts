import { useEffect, useRef, useState } from "react"

import type { SeasonStoryKind } from "@/helpers/season/season-story"

import {
  SEASON_MUSIC,
  SEASON_MUSIC_ENERGY
} from "@/features/recaps/constants/season-music.constants"
import type { SeasonMusicEnergy } from "@/features/recaps/constants/season-music.constants"
import {
  readMusicPreference,
  rememberMusicPreference
} from "@/features/recaps/helpers/season-music-preference"

type UseSeasonMusicOptions = {
  /** The screen on show; the music lifts on some screens and marks every change. */
  kind: SeasonStoryKind | undefined
  /** False while the story is paused, held, hidden or saving a screen. */
  playing: boolean
  /** Starts off without touching the saved choice, as when the story opened without a tap. */
  startMuted?: boolean
}

/**
 * The story's background music, made in the browser with Web Audio: no file to download and no licence
 * to clear. It plays from the first screen unless the person turned it off, which is remembered.
 */
export function useSeasonMusic({ kind, playing, startMuted = false }: UseSeasonMusicOptions) {
  const [enabled, setEnabled] = useState(() => !startMuted && readMusicPreference())
  const engine = useRef<SeasonMusic | null>(null)
  const available = typeof AudioContext !== "undefined"
  const energy = kind ? SEASON_MUSIC_ENERGY[kind] : 0

  const toggle = () => {
    const next = !enabled
    // Made inside the tap: browsers only let sound start from a gesture.
    if (next) engine.current ??= createSeasonMusic()
    setEnabled(next)
    rememberMusicPreference(next)
  }

  useEffect(() => {
    if (!enabled) {
      engine.current?.pause()
      return
    }
    // Opening the story was the gesture; where the browser still holds the sound back, the next tap frees it.
    engine.current ??= createSeasonMusic()
    engine.current?.setEnergy(energy)
    if (playing) engine.current?.play()
    else engine.current?.pause()
  }, [enabled, playing, energy])

  useEffect(() => {
    engine.current?.transition()
  }, [kind])

  useEffect(() => {
    const holder = engine
    return () => {
      holder.current?.close()
      holder.current = null
    }
  }, [])

  return { available, enabled, toggle }
}

type SeasonMusic = {
  play: () => void
  pause: () => void
  setEnergy: (level: SeasonMusicEnergy) => void
  /** A short swell between two screens; silent while the music is paused. */
  transition: () => void
  close: () => void
}

/** How far ahead notes are queued, so a busy main thread doesn't make the beat stumble. */
const LOOKAHEAD_S = 0.12
const TICK_MS = 25
const FADE_IN_S = 0.6
const FADE_OUT_S = 0.3

function createSeasonMusic(): SeasonMusic | null {
  if (typeof AudioContext === "undefined") return null
  const context = new AudioContext()
  const output = context.createGain()
  output.gain.value = 0
  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -14
  compressor.ratio.value = 3
  output.connect(compressor).connect(context.destination)
  const reverb = context.createConvolver()
  reverb.buffer = impulse(context)
  const send = context.createGain()
  send.gain.value = 0.35
  send.connect(reverb).connect(output)
  const voices = createVoices(context, output, send)

  const sixteenth = 60 / SEASON_MUSIC.bpm / 4
  let energy: SeasonMusicEnergy = 0
  let step = 0
  let nextTime = 0
  let timer: ReturnType<typeof setInterval> | undefined

  // Safari keeps a context made outside a tap suspended; the first tap or key in the page starts it.
  const unlock = () => {
    void context.resume()
    removeUnlock()
  }
  const removeUnlock = () => {
    document.removeEventListener("pointerdown", unlock, true)
    document.removeEventListener("keydown", unlock, true)
  }
  if (context.state !== "running") {
    document.addEventListener("pointerdown", unlock, true)
    document.addEventListener("keydown", unlock, true)
  }

  const tick = () => {
    while (nextTime < context.currentTime + LOOKAHEAD_S) {
      playStep(voices, step, nextTime, energy, sixteenth)
      nextTime += sixteenth
      step += 1
    }
  }
  const fadeTo = (value: number, seconds: number) => {
    const now = context.currentTime
    output.gain.cancelScheduledValues(now)
    output.gain.setValueAtTime(output.gain.value, now)
    output.gain.linearRampToValueAtTime(value, now + seconds)
  }
  const pause = () => {
    if (timer === undefined) return
    clearInterval(timer)
    timer = undefined
    fadeTo(0, FADE_OUT_S)
  }

  return {
    play: () => {
      if (timer !== undefined) return
      void context.resume()
      nextTime = context.currentTime + 0.05
      fadeTo(SEASON_MUSIC.volume, FADE_IN_S)
      timer = setInterval(tick, TICK_MS)
    },
    pause,
    setEnergy: (level) => {
      energy = level
    },
    transition: () => {
      if (timer !== undefined) voices.whoosh(context.currentTime + 0.01, energy ? 0.14 : 0.08)
    },
    close: () => {
      removeUnlock()
      pause()
      setTimeout(() => void context.close(), FADE_OUT_S * 1000 + 50)
    }
  }
}

/** One sixteenth of the loop: arpeggio and pumping pad always, bass and snare from 1, the lead at 2. */
function playStep(
  voices: Voices,
  step: number,
  time: number,
  energy: SeasonMusicEnergy,
  sixteenth: number
) {
  const beat = step % 16
  const bar = Math.floor(step / 16) % SEASON_MUSIC.chords.length
  const chord = SEASON_MUSIC.chords[bar]
  const root = SEASON_MUSIC.roots[bar]
  if (!chord || root === undefined) return

  if (beat === 0) voices.pad(time, chord, sixteenth * 16, energy ? 1400 : 900, sixteenth * 4)
  const tone = chord[SEASON_MUSIC.arpeggio[beat] ?? 0]
  voices.pluck(time, tone + 12 + (beat >= 8 && energy ? 12 : 0), {
    level: 0.05,
    cutoff: energy ? 3200 : 2000,
    decay: 0.18
  })
  if (beat % 4 === 0) voices.kick(time)
  if (beat % 4 === 2) voices.hat(time)
  if (energy >= 1 && beat % 2 === 0) voices.bass(time, root + (beat % 4 ? 12 : 0), sixteenth * 1.6)
  if (energy >= 1 && (beat === 4 || beat === 12)) voices.snare(time)
  const lead: Partial<Record<number, number>> = SEASON_MUSIC.lead
  const leadNote = lead[beat]
  if (energy >= 2 && leadNote !== undefined) {
    voices.pluck(time, leadNote + (bar === 2 ? 3 : 0), {
      level: 0.06,
      cutoff: 4000,
      decay: 0.5,
      type: "square",
      wet: 0.6
    })
  }
}

type Voices = ReturnType<typeof createVoices>

const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** The loop's instruments, each a few oscillators or a noise burst that stops by itself. */
function createVoices(context: AudioContext, output: AudioNode, send: AudioNode) {
  const noise = noiseBuffer(context)

  const connect = (node: AudioNode, wet = 0) => {
    node.connect(output)
    if (!wet) return
    const amount = context.createGain()
    amount.gain.value = wet
    node.connect(amount).connect(send)
  }
  const envelope = (gain: GainNode, time: number, peak: number, decay: number) => {
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + decay)
  }
  const burst = (
    time: number,
    type: BiquadFilterType,
    cutoff: number,
    level: number,
    decay: number,
    wet = 0
  ) => {
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = noise
    filter.type = type
    filter.frequency.value = cutoff
    envelope(gain, time, level, decay)
    source.connect(filter).connect(gain)
    connect(gain, wet)
    source.start(time, Math.random() * 0.5)
    source.stop(time + decay + 0.05)
  }

  return {
    kick: (time: number) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.setValueAtTime(140, time)
      oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.12)
      envelope(gain, time, 0.8, 0.35)
      oscillator.connect(gain)
      connect(gain)
      oscillator.start(time)
      oscillator.stop(time + 0.4)
    },
    hat: (time: number) => burst(time, "highpass", 7500, 0.06, 0.05),
    snare: (time: number) => burst(time, "bandpass", 1900, 0.22, 0.2, 0.4),
    pad: (
      time: number,
      notes: readonly number[],
      length: number,
      cutoff: number,
      pulse: number
    ) => {
      const filter = context.createBiquadFilter()
      const duck = context.createGain()
      const gain = context.createGain()
      filter.type = "lowpass"
      filter.frequency.value = cutoff
      // Dips on every beat and swells back, the pumping that gives synthwave its breath.
      for (let offset = 0; offset < length; offset += pulse) {
        duck.gain.setValueAtTime(0.25, time + offset)
        duck.gain.linearRampToValueAtTime(1, time + offset + pulse * 0.7)
      }
      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.linearRampToValueAtTime(0.035, time + 0.5)
      gain.gain.setValueAtTime(0.035, time + length - 0.1)
      gain.gain.linearRampToValueAtTime(0.0001, time + length + 0.6)
      filter.connect(duck).connect(gain)
      connect(gain, 0.6)
      for (const note of notes) {
        for (const detune of [-8, 8]) {
          const oscillator = context.createOscillator()
          oscillator.type = "sawtooth"
          oscillator.frequency.value = frequency(note)
          oscillator.detune.value = detune
          oscillator.connect(filter)
          oscillator.start(time)
          oscillator.stop(time + length + 0.7)
        }
      }
    },
    pluck: (
      time: number,
      note: number,
      {
        level,
        cutoff,
        decay,
        type = "sawtooth",
        wet = 0.35
      }: { level: number; cutoff: number; decay: number; type?: OscillatorType; wet?: number }
    ) => {
      const oscillator = context.createOscillator()
      const filter = context.createBiquadFilter()
      const gain = context.createGain()
      oscillator.type = type
      oscillator.frequency.value = frequency(note)
      filter.type = "lowpass"
      filter.Q.value = 4
      filter.frequency.setValueAtTime(cutoff, time)
      filter.frequency.exponentialRampToValueAtTime(250, time + decay)
      envelope(gain, time, level, decay + 0.1)
      oscillator.connect(filter).connect(gain)
      connect(gain, wet)
      oscillator.start(time)
      oscillator.stop(time + decay + 0.2)
    },
    bass: (time: number, note: number, length: number) => {
      const oscillator = context.createOscillator()
      const filter = context.createBiquadFilter()
      const gain = context.createGain()
      oscillator.type = "triangle"
      oscillator.frequency.value = frequency(note)
      filter.type = "lowpass"
      filter.frequency.value = 420
      envelope(gain, time, 0.18, length + 0.08)
      oscillator.connect(filter).connect(gain)
      connect(gain)
      oscillator.start(time)
      oscillator.stop(time + length + 0.1)
    },
    whoosh: (time: number, level: number) => {
      const source = context.createBufferSource()
      const filter = context.createBiquadFilter()
      const gain = context.createGain()
      source.buffer = noise
      source.loop = true
      filter.type = "bandpass"
      filter.Q.value = 2
      filter.frequency.setValueAtTime(400, time)
      filter.frequency.exponentialRampToValueAtTime(5000, time + 0.5)
      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.exponentialRampToValueAtTime(level, time + 0.4)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.7)
      source.connect(filter).connect(gain)
      connect(gain, 0.5)
      source.start(time)
      source.stop(time + 0.8)
    }
  }
}

/** One second of white noise, shared by the drums and the transition swell. */
function noiseBuffer(context: AudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1
  return buffer
}

/** A generated room for the reverb, so it needs no recorded impulse file. */
function impulse(context: AudioContext) {
  const length = Math.floor(context.sampleRate * 2.4)
  const buffer = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let index = 0; index < length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 3
    }
  }
  return buffer
}
