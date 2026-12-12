import { describe, expect, it } from "vitest"

import type { WorkStyle } from "@/types/player.types"

import { personalNotes } from "@/features/profile/helpers/personal-notes"

const style = (overrides: Partial<WorkStyle>): WorkStyle => ({
  commits: 100,
  own: 50,
  repos: 4,
  top: "ada/app",
  topCommits: 40,
  private: 0,
  capped: false,
  ...overrides
})

/** 39 weeks at `before`, 13 at `after`, and an unfinished week that is ignored. */
const weeks = (before: number, after: number) => [
  ...Array.from({ length: 38 }, () => before),
  ...Array.from({ length: 13 }, () => after),
  999
]

describe("personalNotes", () => {
  it("says when most of the year was private, as GitHub reports it", () => {
    const notes = personalNotes(
      "ada",
      Array.from({ length: 52 }, () => 2),
      style({ commits: 0, private: 104 })
    )
    expect(notes[0]).toEqual({ kind: "private", pct: 100 })
  })

  it("reports a change of pace over the last three months, not ordinary ups and downs", () => {
    expect(personalNotes("ada", weeks(20, 40), undefined)).toEqual([
      { kind: "tempo", direction: "up", from: 20, to: 40, times: null }
    ])
    expect(personalNotes("ada", weeks(86, 711), undefined)[0]).toMatchObject({ times: 8 })
    expect(personalNotes("ada", weeks(60, 30), undefined)[0]).toMatchObject({ direction: "down" })
    // Too small a change, in share or in contributions a week.
    expect(personalNotes("ada", weeks(40, 55), undefined)).toEqual([])
    expect(personalNotes("ada", weeks(5, 13), undefined)).toEqual([])
  })

  it("names the repo most commits went to, without the owner when it's the player's", () => {
    const notes = personalNotes("Ada", weeks(5, 5), style({ topCommits: 70, own: 90 }))
    expect(notes).toEqual([
      { kind: "focus", repo: "app", pct: 70 },
      { kind: "own", pct: 90 }
    ])
  })

  it("says commits are spread, or went mostly to other people's repos", () => {
    const notes = personalNotes(
      "ada",
      weeks(5, 5),
      style({ repos: 50, capped: true, top: "org/x", topCommits: 20, own: 10 })
    )
    expect(notes).toEqual([
      { kind: "spread", repos: 50, atLeast: true },
      { kind: "team", pct: 90 }
    ])
    // A dozen repos says little about working on many projects.
    expect(personalNotes("ada", weeks(5, 5), style({ repos: 12, topCommits: 20 }))).toEqual([])
  })

  it("leaves shares out when there are too few public commits", () => {
    expect(
      personalNotes("ada", weeks(5, 5), style({ commits: 10, own: 10, topCommits: 10 }))
    ).toEqual([])
  })
})
