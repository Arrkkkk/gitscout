import { useState } from "react"
import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"
import { cn } from "cn"

import type { TopEntry } from "@/types/player.types"

import { trackEvent, trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { TopEntryCard } from "@/features/leaderboard/components/TopEntryCard"
import * as m from "@/paraglide/messages.js"

type TopKind = "countries" | "languages"

type HomeTopCountriesProps = {
  countries: TopEntry[]
  languages: TopEntry[]
}

/**
 * The biggest countries or languages, each linking to its own top page, with a "Countries · Languages"
 * switch. Both grids are in the HTML, so crawlers follow every link; only the chosen one is shown.
 */
export function HomeTopCountries({ countries, languages }: HomeTopCountriesProps) {
  const [kind, setKind] = useState<TopKind>("countries")
  const pickKind = (next: TopKind) => {
    trackFeatureOnce("home_top_switch")
    setKind(next)
  }
  // An empty tab would only lead nowhere, so the switch shows up when both have entries.
  const canSwitch = countries.length > 0 && languages.length > 0
  const shown: TopKind = canSwitch ? kind : countries.length > 0 ? "countries" : "languages"
  if (countries.length === 0 && languages.length === 0) return null

  return (
    <section className="flex flex-col gap-4" aria-labelledby="home-top-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-xl flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 id="home-top-heading" className="text-xl font-semibold text-balance">
              {shown === "countries" ? m.home_countries_title() : m.home_languages_title()}
            </h2>
            {canSwitch ? (
              <div role="group" aria-label={m.home_top_kind_label()} className="flex items-center">
                <SwitchButton pressed={shown === "countries"} onClick={() => pickKind("countries")}>
                  {m.top_countries_title()}
                </SwitchButton>
                <span aria-hidden className="text-muted-foreground">
                  ·
                </span>
                <SwitchButton pressed={shown === "languages"} onClick={() => pickKind("languages")}>
                  {m.home_languages_tab()}
                </SwitchButton>
              </div>
            ) : null}
          </div>
          <p className="text-sm text-balance text-muted-foreground">
            {shown === "countries" ? m.home_countries_lead() : m.home_languages_lead()}
          </p>
        </div>
        <Link
          to="/{-$lang}/top"
          params={{ lang: getLangParam() }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "home_countries" })}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.home_countries_all()}
          <ArrowRight aria-hidden />
        </Link>
      </div>

      <EntryGrid entries={countries} hidden={shown !== "countries"} />
      <EntryGrid entries={languages} hidden={shown !== "languages"} />
    </section>
  )
}

function EntryGrid({ entries, hidden }: { entries: TopEntry[]; hidden: boolean }) {
  if (entries.length === 0) return null
  return (
    <ul hidden={hidden} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map((entry) => (
        <li key={entry.slug}>
          <TopEntryCard entry={entry} />
        </li>
      ))}
    </ul>
  )
}

type SwitchButtonProps = { pressed: boolean; onClick: () => void; children: ReactNode }

/** Same look as the top 10's "World · Türkiye" switch. */
function SwitchButton({ pressed, onClick, children }: SwitchButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-6 items-center rounded-sm px-1.5 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
        pressed ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}
