import { describe, expect, it } from "vitest"

import { badgeSvgSize, renderBadgeSvg } from "@/helpers/card/badge-svg"

describe("README rozeti", () => {
  it("nadirliğin rengini ve metni taşır", () => {
    const svg = renderBadgeSvg({ label: "Gitscout", value: "81 rating · gold", tone: "gold" })
    expect(svg).toContain('fill="#e6b843"')
    expect(svg).toContain("81 rating · gold")
    expect(svg).toContain('aria-label="Gitscout: 81 rating · gold"')
  })

  it("uzun metinde genişlik büyür", () => {
    const width = (svg: string) => Number(/width="(\d+)"/.exec(svg)?.[1])
    const short = renderBadgeSvg({ label: "Gitscout", value: "81", tone: "icon" })
    const long = renderBadgeSvg({ label: "Gitscout", value: "99 rating · bronze", tone: "icon" })
    expect(width(long)).toBeGreaterThan(width(short))
  })

  it("metindeki özel karakterleri kaçırır", () => {
    const svg = renderBadgeSvg({ label: "<a&b>", value: "x", tone: "none" })
    expect(svg).not.toContain("<a&b>")
    expect(svg).toContain("&#60;a&#38;b&#62;")
  })

  it.each([
    { label: "Gitscout", value: "81 rating · gold" },
    { label: "Gitscout", value: "64 puan · bronz" },
    { label: "Gitscout", value: "no rating" },
    { label: "<a&b>", value: "x" }
  ])("reports the size the SVG declares for $value", ({ label, value }) => {
    const svg = renderBadgeSvg({ label, value, tone: "gold" })
    const size = badgeSvgSize({ label, value })
    expect(svg).toContain(`width="${size.width}" height="${size.height}"`)
  })
})
