import type { CSSProperties, Ref } from "react"

import type { ListPlayer } from "@/types/player.types"
import { SMALL_ROWS } from "@/constants/bitmap-font.constants"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import {
  LEGO_COLORS,
  LEGO_GRID,
  LEGO_PALETTE,
  LEGO_PORTRAIT_COLORS,
  LEGO_RARITY,
  MOSAIC_CELL,
  STUD
} from "@/constants/lego-card.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"

import { legoPortrait, nameLocale } from "@/helpers/card/style-card"
import { countryName, playerCountry } from "@/helpers/player-country"
import { rarityLabel, statShort, titleText } from "@/helpers/player-text"

import { useAvatarCells } from "@/hooks/use-avatar-cells"

import { FlagImage } from "@/components/shared/FlagImage"
import { VerifiedMark } from "@/components/shared/icons/VerifiedMark"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const C = LEGO_COLORS

/**
 * Studs seen from above, one per `size` square: a lighter round top, a small shine and a soft shadow below it.
 * `strength` fades them for the baseplate, where they sit behind the tiles.
 */
function studs(color: string, size: number, strength = 1): CSSProperties {
  const r = size * 0.31
  return {
    backgroundColor: color,
    backgroundImage: [
      `radial-gradient(circle at 42% 36%, rgb(255 255 255 / ${0.55 * strength}) 0 ${r * 0.32}px, transparent ${r * 0.62}px)`,
      `radial-gradient(circle at 50% 50%, color-mix(in oklab, ${color} ${100 - 12 * strength}%, white) 0 ${r}px, transparent ${r + 0.6}px)`,
      `radial-gradient(circle at 50% 60%, rgb(0 0 0 / ${0.24 * strength}) 0 ${r + 0.5}px, transparent ${r + 1.6}px)`
    ].join(", "),
    backgroundSize: `${size}px ${size}px`
  }
}

/** A smooth tile laid on the plate: flat top, a light upper edge and a shadow where it stands on the studs. */
function tile(color: string): CSSProperties {
  return {
    backgroundColor: color,
    borderRadius: 4,
    boxShadow: [
      "0 2px 0 rgb(0 0 0 / 0.13)",
      "0 3px 5px rgb(0 0 0 / 0.1)",
      "inset 0 1px 0 rgb(255 255 255 / 0.7)",
      "inset 0 -1px 0 rgb(0 0 0 / 0.06)"
    ].join(", ")
  }
}

/** The card's size in studs. */
const STUDS_X = 20
const STUDS_Y = 30
/** How far the flat edge sits inside the outer studs, in px: the studs bulge past it into a scalloped rim. */
const RIM = 5

/** Centres of the outer ring of studs, clockwise from the top left. */
const RING = [
  ...Array.from({ length: STUDS_X }, (_, x) => ({ x, y: 0 })),
  ...Array.from({ length: STUDS_Y - 2 }, (_, y) => ({ x: STUDS_X - 1, y: y + 1 })),
  ...Array.from({ length: STUDS_X }, (_, x) => ({ x, y: STUDS_Y - 1 })),
  ...Array.from({ length: STUDS_Y - 2 }, (_, y) => ({ x: 0, y: y + 1 }))
]

/** One stud of a printed digit, in px. */
const DIGIT_STUD = 3.5

/**
 * A number laid out in tiny studs on the tile, three wide and five tall per digit, the way a LEGO mosaic writes
 * it; the screen reader gets the plain number.
 */
