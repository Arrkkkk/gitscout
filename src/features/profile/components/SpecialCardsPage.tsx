import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowRight, CalendarDays, Crown, Star, Users } from "lucide-react"
import type { LucideIcon } from "lucide-react"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"
import { GITHUB_STARS } from "@/constants/github-star.constants"

import { getLangParam } from "@/helpers/localized-url"

import { usePlayersByLogin } from "@/hooks/use-players-by-login"
import { useSpecialCardsSample } from "@/hooks/use-special-cards-sample"
import { useViewer } from "@/hooks/use-viewer"

import { PageHeader } from "@/components/shared/PageHeader"
import { SampleCardWithActions } from "@/features/profile/components/SpecialCardSample"
import { TeamCardShowcase } from "@/features/profile/components/TeamCardShowcase"
import { nextProgrammersDay } from "@/features/profile/helpers/programmers-day"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type OccasionInfo = {
  occasion: CardOccasion
  when: string
  who: ReactNode
}

/** Personal card first, then from the ones likely to draw the most interest worldwide and in Türkiye down to the least. Messages are read during render, so they update when the language changes. */
function occasionInfos(settingsLink: ReactNode, starsLink: ReactNode): OccasionInfo[] {
  const programmersDate = new Intl.DateTimeFormat(getLocale(), {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(nextProgrammersDay(new Date()))

  return [
    {
      occasion: "birthday",
      when: m.special_birthday_when(),
      who: (
        <>
          {m.special_birthday_who()} {settingsLink}
        </>
      )
    },
    // Style cards: the whole card redrawn, chosen in settings, shown only on the profile.
    ...(["lego", "pixel"] as const).map((occasion) => ({
      occasion,
      when: m.special_style_when(),
      who: (
        <>
          {m.special_style_who()} {settingsLink}
        </>
      )
    })),
    {
      occasion: "github-star",
      when: m.special_github_star_when(),
      who: (
        <>
          {m.special_github_star_who({ count: GITHUB_STARS.size })} {starsLink}
        </>
      )
    },
    {
      occasion: "new-year",
      when: m.special_new_year_when(),
      who: m.special_new_year_who()
    },
    {
      occasion: "programmers-day",
      when: m.special_programmers_when({ date: programmersDate }),
      who: m.special_programmers_who()
    },
    {
      occasion: "halloween",
      when: m.special_halloween_when(),
      who: m.special_halloween_who()
    },
    {
      occasion: "republic-day",
      when: m.special_republic_when(),
      who: m.special_republic_who()
    },
    {
      occasion: "womens-day",
      when: m.special_womens_when(),
      who: (
        <>
          {m.special_womens_who()} {settingsLink}
        </>
      )
    }
  ]
}

/**
 * Showcase of celebration cards the card turns into on certain days. The sample card is the signed-in person's
 * own card in the list; otherwise the site owner's card, and if that is missing the top of the ranking.
 * Scores and rank do not change on any card.
 */
export function SpecialCardsPage() {
  const lang = getLangParam()
  const { data: fallback } = useSpecialCardsSample()
  const { data: viewer } = useViewer()
  // The viewer's own card loads in the browser only; the server-rendered page stays the same for everyone.
  const { data: ownCards } = usePlayersByLogin(viewer ? [viewer.login] : [])
  const own = ownCards?.[0]
  const sample = own ?? fallback ?? undefined

  const settingsLink = (
    <Link
      to="/{-$lang}/settings"
      params={{ lang }}
      className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {m.special_cards_settings_link()}
    </Link>
  )

  const starsLink = (
    <Link
      to="/{-$lang}/github-stars"
      params={{ lang }}
      className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      {m.special_cards_github_stars_link()}
    </Link>
  )

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.special_cards_title()} className="max-w-3xl">
        <p className="font-mono text-balance text-muted-foreground">{m.special_cards_lead()}</p>
        {sample ? (
          <p className="text-sm text-balance text-muted-foreground">
            {own ? m.special_cards_sample_own() : m.special_cards_sample({ name: sample.name })}
          </p>
        ) : null}
      </PageHeader>

      <ul className={GRID_CLASS}>
        {occasionInfos(settingsLink, starsLink).map((info) => (
          <OccasionItem key={info.occasion} info={info} sample={sample} />
        ))}
      </ul>

      {/* Team cards are not tied to a day; separate from the celebration cards, at the bottom. */}
      {sample ? <TeamCardShowcase sample={sample} settingsLink={settingsLink} /> : null}

      <section
        aria-labelledby="more-card-pages"
        className="flex flex-col gap-4 border-t border-border/60 pt-8"
      >
        <h2 id="more-card-pages" className="text-lg font-semibold">
          {m.special_cards_more_title()}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <ShowcaseLink
            to="/{-$lang}/hall-of-fame"
            icon={Crown}
            title={m.nav_hall_of_fame()}
            lead={m.special_cards_hall_of_fame_lead()}
          />
          <ShowcaseLink
            to="/{-$lang}/github-stars"
            icon={Star}
            title={m.nav_github_stars()}
            lead={m.special_cards_github_stars_lead()}
          />
        </ul>
      </section>
    </main>
  )
}

// Three 304px cards (see `SampleCardWithActions`) and two 32px gaps fill the 976px page exactly.
const GRID_CLASS = "grid justify-items-center gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3"

type OccasionItemProps = {
  info: OccasionInfo
  sample: ListPlayer | undefined
}

/** A single special card in the showcase: the sample card, its name, when and to whom it appears. */
function OccasionItem({ info: { occasion, when, who }, sample }: OccasionItemProps) {
  const { icon: Icon, card } = CARD_OCCASIONS[occasion]
  const title = card()
  return (
    <li className="flex w-full max-w-80 flex-col items-center gap-6 xl:max-w-76">
      {sample ? <SampleCardWithActions player={sample} occasion={occasion} title={title} /> : null}
      <div className="flex w-full flex-col gap-3">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          <Icon aria-hidden className="size-4 text-muted-foreground" />
          {title}
        </h2>
        {/* Rows with icons instead of a label column: labels do not break in a narrow column. */}
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-start gap-2.5">
            <dt className="pt-0.5">
              <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
              <span className="sr-only">{m.special_cards_when()}</span>
            </dt>
            <dd className="text-pretty">{when}</dd>
          </div>
          <div className="flex items-start gap-2.5">
            <dt className="pt-0.5">
              <Users aria-hidden className="size-4 text-muted-foreground" />
              <span className="sr-only">{m.special_cards_who()}</span>
            </dt>
            <dd className="text-pretty text-muted-foreground">{who}</dd>
          </div>
        </dl>
      </div>
    </li>
  )
}

type ShowcaseLinkProps = {
  to: "/{-$lang}/hall-of-fame" | "/{-$lang}/github-stars"
  icon: LucideIcon
  title: string
  lead: string
}

/** One of the card showcase pages at the foot of the page, as a whole-row link. */
function ShowcaseLink({ to, icon: Icon, title, lead }: ShowcaseLinkProps) {
  const lang = getLangParam()
  return (
    <li>
      <Link
        to={to}
        params={{ lang }}
        className="group flex h-full items-start gap-3 rounded-xl border border-border/60 p-4 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <span className="flex flex-1 flex-col gap-1">
          <span className="font-medium">{title}</span>
          <span className="text-sm text-balance text-muted-foreground">{lead}</span>
        </span>
        <ArrowRight
          aria-hidden
          className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        />
      </Link>
    </li>
  )
}
