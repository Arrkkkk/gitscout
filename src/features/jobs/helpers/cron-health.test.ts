import { describe, expect, it } from "vitest"

import { cronHealthProblems } from "@/features/jobs/helpers/cron-health"

const schedule = { dayOfMonth: 1, hourUtc: 12, minGapDays: 3 }
const at = (iso: string) => new Date(iso)
const base = {
  lastSnapshotAt: at("2026-12-01T12:05:00Z"),
  lastRefreshAt: at("2026-12-10T11:58:00Z"),
  schedule,
  snapshotGraceHours: 12,
  refreshMaxQuietHours: 6
}

describe("cronHealthProblems", () => {
  it("reports nothing while both jobs run on time", () => {
    expect(cronHealthProblems({ ...base, now: at("2026-12-10T12:00:00Z") })).toEqual([])
  })

  it("lets the snapshot wait for the refresh past the slot", () => {
    expect(
      cronHealthProblems({
        ...base,
        lastRefreshAt: at("2027-01-01T20:00:00Z"),
        now: at("2027-01-01T23:00:00Z")
      })
    ).toEqual([])
  })

  it("flags a snapshot that missed its month", () => {
    expect(
      cronHealthProblems({
        ...base,
        lastRefreshAt: at("2027-01-02T05:00:00Z"),
        now: at("2027-01-02T06:00:00Z")
      })
    ).toEqual(["snapshot-overdue"])
  })

  it("flags an empty history", () => {
    expect(
      cronHealthProblems({ ...base, lastSnapshotAt: null, now: at("2026-12-10T12:00:00Z") })
    ).toEqual(["snapshot-missing"])
  })

  it("flags a refresh that went quiet", () => {
    expect(cronHealthProblems({ ...base, now: at("2026-12-10T18:00:00Z") })).toEqual([
      "refresh-stopped"
    ])
  })

  it("flags a refresh that never ran", () => {
    expect(
      cronHealthProblems({ ...base, lastRefreshAt: null, now: at("2026-12-10T12:00:00Z") })
    ).toEqual(["refresh-stopped"])
  })
})
