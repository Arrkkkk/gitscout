import type { ListPlayer } from "@/types/player.types"
import { STYLE_BADGE_SIZE } from "@/constants/badge.constants"
import { SMALL_ROWS } from "@/constants/bitmap-font.constants"
import {
  GITSCOUT_MARK_CELLS,
  GITSCOUT_MARK_PIXELS,
  GITSCOUT_MARK_SVG,
  GITSCOUT_MARK_VIEW_BOX
} from "@/constants/gitscout-mark.constants"
import {
  LEGO_COLORS,
  LEGO_GRID,
  LEGO_PALETTE,
  LEGO_PORTRAIT_COLORS,
  LEGO_RARITY,
  MOSAIC_CELL,
  STUD
} from "@/constants/lego-card.constants"
import {
  PIXEL_CELL,
  PIXEL_COLORS,
  PIXEL_GRID,
  PIXEL_PALETTE,
  PIXEL_RARITY,
  PIXEL_STAT_COLORS
} from "@/constants/pixel-card.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"
import type { BadgeLocale } from "@/schemas/badge.schema"

import type { AvatarCells } from "@/helpers/card/avatar-cells"
import { escapeXml } from "@/helpers/card/badge-svg"
import { layoutBitmapText } from "@/helpers/card/bitmap-layout"
import { mixHex } from "@/helpers/card/color-mix"
import { pixelScenery, SCENE_UNIT } from "@/helpers/card/pixel-scenery"
import {
  fitPixelName,
  legoPortrait,
  loginSeed,
  nameLocale,
  pixelPortrait
} from "@/helpers/card/style-card"
import { statShort, titleText } from "@/helpers/player-text"

/**
 * The pixel and LEGO cards as README badges: the same drawing as the profile, as one SVG the server sends. An SVG
 * inside `<img>` can't load fonts, images or CSS effects, so the photo comes in as cells, the flag as an embedded
 * data address, colours are mixed ahead and text widths are estimated.
 */

/** The card is drawn at its page size and shown smaller in the README. */
const CARD = { width: 320, height: 480 }

export type StyleBadgeInput = {
  player: Pick<
    ListPlayer,
    "login" | "name" | "ovr" | "position" | "rarity" | "stats" | "title" | "verified"
  >
  /** The photo as cells, or `null` when it couldn't be read: the card is drawn without it. */
  avatar: AvatarCells | null
  /** The country flag as a data address, or nothing. */
  flag?: string | undefined
  locale: BadgeLocale
}

const n = (value: number) => Number(value.toFixed(2))

function svgDocument(body: string, defs: string, label: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${STYLE_BADGE_SIZE.width}" height="${STYLE_BADGE_SIZE.height}" viewBox="0 0 ${CARD.width} ${CARD.height}" role="img" aria-label="${escapeXml(label)}"><title>${escapeXml(label)}</title><defs>${defs}</defs>${body}</svg>`
}

function cardLabel(input: StyleBadgeInput): string {
  const { player, locale } = input
  return `${player.name}: ${player.ovr} · ${player.position} · ${titleText(player.title, locale)}`
}

/** Blocks of the bitmap font at `scale`, from (`x`, `y`); the text's size comes back with them. */
function bitmapText(
  text: string,
  {
    x,
    y,
    scale,
    color,
    locale,
    reserve
  }: {
    x: number
    y: number
    scale: number
    color: string
    locale: string
    reserve?: boolean
  }
): { svg: string; width: number; height: number } {
  const layout = layoutBitmapText(text, locale, { reserve })
  if (!layout) {
    // Letters the font can't draw: plain bold monospace in the same height, so nothing is left blank.
    const size = 5 * scale
    return {
      svg: `<text x="${n(x)}" y="${n(y + size)}" font-family="ui-monospace, Menlo, Consolas, monospace" font-weight="700" font-size="${size}" fill="${color}">${escapeXml(text)}</text>`,
      width: text.length * size * 0.6,
      height: size
    }
  }
  const rects = layout.cells
    .map((cell) => `<rect x="${cell.x}" y="${cell.y}" width="1" height="1"/>`)
    .join("")
  return {
    svg: `<g transform="translate(${n(x)} ${n(y)}) scale(${scale})" fill="${color}" shape-rendering="crispEdges">${rects}</g>`,
    width: layout.width * scale,
    height: layout.rows * scale
  }
}

