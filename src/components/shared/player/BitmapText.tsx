import { FONT_3X5 } from "@/constants/bitmap-font.constants"
import type { BitmapFont } from "@/constants/bitmap-font.constants"

import { layoutBitmapText } from "@/helpers/card/bitmap-layout"

type BitmapTextProps = {
  text: string
  scale: number
  color: string
  /** Case rules for uppercasing: Turkish keeps i → İ. */
  locale: string
  font?: BitmapFont
  /** Keep room for accents even when the text has none, so rows line up. */
  reserve?: boolean
}

/**
 * Text drawn as square blocks, like an old game screen, as one crisp SVG. Text the font can't draw falls back to
 * plain bold monospace in the same color and height, so no name is ever left blank.
 */
export function BitmapText({
  text,
  scale,
  color,
  locale,
  font = FONT_3X5,
  reserve
}: BitmapTextProps) {
  const layout = layoutBitmapText(text, locale, { font, reserve })
  if (!layout) {
    return (
      <span
        className="block truncate font-mono leading-none font-bold"
        style={{ color, fontSize: (font.glyphs[" "]?.length ?? 0) * scale }}
      >
        {text}
      </span>
    )
  }
  const { width, rows, cells } = layout
  return (
    <svg
      role="img"
      aria-label={text}
      width={width * scale}
      height={rows * scale}
      viewBox={`0 0 ${width} ${rows}`}
      shapeRendering="crispEdges"
      className="block shrink-0"
    >
      {cells.map((cell) => (
        <rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width={1} height={1} fill={color} />
      ))}
    </svg>
  )
}
