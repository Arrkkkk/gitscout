import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { DreamTeamPickList } from "@/features/accounts/components/DreamTeamPickList"

const PLAYERS = ["ada", "linus", "grace"].map((login) => ({
  login,
  name: `Name ${login}`,
  avatarUrl: "https://a.test/x.png",
  ovr: 80,
  rarity: "gold"
})) as unknown as ListPlayer[]

const ROW_HEIGHT = 48
const originalRect = Element.prototype.getBoundingClientRect

describe("DreamTeamPickList", () => {
  beforeEach(() => {
    // jsdom lays nothing out; dnd-kit's keyboard moves need each row's place, so rows get stacked boxes.
    Element.prototype.getBoundingClientRect = function getRect(this: Element) {
      const row = this.closest("li")
      const index = row ? [...(row.parentElement?.children ?? [])].indexOf(row) : 0
      const top = index * ROW_HEIGHT
      return DOMRect.fromRect({ x: 0, y: top, width: 320, height: ROW_HEIGHT - 6 })
    }
  })

  afterEach(() => {
    Element.prototype.getBoundingClientRect = originalRect
  })

  it("gives every pick a named handle and a remove button", () => {
    render(<DreamTeamPickList value={["ada", "linus"]} players={PLAYERS} onChange={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Move Name ada" })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Remove Name linus from your team" })
    ).toBeInTheDocument()
  })

  it("moves a pick down one place from the keyboard", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <DreamTeamPickList value={["ada", "linus", "grace"]} players={PLAYERS} onChange={onChange} />
    )

    screen.getByRole("button", { name: "Move Name ada" }).focus()
    await user.keyboard(" ")
    await user.keyboard("{ArrowDown}")
    await user.keyboard(" ")

    expect(onChange).toHaveBeenCalledWith(["linus", "ada", "grace"])
  })

  it("leaves the order alone when the move is cancelled", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <DreamTeamPickList value={["ada", "linus", "grace"]} players={PLAYERS} onChange={onChange} />
    )

    screen.getByRole("button", { name: "Move Name ada" }).focus()
    await user.keyboard(" ")
    await user.keyboard("{ArrowDown}")
    await user.keyboard("{Escape}")

    expect(onChange).not.toHaveBeenCalled()
  })
})