/** The bitmap text's size without drawing it. */
function bitmapSize(text: string, scale: number, locale: string, reserve = false) {
  return bitmapText(text, { x: 0, y: 0, scale, color: "", locale, reserve })
}

/** Points of a box with stepped corners, two steps of `step`, the way pixel art rounds a box. */
function steppedBox(
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  fill: string
): string {
  const s = step
  const r = x + w
  const b = y + h
  const points = [
    [x, y + 2 * s],
    [x + s, y + 2 * s],
    [x + s, y + s],
    [x + 2 * s, y + s],
    [x + 2 * s, y],
    [r - 2 * s, y],
    [r - 2 * s, y + s],
    [r - s, y + s],
    [r - s, y + 2 * s],
    [r, y + 2 * s],
    [r, b - 2 * s],
    [r - s, b - 2 * s],
    [r - s, b - s],
    [r - 2 * s, b - s],
    [r - 2 * s, b],
    [x + 2 * s, b],
    [x + 2 * s, b - s],
    [x + s, b - s],
    [x + s, b - 2 * s],
    [x, b - 2 * s]
  ]
  return `<polygon points="${points.map(([px, py]) => `${n(px ?? 0)},${n(py ?? 0)}`).join(" ")}" fill="${fill}"/>`
}

/** Digits three blocks wide and five tall, from (`x`, `y`). */
function digitCells(value: number, x: number, y: number, cell: number) {
  const cells: { x: number; y: number }[] = []
  Array.from(String(value)).forEach((digit, digitIndex) => {
    Array.from(SMALL_ROWS[digit] ?? "").forEach((bit, index) => {
      if (bit !== "1") return
      cells.push({
        x: x + digitIndex * 4 * cell + (index % 3) * cell,
        y: y + Math.floor(index / 3) * cell
      })
    })
  })
  return cells
}

const digitsWidth = (value: number, cell: number) => String(value).length * 4 * cell - cell

