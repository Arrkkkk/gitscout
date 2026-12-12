import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { FlagImage } from "@/components/shared/FlagImage"

describe("FlagImage", () => {
  it("is decorative without a label", () => {
    const { container } = render(<FlagImage src="/assets/TR.svg" />)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("alt", "")
    expect(screen.queryByRole("img")).not.toBeInTheDocument()
  })

  it("names the country with a label and keeps the title", () => {
    render(<FlagImage src="/assets/TR.svg" label="Türkiye" title="Türkiye" />)
    expect(screen.getByRole("img", { name: "Türkiye" })).toHaveAttribute("title", "Türkiye")
  })

  it("loads lazily at low priority unless asked to load eagerly", () => {
    const { container, rerender } = render(<FlagImage src="/assets/TR.svg" />)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("loading", "lazy")
    expect(image).toHaveAttribute("fetchpriority", "low")
    expect(image).toHaveAttribute("decoding", "async")

    rerender(<FlagImage src="/assets/TR.svg" loading="eager" />)
    expect(container.querySelector("img")).toHaveAttribute("loading", "eager")
  })

  it("holds a 3:2 size before it loads", () => {
    const { container } = render(<FlagImage src="/assets/TR.svg" />)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("width", "30")
    expect(image).toHaveAttribute("height", "20")
  })
})
