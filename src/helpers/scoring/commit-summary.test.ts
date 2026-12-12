import { describe, expect, it } from "vitest"

import { summarizeCommits } from "@/helpers/scoring/commit-summary"

const commit = (date: string, message = "fix: typo") => ({ date, message })

describe("summarizeCommits", () => {
  it("counts night, early, weekend and conventional commits in local time", () => {
    const summary = summarizeCommits(
      [
        commit("2026-11-02T23:30:00Z"), // 02:30 Monday at +03:00
        commit("2026-11-03T03:00:00Z", "update stuff"), // 06:00 Tuesday
        commit("2026-11-07T10:00:00Z") // 13:00 Saturday
      ],
      { offsetMinutes: 180 }
    )

    expect(summary).toEqual({
      sampled: 3,
      night: 1,
      early: 1,
      weekend: 1,
      conventional: 2,
      timed: true
    })
  })

  it("keeps no time counts without a clock", () => {
    const summary = summarizeCommits([commit("2026-11-02T01:00:00Z")], null)

    expect(summary).toMatchObject({ sampled: 1, night: 0, early: 0, weekend: 0, timed: false })
  })

  it("holds only numbers, nothing from the commits themselves", () => {
    const summary = summarizeCommits([commit("2026-11-02T01:00:00Z", "feat: secret plan")], {
      offsetMinutes: 0
    })

    expect(JSON.stringify(summary)).not.toMatch(/secret|2026/)
  })
})
