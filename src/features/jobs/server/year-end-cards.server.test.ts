import { beforeEach, describe, expect, it, vi } from "vitest"

import { captureYearEndCards } from "@/features/jobs/server/year-end-cards.server"
import { pendingCatchUp } from "@/server/catch-up.server"
import { hasYearEndCards, insertYearEndCards } from "@/server/year-card-store.server"

vi.mock("@/server/catch-up.server", () => ({ pendingCatchUp: vi.fn() }))
vi.mock("@/server/year-card-store.server", () => ({
  hasYearEndCards: vi.fn(),
  insertYearEndCards: vi.fn()
}))

const at = (iso: string) => () => Date.parse(iso)

describe("captureYearEndCards", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(hasYearEndCards).mockResolvedValue(false)
    vi.mocked(pendingCatchUp).mockResolvedValue(0)
  })

  it("waits for the month-end refresh to finish", async () => {
    vi.mocked(pendingCatchUp).mockResolvedValue(12)

    expect(await captureYearEndCards(at("2026-12-31T21:05:00Z"), true)).toEqual({
      status: "pending-refresh"
    })
    expect(insertYearEndCards).not.toHaveBeenCalled()
  })

  it("does nothing on an ordinary day", async () => {
    expect(await captureYearEndCards(at("2026-12-31T20:00:00Z"), true)).toEqual({
      status: "not-due"
    })
    expect(hasYearEndCards).not.toHaveBeenCalled()
  })

  it("keeps every card on the first run after midnight in Istanbul", async () => {
    vi.mocked(insertYearEndCards).mockResolvedValue(9000)

    expect(await captureYearEndCards(at("2026-12-31T21:05:00Z"), true)).toEqual({
      status: "kept",
      year: 2026,
      players: 9000
    })
    expect(insertYearEndCards).toHaveBeenCalledWith(2026, new Date("2026-12-31T21:05:00Z"))
  })

  it("writes nothing once the year is kept", async () => {
    vi.mocked(hasYearEndCards).mockResolvedValue(true)

    expect(await captureYearEndCards(at("2026-12-31T22:05:00Z"), true)).toEqual({
      status: "kept-already"
    })
    expect(insertYearEndCards).not.toHaveBeenCalled()
  })

  it("waits while some card carries an older formula", async () => {
    vi.mocked(insertYearEndCards).mockResolvedValue(0)

    expect(await captureYearEndCards(at("2027-01-01T03:00:00Z"), true)).toEqual({
      status: "pending-rescore"
    })
  })

  it("never writes from a dev server", async () => {
    expect(await captureYearEndCards(at("2026-12-31T21:05:00Z"), false)).toEqual({
      status: "dev-skipped"
    })
    expect(hasYearEndCards).not.toHaveBeenCalled()
  })

  it("reports a database error without breaking the refresh", async () => {
    vi.mocked(hasYearEndCards).mockRejectedValue(new Error("timeout"))

    expect(await captureYearEndCards(at("2026-12-31T21:05:00Z"), true)).toEqual({
      status: "failed"
    })
    expect(console.error).toHaveBeenCalled()
  })
})
