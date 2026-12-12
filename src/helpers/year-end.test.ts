import { describe, expect, it } from "vitest"

import {
  historyAnnounced,
  historyOpen,
  historyYears,
  yearCardPending,
  yearEndDue
} from "@/helpers/year-end"

describe("yearEndDue", () => {
  it("is closed before midnight in Istanbul on 31 December", () => {
    expect(yearEndDue(new Date("2026-12-31T20:59:59Z"))).toBeNull()
  })

  it("opens at midnight in Istanbul", () => {
    expect(yearEndDue(new Date("2026-12-31T21:00:00Z"))).toBe(2026)
  })

  it("stays open into 1 January (UTC) for the same year", () => {
    expect(yearEndDue(new Date("2027-01-01T10:00:00Z"))).toBe(2026)
  })

  it("closes two days after the cutoff", () => {
    expect(yearEndDue(new Date("2027-01-02T20:59:59Z"))).toBe(2026)
    expect(yearEndDue(new Date("2027-01-02T21:00:00Z"))).toBeNull()
  })

  it("is closed for the rest of the year", () => {
    expect(yearEndDue(new Date("2026-12-03T12:00:00Z"))).toBeNull()
    expect(yearEndDue(new Date("2027-06-15T12:00:00Z"))).toBeNull()
  })

  it("never opens for a year before the first card year", () => {
    expect(yearEndDue(new Date("2025-12-31T22:00:00Z"))).toBeNull()
  })

  it("opens again for later years", () => {
    expect(yearEndDue(new Date("2027-12-31T23:00:00Z"))).toBe(2027)
  })
})

describe("historyYears", () => {
  it("lists only 2026 before its card is kept", () => {
    expect(historyYears(new Date("2026-12-03T12:00:00Z"))).toEqual([2026])
  })

  it("keeps 2026 alone after it ends, without an empty slot for the running year", () => {
    expect(historyYears(new Date("2026-12-31T21:00:00Z"))).toEqual([2026])
    expect(historyYears(new Date("2027-06-15T12:00:00Z"))).toEqual([2026])
  })

  it("adds each year once it ends, newest first", () => {
    expect(historyYears(new Date("2028-03-01T12:00:00Z"))).toEqual([2027, 2026])
    expect(historyYears(new Date("2028-12-31T22:00:00Z"))).toEqual([2028, 2027, 2026])
  })
})

describe("yearCardPending", () => {
  it("is pending until the capture window closes", () => {
    expect(yearCardPending(2026, new Date("2026-12-03T12:00:00Z"))).toBe(true)
    expect(yearCardPending(2026, new Date("2027-01-02T20:59:59Z"))).toBe(true)
    expect(yearCardPending(2026, new Date("2027-01-02T21:00:00Z"))).toBe(false)
  })
})

describe("historyOpen", () => {
  it("opens when the first year ends in Istanbul", () => {
    expect(historyOpen(new Date("2026-12-31T20:59:59Z"))).toBe(false)
    expect(historyOpen(new Date("2026-12-31T21:00:00Z"))).toBe(true)
    expect(historyOpen(new Date("2027-06-15T12:00:00Z"))).toBe(true)
  })
})

describe("historyAnnounced", () => {
  it("announces the kept year for a month after it ends", () => {
    expect(historyAnnounced(new Date("2026-12-31T20:59:59Z"))).toBeNull()
    expect(historyAnnounced(new Date("2026-12-31T21:00:00Z"))).toBe(2026)
    expect(historyAnnounced(new Date("2027-01-20T12:00:00Z"))).toBe(2026)
    expect(historyAnnounced(new Date("2027-01-31T21:00:00Z"))).toBeNull()
  })
})
