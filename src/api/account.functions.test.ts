import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  dismissAccountProfileSetup,
  updateAccountBirthDate,
  updateAccountCountry,
  updateAccountProfileDetails
} from "@/server/account-store.server"
import type { Viewer } from "@/server/session.server"
import { requireEligibleViewer, requireViewer } from "@/server/viewer-guard.server"
import { startStub } from "@/test/server-fn"

vi.mock("@tanstack/react-start", () => startStub)
vi.mock("@/server/cdn-cache.server", () => ({ purgePlayerPages: vi.fn() }))
vi.mock("@/server/list-cache.server", () => ({ markListStale: vi.fn() }))
vi.mock("@/server/viewer-guard.server", () => ({
  requireViewer: vi.fn(),
  requireEligibleViewer: vi.fn()
}))
vi.mock("@/server/account-store.server", () => ({
  dismissAccountProfileSetup: vi.fn(),
  updateAccountBirthDate: vi.fn(),
  updateAccountCountry: vi.fn(),
  updateAccountProfileDetails: vi.fn()
}))

const { dismissProfileSetup, updateBirthDate, updateProfileCountry, updateProfileDetails } =
  await import("@/api/account.functions")

const me = { githubId: 1, login: "Me", eligible: true, favoriteTeam: null } as Viewer
const someoneElse = { githubId: 2, login: "other" }

describe("account server functions", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(requireViewer).mockResolvedValue(me)
    vi.mocked(requireEligibleViewer).mockResolvedValue(me)
    vi.mocked(updateAccountCountry).mockResolvedValue(true)
    vi.mocked(updateAccountBirthDate).mockResolvedValue(true)
    vi.mocked(updateAccountProfileDetails).mockResolvedValue("ok")
  })

  it("refuses an unverified account and writes nothing", async () => {
    vi.mocked(requireEligibleViewer).mockRejectedValue(new Error("account:not-eligible"))

    await expect(updateProfileCountry({ data: { country: "TR" } })).rejects.toThrow(
      "account:not-eligible"
    )
    await expect(updateBirthDate({ data: { birthDate: "1990-01-01" } })).rejects.toThrow(
      "account:not-eligible"
    )
    await expect(updateProfileDetails({ data: { gender: null } })).rejects.toThrow(
      "account:not-eligible"
    )
    expect(updateAccountCountry).not.toHaveBeenCalled()
    expect(updateAccountBirthDate).not.toHaveBeenCalled()
    expect(updateAccountProfileDetails).not.toHaveBeenCalled()
  })

  it("writes to the session's account even when the request names another", async () => {
    await updateProfileCountry({ data: { country: "TR", ...someoneElse } })
    await updateBirthDate({ data: { birthDate: "1990-01-01", ...someoneElse } })
    await updateProfileDetails({ data: { gender: null, ...someoneElse } })
    await dismissProfileSetup({ data: someoneElse } as never)

    expect(vi.mocked(updateAccountCountry).mock.calls[0]?.[0]).toBe(1)
    expect(updateAccountBirthDate).toHaveBeenCalledWith(1, "1990-01-01")
    expect(updateAccountProfileDetails).toHaveBeenCalledWith(1, { gender: null })
    expect(dismissAccountProfileSetup).toHaveBeenCalledWith(1)
  })

  it("keeps the owner off their own dream team, whatever the case", async () => {
    await expect(updateProfileDetails({ data: { dreamTeam: ["me"] } })).rejects.toThrow(
      "account:dream-team-self"
    )
    expect(updateAccountProfileDetails).not.toHaveBeenCalled()
  })

  it("keeps the GitHub Star face for members of the program", async () => {
    await expect(updateProfileDetails({ data: { cardFace: "github-star" } })).rejects.toThrow(
      "account:card-face-not-allowed"
    )
  })

  it("allows the team face only with a favourite team", async () => {
    await expect(updateProfileDetails({ data: { cardFace: "team" } })).rejects.toThrow(
      "account:card-face-not-allowed"
    )
  })

  it("refuses a birth date under GitHub's minimum age", async () => {
    const tooYoung = new Date().getUTCFullYear() - 5
    await expect(updateBirthDate({ data: { birthDate: `${tooYoung}-01-01` } })).rejects.toThrow()
    expect(updateAccountBirthDate).not.toHaveBeenCalled()
  })
})
