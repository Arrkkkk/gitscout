import type { ReactNode } from "react"

import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { BadgeCheck, ExternalLink } from "lucide-react"

import {
  THANKS_CONTRIBUTORS,
  THANKS_IDEAS,
  THANKS_MILESTONES,
  THANKS_SUPPORTERS
} from "@/constants/thanks.constants"
import type { ThanksIdeaId, ThanksMilestoneId, ThanksPerson } from "@/constants/thanks.constants"
import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { BuyMeACoffeeButton } from "@/components/shared/BuyMeACoffeeButton"
import { PageHeader } from "@/components/shared/PageHeader"
import { thanksVerifiedQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const MILESTONE_LABELS: Record<ThanksMilestoneId, () => string> = {
  pr: m.thanks_first_pr,
  issue: m.thanks_first_issue,
  coffee: m.thanks_first_coffee,
  verified: m.thanks_first_verified
}

const IDEA_LABELS: Record<ThanksIdeaId, () => string> = {
  "readme-badge": m.thanks_idea_readme_badge,
  "og-images": m.thanks_idea_og_images,
  "github-login": m.thanks_idea_github_login,
  "player-form": m.thanks_idea_player_form
}

const bodyClass = "max-w-prose text-base/7 text-pretty text-foreground/80"

const externalLinkClass =
  "inline-flex items-center gap-1 rounded-sm font-medium text-foreground underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring"

// UTC keeps the server and the browser on the same calendar day, so hydration never disagrees.
function formatDay(date: string) {
  return new Intl.DateTimeFormat(getLocale(), { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )
}

function avatarUrl(person: ThanksPerson, px: number) {
  return avatarSrc(`https://avatars.githubusercontent.com/u/${person.githubId}?v=4`, px)
}

function useIsVerified() {
  const { data: verified = [] } = useQuery(thanksVerifiedQueryOptions())
  return (person: ThanksPerson) => verified.includes(person.login.toLowerCase())
}

function PersonLink({
  person,
  verified,
  children
}: {
  person: ThanksPerson
  verified: boolean
  children?: ReactNode
}) {
  return (
    <Link
      to="/{-$lang}/u/$username"
      params={{ lang: getLangParam(), username: person.login.toLowerCase() }}
      className="flex min-w-0 items-center gap-3 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring [&:hover_.person-name]:underline"
    >
      <img
        src={avatarUrl(person, 40)}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        className="size-10 shrink-0 rounded-full bg-muted"
      />
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="person-name truncate font-medium underline-offset-4">{person.name}</span>
          {verified ? (
            <BadgeCheck
              role="img"
              aria-label={m.verified_label()}
              className="size-4 shrink-0 text-verified"
            />
          ) : null}
        </span>
        <span className="truncate font-mono text-xs text-muted-foreground">@{person.login}</span>
      </span>
      {children}
    </Link>
  )
}

function Section({
  id,
  title,
  description,
  children
}: {
  id: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="flex max-w-3xl flex-col gap-3" aria-labelledby={id}>
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-xl font-semibold">
          {title}
        </h2>
        <p className="text-sm text-pretty text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

/** Thanks the people who helped build Gitscout: firsts, code contributors, idea givers and supporters. */
export function ThanksPage() {
  const isVerified = useIsVerified()
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.thanks_title()} className="max-w-3xl">
        <p className="font-mono text-balance text-muted-foreground">{m.thanks_lead()}</p>
      </PageHeader>

      <Section
        id="thanks-firsts"
        title={m.thanks_firsts_title()}
        description={m.thanks_firsts_description()}
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {THANKS_MILESTONES.map((milestone) => (
            <li key={milestone.id} className="surface flex flex-col gap-3 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  {MILESTONE_LABELS[milestone.id]()}
                </span>
                {milestone.date ? (
                  <time
                    dateTime={milestone.date}
                    className="shrink-0 text-xs text-muted-foreground"
                  >
                    {formatDay(milestone.date)}
                  </time>
                ) : null}
              </div>
              <PersonLink person={milestone.person} verified={isVerified(milestone.person)} />
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="thanks-code"
        title={m.thanks_code_title()}
        description={m.thanks_code_description()}
      >
        <ul className="surface divide-y">
          {THANKS_CONTRIBUTORS.map(({ person }) => (
            <li key={person.login} className="flex items-center justify-between gap-3 px-4 py-3">
              <PersonLink person={person} verified={isVerified(person)} />
              <a
                href={`${siteConfig.links.github}/pulls?q=is%3Apr+is%3Amerged+author%3A${person.login}`}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  trackEvent({
                    name: "outbound_clicked",
                    target: "github_pulls",
                    placement: "thanks"
                  })
                }
                className="inline-flex shrink-0 items-center gap-1 rounded-sm font-mono text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                {m.thanks_pr_link()}
                <ExternalLink aria-hidden className="size-3.5" />
                <span className="sr-only">{m.new_tab()}</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="thanks-ideas"
        title={m.thanks_ideas_title()}
        description={m.thanks_ideas_description()}
      >
        <ul className="surface divide-y">
          {THANKS_IDEAS.map(({ person, ideas }) => (
            <li
              key={person.login}
              className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <PersonLink person={person} verified={isVerified(person)} />
              <ul className="flex flex-col gap-1 text-sm text-pretty text-foreground/80 sm:items-end sm:text-end">
                {ideas.map((idea) => (
                  <li key={idea.id}>
                    {idea.issue ? (
                      <a
                        href={`${siteConfig.links.github}/issues/${idea.issue}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() =>
                          trackEvent({
                            name: "outbound_clicked",
                            target: "github_issue",
                            placement: "thanks"
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-sm underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
                      >
                        {IDEA_LABELS[idea.id]()}
                        <span className="font-mono text-xs text-muted-foreground">
                          #{idea.issue}
                        </span>
                        <span className="sr-only">{m.new_tab()}</span>
                      </a>
                    ) : (
                      IDEA_LABELS[idea.id]()
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="thanks-supporters"
        title={m.thanks_supporters_title()}
        description={m.thanks_supporters_description()}
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {THANKS_SUPPORTERS.map((person) => (
            <li key={person.login} className="surface px-4 py-3">
              <PersonLink person={person} verified={isVerified(person)} />
            </li>
          ))}
        </ul>
      </Section>

      <section className="surface flex max-w-3xl flex-col gap-3 p-5" aria-labelledby="thanks-join">
        <h2 id="thanks-join" className="text-lg font-semibold">
          {m.thanks_join_title()}
        </h2>
        <p className={bodyClass}>{m.thanks_join_body()}</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <a
            href={`${siteConfig.links.github}/issues/new`}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackEvent({ name: "outbound_clicked", target: "github_issue", placement: "thanks" })
            }
            className={externalLinkClass}
          >
            {m.thanks_join_issue()}
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">{m.new_tab()}</span>
          </a>
          <BuyMeACoffeeButton placement="thanks" size="sm" />
        </div>
      </section>
    </main>
  )
}
