import type { ReactNode } from "react"

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"
import { siteConfig } from "@/config/site.config"

import { ReadmeBadgeSection } from "@/features/players/components/ReadmeBadgeSection"

// Only the signed-in visitor's own-badge link uses the router; a plain anchor is enough here.
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>
}))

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

function renderSection(viewer: { kind: "owner" } | { kind: "unknown" } = { kind: "unknown" }) {
  const user = userEvent.setup()
  render(<ReadmeBadgeSection player={player} viewer={viewer} />)
  return user
}

describe("ReadmeBadgeSection", () => {
  it("speaks to the owner only when the owner is known", () => {
    const { unmount } = render(<ReadmeBadgeSection player={player} viewer={{ kind: "owner" }} />)
    expect(screen.getByText(/shows your rating/i)).toBeInTheDocument()
    unmount()

    renderSection()
    expect(screen.getByText(/on its owner's profile readme/i)).toBeInTheDocument()
    expect(screen.queryByText(/shows your rating/i)).not.toBeInTheDocument()
  })

  it("shows another signed-in person the badge too, with a link to their own", () => {
    render(<ReadmeBadgeSection player={player} viewer={{ kind: "other", login: "someone" }} />)
    expect(screen.getByText(/on its owner's profile readme/i)).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: /medium/i })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /get your badge/i })).toBeInTheDocument()
  })

  it("varsayılan olarak orta boy kartı seçer", () => {
    renderSection()

    expect(screen.getByRole("tab", { name: /medium/i })).toHaveAttribute("aria-selected", "true")
  })

  it("mini rozetin önizlemesini ağ isteği olmadan kartın puanından üretir", async () => {
    const user = renderSection()
    await user.click(screen.getByRole("tab", { name: /mini/i }))

    const src = screen.getByAltText(/octocat/i).getAttribute("src") ?? ""
    expect(src).toMatch(/^data:image\/svg\+xml/)
    expect(decodeURIComponent(src)).toContain("82 rating · gold")
  })

  it("AI ajanı için komutu kopyalar", async () => {
    const user = renderSection()

    await user.click(screen.getByRole("button", { name: /copy ai prompt/i }))

    const text = await navigator.clipboard.readText()
    expect(text).toContain(`${siteConfig.url}/llms.txt`)
    expect(text).toContain("octocat")
  })

  it("kodu kapalı tutar, açılınca mini rozetin Markdown'ını kullanıcı adıyla gösterir ve kopyalar", async () => {
    const user = renderSection()
    await user.click(screen.getByRole("tab", { name: /mini/i }))
    expect(screen.queryByRole("group", { name: "Markdown" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Show the code" }))
    const markdown = `[![Gitscout](${siteConfig.url}/badge/octocat.svg)](${siteConfig.url}/u/octocat)`

    // The line is split into parts for syntax coloring; the text that gets read is still a single piece of Markdown.
    const markdownGroup = screen.getByRole("group", { name: "Markdown" })
    expect(markdownGroup).toHaveTextContent(markdown, { normalizeWhitespace: false })
    expect(markdownGroup.querySelector("code")).not.toHaveAttribute("aria-labelledby")

    // The icon button beside the line and the button below copy the same text.
    const buttons = screen.getAllByRole("button", { name: /copy markdown/i })
    expect(buttons).toHaveLength(2)
    for (const button of buttons) {
      await navigator.clipboard.writeText("")
      await user.click(button)
      expect(await navigator.clipboard.readText()).toBe(markdown)
    }
  })

  it("kart boyunda HTML kodunu kopyalar", async () => {
    const user = renderSection()
    await user.click(screen.getByRole("button", { name: "Show the code" }))

    const html = `<a href="${siteConfig.url}/u/octocat"><img src="${siteConfig.url}/badge/octocat.png?size=medium" alt="Gitscout" width="220"></a>`
    const htmlGroup = screen.getByRole("group", { name: "HTML" })
    expect(htmlGroup).toHaveTextContent(html, { normalizeWhitespace: false })
    expect(htmlGroup.querySelector("code")).not.toHaveAttribute("aria-labelledby")

    for (const button of screen.getAllByRole("button", { name: /copy html/i })) {
      await navigator.clipboard.writeText("")
      await user.click(button)
      expect(await navigator.clipboard.readText()).toBe(html)
    }
  })
})
