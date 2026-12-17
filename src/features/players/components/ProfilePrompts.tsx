import { Link, useHydrated } from "@tanstack/react-router"
import {
  ArrowRight,
  Building2,
  Cake,
  FileText,
  Mail,
  Swords,
  TrendingUp,
  Trophy,
  Users
} from "lucide-react"
import { cn } from "cn"

import type { PlayerDetail } from "@/types/player.types"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { sameLogin } from "@/helpers/same-login"

import { useEmailPrefs } from "@/hooks/use-email-prefs"
import { usePlayerCompanyLeague } from "@/hooks/use-league"
import { useViewer } from "@/hooks/use-viewer"

import { PROMPT_ACTION_CLASS, PromptCard } from "@/components/shared/PromptCard"
import { Skeleton } from "@/components/ui/skeleton"
import { showReadmeBadge } from "@/features/players/components/ReadmeBadgeSection"
import * as m from "@/paraglide/messages.js"

type ProfilePromptsProps = {
  player: Pick<PlayerDetail, "login" | "name" | "rarity" | "ranking" | "dreamTeam">
  /** Id of the README badge section further down the page, where the owner's last card leads. */
  readmeBadgeId: string
}

/** Three across where the column is wide; one per row in the narrow column beside the card on tablets. */
const ROW_CLASS = "grid gap-3 sm:grid-cols-3 md:max-lg:grid-cols-1"

/**
 * A row of three small cards above the scouting report, so the site's other features show near the card
 * instead of at the foot of the page. Every viewer gets three, so the report below doesn't move once the page
 * knows who is looking. The owner gets a duel, their league and their one open step; a visitor gets a duel with
 * this card, leagues and this month's risers.
 */
