import { render, screen } from "@testing-library/react"
import { beforeAll, describe, expect, it } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { DuelRadar } from "@/features/duels/components/DuelRadar"

const player = (name: string, value: number) =>
  ({
    name,
    stats: Object.fromEntries(
      ["act", "imp", "com", "rep", "con", "exp"].map((key) => [key, { key, value }])
    )
  }) as unknown as ListPlayer

describe("DuelRadar", () => {
  beforeAll(() => {
    // jsdom has no ResizeObserver; the chart falls back to its server width.
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  it("is one image with no landmark and no axis buttons", () => {
    render(<DuelRadar left={player("Ada", 70)} right={player("Linus", 60)} />)

    expect(screen.getAllByRole("img")).toHaveLength(1)
    expect(screen.getByRole("img", { name: "Both developers' stats overlaid" })).toBeInTheDocument()
    expect(screen.queryByRole("region")).not.toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })
})
