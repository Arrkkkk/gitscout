import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  countStaleBefore,
  countUnsettledScores,
  getLatestSnapshot,
  insertSnapshot
} from "@/features/scout/api/player-write-store"
import { snapshotPlayers } from "@/features/scout/api/snapshot-players.api"
import { SCORE_VERSION } from "@/features/scout/constants/scoring.constants"

vi.mock("@/features/scout/api/player-write-store", () => ({
  countStaleBefore: vi.fn(),
  countUnsettledScores: vi.fn(),
  getLatestSnapshot: vi.fn(),
  insertSnapshot: vi.fn()
}))

const now = Date.parse("2026-12-01T12:00:00Z")
const clock = () => now

describe("snapshotPlayers", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.mocked(countUnsettledScores).mockResolvedValue(0)
  })

  it("tablo boşsa bütün oyuncuları o anla yazar", async () => {
    vi.mocked(getLatestSnapshot).mockResolvedValue(null)
    vi.mocked(insertSnapshot).mockResolvedValue(120)

    expect(await snapshotPlayers(clock)).toEqual({ status: "taken", players: 120 })
    expect(insertSnapshot).toHaveBeenCalledWith(new Date(now))
  })

  it("zamanı gelmediyse yazmaz", async () => {
    vi.mocked(getLatestSnapshot).mockResolvedValue({
      takenAt: new Date(now - 60_000),
      scoreVersion: SCORE_VERSION
    })

    expect(await snapshotPlayers(clock)).toEqual({ status: "not-due" })
    expect(insertSnapshot).not.toHaveBeenCalled()
  })

  it("yazma anında sürüm karışırsa turu bekleyen sayar", async () => {
    vi.mocked(getLatestSnapshot).mockResolvedValue(null)
    vi.mocked(insertSnapshot).mockResolvedValue(0)

    expect(await snapshotPlayers(clock)).toEqual({ status: "pending-rescore" })
  })

  it("aylık kayıt, önceden yenilenmesi gereken kartlar bitene kadar bekler", async () => {
    // Previous snapshot 1 January; the next slot is 1 February 00:00 UTC.
    vi.mocked(getLatestSnapshot).mockResolvedValue({
      takenAt: new Date("2027-01-01T12:00:00Z"),
      scoreVersion: SCORE_VERSION
    })
    vi.mocked(countStaleBefore).mockResolvedValue(12)
    const first = () => Date.parse("2027-02-01T13:00:00Z")

    expect(await snapshotPlayers(first)).toEqual({ status: "pending-refresh", cards: 12 })
    // The refresh opened at the slot itself.
    expect(countStaleBefore).toHaveBeenCalledWith(new Date("2027-02-01T00:00:00Z"))
    expect(insertSnapshot).not.toHaveBeenCalled()
  })

  it("bekleme süresi dolunca kalan kartlara rağmen kaydı alır", async () => {
    vi.mocked(getLatestSnapshot).mockResolvedValue({
      takenAt: new Date("2027-01-01T12:00:00Z"),
      scoreVersion: SCORE_VERSION
    })
    vi.mocked(countStaleBefore).mockResolvedValue(3)
    vi.mocked(insertSnapshot).mockResolvedValue(2000)

    expect(await snapshotPlayers(() => Date.parse("2027-02-01T20:00:00Z"))).toEqual({
      status: "taken",
      players: 2000
    })
    expect(countStaleBefore).not.toHaveBeenCalled()
  })

  it("veritabanı hatasında yenilemeyi bozmadan başarısız döner", async () => {
    vi.mocked(getLatestSnapshot).mockRejectedValue(new Error("timeout"))

    expect(await snapshotPlayers(clock)).toEqual({ status: "failed" })
    expect(console.error).toHaveBeenCalled()
  })
})
