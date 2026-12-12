import { Link } from "@tanstack/react-router"
import { ArrowRight, Coffee, ListOrdered, Snowflake, TrendingUp, Trophy } from "lucide-react"

import type { Rarity } from "@/types/player.types"
import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { PROMPT_ACTION_CLASS, PromptCard } from "@/components/shared/PromptCard"
import { GetYourCard } from "@/features/duels/components/GetYourCard"
import * as m from "@/paraglide/messages.js"

type DuelMoreProps = {
  /** How many developers have a card, for the get-your-card box's count line. */
  total: number
  /** Colours the get-your-card box's count line. */
  rarity: Rarity
}

/**
 * The bento at the foot of a duel: the wide get-your-card box with the season beside it, then a row of the
 * profile's small cards pointing at the site's other features, so a visitor who came for one duel finds the rest.
 */
export function DuelMore({ total, rarity }: DuelMoreProps) {
  const lang = getLangParam()

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <GetYourCard
        source="duel"
        total={total}
        rarity={rarity}
        className="sm:col-span-2 lg:col-span-3"
      />
      <PromptCard
        tone="recap"
        icon={Snowflake}
        title={m.nav_season()}
        text={m.duel_more_recap_lead()}
      >
        <Link
          to="/{-$lang}/recap"
          params={{ lang }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "duel_recap" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.recap_landing_submit()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
      <PromptCard
        tone="leaderboard"
        icon={ListOrdered}
        title={m.nav_leaderboard()}
        text={m.duel_more_leaderboard_lead()}
      >
        <Link
          to="/{-$lang}/leaderboard"
          params={{ lang }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "duel_leaderboard" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.duel_more_leaderboard_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
      <PromptCard
        tone="league"
        icon={Trophy}
        title={m.leagues_title()}
        text={m.prompt_league_lead()}
      >
        <Link
          to="/{-$lang}/league"
          params={{ lang }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "duel_league" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.dream_team_league_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
      <PromptCard
        tone="risers"
        icon={TrendingUp}
        title={m.risers_title()}
        text={m.duel_more_risers_lead()}
      >
        <Link
          to="/{-$lang}/risers"
          params={{ lang }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "duel_risers" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.duel_more_risers_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
      <PromptCard
        tone="support"
        icon={Coffee}
        title={m.prompt_support_title()}
        text={m.prompt_support_lead()}
        // Fifth in the two-column layout, it takes the whole last row there instead of half of it.
        className="sm:max-lg:col-span-2"
      >
        <a
          href={siteConfig.links.buyMeACoffee}
          target="_blank"
          rel="noreferrer"
          onClick={() =>
            trackEvent({ name: "outbound_clicked", target: "sponsor", placement: "duel" })
          }
          className={PROMPT_ACTION_CLASS}
        >
          {m.footer_support()}
          <ArrowRight aria-hidden />
          <span className="sr-only"> {m.new_tab()}</span>
        </a>
      </PromptCard>
    </div>
  )
}
