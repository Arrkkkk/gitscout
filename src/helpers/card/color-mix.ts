/**
 * `share` percent of `color` mixed into `base`, as hex: CSS `color-mix` in sRGB, worked out ahead so an SVG opened
 * inside `<img>` (a README badge) draws the same colour as the page.
 */
export function mixHex(color: string, share: number, base: string): string {
  const parse = (hex: string) => {
    const value = Number.parseInt(hex.slice(1, 7), 16)
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255] as const
  }
  const a = parse(color)
  const b = parse(base)
  const t = share / 100
  return `#${[0, 1, 2]
    .map((i) => Math.round((a[i] ?? 0) * t + (b[i] ?? 0) * (1 - t)))
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`
}
