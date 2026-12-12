import { DECOMPOSE, FONT_3X5 } from "@/constants/bitmap-font.constants"
import type { Accent, BitmapFont } from "@/constants/bitmap-font.constants"

type Glyph = [string, Accent?, Accent?]

/** Letters the font can draw; anything else (another script, an emoji) can't be shown as blocks. */
function toGlyphs(text: string, font: BitmapFont, locale: string): Glyph[] | null {
  const glyphs: Glyph[] = []
  for (const char of text.toLocaleUpperCase(locale)) {
    const parts = DECOMPOSE[char]
    if (parts) {
      glyphs.push(parts)
      continue
    }
    const base = char.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    if (!font.glyphs[base]) return null
    glyphs.push([base])
  }
  return glyphs
}

export type BitmapLayout = { width: number; rows: number; cells: { x: number; y: number }[] }

/**
 * The blocks that draw `text` in the bitmap font, in font units, or `null` when the font can't draw it. `reserve`
 * keeps room for accents even when the text has none, so rows of text line up.
 */
export function layoutBitmapText(
  text: string,
  locale: string,
  { font = FONT_3X5, reserve = false }: { font?: BitmapFont; reserve?: boolean } = {}
): BitmapLayout | null {
  const glyphRows = font.glyphs[" "]?.length ?? 0
  const chars = toGlyphs(text, font, locale)
  if (!chars) return null
  const topRows = font.top.dot.length
  const hasTop = reserve || chars.some((parts) => parts[1] && parts[1] !== "cedilla")
  const hasBottom = reserve || chars.some((parts) => parts[2])
  const offset = hasTop ? topRows : 0
  const rows = offset + glyphRows + (hasBottom ? font.bottom.length : 0)
  const advance = font.width + 1
  const width = Math.max(1, chars.length * advance - 1)
  const cells: { x: number; y: number }[] = []
  chars.forEach(([base, top, bottom], charIndex) => {
    const layers: { rows: string[]; y: number }[] = [{ rows: font.glyphs[base] ?? [], y: offset }]
    if (top && top !== "cedilla") layers.push({ rows: font.top[top], y: 0 })
    if (bottom) layers.push({ rows: font.bottom, y: offset + glyphRows })
    for (const layer of layers) {
      layer.rows.forEach((row, rowIndex) => {
        Array.from(row).forEach((bit, column) => {
          if (bit === "#") cells.push({ x: charIndex * advance + column, y: layer.y + rowIndex })
        })
      })
    }
  })
  return { width, rows, cells }
}