function StudNumber({
  value,
  color,
  cell = DIGIT_STUD
}: {
  value: number
  color: string
  cell?: number
}) {
  // Big enough to show a stud on each piece; small ones only catch a dot of light.
  const piece = (): CSSProperties =>
    cell >= 8
      ? {
          ...studs(color, cell),
          borderRadius: 2,
          boxShadow: "inset 0 -2px 0 rgb(0 0 0 / 0.35), inset 0 1px 0 rgb(255 255 255 / 0.12)"
        }
      : {
          background: color,
          borderRadius: 1,
          backgroundImage:
            "radial-gradient(circle at 40% 35%, rgb(255 255 255 / 0.35) 0 0.6px, transparent 1.2px)"
        }
  return (
    <span role="img" aria-label={String(value)} className="flex" style={{ gap: cell }}>
      {Array.from(String(value)).map((digit, digitIndex) => (
        <span
          key={`${digitIndex}-${digit}`}
          className="grid"
          style={{ gridTemplateColumns: `repeat(3, ${cell}px)`, gridAutoRows: cell }}
        >
          {Array.from(SMALL_ROWS[digit] ?? "").map((bit, index) => (
            <span key={index} style={bit === "1" ? piece() : undefined} />
          ))}
        </span>
      ))}
    </span>
  )
}

type LegoCardProps = { player: ListPlayer; ref?: Ref<HTMLElement> }

/**
 * The card rebuilt in LEGO, seen from above: a studded frame in the rarity's color around a pale baseplate,
 * smooth printed tiles for the text and the photo as a round brick mosaic. Drawn only in the browser and only on
 * the profile; link previews keep the real card. The README badge draws the same card as SVG on the server
 * (`style-badge-svg`).
 */
