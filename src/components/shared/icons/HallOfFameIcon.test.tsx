import { screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { creatorHonorWish } from "@/helpers/card/creator-card"

import { HallOfFameIcon } from "@/components/shared/icons/HallOfFameIcon"
import { TooltipProvider } from "@/components/ui/tooltip"
import { renderWithProviders } from "@/test/render"

describe("HallOfFameIcon", () => {
  it("renders a labelled image mark with the creator's honor label", () => {
    renderWithProviders(
      <TooltipProvider>
        <HallOfFameIcon creator="torvalds" />
      </TooltipProvider>
    )

    const mark = screen.getByRole("img", { name: creatorHonorWish("torvalds") })
    expect(mark).toBeInTheDocument()
    expect(mark.querySelector("svg")).not.toBeNull()
  })
})