/** The pixel card: an old game's character select screen. */
export function pixelBadgeSvg(input: StyleBadgeInput): string {
  const { player, avatar, flag, locale } = input
  const C = PIXEL_COLORS
  const rarity = PIXEL_RARITY[player.rarity]
  const parts: string[] = []
  // The card's frame, then everything else inside it, 8 px in.
  parts.push(steppedBox(0, 0, CARD.width, CARD.height, 8, rarity.frame))
  parts.push(`<g clip-path="url(#inner)"><g transform="translate(8 8)">`)

  parts.push(
    `<g transform="scale(${SCENE_UNIT})" shape-rendering="crispEdges">${pixelScenery(
      rarity.sky,
      loginSeed(player.login)
    )
      .map(
        (rect) =>
          `<rect x="${n(rect.x)}" y="${n(rect.y)}" width="${n(rect.w)}" height="${n(rect.h)}" fill="${rect.fill}"/>`
      )
      .join("")}</g>`
  )

  if (flag) {
    parts.push(steppedBox(16, 80, 34, 24, 2, rarity.frame))
    parts.push(
      `<image x="18" y="82" width="30" height="20" href="${flag}" preserveAspectRatio="none"/>`
    )
  }

  // Rating and level, their column sitting on the rating's baseline.
  const ovrCells = digitCells(player.ovr, 16, 16, 8)
  parts.push(
    `<g fill="${C.yellow}" shape-rendering="crispEdges">${ovrCells
      .map((cell) => `<rect x="${cell.x}" y="${cell.y}" width="8" height="8"/>`)
      .join("")}</g>`
  )
  const columnX = 16 + digitsWidth(player.ovr, 8) + 8
  const level = bitmapSize("LV", 2, "en")
  const position = bitmapSize(player.position, 2, "en")
  const columnTop = 16 + 40 - (level.height + 6 + position.height + 2)
  parts.push(
    bitmapText("LV", { x: columnX, y: columnTop, scale: 2, color: C.grey, locale: "en" }).svg
  )
  parts.push(
    bitmapText(player.position, {
      x: columnX,
      y: columnTop + level.height + 6,
      scale: 2,
      color: C.white,
      locale: "en"
    }).svg
  )

  // The address, right-aligned in the top corner; the frame's colour shows the rarity, as on the plain card.
  const siteY = 22
  const site = bitmapSize("gitscout.io", 2, "en")
  // The logo in blocks before the address, centred on the text's height, as on the site's pixel card.
  const markX = 288 - site.width - 6 - GITSCOUT_MARK_PIXELS[0].length * 2
  const markY = siteY + (site.height - GITSCOUT_MARK_PIXELS.length * 2) / 2
  parts.push(
    `<g fill="${C.yellow}" shape-rendering="crispEdges">${GITSCOUT_MARK_CELLS.map(
      ([x, y]) => `<rect x="${n(markX + x * 2)}" y="${n(markY + y * 2)}" width="2" height="2"/>`
    ).join("")}</g>`
  )
  parts.push(
    bitmapText("gitscout.io", {
      x: 288 - site.width,
      y: siteY,
      scale: 2,
      color: C.yellow,
      locale: "en"
    }).svg
  )

  // The portrait window.
  const portrait = pixelPortrait(avatar, PIXEL_PALETTE, C.white)
  const windowSize = PIXEL_GRID * PIXEL_CELL
  parts.push(steppedBox(64, 72, windowSize + 16, windowSize + 16, 8, rarity.frame))
  parts.push(steppedBox(72, 80, windowSize, windowSize, 4, C.window))
  parts.push(
    `<g shape-rendering="crispEdges">${portrait
      .map((color, index) =>
        color
          ? `<rect x="${72 + (index % PIXEL_GRID) * PIXEL_CELL}" y="${80 + Math.floor(index / PIXEL_GRID) * PIXEL_CELL}" width="${PIXEL_CELL}" height="${PIXEL_CELL}" fill="${color}" stroke="rgb(0 0 0 / 0.22)" stroke-width="0.5"/>`
          : ""
      )
      .join("")}</g>`
  )

  // Name dialog: cursor, name and login centred.
  const name = fitPixelName(player.name)
  const nameLang = nameLocale(player.name)
  const nameSize = bitmapSize(name.text, name.scale, nameLang)
  const login = bitmapSize(`@${player.login}`, 2, "en")
  const rowH = Math.max(12, nameSize.height)
  const dialogH = 16 + rowH + 8 + login.height + 14
  parts.push(dialog(16, 260, 272, dialogH))
  const rowW = 8 + 8 + nameSize.width
  const rowX = 152 - rowW / 2
  parts.push(
    `<g fill="${C.yellow}" shape-rendering="crispEdges"><rect x="${n(rowX)}" y="${n(276 + rowH / 2 - 6)}" width="4" height="12"/><rect x="${n(rowX + 4)}" y="${n(276 + rowH / 2 - 2)}" width="4" height="4"/></g>`
  )
  parts.push(
    bitmapText(name.text, {
      x: rowX + 16,
      y: 276 + (rowH - nameSize.height) / 2,
      scale: name.scale,
      color: C.white,
      locale: nameLang
    }).svg
  )
  parts.push(
    bitmapText(`@${player.login}`, {
      x: 152 - login.width / 2,
      y: 276 + rowH + 8,
      scale: 2,
      color: C.grey,
      locale: "en"
    }).svg
  )

  // Stats: two columns of label, bar and value.
  parts.push(dialog(16, 344, 272, 82))
  STAT_ORDER.forEach((key, index) => {
    const column = index % 2
    const row = Math.floor(index / 2)
    const x = 32 + column * 128
    const y = 358 + row * 20
    const short = statShort(key, locale)
    const labelBox = bitmapSize(short, 2, locale, true)
    parts.push(
      bitmapText(short, {
        x,
        y: y + 7 - labelBox.height / 2,
        scale: 2,
        color: C.grey,
        locale,
        reserve: true
      }).svg
    )
    const value = player.stats[key].value
    const filled = Math.round(value / 10)
    parts.push(
      `<g shape-rendering="crispEdges">${Array.from(
        { length: 10 },
        (_, bar) =>
          `<rect x="${x + 30 + bar * 5}" y="${y + 3}" width="4" height="8" fill="${bar < filled ? PIXEL_STAT_COLORS[key] : C.barEmpty}"/>`
      ).join("")}</g>`
    )
    const valueBox = bitmapSize(String(value), 2, "en")
    parts.push(
      bitmapText(String(value), {
        x: x + 112 - valueBox.width,
        y: y + 7 - valueBox.height / 2,
        scale: 2,
        color: C.white,
        locale: "en"
      }).svg
    )
  })

  const title = titleText(player.title, locale)
  const titleSize = bitmapSize(title, 2, locale, true)
  parts.push(
    bitmapText(title, {
      x: 152 - titleSize.width / 2,
      y: 448 - titleSize.height,
      scale: 2,
      color: C.white,
      locale,
      reserve: true
    }).svg
  )
  parts.push(`</g></g>`)

  const inner = steppedBox(8, 8, CARD.width - 16, CARD.height - 16, 8, "#000").replace(
    ' fill="#000"',
    ""
  )
  return svgDocument(parts.join(""), `<clipPath id="inner">${inner}</clipPath>`, cardLabel(input))

  /** A game dialog box: dark fill inside a white pixel border. */
  function dialog(x: number, y: number, w: number, h: number) {
    return `${steppedBox(x, y, w, h, 2, C.white)}<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" fill="${C.ink}"/>`
  }
}

