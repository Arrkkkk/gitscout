import { siteConfig } from "@/config/site.config"

import { recapOgPath } from "@/helpers/card/og-version"

import * as m from "@/paraglide/messages.js"

/** The wide picture's width in a README: half its 1200px, sharp on retina screens. */
const EMBED_WIDTH = 600

export const EMBED_FORMATS = ["markdown", "html", "url"] as const
export type EmbedFormat = (typeof EMBED_FORMATS)[number]

/** A piece of the code and what it is, for its colour. */
export type Token = { text: string; kind: "punct" | "tag" | "attr" | "string" | "url" | "text" }

type EmbedParts = { image: string; page: string; alt: string }

/** The code for a format, cut into coloured pieces; joined, they are exactly the code that is copied. */
export function embedTokens(format: EmbedFormat, { image, page, alt }: EmbedParts): Token[] {
  if (format === "url") return [{ text: image, kind: "url" }]
  if (format === "markdown") {
    return [
      { text: "[![", kind: "punct" },
      { text: alt, kind: "string" },
      { text: "](", kind: "punct" },
      { text: image, kind: "url" },
      { text: ")](", kind: "punct" },
      { text: page, kind: "url" },
      { text: ")", kind: "punct" }
    ]
  }
  const attribute = (name: string, value: string, kind: Token["kind"] = "string"): Token[] => [
    { text: ` ${name}`, kind: "attr" },
    { text: '="', kind: "punct" },
    { text: value, kind },
    { text: '"', kind: "punct" }
  ]
  return [
    { text: "<", kind: "punct" },
    { text: "a", kind: "tag" },
    ...attribute("href", page, "url"),
    { text: ">", kind: "punct" },
    { text: "<", kind: "punct" },
    { text: "img", kind: "tag" },
    ...attribute("src", image, "url"),
    ...attribute("alt", alt),
    ...attribute("width", String(EMBED_WIDTH)),
    { text: " />", kind: "punct" },
    { text: "</", kind: "punct" },
    { text: "a", kind: "tag" },
    { text: ">", kind: "punct" }
  ]
}

/** The picture's address, the page it links to and its alt text; the address has no version, so it stays live. */
export function recapEmbedParts(login: string, name: string, year: number): EmbedParts {
  return {
    image: `${siteConfig.url}${recapOgPath(login)}`,
    page: `${siteConfig.url}/u/${login}/recap`,
    // Names the site and the year, as a README reader sees only this text when the picture fails to load.
    alt: m.recap_embed_alt({ name, year })
  }
}

/** The code to paste, in one format, as one line. */
export function recapEmbedCode(format: EmbedFormat, parts: EmbedParts): string {
  return embedTokens(format, parts)
    .map((token) => token.text)
    .join("")
}
