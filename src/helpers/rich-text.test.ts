import { describe, expect, it } from "vitest"

import { parseInline, parseRichText } from "@/helpers/rich-text"

describe("parseInline", () => {
  it("splits bold, italic and code marks", () => {
    expect(parseInline("a **b** _c_ `d`")).toEqual([
      { kind: "text", value: "a " },
      { kind: "strong", value: "b" },
      { kind: "text", value: " " },
      { kind: "em", value: "c" },
      { kind: "text", value: " " },
      { kind: "code", value: "d" }
    ])
  })

  it("keeps apostrophes and stray marks as text", () => {
    expect(parseInline("commit'ler * x")).toEqual([{ kind: "text", value: "commit'ler * x" }])
  })
})

describe("parseInline links", () => {
  it("turns [label](/path) into an internal link", () => {
    expect(parseInline("See the [Risers](/risers) page")).toEqual([
      { kind: "text", value: "See the " },
      { kind: "link", value: "Risers", href: "/risers" },
      { kind: "text", value: " page" }
    ])
  })

  it("leaves external and protocol-relative links as text", () => {
    expect(parseInline("[x](https://evil.test)")).toEqual([
      { kind: "text", value: "[x](https://evil.test)" }
    ])
    expect(parseInline("[x](//evil.test)")).toEqual([{ kind: "text", value: "[x](//evil.test)" }])
  })
})

describe("parseInline verified mark", () => {
  it("turns :verified: into the check mark", () => {
    expect(parseInline("verified :verified: owners")).toEqual([
      { kind: "text", value: "verified " },
      { kind: "verified" },
      { kind: "text", value: " owners" }
    ])
  })
})

describe("parseRichText", () => {
  it("groups list lines and separates paragraphs and notes", () => {
    const blocks = parseRichText("Intro\n- one\n- **two**\n\n> tip\nEnd")
    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "list", "note", "paragraph"])
    expect(blocks[1]).toEqual({
      kind: "list",
      items: [[{ kind: "text", value: "one" }], [{ kind: "strong", value: "two" }]]
    })
  })
})
