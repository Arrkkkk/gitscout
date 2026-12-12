import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { ExamplePlayers } from "@/components/shared/ExamplePlayers"
import { renderWithProviders } from "@/test/render"

// The row only reads these fields.
const player = (login: string) =>
  ({
    login,
    name: login,
    avatarUrl: `https://avatars.githubusercontent.com/${login}`
  }) as ListPlayer

describe("ExamplePlayers", () => {
  it("loads the avatars at low priority, so React doesn't preload them", async () => {
    const { container } = renderWithProviders(
      <ExamplePlayers players={[player("octocat"), player("torvalds")]} />,
      { route: { path: "/{-$lang}" }, initialPath: "/" }
    )

    await screen.findAllByRole("link")
    const avatars = container.querySelectorAll("img")
    expect(avatars).toHaveLength(2)
    for (const avatar of avatars) {
      expect(avatar).toHaveAttribute("fetchpriority", "low")
      expect(avatar).not.toHaveAttribute("loading", "lazy")
    }
  })
})
