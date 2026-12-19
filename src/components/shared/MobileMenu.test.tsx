import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { trackEvent } from "@/lib/analytics"

import { useViewer } from "@/hooks/use-viewer"

import { MobileMenu } from "@/components/shared/MobileMenu"
import { renderWithProviders } from "@/test/render"

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useLogout: () => ({ mutate: vi.fn(), isPending: false }),
  useStartGithubLogin: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isSuccess: false
  })
}))

vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn() }))

const mockUseViewer = vi.mocked(useViewer)

function renderMenu() {
  return renderWithProviders(<MobileMenu />, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("MobileMenu", () => {
  beforeEach(() => {
    // The season's link shows only through January.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-18T12:00:00Z") })
    mockUseViewer.mockReset()
    vi.mocked(trackEvent).mockClear()
    mockUseViewer.mockReturnValue({ data: null } as unknown as ReturnType<typeof useViewer>)
  })
  afterEach(() => vi.useRealTimers())

  it("opens a sheet with the main, explore and project pages", async () => {
    const user = userEvent.setup()

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Menu" }))

    const links: [string, string][] = [
      ["Home", "/"],
      ["2026 recap", "/recap"],
      ["Leaderboard", "/leaderboard"],
      ["Duel", "/vs"],
      ["League", "/league"],
      ["Countries & languages", "/top"],
      ["Risers", "/risers"],
      ["Special cards", "/special-cards"],
      ["Rating formula", "/rating"],
      ["About", "/about"]
    ]
    for (const [name, href] of links) {
      expect(await screen.findByRole("link", { name })).toHaveAttribute("href", href)
    }
    // These stay in the footer.
    expect(screen.queryByRole("link", { name: "Hall of Fame" })).toBeNull()
    expect(screen.queryByRole("link", { name: "Privacy" })).toBeNull()
  })

  it("counts the chosen link apart from the header bar's", async () => {
    const user = userEvent.setup()

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Menu" }))
    await user.click(await screen.findByRole("link", { name: "Duel" }))

    expect(trackEvent).toHaveBeenCalledWith({ name: "cta_clicked", placement: "menu_duel" })
  })

  it("closes the sheet once a link is chosen", async () => {
    const user = userEvent.setup()

    renderMenu()

    await user.click(await screen.findByRole("button", { name: "Menu" }))
    await user.click(await screen.findByRole("link", { name: "Leaderboard" }))

    await waitFor(() => expect(screen.queryByRole("link", { name: "Leaderboard" })).toBeNull())
  })
})
