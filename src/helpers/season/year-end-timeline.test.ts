import { describe, expect, it } from "vitest"

import { REFRESH, SNAPSHOT_CATCH_UP, SNAPSHOT_SCHEDULE } from "@/constants/scoring.constants"

import { isFreezeWindow } from "@/helpers/season/season-freeze"
import { catchUpStart, nextSnapshotSlot } from "@/helpers/season/snapshot-decision"
import { yearEndDue } from "@/helpers/year-end"

/** The real schedule from the last weekly snapshot to the first monthly one, with nobody at the keyboard. */
const at = (iso: string) => new Date(iso)
const DAY_MS = 24 * 60 * 60_000
const window = (now: string, takenAt: string) =>
  catchUpStart(
    at(now),
    { takenAt: at(takenAt), scoreVersion: 1 },
    SNAPSHOT_SCHEDULE,
    SNAPSHOT_CATCH_UP
  )
const isStale = (fetchedAt: string, now: string) =>
  at(fetchedAt).getTime() < at(now).getTime() - REFRESH.maxAgeDays * DAY_MS

describe("the turn of the year", () => {
  // Weekly snapshots ran on Mondays until the switch; the 28th is the latest one could be.
  for (const lastWeekly of ["2026-12-07T12:00:00Z", "2026-12-28T12:00:00Z"]) {
    it(`refreshes nothing in December after the snapshot of ${lastWeekly.slice(0, 10)}`, () => {
      expect(window("2026-12-30T23:59:00Z", lastWeekly)).toBeNull()
      // A card refreshed by the last weekly run is not due again before the year's last day.
      expect(isStale("2026-12-02T00:00:00Z", "2026-12-30T23:59:00Z")).toBe(false)
    })

    it(`refreshes every card on 31 December after the snapshot of ${lastWeekly.slice(0, 10)}`, () => {
      expect(window("2026-12-31T00:00:00Z", lastWeekly)).toEqual(at("2026-12-31T00:00:00Z"))
    })
  }

  it("keeps the year's cards and freezes seasons while the refresh's window can still hold them", () => {
    // The year ends at 21:00 UTC; until the window closes both wait for cards still due.
    expect(yearEndDue(at("2026-12-31T21:05:00Z"))).toBe(2026)
    expect(window("2026-12-31T21:05:00Z", "2026-12-07T12:00:00Z")).not.toBeNull()
    expect(isFreezeWindow(2026, at("2027-01-01T00:05:00Z"))).toBe(true)
    // The wait ends at 18:00 UTC on 1 January, before the year-end window closes at 21:00.
    expect(window("2027-01-01T18:00:00Z", "2026-12-07T12:00:00Z")).toBeNull()
    expect(yearEndDue(at("2027-01-01T18:30:00Z"))).toBe(2026)
  })

  it("then refreshes on the last day of every month", () => {
    expect(nextSnapshotSlot(at("2027-01-01T12:00:00Z"), SNAPSHOT_SCHEDULE)).toEqual(
      at("2027-02-01T12:00:00Z")
    )
    expect(window("2027-01-30T23:59:00Z", "2027-01-01T12:00:00Z")).toBeNull()
    expect(window("2027-01-31T00:00:00Z", "2027-01-01T12:00:00Z")).toEqual(
      at("2027-01-31T00:00:00Z")
    )
  })
})
