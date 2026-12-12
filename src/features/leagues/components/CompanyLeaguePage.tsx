import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { ArrowLeft, BadgeCheck } from "lucide-react"
import { cn } from "cn"

import type { CompanyMember } from "@/types/league.types"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"
import { shownLanguages } from "@/helpers/player-language"
import { sameLogin } from "@/helpers/same-login"

import { useViewer } from "@/hooks/use-viewer"

import { CompanyLogo } from "@/components/shared/CompanyLogo"
import { GithubMark } from "@/components/shared/GithubMark"
import { PageHeader } from "@/components/shared/PageHeader"
import { RarityChip } from "@/components/shared/player/RarityChip"
import { buttonVariants } from "@/components/ui/button"
import { CompanyInviteBox } from "@/features/leagues/components/CompanyInviteBox"
import { CompanyJoinBox } from "@/features/leagues/components/CompanyJoinBox"
import { companyLeagueQueryOptions } from "@/api/league.queries"
import * as m from "@/paraglide/messages.js"

/**
 * A company's league: everyone whose GitHub profile names it, highest card first, with no monthly points. The
 * list is the same for everyone; the race among verified members is asked for in the browser, by them only.
 */
export function CompanyLeaguePage({ slug }: { slug: string }) {
  const { data: league } = useSuspenseQuery(companyLeagueQueryOptions(slug))
  const { data: viewer } = useViewer()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 pt-2 pb-20 outline-none sm:px-6"
    >
      <Link
        to="/{-$lang}/league"
        params={{ lang: getLangParam() }}
        className={buttonVariants({ variant: "ghost", size: "sm", className: "-ms-2 w-fit ps-2" })}
      >
        <ArrowLeft aria-hidden />
        {m.company_league_back()}
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <CompanyLogo name={league.name} logo={league.logo} size={40} />
            {league.name}
          </span>
        }
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <p>
            {m.league_board_people({ count: league.members.length })}
            {league.verified > 0 ? (
              <>
                <span aria-hidden> · </span>
                <span className="font-medium text-verified">
                  {m.league_board_verified({ count: league.verified })}
                </span>
              </>
            ) : null}
          </p>
          {league.org ? (
            <>
              <span aria-hidden className="h-4 w-px bg-border" />
              <a
                href={`https://github.com/${encodeURIComponent(league.org)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <GithubMark className="size-3.5" />
                {m.company_github_link({ name: `@${league.org}` })}
              </a>
            </>
          ) : null}
        </div>
      </PageHeader>

      {league.listed ? null : <CompanyInviteBox league={league} />}
      <CompanyJoinBox league={league} />

      <section aria-labelledby="company-people-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="company-people-heading" className="text-lg font-semibold">
            {m.company_league_people_heading()}
          </h2>
          <p className="text-sm text-muted-foreground">{m.company_league_people_meta()}</p>
        </div>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {league.members.map((member) => (
            <MemberCard
              key={member.login}
              member={member}
              isViewer={sameLogin(member.login, viewer?.login)}
            />
          ))}
        </ol>
      </section>

      <p className="max-w-2xl text-xs text-pretty text-muted-foreground">
        {m.company_league_rules()}
      </p>
    </main>
  )
}

/**
 * A person, what they work on and their card, without a place number: the order is by rating, not a race. The
 * role and language tell colleagues apart when the cards are close.
 */
function MemberCard({ member, isViewer }: { member: CompanyMember; isViewer: boolean }) {
  const { player, login } = member
  const language = shownLanguages(player)[0]
  return (
    <li>
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: login }}
        className={cn(
          "surface flex h-full items-center gap-3 px-3 py-2.5 transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring",
          isViewer && "bg-muted"
        )}
      >
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          loading="lazy"
          className="size-9 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium">{player.name}</span>
            {player.verified ? (
              <BadgeCheck
                role="img"
                aria-label={m.league_verified_member()}
                className="size-3.5 shrink-0 text-verified"
              />
            ) : null}
            {isViewer ? (
              <span className="shrink-0 text-xs text-muted-foreground">{m.league_you()}</span>
            ) : null}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {language ? `${player.position} · ${language}` : player.position}
          </span>
        </span>
        <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
      </Link>
    </li>
  )
}
