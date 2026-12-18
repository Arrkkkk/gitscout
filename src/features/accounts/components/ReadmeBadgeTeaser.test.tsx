import { screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { siteConfig } from "@/config/site.config"

import { ReadmeBadgeTeaser } from "@/features/accounts/components/ReadmeBadgeTeaser"
import { renderWithProviders } from "@/test/render"

const stat = (key: string, value: number) => ({ key, value })

const player = {
  login: "octocat",
  name: "The Octocat",
  avatarUrl: "",
  club: null,
  position: "Backend",
  ovr: 82,
  rarity: "gold",
  title: { stat: "act", rarity: "gold", variant: 0 },
  stats: {
    act: stat("act", 80),
    imp: stat("imp", 81),
    com: stat("com", 82),
    rep: stat("rep", 83),
    con: stat("con", 84),
    exp: stat("exp", 85)
  },
  badges: []
} as unknown as ListPlayer

describe("ReadmeBadgeTeaser", () => {
  it("README örneğinde kişinin kendi kartını gösterir", async () => {
    renderWithProviders(<ReadmeBadgeTeaser player={player} />, { route: { path: "/" } })

    // The path is split for GitHub's colours: the login and extension muted, the file name not.
    expect(
      await screen.findByText(
        (_, element) => element?.tagName === "SPAN" && element.textContent === "octocat/README.md"
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("img", { name: /octocat/ })).toBeInTheDocument()
  })

  it("yapay zekâ komutunu orta boy kart için kopyalar", async () => {
    const user = userEvent.setup()
    renderWithProviders(<ReadmeBadgeTeaser player={player} />, { route: { path: "/" } })

    await user.click(await screen.findByRole("button", { name: "Copy AI prompt" }))

    await waitFor(async () => {
      const text = await navigator.clipboard.readText()
      expect(text).toContain(`${siteConfig.url}/llms.txt`)
      expect(text).toContain("octocat")
      expect(text).toContain("medium")
    })
  })

  it("seçilen boyutu yerinde çizer ve komutu o boyut için kopyalar", async () => {
    const user = userEvent.setup()
    renderWithProviders(<ReadmeBadgeTeaser player={player} />, { route: { path: "/" } })

    await user.click(await screen.findByRole("tab", { name: "Full card" }))
    await user.click(screen.getByRole("button", { name: "Copy AI prompt" }))
    await waitFor(async () => expect(await navigator.clipboard.readText()).toContain("full"))

    await user.click(screen.getByRole("tab", { name: "Mini" }))
    expect(screen.getByRole("img", { name: /octocat/ })).toHaveAttribute(
      "src",
      expect.stringMatching(/^data:image\/svg\+xml/)
    )
    expect(screen.queryByRole("link", { name: /Sizes and languages/ })).not.toBeInTheDocument()
  })

  it("dil seçilince komutu o dilde kopyalar", async () => {
    const user = userEvent.setup()
    renderWithProviders(<ReadmeBadgeTeaser player={player} />, { route: { path: "/" } })

    await user.click(await screen.findByRole("tab", { name: "TR" }))
    await user.click(screen.getByRole("button", { name: "Copy AI prompt" }))
    await waitFor(async () => expect(await navigator.clipboard.readText()).toContain("lang=tr"))
  })

  it("kart kodunu HTML olarak kopyalar", async () => {
    const user = userEvent.setup()
    renderWithProviders(<ReadmeBadgeTeaser player={player} />, { route: { path: "/" } })

    await user.click(await screen.findByRole("button", { name: "Copy HTML" }))
    await waitFor(async () => expect(await navigator.clipboard.readText()).toContain('<img src="'))
  })
})
