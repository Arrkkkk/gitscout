import { fireEvent, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { useViewer } from "@/hooks/use-viewer"

import { AccountButton } from "@/components/shared/AccountButton"
import { renderWithProviders } from "@/test/render"

const { mutate, signInState } = vi.hoisted(() => ({
  mutate: vi.fn(),
  signInState: { isPending: false, isSuccess: false }
}))

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: vi.fn(),
  useLogout: () => ({ mutate: vi.fn(), isPending: false }),
  useStartGithubLogin: () => ({ mutate, reset: vi.fn(), ...signInState })
}))

const mockUseViewer = vi.mocked(useViewer)

function renderButton() {
  return renderWithProviders(<AccountButton />, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("AccountButton", () => {
  beforeEach(() => {
    mockUseViewer.mockReturnValue({
      data: null,
      isPending: false
    } as unknown as ReturnType<typeof useViewer>)
  })
  afterEach(() => {
    mutate.mockReset()
    signInState.isPending = false
    signInState.isSuccess = false
    localStorage.clear()
  })

  it("opens the login page for a browser that never signed in", async () => {
    renderButton()
    const link = await screen.findByRole("link", { name: /sign in/i })
    expect(link).toHaveAttribute("href", "/login")
    fireEvent.click(link)
    expect(mutate).not.toHaveBeenCalled()
  })

  it("goes straight to GitHub once this browser has signed in", async () => {
    localStorage.setItem("gs-has-signed-in", "1")
    renderButton()
    fireEvent.click(await screen.findByRole("link", { name: /sign in/i }))
    expect(mutate).toHaveBeenCalledOnce()
  })

  it("says it is signing in until the page leaves for GitHub", async () => {
    localStorage.setItem("gs-has-signed-in", "1")
    signInState.isSuccess = true
    renderButton()
    const link = await screen.findByRole("link", { name: /signing in/i })
    expect(link).toHaveAttribute("aria-busy", "true")
    fireEvent.click(link)
    expect(mutate).not.toHaveBeenCalled()
  })

  it("leaves a new-tab click to the browser", async () => {
    localStorage.setItem("gs-has-signed-in", "1")
    renderButton()
    fireEvent.click(await screen.findByRole("link", { name: /sign in/i }), { metaKey: true })
    expect(mutate).not.toHaveBeenCalled()
  })

  it("remembers a confirmed sign-in for after sign-out", async () => {
    mockUseViewer.mockReturnValue({
      data: { login: "octocat", avatarUrl: "https://avatars.githubusercontent.com/u/1" },
      isPending: false
    } as unknown as ReturnType<typeof useViewer>)
    renderButton()
    await screen.findByRole("button")
    expect(localStorage.getItem("gs-has-signed-in")).toBe("1")
  })
})
