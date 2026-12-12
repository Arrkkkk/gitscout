import { describe, expect, it } from "vitest"

import {
  catchUpStart,
  latestSnapshotSlot,
  nextSnapshotSlot,
  snapshotDecision
} from "@/helpers/season/snapshot-decision"

const schedule = { dayOfMonth: 1, hourUtc: 12, minGapDays: 3 }
const at = (iso: string) => new Date(iso)
// The last weekly snapshot before the switch: Monday 28 December 2026, off the monthly schedule.
const last = { takenAt: at("2026-12-28T10:00:49Z"), scoreVersion: 6 }
const base = { scoreVersion: 6, unsettled: 0, schedule }

describe("latestSnapshotSlot", () => {
  it("returns this month's slot once its hour has passed", () => {
    expect(latestSnapshotSlot(at("2027-02-01T12:30:00Z"), schedule)).toEqual(
      at("2027-02-01T12:00:00Z")
    )
  })

  it("returns last month's slot before this month's hour", () => {
    expect(latestSnapshotSlot(at("2027-02-01T11:59:00Z"), schedule)).toEqual(
      at("2027-01-01T12:00:00Z")
    )
  })

  it("crosses the year", () => {
    expect(latestSnapshotSlot(at("2027-01-01T08:00:00Z"), schedule)).toEqual(
      at("2026-12-01T12:00:00Z")
    )
  })
})

describe("nextSnapshotSlot", () => {
  it("is the 1st after the last weekly snapshot, when it is far enough", () => {
    expect(nextSnapshotSlot(last.takenAt, schedule)).toEqual(at("2027-01-01T12:00:00Z"))
  })

  it("skips a 1st that comes too soon after an off-schedule snapshot", () => {
    expect(nextSnapshotSlot(at("2026-12-30T10:00:00Z"), schedule)).toEqual(
      at("2027-02-01T12:00:00Z")
    )
  })

  it("is the following 1st after an on-schedule snapshot", () => {
    expect(nextSnapshotSlot(at("2027-01-01T12:00:30Z"), schedule)).toEqual(
      at("2027-02-01T12:00:00Z")
    )
  })

  it("follows a snapshot that waited past its slot", () => {
    expect(nextSnapshotSlot(at("2027-01-01T17:40:00Z"), schedule)).toEqual(
      at("2027-02-01T12:00:00Z")
    )
  })
})

describe("snapshotDecision", () => {
  it("takes the first snapshot at once when the table is empty", () => {
    expect(snapshotDecision({ ...base, now: at("2027-01-09T12:00:00Z"), last: null })).toBe("due")
  })

  it("waits until the 1st's hour", () => {
    expect(snapshotDecision({ ...base, now: at("2027-01-01T11:00:00Z"), last })).toBe("not-due")
  })

  it("takes one on 1 January from 12:00 UTC", () => {
    expect(snapshotDecision({ ...base, now: at("2027-01-01T12:00:00Z"), last })).toBe("due")
  })

  it("catches up later in the month if the 1st's run failed", () => {
    expect(snapshotDecision({ ...base, now: at("2027-01-04T03:00:00Z"), last })).toBe("due")
  })

  it("does not take another before the next 1st", () => {
    const monthly = { takenAt: at("2027-01-01T12:00:00Z"), scoreVersion: 6 }
    expect(snapshotDecision({ ...base, now: at("2027-01-31T23:00:00Z"), last: monthly })).toBe(
      "not-due"
    )
  })

  it("does not wait when the formula version changed", () => {
    const old = { takenAt: at("2027-01-08T10:00:00Z"), scoreVersion: 5 }
    expect(snapshotDecision({ ...base, now: at("2027-01-09T12:00:00Z"), last: old })).toBe("due")
  })

  it("does not write while some players await rescoring", () => {
    const now = at("2027-01-01T12:00:00Z")
    expect(snapshotDecision({ ...base, now, last, unsettled: 3 })).toBe("pending-rescore")
  })

  it("ignores players awaiting rescoring when nothing is due", () => {
    const now = at("2026-12-29T12:00:00Z")
    expect(snapshotDecision({ ...base, now, last, unsettled: 3 })).toBe("not-due")
  })
})

describe("catchUpStart", () => {
  const catchUp = { hoursBefore: 12, maxWaitHours: 6 }
  const monthly = { takenAt: at("2027-01-01T12:00:00Z"), scoreVersion: 7 }

  it("opens the given hours before the next slot", () => {
    expect(catchUpStart(at("2027-02-01T00:00:00Z"), monthly, schedule, catchUp)).toEqual(
      at("2027-02-01T00:00:00Z")
    )
    expect(catchUpStart(at("2027-02-01T17:59:00Z"), monthly, schedule, catchUp)).toEqual(
      at("2027-02-01T00:00:00Z")
    )
  })

  it("is closed before the window and once the wait is over", () => {
    expect(catchUpStart(at("2027-01-31T23:59:00Z"), monthly, schedule, catchUp)).toBeNull()
    expect(catchUpStart(at("2027-02-01T18:00:00Z"), monthly, schedule, catchUp)).toBeNull()
  })

  it("follows the skipped slot after an off-schedule snapshot", () => {
    const late = { takenAt: at("2026-12-30T10:00:00Z"), scoreVersion: 7 }
    expect(catchUpStart(at("2027-01-01T01:00:00Z"), late, schedule, catchUp)).toBeNull()
    expect(catchUpStart(at("2027-02-01T01:00:00Z"), late, schedule, catchUp)).toEqual(
      at("2027-02-01T00:00:00Z")
    )
  })

  it("has no window before the first snapshot", () => {
    expect(catchUpStart(at("2027-02-01T01:00:00Z"), null, schedule, catchUp)).toBeNull()
  })
})
