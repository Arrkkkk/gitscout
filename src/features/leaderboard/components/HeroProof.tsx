import { cn } from "cn"

import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import type { CountryCode } from "@/constants/player-country.constants"

import { countryName } from "@/helpers/player-country"
import { number } from "@/helpers/player-text"

import { FlagImage } from "@/components/shared/FlagImage"
import * as m from "@/paraglide/messages.js"

const PHONE_FLAGS = 3

type HeroProofProps = {
  countries: { top: CountryCode[]; total: number }
  /** Everyone on the leaderboard. */
  total: number
  /** Cards whose owner verified the account. */
  verifiedTotal: number
}

/**
 * The proof line under the hero: flags of the most common countries and the counts. Flags rather than
 * avatars, because the "recently added" strip right below already shows the newest faces.
 */
export function HeroProof({ countries, total, verifiedTotal }: HeroProofProps) {
  if (total === 0) return null

  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      {countries.top.length > 0 ? (
        <ul className="flex shrink-0 -space-x-1.5">
          {countries.top.map((country, index) => {
            return (
              <li
                key={country}
                // Phones show three flags so the line fits on one row.
                className={cn(
                  "flex size-7 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-background",
                  index >= PHONE_FLAGS && "max-sm:hidden"
                )}
              >
                {/* 3:2 flags are cropped to a circle from the middle, so the emblem stays visible. */}
                <FlagImage
                  src={COUNTRY_FLAG_URLS[country]}
                  label={countryName(country)}
                  className="h-full w-auto max-w-none shrink-0"
                />
              </li>
            )
          })}
        </ul>
      ) : null}
      <p className="flex items-center gap-2">
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full bg-success ring-3 ring-success/20"
        />
        <span>
          <span className="whitespace-nowrap">{m.home_proof_total({ count: number(total) })}</span>
          {/* Spaces stay outside the nowrap spans, so a narrow screen breaks the line between the parts. */}
          {countries.total > 0 ? (
            <span className="max-sm:hidden">
              {" "}
              <span className="whitespace-nowrap">
                · {m.home_proof_countries({ count: number(countries.total) })}
              </span>
            </span>
          ) : null}
          {verifiedTotal > 0 ? (
            <>
              {" "}
              <span className="whitespace-nowrap">
                · {m.home_proof_verified({ count: number(verifiedTotal) })}
              </span>
            </>
          ) : null}
        </span>
      </p>
    </div>
  )
}
