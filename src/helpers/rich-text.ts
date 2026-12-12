export type RichInline =
  | { kind: "text"; value: string }
  | { kind: "strong"; value: string }
  | { kind: "em"; value: string }
  | { kind: "code"; value: string }
  | { kind: "link"; value: string; href: string }
  | { kind: "verified" }

export type RichBlock =
  | { kind: "paragraph"; content: RichInline[] }
  | { kind: "list"; items: RichInline[][] }
  | { kind: "note"; content: RichInline[] }

const INLINE_PATTERN = /(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\(\/(?!\/)[^)\s]*\)|:verified:)/
/** An internal link: `[label](/path)`. Only site paths, so translations can never point elsewhere. */
const LINK_PATTERN = /^\[([^\]]+)\]\((\/(?!\/)[^)\s]*)\)$/

/**
 * Splits `**bold**`, `_italic_`, `` `code` ``, `[label](/path)` and `:verified:` marks out of a line; anything
 * else stays plain text.
 */
export function parseInline(line: string): RichInline[] {
  return line
    .split(INLINE_PATTERN)
    .filter(Boolean)
    .map((part): RichInline => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return { kind: "strong", value: part.slice(2, -2) }
      }
      if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
        return { kind: "em", value: part.slice(1, -1) }
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return { kind: "code", value: part.slice(1, -1) }
      }
      // The verified check mark, drawn as the same icon the cards use.
      if (part === ":verified:") return { kind: "verified" }
      const link = LINK_PATTERN.exec(part)
      if (link?.[1] && link[2]) return { kind: "link", value: link[1], href: link[2] }
      return { kind: "text", value: part }
    })
}

/**
 * Turns the small markup used in translated long-form answers into blocks: lines starting with
 * "- " form a list, lines starting with "> " form a note, and every other line is a paragraph.
 */
export function parseRichText(text: string): RichBlock[] {
  const blocks: RichBlock[] = []
  for (const raw of text.split("\n")) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith("- ")) {
      const item = parseInline(line.slice(2))
      const last = blocks.at(-1)
      if (last?.kind === "list") last.items.push(item)
      else blocks.push({ kind: "list", items: [item] })
    } else if (line.startsWith("> ")) {
      blocks.push({ kind: "note", content: parseInline(line.slice(2)) })
    } else {
      blocks.push({ kind: "paragraph", content: parseInline(line) })
    }
  }
  return blocks
}
