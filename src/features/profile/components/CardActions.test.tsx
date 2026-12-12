import { screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { PlayerDetail } from "@/types/player.types"

import { TooltipProvider } from "@/components/ui/tooltip"
import { CardActions } from "@/features/profile/components/CardActions"
import { renderWithProviders } from "@/test/render"

const SAMPLE_PLAYER = {
  login: "octocat",
  name: "The Octocat",
  ovr: 85,
  rarity: "gold"
} as unknown as PlayerDetail

const originalMatchMedia = window.matchMedia

function mockReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches })
}

function renderActions(
  readmeBadgeId = "readme-badge",
  isOwner = false,
  isOwnerPending = false,
  isSaveReady = false,
  onDownload = vi.fn().mockResolvedValue("downloaded")
) {
  return renderWithProviders(
    <TooltipProvider>
      <CardActions
        player={SAMPLE_PLAYER}
        onDownload={onDownload}
        isDownloading={false}
        isSaveReady={isSaveReady}
        readmeBadgeId={readmeBadgeId}
        isOwner={isOwner}
        isOwnerPending={isOwnerPending}
      />
      <div id={readmeBadgeId} />
    </TooltipProvider>,
    {
      route: { path: "/{-$lang}/u/$username" },
      initialPath: "/u/octocat"
    }
  )
}

describe("CardActions", () => {
  afterEach(() => {
    window.matchMedia = originalMatchMedia
  })

  it("scrolls smoothly to the README badge section when reduced motion is off", async () => {
    const user = userEvent.setup()
    mockReducedMotion(false)
    renderActions("readme-normal")

    const shareButton = await screen.findByRole("button", { name: "Share" })
    const target = document.getElementById("readme-normal")
    if (!target) throw new Error("Expected readme-normal element")
    target.scrollIntoView = vi.fn()

    await user.click(shareButton)
    await user.click(await screen.findByRole("menuitem", { name: "README badge" }))
    expect(target.scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start"
    })
  })

  it("jumps immediately to the README badge section when reduced motion is preferred", async () => {
    const user = userEvent.setup()
    mockReducedMotion(true)
    renderActions("readme-reduced")

    const shareButton = await screen.findByRole("button", { name: "Share" })
    const target = document.getElementById("readme-reduced")
    if (!target) throw new Error("Expected readme-reduced element")
    target.scrollIntoView = vi.fn()

    await user.click(shareButton)
    await user.click(await screen.findByRole("menuitem", { name: "README badge" }))
    expect(target.scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start"
    })
  })

  it("shows a stranger the duel link and keeps the challenge out of the share menu", async () => {
    const user = userEvent.setup()
    mockReducedMotion(false)
    renderActions()

    expect(await screen.findByRole("link", { name: "Duel" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Challenge" })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Share" }))
    expect(await screen.findByRole("menuitem", { name: "README badge" })).toBeInTheDocument()
    expect(screen.queryByRole("menuitem", { name: /challenge/i })).not.toBeInTheDocument()
  })

  it("gives the owner a challenge that opens the site's own menu on desktop", async () => {
    const user = userEvent.setup()
    mockReducedMotion(false)
    renderActions("readme-badge", true)

    expect(screen.queryByRole("link", { name: "Duel" })).not.toBeInTheDocument()
    await user.click(await screen.findByRole("button", { name: "Challenge" }))
    expect(await screen.findByRole("menuitem", { name: "Share on WhatsApp" })).toBeInTheDocument()
    expect(screen.getByRole("menuitem", { name: "Copy message" })).toBeInTheDocument()
  })

  it("keeps the duel slot empty for a hinted signed-in visitor until ownership is known", async () => {
    mockReducedMotion(false)
    renderActions("readme-badge", false, true)

    expect(await screen.findByRole("link", { name: "Duel" })).toHaveClass(
      "in-data-signed-in:invisible"
    )
  })

  it("turns download into a labelled save button once the phone's picture waits for a tap", async () => {
    const onDownload = vi.fn().mockResolvedValue("shared")
    const user = userEvent.setup()
    renderActions("readme-badge", false, false, true, onDownload)

    await user.click(await screen.findByRole("button", { name: "Save" }))
    expect(onDownload).toHaveBeenCalledOnce()
    expect(screen.queryByRole("button", { name: "Download" })).toBeNull()
  })
})
