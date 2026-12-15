import { Link } from "@tanstack/react-router"
import {
  ArrowRight,
  Building2,
  Cake,
  Coffee,
  Mail,
  Swords,
  TrendingUp,
  Trophy,
  Users
} from "lucide-react"

import type { PlayerDetail } from "@/types/player.types"
import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { sameLogin } from "@/helpers/same-login"

import { useEmailPrefs } from "@/hooks/use-email-prefs"
import { usePlayerCompanyLeague } from "@/hooks/use-league"
import { useViewer } from "@/hooks/use-viewer"

import { PROMPT_ACTION_CLASS, PromptCard } from "@/components/shared/PromptCard"
import { Skeleton } from "@/components/ui/skeleton"
import { ProfileCta } from "@/features/players/components/ProfileCta"
import * as m from "@/paraglide/messages.js"

type ProfilePromptsProps = {
  player: Pick<PlayerDetail, "login" | "name" | "rarity" | "ranking" | "dreamTeam">
}

/**
 * The side column at the foot of a profile. The owner gets small cards for what to do next with their
 * account; a visitor gets the box for their own card (the leagues page, once signed in), a duel with this one, this
 * month's risers and a way to support the project.
 */
export function ProfilePrompts({ player }: ProfilePromptsProps) {
  // Who is viewing is only known in the browser; the server-rendered page is the visitor's.
  const { data: viewer } = useViewer()
  const lang = getLangParam()

  if (viewer && sameLogin(viewer.login, player.login)) {
    return (
      // On wide screens the cards share the badge's height, so both columns end on the same line.
      <div className="flex flex-col gap-4 sm:max-lg:grid sm:max-lg:grid-cols-2 lg:gap-3 lg:*:flex-1">
        {/* A verified owner picks in the team's own section above, empty cards and all; this card is for
            an owner who still has to verify, or whose team is already on the page. */}
        {player.dreamTeam.length > 0 || viewer.eligible ? null : (
          <PromptCard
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
        <LeagueCard login={player.login} />
        <PromptCard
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
        {/* Takes the dream team's place whenever that card is left out, so the column keeps four cards. */}
        {player.dreamTeam.length > 0 || viewer.eligible ? <RisersCard /> : null}
        {/* Last, since it turns into the support ask once every step is done, and that ask always closes the column. */}
        <NextStepCard hasBirthDate={viewer.birthDate !== null} />
      </div>
    )
  }

  return (
    // On wide screens the four cards share the badge's height equally, as on the owner's own profile.
    <div className="flex flex-col gap-4 sm:max-lg:grid sm:max-lg:grid-cols-2 lg:gap-3 lg:*:flex-1">
      {/* A signed-in visitor already knows the way to their own card; leagues are the news for them. Their own
          league stays on their own profile: it has nothing to do with the card they're looking at. */}
      {viewer ? (
        <LeaguesCard />
      ) : (
        <div className="flex flex-col sm:max-lg:col-span-2">
          <ProfileCta player={player} />
        </div>
      )}
      <PromptCard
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
            className={PROMPT_ACTION_CLASS}
          >
            {m.similar_duel({ name: player.name })}
            <ArrowRight aria-hidden />
          </Link>
        ) : (
          <Link
            to="/{-$lang}/vs"
            params={{ lang }}
            search={{ left: player.login }}
            onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_duel" })}
            className={PROMPT_ACTION_CLASS}
          >
            {m.similar_duel({ name: player.name })}
            <ArrowRight aria-hidden />
          </Link>
        )}
      </PromptCard>
      <RisersCard />
      {/* Signed out, it's alone on the last row of the two-column layout, so it takes the whole row. */}
      <SupportCard className={viewer ? undefined : "sm:max-lg:col-span-2"} />
    </div>
  )
}

/** This month's biggest climbers: something new to look at that the rest of the profile doesn't show. */
function RisersCard() {
  return (
    <PromptCard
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
        tone="league"
        icon={Building2}
        title={m.company_prompt_title({ name: company.name })}
        text={
          company.rank === null
            ? m.company_prompt_text_plain({ name: company.name, count: company.members })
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
    <PromptCard tone="league" icon={Trophy} title={m.league_title()} text={m.prompt_league_lead()}>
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

/** The owner's one open step: their birth date, then the weekly email, and once both are done a support ask. */
function NextStepCard({ hasBirthDate }: { hasBirthDate: boolean }) {
  // The email choice only decides the card once the birth date is in, so it isn't fetched before.
  const { prefs, loaded } = useEmailPrefs(hasBirthDate)
  const lang = getLangParam()

  if (!hasBirthDate) {
    return (
      <PromptCard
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
  // Measured from the real email and support cards: the narrow phone column wraps the copy to one more line.
  if (!loaded) return <Skeleton className="h-40 rounded-xl sm:h-35" />
  if (!prefs.weekly) {
    return (
      <PromptCard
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
  return <SupportCard />
}

/** Tinted in Buy Me a Coffee's yellow wherever it appears (see `.prompt-card` in tailwind.css), so the one ask on the page is easy to spot. */
function SupportCard({ className }: { className?: string }) {
  return (
    <PromptCard
      tone="support"
      className={className}
      icon={Coffee}
      title={m.prompt_support_title()}
      text={m.prompt_support_lead()}
    >
      <a
        href={siteConfig.links.buyMeACoffee}
        target="_blank"
        rel="noreferrer"
        onClick={() =>
          trackEvent({ name: "outbound_clicked", target: "sponsor", placement: "profile" })
        }
        className={PROMPT_ACTION_CLASS}
      >
        {m.footer_support()}
        <ArrowRight aria-hidden />
        <span className="sr-only"> {m.new_tab()}</span>
      </a>
    </PromptCard>
  )
}