/** The font the LEGO card's printed tiles fall back to inside `<img>`, where the site's font can't load. */
const LEGO_FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"

/** Rough width of bold text: no font can be measured on the server. */
const textWidth = (text: string, size: number, factor = 0.62) => text.length * size * factor

/** Text cut with an ellipsis to fit `max` px. */
function fitText(text: string, size: number, max: number, factor?: number) {
  if (textWidth(text, size, factor) <= max) return text
  const chars = Array.from(text)
  while (chars.length > 1 && textWidth(`${chars.join("")}…`, size, factor) > max) chars.pop()
  return `${chars.join("")}…`
}

/** A stud tile pattern: flat colour, a lighter round top, a small shine and a soft shadow under it. */
function studPattern(id: string, color: string, size: number, offset: number, strength = 1) {
  const r = size * 0.31
  const c = size / 2
  return `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" x="${offset}" y="${offset}"><rect width="${size}" height="${size}" fill="${color}"/><circle cx="${c}" cy="${n(c + size * 0.1)}" r="${n(r + 0.8)}" fill="#000" fill-opacity="${n(0.2 * strength)}"/><circle cx="${c}" cy="${c}" r="${n(r)}" fill="${mixHex(color, 100 - 12 * strength, "#ffffff")}"/><circle cx="${n(size * 0.42)}" cy="${n(size * 0.36)}" r="${n(r * 0.4)}" fill="#fff" fill-opacity="${n(0.55 * strength)}"/></pattern>`
}

