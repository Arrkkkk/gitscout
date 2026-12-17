import type { ReactNode } from "react"

import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ScoreIncludes } from "@/features/players/components/ScoreIncludes"
import * as m from "@/paraglide/messages.js"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>
}))

vi.mock("@/lib/analytics", () => ({ trackFeatureOnce: vi.fn() }))

describe("ScoreIncludes", () => {
  it("crosses out private and organization work that doesn't count", () => {
    render(<ScoreIncludes player={{ scoreSources: { private: false, orgRepos: 0 } }} />)
    expect(screen.getByText(m.score_includes_private_off())).toBeInTheDocument()
    expect(screen.getByText(m.score_includes_org_off())).toBeInTheDocument()
  })

  it("ticks private and organization work that counts", () => {
    render(<ScoreIncludes player={{ scoreSources: { private: true, orgRepos: 2 } }} />)
    expect(screen.getByText(m.score_includes_private())).toBeInTheDocument()
    expect(screen.getByText(m.score_includes_org())).toBeInTheDocument()
  })

  it("shows nothing without the profile's numbers", () => {
    const { container } = render(<ScoreIncludes player={{}} />)
    expect(container).toBeEmptyDOMElement()
  })
})
