import type { SeasonStoryKind } from "@/helpers/season/season-story"

/** 0 is the calm base, 1 adds bass and snare, 2 adds the lead line on top. */
export type SeasonMusicEnergy = 0 | 1 | 2

/** The music lifts on the two big numbers and peaks on the finale. */
export const SEASON_MUSIC_ENERGY: Record<SeasonStoryKind, SeasonMusicEnergy> = {
  open: 0,
  volume: 1,
  month: 0,
  weekday: 0,
  rhythm: 0,
  career: 0,
  languages: 0,
  repos: 0,
  place: 1,
  rival: 0,
  mentors: 0,
  start: 0,
  scout: 0,
  support: 0,
  finale: 2
}

/** Where the browser remembers that the person turned the story's music off. */
export const SEASON_MUSIC_STORAGE_KEY = "gs-season-music"

/** A four-bar loop, written in MIDI notes: Am, F, C, G. */
export const SEASON_MUSIC = {
  bpm: 104,
  volume: 0.6,
  chords: [
    [57, 60, 64],
    [53, 57, 60],
    [60, 64, 67],
    [55, 59, 62]
  ],
  roots: [45, 41, 48, 43],
  /** Which chord tone the arpeggio plays on each sixteenth. */
  arpeggio: [0, 1, 2, 1, 2, 0, 1, 2, 0, 1, 2, 1, 2, 1, 0, 1],
  /** The finale's lead line: sixteenth → note. */
  lead: { 0: 76, 3: 74, 6: 72, 10: 71, 12: 72 }
} as const satisfies {
  bpm: number
  volume: number
  chords: readonly (readonly [number, number, number])[]
  roots: readonly number[]
  arpeggio: readonly (0 | 1 | 2)[]
  lead: Partial<Record<number, number>>
}
