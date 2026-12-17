import type { CSSProperties, Ref } from "react"

import type { ListPlayer } from "@/types/player.types"
import { SMALL_ROWS } from "@/constants/bitmap-font.constants"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import {
  PIXEL_CELL,
  PIXEL_COLORS,
  PIXEL_GRID,
  PIXEL_PALETTE,
  PIXEL_RARITY,
  PIXEL_STAT_COLORS
} from "@/constants/pixel-card.constants"
import { STAT_ORDER } from "@/constants/scoring.constants"

import { fitPixelName, loginSeed, nameLocale, pixelPortrait } from "@/helpers/card/style-card"
import { countryName, playerCountry } from "@/helpers/player-country"
import { rarityLabel, statShort, titleText } from "@/helpers/player-text"

import { useAvatarCells } from "@/hooks/use-avatar-cells"

import { FlagImage } from "@/components/shared/FlagImage"
import { PixelGitscoutMark } from "@/components/shared/icons/PixelGitscoutMark"
import { BitmapText } from "@/components/shared/player/BitmapText"
import { PixelScenery } from "@/components/shared/player/PixelScenery"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const C = PIXEL_COLORS

/** Stepped corners, two steps of `step` px, the way pixel art rounds a box. */
function stepped(step: number): string {
  const s = (n: number) => `${n * step}px`
  const e = (n: number) => `calc(100% - ${n * step}px)`
  return `polygon(0 ${s(2)},${s(1)} ${s(2)},${s(1)} ${s(1)},${s(2)} ${s(1)},${s(2)} 0,${e(2)} 0,${e(2)} ${s(1)},${e(1)} ${s(1)},${e(1)} ${s(2)},100% ${s(2)},100% ${e(2)},${e(1)} ${e(2)},${e(1)} ${e(1)},${e(2)} ${e(1)},${e(2)} 100%,${s(2)} 100%,${s(2)} ${e(1)},${s(1)} ${e(1)},${s(1)} ${e(2)},0 ${e(2)})`
}

/** A game dialog box: dark fill, white pixel border. */
const DIALOG: CSSProperties = {
  background: C.ink,
  boxShadow: `inset 0 0 0 4px ${C.white}, inset 0 0 0 6px ${C.ink}`,
  clipPath: stepped(2)
}

/** A faint line between cells, so the portrait reads as blocks. */
const SEAM = "inset 0 0 0 0.5px rgb(0 0 0 / 0.22)"

/** Big digits built from blocks, three wide and five tall. */
function BlockNumber({ value, cell, color }: { value: number; cell: number; color: string }) {
  return (
    <div role="img" aria-label={String(value)} className="flex" style={{ gap: cell }}>
      {Array.from(String(value)).map((digit, digitIndex) => (
        <div
          key={`${digitIndex}-${digit}`}
          className="grid"
          style={{ gridTemplateColumns: `repeat(3, ${cell}px)`, gridAutoRows: cell }}
        >
          {Array.from(SMALL_ROWS[digit] ?? "").map((bit, index) => (
            <span key={index} style={bit === "1" ? { background: color } : undefined} />
          ))}
        </div>
      ))}
    </div>
  )
}

type PixelCardProps = { player: ListPlayer; ref?: Ref<HTMLElement> }

/**
 * The player as an old game's character select screen: the photo turned into big pixels, the name in a dialog
 * box, stats as bars. Drawn in the browser on the profile; link previews keep the real card. The README badge draws the same card as SVG on the server (`style-badge-svg`).
 */
