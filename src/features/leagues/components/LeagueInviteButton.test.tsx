import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { LeagueInviteButton } from "@/features/leagues/components/LeagueInviteButton"

async function openDialog() {
  const user = userEvent.setup()
  render(<LeagueInviteButton code="a24jtpf9ua" name="Kod Sevenler" />)
  await user.click(screen.getByRole("button", { name: /invite a friend/i }))
  return user
}

describe("LeagueInviteButton", () => {
  it("davet linkini ve linki içeren hazır mesajı bir pencerede gösterir", async () => {
    await openDialog()

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    const link = screen.getByLabelText<HTMLInputElement>(/invite link/i)
    expect(link.value).toMatch(/\/league\/a24jtpf9ua$/)
    const message = screen.getByLabelText<HTMLTextAreaElement>(/message/i)
    expect(message.value).toContain('"Kod Sevenler"')
    expect(message.value).toContain(link.value)
  })

  it("linki tek başına kopyalar", async () => {
    const user = await openDialog()

    await user.click(screen.getByRole("button", { name: /^copy$/i }))

    expect(await navigator.clipboard.readText()).toMatch(/\/league\/a24jtpf9ua$/)
  })

  it("mesajı, kullanıcının yaptığı değişiklikle birlikte kopyalar", async () => {
    const user = await openDialog()
    const message = screen.getByLabelText(/message/i)

    await user.clear(message)
    await user.type(message, "Gel yarışalım")
    await user.click(screen.getByRole("button", { name: /copy message/i }))

    expect(await navigator.clipboard.readText()).toBe("Gel yarışalım")
  })
})
