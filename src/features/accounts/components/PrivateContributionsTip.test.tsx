import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { PrivateContributionsTip } from "@/features/accounts/components/PrivateContributionsTip"

const { getViewer } = vi.hoisted(() => ({ getViewer: vi.fn() }))

vi.mock("@/api/auth.functions", () => ({
  getViewer,
  logout: vi.fn(),
  startGithubLogin: vi.fn()
}))

function renderTip(login = "octocat") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PrivateContributionsTip login={login} placement="profile" />
    </QueryClientProvider>
  )
}

const settingLink = () => screen.queryByRole("link", { name: /Open your GitHub profile/ })

afterEach(() => vi.clearAllMocks())

describe("PrivateContributionsTip", () => {
  it("links the owner to their GitHub profile when no private contributions count", async () => {
    getViewer.mockResolvedValue({ login: "Octocat", privateContributions: 0 })
    renderTip()

    expect(await screen.findByRole("link", { name: /Open your GitHub profile/ })).toHaveAttribute(
      "href",
      "https://github.com/octocat"
    )
  })

  it.each([
    ["a signed-out visitor", null],
    ["someone else", { login: "hubot", privateContributions: 0 }],
    ["an owner whose private contributions count", { login: "octocat", privateContributions: 12 }],
    ["an owner without a card", { login: "octocat", privateContributions: null }]
  ])("stays hidden for %s", async (_label, viewer) => {
    getViewer.mockResolvedValue(viewer)
    renderTip()

    await waitFor(() => expect(getViewer).toHaveBeenCalled())
    expect(settingLink()).not.toBeInTheDocument()
  })
})