export function ProfilePrompts({ player, readmeBadgeId }: ProfilePromptsProps) {
  // Who is viewing is only known in the browser. Until then the row holds three placeholders, so an owner
  // never sees the visitor's cards ("Duel <their own name>") swap for their own as the session arrives.
  const hydrated = useHydrated()
  const viewerQuery = useViewer()
  const lang = getLangParam()

  if (!hydrated || viewerQuery.isPending) {
    return (
      <div className={ROW_CLASS} aria-hidden>
        <Skeleton className="h-39.5 rounded-xl" />
        <Skeleton className="h-39.5 rounded-xl" />
        <Skeleton className="h-39.5 rounded-xl" />
      </div>
    )
  }
  const viewer = viewerQuery.data

  if (viewer && sameLogin(viewer.login, player.login)) {
    return (
      <div className={ROW_CLASS}>
        <PromptCard
          compact
          tone="duel"
          icon={Swords}
          title={m.nav_duel()}
          text={m.prompt_duel_owner_lead()}
        >
          <Link
            to="/{-$lang}/vs"
            params={{ lang }}
            search={{ left: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={PROMPT_ACTION_CLASS}
          >
            {m.home_duel_find_rival()}
            <ArrowRight aria-hidden />
          </Link>
        </PromptCard>
        <LeagueCard login={player.login} />
        {/* A verified owner picks in the team's own section further down, empty cards and all; this card is
            for an owner who still has to verify. Otherwise the slot holds their next open step. */}
        {player.dreamTeam.length > 0 || viewer.eligible ? (
          <NextStepCard hasBirthDate={viewer.birthDate !== null} badgeId={readmeBadgeId} />
        ) : (
          <PromptCard
            compact
            tone="dream-team"
            icon={Users}
            title={m.dream_team_title()}
            text={m.dream_team_empty_own()}
          >
            <Link
              to="/{-$lang}/settings"
              params={{ lang }}
              onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_dream_team" })}
              className={PROMPT_ACTION_CLASS}
            >
              {m.dream_team_setup()}
              <ArrowRight aria-hidden />
            </Link>
          </PromptCard>
        )}
      </div>
    )
  }

  // The first name alone keeps the link on one line in the narrow three-card row ("Ender ile kapış"); an
  // unusually long one is cut with an ellipsis rather than wrapping.
  const firstName = player.name.trim().split(/\s+/)[0] || player.login

  return (
    <div className={ROW_CLASS}>
      <PromptCard
        compact
        tone="duel"
        icon={Swords}
        title={m.nav_duel()}
        text={m.prompt_duel_visitor_lead()}
      >
        {/* Signed in, the duel opens straight away against the viewer's own card. */}
        {viewer ? (
          <Link
            to="/{-$lang}/vs/$left/$right"
            params={{ lang, left: viewer.login, right: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={cn(PROMPT_ACTION_CLASS, "max-w-full")}
          >
            <span className="min-w-0 truncate">{m.similar_duel({ name: firstName })}</span>
            <ArrowRight aria-hidden className="shrink-0" />
          </Link>
        ) : (
          <Link
            to="/{-$lang}/vs"
            params={{ lang }}
            search={{ left: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={cn(PROMPT_ACTION_CLASS, "max-w-full")}
          >
            <span className="min-w-0 truncate">{m.similar_duel({ name: firstName })}</span>
            <ArrowRight aria-hidden className="shrink-0" />
          </Link>
        )}
      </PromptCard>
      <LeaguesCard />
      <RisersCard />
    </div>
  )
}

/** This month's biggest climbers: something new to look at that the rest of the profile doesn't show. */
function RisersCard() {
  return (
    <PromptCard
      compact
      tone="risers"
      icon={TrendingUp}
      title={m.risers_title()}
      text={m.duel_more_risers_lead()}
    >
      <Link
        to="/{-$lang}/risers"
        params={{ lang: getLangParam() }}
        onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_risers" })}
        className={PROMPT_ACTION_CLASS}
      >
        {m.duel_more_risers_cta()}
        <ArrowRight aria-hidden />
      </Link>
    </PromptCard>
  )
}

/**
 * The owner's league card: their company's league when their GitHub profile names one, with their place in it,
 * otherwise the friend league. The company is looked up after the page, so the friend card shows meanwhile.
 */
function LeagueCard({ login }: { login: string }) {
  const company = usePlayerCompanyLeague(login).data?.league
  const lang = getLangParam()
  if (company) {
    return (
      <PromptCard
        compact
        tone="league"
        icon={Building2}
        title={m.company_prompt_title({ name: company.name })}
        text={
          company.rank === null
            ? m.company_prompt_text_plain({ name: company.name, count: company.members })
            : // Almost every company has a single verified member, so a "1st" would say nothing; it asks for company instead.
              company.racers <= 1
              ? m.company_prompt_text_solo()
              : m.company_prompt_text({
                  name: company.name,
                  count: company.members,
                  rank: company.rank
                })
        }
      >
        <Link
          to="/{-$lang}/league/c/$slug"
          params={{ lang, slug: company.slug }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_company_league" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.company_prompt_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }
  return <LeaguesCard />
}

/** The way into leagues in general, for anyone without a company league of their own to show. */
function LeaguesCard() {
  const lang = getLangParam()
  return (
    <PromptCard
      compact
      tone="league"
      icon={Trophy}
      title={m.league_title()}
      text={m.prompt_league_lead()}
    >
      <Link
        to="/{-$lang}/league"
        params={{ lang }}
        onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_league" })}
        className={PROMPT_ACTION_CLASS}
      >
        {m.dream_team_league_cta()}
        <ArrowRight aria-hidden />
      </Link>
    </PromptCard>
  )
}

/** The owner's one open step: their birth date, then the weekly email, and once both are done their README badge. */
function NextStepCard({ hasBirthDate, badgeId }: { hasBirthDate: boolean; badgeId: string }) {
  // The email choice only decides the card once the birth date is in, so it isn't fetched before.
  const { prefs, loaded } = useEmailPrefs(hasBirthDate)
  const lang = getLangParam()

  if (!hasBirthDate) {
    return (
      <PromptCard
        compact
        tone="birthday"
        icon={Cake}
        title={m.birthday_card()}
        text={m.prompt_birthday_lead()}
      >
        <Link
          to="/{-$lang}/settings"
          params={{ lang }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_birthday" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.prompt_birthday_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }
  // Stretches to the row like the cards beside it, so the placeholder keeps their height.
  if (!loaded) return <Skeleton className="min-h-39.5 rounded-xl" />
  if (!prefs.weekly) {
    return (
      <PromptCard
        compact
        tone="email"
        icon={Mail}
        title={m.settings_email_title()}
        text={m.prompt_email_lead()}
      >
        <Link
          to="/{-$lang}/settings"
          params={{ lang }}
          hash="email-prefs"
          onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_email" })}
          className={PROMPT_ACTION_CLASS}
        >
          {m.prompt_email_cta()}
          <ArrowRight aria-hidden />
        </Link>
      </PromptCard>
    )
  }
  return <ReadmeCard badgeId={badgeId} />
}

/**
 * The owner's last card once every step is done: their README badge, further down the page. A feature of the site
 * rather than an ask, and the badge section is the part of the profile people scroll to least.
 */
function ReadmeCard({ badgeId }: { badgeId: string }) {
  return (
    <PromptCard
      compact
      tone="readme"
      icon={FileText}
      title={m.readme_badge()}
      text={m.prompt_readme_lead()}
    >
      <a
        href={`#${badgeId}`}
        onClick={(event) => {
          trackEvent({ name: "cta_clicked", placement: "profile_readme" })
          // On phones the section is folded behind a button, so the link opens its dialog like the share menu.
          event.preventDefault()
          showReadmeBadge(badgeId)
        }}
        className={PROMPT_ACTION_CLASS}
      >
        {m.readme_badge_own_link()}
        <ArrowRight aria-hidden />
      </a>
    </PromptCard>
  )
}
