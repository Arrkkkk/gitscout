import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { CREATOR_CARDS } from "@/constants/creator-cards.constants"

import { CreatorIcon } from "@/components/shared/icons/CreatorIcon"

describe("CreatorIcon", () => {
  it("renders valid SVG artwork in both chip and watermark variants for every Hall of Fame creator", () => {
    for (const creator of CREATOR_CARDS) {
      for (const variant of ["chip", "watermark"] as const) {
        const { container } = render(<CreatorIcon creator={creator.id} variant={variant} />)
        const svg = container.querySelector("svg")
        expect(svg, `${creator.id} (${variant})`).not.toBeNull()
        expect(svg?.querySelector("path")).not.toBeNull()
      }
    }
  })
})
