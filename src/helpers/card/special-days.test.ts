import { describe, expect, it } from "vitest"

import {
  isHalloween,
  isNewYear,
  isRepublicDay,
  isWomensDay,
  specialDayFlags
} from "@/helpers/card/special-days"

describe("isRepublicDay", () => {
  it("Türkiye saatiyle 29 Ekim'dir", () => {
    expect(isRepublicDay(new Date("2026-10-29T12:00:00Z"))).toBe(true)
    // Still 28 October in UTC, but midnight has passed in Türkiye.
    expect(isRepublicDay(new Date("2026-10-28T21:30:00Z"))).toBe(true)
    // Still 29 October in UTC, but it became 30 October in Türkiye.
    expect(isRepublicDay(new Date("2026-10-29T21:30:00Z"))).toBe(false)
  })
})

describe("isHalloween", () => {
  it("31 Ekim'dir", () => {
    expect(isHalloween(new Date("2026-10-31T08:00:00Z"))).toBe(true)
    expect(isHalloween(new Date("2026-11-01T08:00:00Z"))).toBe(false)
  })
})

describe("isNewYear", () => {
  it("runs from 15 December through the end of 1 January (UTC)", () => {
    expect(isNewYear(new Date("2026-12-14T23:59:59Z"))).toBe(false)
    expect(isNewYear(new Date("2026-12-15T00:00:00Z"))).toBe(true)
    expect(isNewYear(new Date("2026-12-31T10:00:00Z"))).toBe(true)
    expect(isNewYear(new Date("2027-01-01T23:59:59Z"))).toBe(true)
    expect(isNewYear(new Date("2027-01-02T00:00:00Z"))).toBe(false)
    expect(isNewYear(new Date("2026-11-20T10:00:00Z"))).toBe(false)
  })
})

describe("isWomensDay", () => {
  it("yalnızca 8 Mart'tır", () => {
    expect(isWomensDay(new Date("2027-03-08T10:00:00Z"))).toBe(true)
    expect(isWomensDay(new Date("2027-03-07T23:00:00Z"))).toBe(false)
    expect(isWomensDay(new Date("2027-03-09T00:30:00Z"))).toBe(false)
  })
})

describe("specialDayFlags", () => {
  const day = (extra: Partial<Parameters<typeof specialDayFlags>[0]> = {}) => ({
    birthMonthDay: null,
    utcOffsetMinutes: null,
    female: false,
    ...extra
  })

  it("follows the person's local date for a birthday", () => {
    // 22:30 UTC on 25 November is already 26 November at UTC+3.
    const now = new Date("2026-11-25T22:30:00Z")
    expect(specialDayFlags(day({ birthMonthDay: "11-26", utcOffsetMinutes: 180 }), now)).toEqual({
      birthdayToday: true
    })
    expect(specialDayFlags(day({ birthMonthDay: "11-26", utcOffsetMinutes: null }), now)).toEqual(
      {}
    )
    expect(specialDayFlags(day({ birthMonthDay: "11-25", utcOffsetMinutes: 180 }), now)).toEqual({})
  })

  it("celebrates 29 February on 28 February in a common year", () => {
    expect(
      specialDayFlags(
        day({ birthMonthDay: "02-29", utcOffsetMinutes: 0 }),
        new Date("2027-02-28T12:00:00Z")
      )
    ).toEqual({ birthdayToday: true })
  })

  it("shows Women's Day only to women on 8 March", () => {
    const womensDay = new Date("2027-03-08T10:00:00Z")
    expect(specialDayFlags(day({ female: true }), womensDay)).toEqual({ womensDayToday: true })
    expect(specialDayFlags(day({ female: false }), womensDay)).toEqual({})
    expect(specialDayFlags(day({ female: true }), new Date("2027-03-09T10:00:00Z"))).toEqual({})
  })

  it("sets both flags when both apply", () => {
    expect(
      specialDayFlags(
        day({ birthMonthDay: "03-08", utcOffsetMinutes: 0, female: true }),
        new Date("2027-03-08T10:00:00Z")
      )
    ).toEqual({ birthdayToday: true, womensDayToday: true })
  })

  it("leaves an ordinary day empty", () => {
    expect(
      specialDayFlags(
        day({ birthMonthDay: "05-01", utcOffsetMinutes: 0, female: true }),
        new Date("2026-12-04T10:00:00Z")
      )
    ).toEqual({})
  })
})
