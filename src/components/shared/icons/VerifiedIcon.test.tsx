import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { VerifiedIcon } from "@/components/shared/icons/VerifiedIcon"
import { TooltipProvider } from "@/components/ui/tooltip"

describe("VerifiedIcon", () => {
  it("is not a tab stop by default", () => {
    render(
      <TooltipProvider>
        <VerifiedIcon />
      </TooltipProvider>
    )
    expect(screen.getByRole("img", { name: "Verified account" })).not.toHaveAttribute("tabindex")
  })

  it("opens its tooltip on keyboard focus when focusable", async () => {
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <VerifiedIcon focusable />
      </TooltipProvider>
    )

    await user.tab()
    expect(screen.getByRole("img", { name: "Verified account" })).toHaveFocus()
    expect(await screen.findByText("Verified account")).toBeInTheDocument()
  })
})