export function PixelCard({ player, ref }: PixelCardProps) {
  const locale = getLocale()
  const rarity = PIXEL_RARITY[player.rarity]
  const avatar = useAvatarCells(player.avatarUrl, PIXEL_GRID)
  const portrait = pixelPortrait(avatar, PIXEL_PALETTE, C.white)
  const country = playerCountry(player)
  const name = fitPixelName(player.name)
  const title = titleText(player.title)

  return (
    <figure
      ref={ref}
      data-rarity={player.rarity}
      className="relative h-120 w-80 shrink-0 p-2 max-[351px]:[zoom:0.9]"
      style={{ clipPath: stepped(8), background: rarity.frame }}
    >
      <figcaption className="sr-only">
        {m.card_caption({
          name: player.name,
          ovr: player.ovr,
          position: player.position,
          title
        })}
      </figcaption>
      <div
        aria-hidden
        className="relative size-full overflow-hidden"
        style={{ clipPath: stepped(8), background: rarity.sky }}
      >
        <PixelScenery sky={rarity.sky} seed={loginSeed(player.login)} />
        {country ? (
          // Eager: the card is also captured off screen, where a lazy flag may never load.
          <span
            className="absolute top-20 left-4 p-0.5"
            style={{ background: rarity.frame, clipPath: stepped(2) }}
          >
            <FlagImage
              src={COUNTRY_FLAG_URLS[country]}
              label={countryName(country)}
              title={countryName(country)}
              loading="eager"
              className="block h-5 w-auto [image-rendering:pixelated]"
            />
          </span>
        ) : null}

        <div className="absolute top-4 left-4 flex items-end gap-2">
          <BlockNumber value={player.ovr} cell={8} color={C.yellow} />
          <div className="flex flex-col gap-1.5 pb-0.5">
            <BitmapText text="LV" scale={2} color={C.grey} locale="en" />
            <BitmapText text={player.position} scale={2} color={C.white} locale="en" />
          </div>
        </div>
        {/* The frame's colour shows the rarity, as on the plain card; only screen readers hear its name. */}
        <span className="sr-only">{rarityLabel(player.rarity)}</span>
        <div className="absolute top-5.5 right-4 flex flex-col items-end gap-2">
          {/* The only hint, on a downloaded picture, of where the card comes from. */}
          <div className="flex items-center gap-1.5">
            <PixelGitscoutMark scale={2} color={C.yellow} />
            <BitmapText text="gitscout.io" scale={2} color={C.yellow} locale="en" />
          </div>
        </div>

        <div
          className="absolute top-18 left-16 p-2"
          style={{ background: rarity.frame, clipPath: stepped(8) }}
        >
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${PIXEL_GRID}, ${PIXEL_CELL}px)`,
              gridAutoRows: PIXEL_CELL,
              width: PIXEL_GRID * PIXEL_CELL,
              height: PIXEL_GRID * PIXEL_CELL,
              background: C.window,
              clipPath: stepped(4)
            }}
          >
            {portrait.map((color, index) => (
              <span
                key={index}
                style={color ? { background: color, boxShadow: SEAM } : undefined}
              />
            ))}
          </div>
        </div>

        <div
          className="absolute inset-x-4 top-65 flex flex-col items-center gap-2 px-4 pt-4 pb-3.5"
          style={DIALOG}
        >
          <div className="flex max-w-full items-center gap-2">
            <svg
              width={8}
              height={12}
              viewBox="0 0 2 3"
              shapeRendering="crispEdges"
              className="pixel-cursor shrink-0"
            >
              <rect x={0} y={0} width={1} height={3} fill={C.yellow} />
              <rect x={1} y={1} width={1} height={1} fill={C.yellow} />
            </svg>
            <BitmapText
              text={name.text}
              scale={name.scale}
              color={C.white}
              locale={nameLocale(player.name)}
            />
          </div>
          <BitmapText text={`@${player.login}`} scale={2} color={C.grey} locale="en" />
        </div>

        <dl
          className="absolute inset-x-4 top-86 grid grid-cols-2 gap-x-4 gap-y-1.5 px-4 py-3.5"
          style={DIALOG}
        >
          {STAT_ORDER.map((key) => {
            const value = player.stats[key].value
            const filled = Math.round(value / 10)
            return (
              <div key={key} className="flex h-3.5 items-center gap-1.5">
                <dt className="w-6">
                  <BitmapText
                    text={statShort(key)}
                    scale={2}
                    color={C.grey}
                    locale={locale}
                    reserve
                  />
                </dt>
                <div className="flex gap-px">
                  {Array.from({ length: 10 }, (_, index) => (
                    <span
                      key={index}
                      className="h-2 w-1"
                      style={{
                        background: index < filled ? PIXEL_STAT_COLORS[key] : C.barEmpty
                      }}
                    />
                  ))}
                </div>
                <dd className="ml-auto">
                  <BitmapText text={String(value)} scale={2} color={C.white} locale="en" />
                </dd>
              </div>
            )
          })}
        </dl>

        <div className="absolute inset-x-4 bottom-4 flex justify-center">
          <BitmapText text={title} scale={2} color={C.white} locale={locale} reserve />
        </div>
      </div>
    </figure>
  )
}
