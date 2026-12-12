import { describe, expect, it } from "vitest"

import { svgDataUri } from "@/features/og/helpers/svg-data-uri"

describe("svgDataUri", () => {
  it("encodes the SVG as base64", () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>ü</text></svg>'
    const prefix = "data:image/svg+xml;base64,"
    const uri = svgDataUri(svg)
    expect(uri.startsWith(prefix)).toBe(true)
    expect(Buffer.from(uri.slice(prefix.length), "base64").toString()).toBe(svg)
  })
})
