import { existsSync } from "node:fs"
import { resolve } from "node:path"

import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LANGUAGE_ICONS } from "@/constants/language-icons.constants"

import { PlayerLanguages } from "@/features/leaderboard/components/PlayerLanguages"

const player = { languages: ["Elixir", "Ruby"] }
const iconSrc = () => screen.getByRole("img").querySelector("img")?.getAttribute("src")

describe("PlayerLanguages", () => {
  it("shows the biggest language and names only that one", () => {
    render(<PlayerLanguages player={player} />)
    expect(screen.getByRole("img", { name: "Elixir" })).toBeDefined()
    expect(iconSrc()).toBe("/icons/languages/elixir.svg")
  })

  it("shows the initial when a language has no icon file", () => {
    render(<PlayerLanguages player={{ languages: ["UnknownLang"] }} />)
    const icon = screen.getByRole("img", { name: "UnknownLang" })
    expect(icon.textContent).toBe("U")
  })

  it("maps every LANGUAGE_ICONS entry to an existing svg file", () => {
    const dir = resolve(process.cwd(), "public/icons/languages")
    for (const icon of new Set(Object.values(LANGUAGE_ICONS))) {
      expect(existsSync(resolve(dir, `${icon}.svg`))).toBe(true)
    }
  })

  it("shows the filtered language when the player has it", () => {
    render(<PlayerLanguages player={player} filtered="Ruby" />)
    expect(screen.getByRole("img", { name: "Ruby" })).toBeDefined()
    expect(iconSrc()).toBe("/icons/languages/ruby.svg")
  })

  it("falls back to the biggest language otherwise", () => {
    render(<PlayerLanguages player={{ languages: ["Go", "Ruby"] }} filtered="Rust" />)
    expect(iconSrc()).toBe("/icons/languages/go.svg")
  })

  it("shows the biggest language when none has a big enough share", () => {
    render(<PlayerLanguages player={{ languages: [], topLanguage: "Swift" }} />)
    expect(screen.getByRole("img", { name: "Swift" })).toBeDefined()
    expect(iconSrc()).toBe("/icons/languages/swift.svg")
  })

  it("shows a dash without languages", () => {
    render(<PlayerLanguages player={{}} />)
    expect(screen.getByText("–")).toBeDefined()
  })
})