export function LegoCard({ player, ref }: LegoCardProps) {
  const locale = getLocale()
  const colors = LEGO_RARITY[player.rarity]
  const avatar = useAvatarCells(player.avatarUrl, LEGO_GRID)
  const cells = legoPortrait(avatar, {
    grid: LEGO_GRID,
    palette: LEGO_PALETTE,
    colors: LEGO_PORTRAIT_COLORS,
    ring: colors.frame,
    sky: C.sky
  })
  const country = playerCountry(player)
  const title = titleText(player.title)
  const size = LEGO_GRID * MOSAIC_CELL
  const plate = studs(colors.plate, STUD, 0.45)

  return (
    <figure
      ref={ref}
      data-rarity={player.rarity}
      className="relative h-120 w-80 shrink-0 max-[351px]:[zoom:0.9]"
      // The shadow follows the scalloped rim, which a box shadow can't.
      style={{
        filter: "drop-shadow(0 1px 0 rgb(0 0 0 / 0.25)) drop-shadow(0 8px 12px rgb(0 0 0 / 0.3))"
      }}
    >
      {/* The frame: a flat plate a little inside the edge, with each outer stud a round bump on its rim. */}
      <div
        aria-hidden
        className="absolute rounded-sm"
        style={{
          inset: RIM,
          ...studs(colors.frame, STUD),
          backgroundPosition: `-${RIM}px -${RIM}px`
        }}
      />
      {RING.map((cell) => (
        <span
          key={`${cell.x}-${cell.y}`}
          aria-hidden
          className="absolute rounded-full"
          style={{
            left: cell.x * STUD,
            top: cell.y * STUD,
            width: STUD,
            height: STUD,
            ...studs(colors.frame, STUD),
            boxShadow: "inset 0 -1.5px 0 rgb(0 0 0 / 0.12)"
          }}
        />
      ))}
      <figcaption className="sr-only">
        {m.card_caption({
          name: player.name,
          ovr: player.ovr,
          position: player.position,
          title
        })}
      </figcaption>

      {/* The baseplate inside the frame: faint studs and the seams of the 2×1 plates it is laid from. */}
      <div
        aria-hidden
        className="absolute inset-4 rounded-lg"
        style={{
          ...plate,
          backgroundImage: `linear-gradient(rgb(0 0 0 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(0 0 0 / 0.045) 1px, transparent 1px), ${plate.backgroundImage}`,
          backgroundSize: `${STUD * 2}px ${STUD}px, ${STUD * 2}px ${STUD}px, ${STUD}px ${STUD}px`,
          boxShadow: "inset 0 2px 4px rgb(0 0 0 / 0.18)"
        }}
      />

      <div aria-hidden className="absolute inset-0" style={{ color: C.ink }}>
        <span
          className="absolute top-6 left-6"
          style={{ filter: "drop-shadow(0 3px 3px rgb(0 0 0 / 0.25))" }}
        >
          <StudNumber value={player.ovr} color={C.number} cell={11} />
        </span>
        <span
          lang="en"
          className="absolute top-[88px] left-6 px-2 py-0.5 text-[11px] font-black tracking-widest uppercase"
          style={tile(colors.tile)}
        >
          {player.position}
        </span>
        {country ? (
          // Eager: the card is also captured off screen, where a lazy flag may never load.
          <span className="absolute top-[116px] left-6 p-0.5" style={tile(colors.tile)}>
            <FlagImage
              src={COUNTRY_FLAG_URLS[country]}
              label={countryName(country)}
              title={countryName(country)}
              loading="eager"
              className="block h-5 w-auto rounded-[2px]"
            />
          </span>
        ) : null}

        <span
          lang={locale}
          className="absolute top-6 right-6 rounded-lg px-3 py-1.5 text-xs font-black tracking-wider uppercase"
          style={{
            ...tile(colors.frame),
            boxShadow: `${tile(colors.frame).boxShadow}, inset 0 0 0 1px rgb(0 0 0 / 0.08)`
          }}
        >
          {rarityLabel(player.rarity)}
        </span>

        {/* The portrait: one stud per cell, bricks seen from above. */}
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            top: 104,
            width: size,
            height: size,
            filter: "drop-shadow(0 2px 2px rgb(0 0 0 / 0.25))"
          }}
        >
          {cells.map((cell) => (
            <span
              key={`${cell.x}-${cell.y}`}
              className="absolute"
              style={{
                left: cell.x * MOSAIC_CELL,
                top: cell.y * MOSAIC_CELL,
                width: MOSAIC_CELL,
                height: MOSAIC_CELL,
                ...studs(cell.color, MOSAIC_CELL),
                boxShadow: "inset 0 0 0 0.5px rgb(0 0 0 / 0.12)"
              }}
            />
          ))}
        </div>

        <div className="absolute inset-x-6 top-[304px] flex flex-col items-center gap-1.5">
          <span
            className="flex max-w-full items-center gap-1.5 px-3 py-0.5 text-lg leading-tight font-black"
            style={tile(colors.tile)}
          >
            <span lang={nameLocale(player.name)} className="truncate">
              {player.name}
            </span>
            {player.verified ? (
              <VerifiedMark size={16} color="#1d9bf0" label={m.verified_label()} />
            ) : null}
          </span>
          <span
            className="max-w-full truncate px-2 py-px font-mono text-[11px] font-bold"
            style={tile(colors.tile)}
          >
            @{player.login}
          </span>
        </div>

        {/* A row of thin bricks in the frame's color between the name and the stats. */}
        <div
          className="absolute inset-x-6 top-[362px] h-1 rounded-full"
          style={tile(colors.frame)}
        />

        <div className="absolute inset-x-6 top-[372px] grid grid-cols-6 gap-1">
          {STAT_ORDER.map((key) => (
            <span key={key} className="flex flex-col items-center py-1.5" style={tile(colors.tile)}>
              <span lang={locale} className="text-[10px] leading-none font-black uppercase">
                {statShort(key)}
              </span>
              <span className="mt-1">
                <StudNumber value={player.stats[key].value} color={C.number} />
              </span>
            </span>
          ))}
        </div>

        <div className="absolute inset-x-6 top-[428px] flex items-center justify-between gap-2 text-[11px] font-black">
          <span lang={locale} className="min-w-0 truncate px-2 py-1" style={tile(colors.tile)}>
            {title}
          </span>
          <span className="shrink-0 px-2 py-1" style={tile(colors.tile)}>
            gitscout.io
          </span>
        </div>
      </div>
    </figure>
  )
}
