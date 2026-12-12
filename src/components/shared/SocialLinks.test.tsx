import { screen } from "@testing-library/react"
import { expect, it } from "vitest"

import { SocialLinks } from "@/components/shared/SocialLinks"
import { renderWithProviders } from "@/test/render"

it("shows only GitHub when no other links are known", () => {
  renderWithProviders(<SocialLinks login="ada" />)

  expect(screen.getAllByRole("link")).toHaveLength(1)
  expect(screen.getByRole("link", { name: /github/i })).toHaveAttribute(
    "href",
    "https://github.com/ada"
  )
})

it("lists GitHub first, then the links the player has", () => {
  renderWithProviders(
    <SocialLinks
      login="ada"
      links={{ website: "https://ada.dev/", linkedin: "https://www.linkedin.com/in/ada/" }}
    />
  )

  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
    "https://github.com/ada",
    "https://ada.dev/",
    "https://www.linkedin.com/in/ada/"
  ])
})

it("folds the links into one menu headed by the player's name on the profile", () => {
  renderWithProviders(
    <SocialLinks login="ada" owner="Ada Lovelace" links={{ x: "https://x.com/ada" }} />
  )

  expect(screen.queryAllByRole("link")).toHaveLength(0)
  expect(screen.getByRole("button", { name: /Ada Lovelace/ })).toBeInTheDocument()
})
