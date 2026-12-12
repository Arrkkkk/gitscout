import { screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useViewer } from "@/hooks/use-viewer"

import { TeamCardHint } from "@/features/leaderboard/components/TeamCardHint"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({ useViewer: vi.fn() }))

const mockUseViewer = vi.mocked(useViewer)

function setViewer(
  viewer: { eligible: boolean; favoriteTeam: string | null; cardFace: string | null } | null
) {
  mockUseViewer.mockReturnValue({ data: viewer } as unknown as ReturnType<typeof useViewer>)
}

describe("TeamCardHint", () => {
  beforeEach(() => mockUseViewer.mockReset())

  it("tells a verified viewer with a team but the real card how to show it", async () => {
    setViewer({ eligible: true, favoriteTeam: "besiktas", cardFace: null })
    renderWithProviders(<TeamCardHint />, { route: { path: "/" } })
    expect(await screen.findByText(/Team card to show your team/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Settings" })).toBeInTheDocument()
  })

  it.each([
    ["signed out", null],
    ["unverified", { eligible: false, favoriteTeam: "besiktas", cardFace: null }],
    ["without a team", { eligible: true, favoriteTeam: null, cardFace: null }],
    ["already on the team card", { eligible: true, favoriteTeam: "besiktas", cardFace: "team" }]
  ])("stays hidden when %s", async (_case, viewer) => {
    setViewer(viewer)
    renderWithProviders(
      <>
        <h1>Board</h1>
        <TeamCardHint />
      </>,
      { route: { path: "/" } }
    )
    await screen.findByRole("heading", { name: "Board" })
    expect(screen.queryByRole("link", { name: "Settings" })).toBeNull()
  })
})
