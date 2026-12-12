import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { League } from "@/types/league.types"

import { LeagueExitButton } from "@/features/leagues/components/LeagueExitButton"
import { deleteLeague, leaveLeague } from "@/api/league.functions"
import { renderWithProviders } from "@/test/render"

vi.mock("@/api/league.functions", () => ({
  deleteLeague: vi.fn(),
  leaveLeague: vi.fn()
}))

const CODE = "a24jtpf9ua"

function renderButton(isOwner: boolean, successor: League["successor"]) {
  return renderWithProviders(
    <LeagueExitButton code={CODE} isOwner={isOwner} successor={successor} />,
    { route: { path: "/{-$lang}/league" } }
  )
}

describe("LeagueExitButton", () => {
  beforeEach(() => {
    vi.mocked(leaveLeague).mockResolvedValue(undefined)
    vi.mocked(deleteLeague).mockResolvedValue(undefined)
  })

  it("lets a member leave without any note about the founder", async () => {
    const user = userEvent.setup()
    renderButton(false, { login: "ada", name: "Ada Lovelace" })

    await user.click(await screen.findByRole("button", { name: /leave league/i }))

    expect(screen.queryByText(/oldest member/i)).not.toBeInTheDocument()
  })

  it("lets a founder with others leave and names who takes over", async () => {
    const user = userEvent.setup()
    renderButton(true, { login: "ada", name: "Ada Lovelace" })

    await user.click(await screen.findByRole("button", { name: /leave league/i }))

    expect(screen.getByText(/oldest member after you: Ada Lovelace \(@ada\)/i)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /leave league/i }))
    expect(leaveLeague).toHaveBeenCalledWith({ data: { code: CODE } })
    expect(deleteLeague).not.toHaveBeenCalled()
  })

  it("shows only the login when the successor has no other name", async () => {
    const user = userEvent.setup()
    renderButton(true, { login: "ada", name: "ada" })

    await user.click(await screen.findByRole("button", { name: /leave league/i }))

    expect(screen.getByText(/oldest member after you: @ada$/i)).toBeInTheDocument()
  })

  it("lets a founder on their own delete the league", async () => {
    const user = userEvent.setup()
    renderButton(true, null)

    await user.click(await screen.findByRole("button", { name: /delete league/i }))
    await user.click(screen.getByRole("button", { name: /delete league/i }))

    expect(deleteLeague).toHaveBeenCalledWith({ data: { code: CODE } })
    expect(leaveLeague).not.toHaveBeenCalled()
  })
})
