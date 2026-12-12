import { describe, expect, it } from "vitest"

import { yearEndDue } from "@/helpers/year-end"

import {
  REFRESH,
  SNAPSHOT_CATCH_UP,
  SNAPSHOT_SCHEDULE
} from "@/features/scout/constants/scoring.constants"
import { isFreezeWindow } from "@/features/scout/helpers/season-freeze"
import { catchUpStart, nextSnapshotSlot } from "@/features/scout/helpers/snapshot-decision"

/** The real schedule from December's snapshot through the turn of the year, with nobody at the keyboard. */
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

const DECEMBER_SNAPSHOT = "2026-12-01T12:00:00Z"

describe("the turn of the year", () => {
  it("refreshes nothing for the snapshot during December", () => {
    expect(window("2026-12-31T23:59:00Z", DECEMBER_SNAPSHOT)).toBeNull()
    // A card refreshed on 1 December is not due again before the new year.
    expect(isStale(DECEMBER_SNAPSHOT, "2026-12-31T23:59:00Z")).toBe(false)
  })

  it("refreshes every card from midnight UTC on 1 January", () => {
    expect(window("2027-01-01T00:00:00Z", DECEMBER_SNAPSHOT)).toEqual(at("2027-01-01T00:00:00Z"))
  })

  it("keeps the year's cards and freezes seasons on 1 January, after the refresh", () => {
    // The year ended at 21:00 UTC on 31 December; on 1 January both wait for cards still due.
    expect(yearEndDue(at("2027-01-01T00:05:00Z"))).toBe(2026)
    expect(window("2027-01-01T00:05:00Z", DECEMBER_SNAPSHOT)).not.toBeNull()
    expect(isFreezeWindow(2026, at("2027-01-01T00:05:00Z"))).toBe(true)
    // The wait ends at 20:00 UTC on 1 January, before the year-end window closes at 21:00.
    expect(window("2027-01-01T20:00:00Z", DECEMBER_SNAPSHOT)).toBeNull()
    expect(yearEndDue(at("2027-01-01T20:30:00Z"))).toBe(2026)
  })

  it("then refreshes on the 1st of every month", () => {
    expect(nextSnapshotSlot(at("2027-01-01T11:00:00Z"), SNAPSHOT_SCHEDULE)).toEqual(
      at("2027-02-01T00:00:00Z")
    )
    expect(window("2027-01-31T23:59:00Z", "2027-01-01T11:00:00Z")).toBeNull()
    expect(window("2027-02-01T00:00:00Z", "2027-01-01T11:00:00Z")).toEqual(
      at("2027-02-01T00:00:00Z")
    )
  })
})
