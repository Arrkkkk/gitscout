import type { ReactNode } from "react"

import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { sampleListPlayers } from "@/helpers/sample-data"

import { SignInPanel } from "@/features/accounts/components/SignInPanel"
import * as m from "@/paraglide/messages.js"

const sample = sampleListPlayers()[0] ?? null

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: { children: ReactNode }) => <a {...props}>{children}</a>
}))

vi.mock("@/hooks/use-viewer", () => ({
  useViewer: () => ({ data: null }),
  useStartGithubLogin: () => ({
    mutate: vi.fn(),
    isPending: false,
    isSuccess: false,
    isError: false
  })
}))

vi.mock("@/hooks/use-special-cards-sample", () => ({
  useSpecialCardsSample: () => ({ data: sample })
}))

vi.mock("@/hooks/use-verified-proof", () => ({
  useVerifiedProof: () => ({ data: { count: 0, faces: [] } })
}))

function setMatchMedia(value: unknown) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value
  })
}

describe("SignInPanel", () => {
  afterEach(() => {
    setMatchMedia(undefined)
    vi.restoreAllMocks()
  })

  it("renders safely without matchMedia and stops cycling cards under reduced motion", () => {
    setMatchMedia(undefined)
    expect(() =>
      render(<SignInPanel placement="login" title="Sign in" lead="Lead text" />)
    ).not.toThrow()

    const setIntervalSpy = vi.spyOn(window, "setInterval")
    setMatchMedia(
      vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)"
      }))
    )

    render(<SignInPanel placement="login" title="Sign in" lead="Lead text" />)
    expect(setIntervalSpy).not.toHaveBeenCalled()
  })

  it("shows a Cancel on GitHub as a note, not an error", () => {
    render(
      <SignInPanel placement="login" title="Sign in" lead="Lead text" returnError="cancelled" />
    )
    expect(screen.getByRole("status")).toHaveTextContent(m.login_cancelled())
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("shows a failed sign-in as an error", () => {
    render(<SignInPanel placement="login" title="Sign in" lead="Lead text" returnError="failed" />)
    expect(screen.getByRole("alert")).toHaveTextContent(m.login_failed())
    expect(screen.queryByText(m.login_cancelled())).not.toBeInTheDocument()
  })
})
