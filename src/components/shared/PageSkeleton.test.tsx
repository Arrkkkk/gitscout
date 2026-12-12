import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { PageSkeleton } from "@/components/shared/PageSkeleton"
import * as m from "@/paraglide/messages.js"

describe("PageSkeleton", () => {
  it("renders a busy main landmark that announces the page is loading", () => {
    render(
      <PageSkeleton className="mx-auto flex">
        <div data-testid="body" />
      </PageSkeleton>
    )
    const main = screen.getByRole("main")
    expect(main.id).toBe("main-content")
    expect(main.tabIndex).toBe(-1)
    expect(main.getAttribute("aria-busy")).toBe("true")
    expect(main.className).toBe("mx-auto flex")
    expect(screen.getByRole("status").textContent).toBe(m.page_loading())
    expect(screen.getByTestId("body").parentElement).toBe(main)
  })

  it("announces a custom label", () => {
    render(
      <PageSkeleton className="x" label={m.player_loading()}>
        {null}
      </PageSkeleton>
    )
    expect(screen.getByRole("status").textContent).toBe(m.player_loading())
  })
})
