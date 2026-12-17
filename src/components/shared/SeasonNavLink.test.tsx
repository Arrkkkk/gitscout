import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { rememberRecapWatched } from "@/helpers/recap-watched"

import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import { renderWithProviders } from "@/test/render"

const { viewer } = vi.hoisted(() => ({ viewer: { current: null as { login: string } | null } }))

vi.mock("@/hooks/use-viewer", () => ({ useViewer: () => ({ data: viewer.current }) }))

function renderLink() {
  return renderWithProviders(<SeasonNavLink>Recap</SeasonNavLink>, {
    route: { path: "/{-$lang}" },
    initialPath: "/"
  })
}

describe("SeasonNavLink", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-18T12:00:00Z") })
  })
  afterEach(() => vi.useRealTimers())

  it("stays through the last day of January, then draws nothing", async () => {
    viewer.current = null
    vi.setSystemTime(new Date("2027-01-31T23:00:00Z"))
    const last = renderLink()
    expect(await screen.findByRole("link", { name: "Recap" })).toBeInTheDocument()
    last.unmount()

    vi.setSystemTime(new Date("2027-02-01T00:00:00Z"))
    // A sibling shows the route has rendered, so the missing link isn't just not drawn yet.
    renderWithProviders(
      <>
        <SeasonNavLink>Recap</SeasonNavLink>
        <span>Rendered</span>
      </>,
      { route: { path: "/{-$lang}" }, initialPath: "/" }
    )
    await screen.findByText("Rendered")
    expect(screen.queryByRole("link", { name: "Recap" })).toBeNull()
  })

  it("signed out: opens the recap's home page", async () => {
    viewer.current = null
    renderLink()
    expect(await screen.findByRole("link", { name: "Recap" })).toHaveAttribute("href", "/recap")
  })

  it("signed in: opens the person's own recap", async () => {
    viewer.current = { login: "octocat" }
    renderLink()
    expect(await screen.findByRole("link", { name: "Recap" })).toHaveAttribute(
      "href",
      "/u/octocat/recap"
    )
  })

  it("signed in: plays the story the first time and opens the recap's page once it was watched", async () => {
    const user = userEvent.setup()
    viewer.current = { login: "octocat" }
    const first = renderLink()
    await user.click(await screen.findByRole("link", { name: "Recap" }))
    expect(first.history.location.state).toMatchObject({ recapFrom: "header" })
    first.unmount()

    rememberRecapWatched("octocat", 2026)
    const again = renderLink()
    await user.click(await screen.findByRole("link", { name: "Recap" }))
    expect(again.history.location.state).not.toHaveProperty("recapFrom")
  })
})
