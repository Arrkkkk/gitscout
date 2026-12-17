import { beforeEach, describe, expect, it, vi } from "vitest"

import { refreshFriendLeagues } from "@/server/friend-leagues.server"
import {
  insertLeague,
  insertLeagueMember,
  removeLeague,
  removeLeagueMember
} from "@/server/league-store.server"
import type { Viewer } from "@/server/session.server"
import { requireViewer } from "@/server/viewer-guard.server"
import { startStub } from "@/test/server-fn"

vi.mock("@tanstack/react-start", () => startStub)
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }))
vi.mock("@/api/auth.functions", () => ({ getCurrentViewer: vi.fn() }))
vi.mock("@/server/viewer-guard.server", () => ({ requireViewer: vi.fn() }))
vi.mock("@/server/friend-leagues.server", () => ({ refreshFriendLeagues: vi.fn() }))
vi.mock("@/server/league-store.server", () => ({
  areMonthPointsFinal: vi.fn(),
  claimStaleMonths: vi.fn(),
  getLeagueChampions: vi.fn(),
  getLeagueRow: vi.fn(),
  getLeaguesOf: vi.fn(),
  getMonthPoints: vi.fn(),
  insertLeague: vi.fn(),
  insertLeagueMember: vi.fn(),
  removeLeague: vi.fn(),
  removeLeagueMember: vi.fn(),
  saveLeagueChampions: vi.fn(),
  saveMonthPoints: vi.fn()
}))

const { createLeague, deleteLeague, joinLeague, leaveLeague } =
  await import("@/api/league.functions")

const me = { githubId: 1, login: "me", eligible: true } as Viewer
const code = "abcdefgh23"

describe("league server functions", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(requireViewer).mockResolvedValue(me)
    vi.mocked(insertLeague).mockResolvedValue(code)
    vi.mocked(insertLeagueMember).mockResolvedValue("ok")
    vi.mocked(removeLeagueMember).mockResolvedValue(true)
    vi.mocked(removeLeague).mockResolvedValue("ok")
  })

  it("refuses every change without a session and touches nothing", async () => {
    vi.mocked(requireViewer).mockRejectedValue(new Error("account:signed-out"))

    await expect(createLeague({ data: { name: "Friends" } })).rejects.toThrow("account:signed-out")
    await expect(joinLeague({ data: { code } })).rejects.toThrow("account:signed-out")
    await expect(leaveLeague({ data: { code } })).rejects.toThrow("account:signed-out")
    await expect(deleteLeague({ data: { code } })).rejects.toThrow("account:signed-out")
    expect(insertLeague).not.toHaveBeenCalled()
    expect(insertLeagueMember).not.toHaveBeenCalled()
    expect(removeLeagueMember).not.toHaveBeenCalled()
    expect(removeLeague).not.toHaveBeenCalled()
  })

  it("acts as the session's account even when the request names another", async () => {
    const someoneElse = { githubId: 2, login: "other" }

    await createLeague({ data: { name: "Friends", ...someoneElse } })
    await joinLeague({ data: { code, ...someoneElse } })
    await leaveLeague({ data: { code, ...someoneElse } })
    await deleteLeague({ data: { code, ...someoneElse } })

    expect(insertLeague).toHaveBeenCalledWith(1, "Friends")
    expect(insertLeagueMember).toHaveBeenCalledWith(1, code)
    expect(removeLeagueMember).toHaveBeenCalledWith(1, code)
    expect(removeLeague).toHaveBeenCalledWith(1, code)
  })

  it("refreshes the board after a join, a leave or a delete", async () => {
    await joinLeague({ data: { code } })
    await leaveLeague({ data: { code } })
    await deleteLeague({ data: { code } })

    expect(refreshFriendLeagues).toHaveBeenCalledTimes(3)
  })

  it("leaves the board alone when a league is created or a change is refused", async () => {
    vi.mocked(insertLeagueMember).mockResolvedValue("full")

    await createLeague({ data: { name: "Friends" } })
    await expect(joinLeague({ data: { code } })).rejects.toThrow("league:full")

    expect(refreshFriendLeagues).not.toHaveBeenCalled()
  })

  it("passes on a refusal from the store", async () => {
    vi.mocked(removeLeague).mockResolvedValue("not-found")
    vi.mocked(removeLeagueMember).mockResolvedValue(false)

    await expect(deleteLeague({ data: { code } })).rejects.toThrow("league:not-found")
    await expect(leaveLeague({ data: { code } })).rejects.toThrow("league:not-found")
  })

  it("rejects a malformed code before any session or database work", async () => {
    await expect(deleteLeague({ data: { code: "x'; drop table leagues" } })).rejects.toThrow()
    expect(requireViewer).not.toHaveBeenCalled()
    expect(removeLeague).not.toHaveBeenCalled()
  })
})
