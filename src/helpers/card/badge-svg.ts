import type { Rarity } from "@/types/player.types"

/** Color of the right panel: the card's rarity, or neutral gray for an unranked user. */
type BadgeTone = Rarity | "none"

type BadgeInput = { label: string; value: string; tone: BadgeTone }

const TONES: Record<BadgeTone, { fill: string; ink: string }> = {
  icon: { fill: "#26242b", ink: "#f6dc8c" },
  gold: { fill: "#e6b843", ink: "#2e2100" },
  silver: { fill: "#c2c9d2", ink: "#161b22" },
  bronze: { fill: "#e3b68c", ink: "#2b1406" },
  none: { fill: "#6e7681", ink: "#ffffff" }
}

const HEIGHT = 20
const FONT_SIZE = 10
const PADDING_X = 7
/**
 * The image is opened inside `<img>`, so a web font can't load; in a monospace font each character is about
 * 0.6 em, so the width is computed without measuring.
 */
const CHAR_WIDTH = FONT_SIZE * 0.6

export const escapeXml = (text: string) =>
  text.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`)

const partWidth = (text: string) => Math.ceil(text.length * CHAR_WIDTH + PADDING_X * 2)

/** Pixel size of the badge `renderBadgeSvg` draws, so an `<img>` can reserve its space before it decodes. */
export function badgeSvgSize({ label, value }: Pick<BadgeInput, "label" | "value">) {
  return { width: partWidth(label) + partWidth(value), height: HEIGHT }
}

/**
 * shields.io-style two-panel README badge; brand on the left, score and rarity name on the right.
 * A thin light border keeps the dark panels from blending into the page background on the dark GitHub theme.
 */
export function renderBadgeSvg({ label, value, tone }: BadgeInput): string {
  const { fill, ink } = TONES[tone]
  const left = partWidth(label)
  const right = partWidth(value)
  const { width } = badgeSvgSize({ label, value })
  const textY = HEIGHT / 2 + FONT_SIZE * 0.35
  const title = escapeXml(`${label}: ${value}`)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${title}"><title>${title}</title><clipPath id="r"><rect width="${width}" height="${HEIGHT}" rx="3"/></clipPath><g clip-path="url(#r)"><rect width="${left}" height="${HEIGHT}" fill="#161b22"/><rect x="${left}" width="${right}" height="${HEIGHT}" fill="${fill}"/></g><rect x="0.5" y="0.5" width="${width - 1}" height="${HEIGHT - 1}" rx="2.5" fill="none" stroke="#ffffff" stroke-opacity="0.14"/><g font-family="'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="${FONT_SIZE}" font-weight="700" text-anchor="middle"><text x="${left / 2}" y="${textY}" fill="#ffffff">${escapeXml(label)}</text><text x="${left + right / 2}" y="${textY}" fill="${ink}">${escapeXml(value)}</text></g></svg>`
}