/** A smooth printed tile: flat top, a light upper edge and a shadow where it stands on the studs. */
function tileRect(x: number, y: number, w: number, h: number, color: string, radius = 4) {
  return `<rect x="${n(x)}" y="${n(y + 2)}" width="${n(w)}" height="${n(h)}" rx="${radius}" fill="#000" fill-opacity="0.13"/><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${radius}" fill="${color}"/><rect x="${n(x + radius / 2)}" y="${n(y)}" width="${n(w - radius)}" height="1" fill="#fff" fill-opacity="0.7"/>`
}

function legoText(
  text: string,
  x: number,
  y: number,
  size: number,
  {
    anchor = "start",
    spacing = 0,
    mono = false
  }: { anchor?: string; spacing?: number; mono?: boolean } = {}
) {
  const family = mono ? "ui-monospace, Menlo, Consolas, monospace" : LEGO_FONT
  return `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-weight="900" font-size="${size}" letter-spacing="${spacing}" text-anchor="${anchor}" dominant-baseline="central" fill="${LEGO_COLORS.ink}">${escapeXml(text)}</text>`
}

/** The card rebuilt in LEGO, seen from above. */
export function legoBadgeSvg(input: StyleBadgeInput): string {
  const { player, avatar, flag, locale } = input
  const C = LEGO_COLORS
  const colors = LEGO_RARITY[player.rarity]
  const parts: string[] = []
  const defs: string[] = [
    studPattern("frame", colors.frame, STUD, 0),
    studPattern("plate", colors.plate, STUD, 16, 0.45)
  ]

  // Frame: a plate 5 px in, with every outer stud a round bump on its rim.
  parts.push(`<rect x="5" y="5" width="310" height="470" rx="2" fill="url(#frame)"/>`)
  const ring: string[] = []
  for (let x = 0; x < 20; x++)
    ring.push(
      `<circle cx="${x * 16 + 8}" cy="8" r="8"/>`,
      `<circle cx="${x * 16 + 8}" cy="472" r="8"/>`
    )
  for (let y = 1; y < 29; y++)
    ring.push(
      `<circle cx="8" cy="${y * 16 + 8}" r="8"/>`,
      `<circle cx="312" cy="${y * 16 + 8}" r="8"/>`
    )
  parts.push(`<g fill="url(#frame)">${ring.join("")}</g>`)
  parts.push(`<rect x="16" y="16" width="288" height="448" rx="8" fill="url(#plate)"/>`)
  parts.push(
    `<rect x="16" y="16" width="288" height="448" rx="8" fill="none" stroke="#000" stroke-opacity="0.12" stroke-width="1.5"/>`
  )

  // Rating in black bricks.
  const ovr = digitCells(player.ovr, 24, 24, 11)
  defs.push(studPattern("number", C.number, 11, 24))
  parts.push(
    ovr
      .map(
        (cell) =>
          `<rect x="${cell.x}" y="${cell.y}" width="11" height="11" rx="2" fill="url(#number)"/><rect x="${cell.x}" y="${cell.y + 9}" width="11" height="2" fill="#000" fill-opacity="0.35"/>`
      )
      .join("")
  )

  const positionW = textWidth(player.position, 11, 0.74) + 16
  parts.push(tileRect(24, 88, positionW, 20, colors.tile))
  parts.push(legoText(player.position.toLocaleUpperCase("en"), 32, 98, 11, { spacing: 1.1 }))
  if (flag) {
    parts.push(tileRect(24, 116, 34, 24, colors.tile))
    parts.push(
      `<image x="26" y="118" width="30" height="20" href="${flag}" preserveAspectRatio="none"/>`
    )
  }

  // The round mosaic, a run of same-coloured cells drawn as one strip of studs.
  const cells = legoPortrait(avatar, {
    grid: LEGO_GRID,
    palette: LEGO_PALETTE,
    colors: LEGO_PORTRAIT_COLORS,
    ring: colors.frame,
    sky: C.sky
  })
  const left = (CARD.width - LEGO_GRID * MOSAIC_CELL) / 2
  const top = 104
  const patternIds = new Map<string, string>()
  const runs: string[] = []
  for (let index = 0; index < cells.length;) {
    const first = cells[index]
    if (!first) break
    let length = 1
    while (
      cells[index + length]?.y === first.y &&
      cells[index + length]?.color === first.color &&
      cells[index + length]?.x === first.x + length
    ) {
      length++
    }
    let id = patternIds.get(first.color)
    if (!id) {
      id = `m${patternIds.size}`
      patternIds.set(first.color, id)
      defs.push(studPattern(id, first.color, MOSAIC_CELL, left))
    }
    runs.push(
      `<rect x="${left + first.x * MOSAIC_CELL}" y="${top + first.y * MOSAIC_CELL}" width="${length * MOSAIC_CELL}" height="${MOSAIC_CELL}" fill="url(#${id})"/>`
    )
    index += length
  }
  parts.push(`<g shape-rendering="crispEdges">${runs.join("")}</g>`)

  // Name and login tiles, centred.
  const nameText = fitText(player.name, 18, 230, 0.6)
  const nameW = textWidth(nameText, 18, 0.6) + (player.verified ? 22 : 0) + 24
  const nameX = 160 - nameW / 2
  parts.push(tileRect(nameX, 304, nameW, 27, colors.tile))
  parts.push(
    `<text x="${n(nameX + 12)}" y="318" font-family="${LEGO_FONT}" font-weight="900" font-size="18" dominant-baseline="central" fill="${C.ink}" lang="${nameLocale(player.name)}">${escapeXml(nameText)}</text>`
  )
  if (player.verified) {
    const vx = nameX + nameW - 12 - 16
    parts.push(
      `<g transform="translate(${n(vx)} 310) scale(${16 / 24})"><path fill="#1d9bf0" d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`
    )
  }
  const loginText = fitText(`@${player.login}`, 11, 240, 0.62)
  const loginW = textWidth(loginText, 11, 0.62) + 16
  parts.push(tileRect(160 - loginW / 2, 337, loginW, 18, colors.tile))
  parts.push(legoText(loginText, 160, 346, 11, { anchor: "middle", mono: true }))

  parts.push(tileRect(24, 362, 272, 4, colors.frame, 2))

  // Stats: printed labels over values built from small plates.
  STAT_ORDER.forEach((key, index) => {
    const x = 24 + index * 46
    parts.push(tileRect(x, 372, 42, 44, colors.tile))
    parts.push(
      legoText(statShort(key, locale).toLocaleUpperCase(locale), x + 21, 384, 10, {
        anchor: "middle"
      })
    )
    const value = player.stats[key].value
    const width = digitsWidth(value, 3.5)
    parts.push(
      `<g fill="${C.number}">${digitCells(value, x + 21 - width / 2, 393, 3.5)
        .map((cell) => `<rect x="${n(cell.x)}" y="${n(cell.y)}" width="3.5" height="3.5" rx="1"/>`)
        .join("")}</g>`
    )
  })

  const title = fitText(titleText(player.title, locale), 11, 170)
  parts.push(tileRect(24, 428, textWidth(title, 11) + 16, 25, colors.tile))
  parts.push(legoText(title, 32, 440.5, 11))
  // The line logo (12px) and a 4px gap before the address, as on the site's LEGO card.
  const siteW = textWidth("gitscout.io", 11) + 16 + 16
  parts.push(tileRect(296 - siteW, 428, siteW, 25, colors.tile))
  parts.push(
    `<svg x="${n(296 - siteW + 8)}" y="434.5" width="12" height="12" viewBox="${GITSCOUT_MARK_VIEW_BOX}" color="${C.ink}">${GITSCOUT_MARK_SVG}</svg>`
  )
  parts.push(legoText("gitscout.io", 296 - siteW + 24, 440.5, 11))

  return svgDocument(parts.join(""), defs.join(""), cardLabel(input))
}
