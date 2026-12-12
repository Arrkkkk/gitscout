import { lazy, Suspense, useEffect, useState } from "react"

import { Link, useHydrated } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { cn } from "cn"

import { trackFeatureOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { GithubStarLink } from "@/components/shared/GithubStarLink"
import { buttonVariants } from "@/components/ui/button"
import { AiTools } from "@/features/scout/components/AiTools"
import { BadgeList } from "@/features/scout/components/BadgeList"
import { BirthdayConfetti } from "@/features/scout/components/BirthdayConfetti"
import { CardActions } from "@/features/scout/components/CardActions"
import { CardTilt } from "@/features/scout/components/CardTilt"
import { CompanyLinks } from "@/features/scout/components/CompanyLinks"
import { CountryLink } from "@/features/scout/components/CountryLink"
import { DreamTeamSection } from "@/features/scout/components/DreamTeamSection"
import { GithubStarBadge } from "@/features/scout/components/GithubStarBadge"
import { HallOfFameBadge } from "@/features/scout/components/HallOfFameBadge"
import { NextRarityProgress } from "@/features/scout/components/NextRarityProgress"
import { OwnerNudge } from "@/features/scout/components/OwnerNudge"
import { OwnerProgress } from "@/features/scout/components/OwnerProgress"
import { PlayerCard } from "@/features/scout/components/PlayerCard"
import { PlayerRank } from "@/features/scout/components/PlayerRank"
import { PositionBreakdown } from "@/features/scout/components/PositionBreakdown"
import { PrivateContributionsTip } from "@/features/scout/components/PrivateContributionsTip"
import { ProfileMentors } from "@/features/scout/components/ProfileMentors"
import { ProfilePrompts } from "@/features/scout/components/ProfilePrompts"
import { ReadmeBadgeSection } from "@/features/scout/components/ReadmeBadgeSection"
import { RecapPreviewPanel } from "@/features/scout/components/RecapPreviewPanel"
import { RemoveCardLink } from "@/features/scout/components/RemoveCardLink"
import { RevealConfetti } from "@/features/scout/components/RevealConfetti"
import { ScoutReport } from "@/features/scout/components/ScoutReport"
import { SeasonLinks } from "@/features/scout/components/SeasonLinks"
import { SimilarPlayers } from "@/features/scout/components/SimilarPlayers"
import { SocialLinks } from "@/features/scout/components/SocialLinks"
import { StatRadar } from "@/features/scout/components/StatRadar"
import { TopRepos } from "@/features/scout/components/TopRepos"
import { WeeklyRiseBadge } from "@/features/scout/components/WeeklyRiseBadge"
import { CREATOR_CARD_BY_ID } from "@/features/scout/constants/creator-cards.constants"
import type { CountryCode } from "@/features/scout/constants/player-country.constants"
import { BIRTHDAY_OVR } from "@/features/scout/helpers/birthday"
import { profileCompanies } from "@/features/scout/helpers/company-name"
import { creatorCardFor } from "@/features/scout/helpers/creator-card"
import { isGithubStar } from "@/features/scout/helpers/github-star"
import { playerCountry } from "@/features/scout/helpers/player-country"
import { rarityLabel } from "@/features/scout/helpers/player-text"
import { isProgrammersDay } from "@/features/scout/helpers/programmers-day"
import { revealStats } from "@/features/scout/helpers/reveal-stats"
import { sameLogin } from "@/features/scout/helpers/same-login"
import { computeRarity } from "@/features/scout/helpers/score-player"
import { isHalloween, isNewYear, isRepublicDay } from "@/features/scout/helpers/special-days"
import { strongStat } from "@/features/scout/helpers/strong-stat"
import { useCardDownload } from "@/features/scout/hooks/use-card-download"
import { useCardLookup } from "@/features/scout/hooks/use-card-lookup"
import { useCardReveal } from "@/features/scout/hooks/use-card-reveal"
import { useEasedCount } from "@/features/scout/hooks/use-eased-count"
import { usePlayerCompanyLeague } from "@/features/scout/hooks/use-league"
import { usePlayer } from "@/features/scout/hooks/use-player"
import { useProfileSetupOffer } from "@/features/scout/hooks/use-profile-setup-offer"
import type { CardOccasion } from "@/features/scout/types/card-preview.types"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

// Only a card's owner ever sees the setup, and it pulls the date picker and form code: visitors skip it.
const ProfileSetup = lazy(() =>
  import("@/features/scout/components/ProfileSetup").then((module) => ({
    default: module.ProfileSetup
  }))
)

/** Rarities that get confetti when their card is first revealed. */
const CELEBRATED_RARITIES = new Set(["silver", "gold", "icon"])
/** The score starts counting once the card has finished turning. */
const REVEAL_COUNT_DELAY_MS = 900
/** Where each radar axis starts during the reveal, on the 0–100 scale. */
const RADAR_REVEAL_FROM = 20

/** Anchor for the share menu's README badge item. */
const README_BADGE_ID = "readme-badge"

type PlayerDetailProps = {
  username: string
}

export function PlayerDetail({ username }: PlayerDetailProps) {
  const { data: savedPlayer } = usePlayer(username)
  // The country picked in the setup shows on the card before it's saved; `null` means the GitHub location.
  const [setupCountry, setSetupCountry] = useState<CountryCode | null | undefined>(undefined)
  const player =
    setupCountry === undefined
      ? savedPlayer
      : { ...savedPlayer, claimedCountry: setupCountry ?? undefined }
  // Special day cards appear on their own and are not chosen in settings; that day they take precedence over the permanent card (team or GitHub Star)
  // and over rarity. If several days coincide, the personal one wins: birthday, Women's
  // Day, then the country-specific day. No toggle is offered: that day only the special card shows.
  const now = new Date()
  const cardFace = player.cardFace ?? null
  const specialDay = player.birthdayToday
    ? "birthday"
    : player.womensDayToday
      ? "womens-day"
      : isRepublicDay(now) && playerCountry(player) === "TR"
        ? "republic-day"
        : isHalloween(now)
          ? "halloween"
          : isNewYear(now)
            ? "new-year"
            : isProgrammersDay(now)
              ? "programmers-day"
              : null
  const setup = useProfileSetupOffer(username)
  // Asked after the page: the company league is shared data, but the profile shouldn't wait for it. Until it
  // arrives, or if it fails, the companies come from the card's own GitHub field.
  const companies =
    usePlayerCompanyLeague(player.login).data?.companies ?? profileCompanies(player.company)
  // The team picked in the setup shows on the card at once, before the save lands.
  const [setupFace, setSetupFace] = useState<CardOccasion | null>(null)
  // A Hall of Fame card is made for that one person, so it outranks the GitHub Star card that all
  // members share. Stars who saved no face get the Star card instead of the plain rarity card.
  const creatorCard = creatorCardFor(player.login)
  const starCard = isGithubStar(player.login) ? "github-star" : undefined
  const shownOccasion = creatorCard ?? specialDay ?? setupFace ?? cardFace ?? starCard
  const birthday = shownOccasion === "birthday"
  const cardPlayer = birthday
    ? { ...player, ovr: BIRTHDAY_OVR, ovrExact: BIRTHDAY_OVR, rarity: "icon" as const }
    : player
  // Right after creation the card flips in, its score counts up and silver or better gets confetti.
  const revealing = useCardReveal()
  const lookedUp = useCardLookup(player.login)
  const viewerQuery = useViewer()
  // This page's code loads on its own, so it can hydrate after the header's session request has answered. Until
  // it has hydrated it renders as the server did, with the viewer unknown, so the markup matches.
  const hydrated = useHydrated()
  const viewer = hydrated ? viewerQuery.data : undefined
  const isViewerPending = !hydrated || viewerQuery.isPending
  // A card just created counts as the viewer's own too, so unverified owners see the challenge at the best moment.
  const isOwner = revealing || sameLogin(viewer?.login, player.login)
  const ownVisit = !revealing && sameLogin(viewer?.login, player.login)
  useEffect(() => {
    // Analytics is outside React: counted once a session, so owners coming back show apart from other visits.
    if (ownVisit) trackFeatureOnce("own_profile_view")
  }, [ownVisit])
  const revealOvr = useEasedCount(revealing ? cardPlayer.ovr : 0, { delay: REVEAL_COUNT_DELAY_MS })
  // Confetti waits for the real score to land, after the flip and the count.
  const revealDone = revealing && revealOvr === cardPlayer.ovr
  const showScoreNotes = !birthday && (!revealing || revealDone)
  // While counting, the card climbs the tiers with its number (bronze → silver → gold → icon), so its
  // colour doesn't give the score away. A birthday card keeps its own look.
  // The six stats and the radar climb with the score so they don't give it away either.
  const shownStats =
    revealing && !birthday ? revealStats(player.stats, revealOvr, cardPlayer.ovr) : player.stats
  // The radar grows out of its 20% ring rather than a single dot.
  const radarStats =
    revealing && !birthday
      ? revealStats(player.stats, revealOvr, cardPlayer.ovr, { from: RADAR_REVEAL_FROM })
      : player.stats
  const shownCard =
    revealing && !birthday
      ? { ...cardPlayer, ovr: revealOvr, rarity: computeRarity(revealOvr), stats: shownStats }
      : cardPlayer
  const { cardRef, download, isDownloading, isSaveReady } = useCardDownload(
    shownOccasion ? `gitscout-${username}-${shownOccasion}` : `gitscout-${username}`
  )

  // Pinned to UTC: the server renders in UTC and the browser in the visitor's zone, so a card refreshed
  // near midnight would print two different days and break hydration (React #418).
  const updatedLabel = m.last_updated({
    date: new Intl.DateTimeFormat(getLocale(), { dateStyle: "medium", timeZone: "UTC" }).format(
      new Date(player.fetchedAt)
    )
  })

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 overflow-x-clip px-4 pt-2 pb-20 outline-none sm:px-6"
    >
      {/* Identity links sit beside the back link, so the column under the card stays short.
          On narrow screens the date moves up beside the back link and the links get their own centered row. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link
          to="/{-$lang}/leaderboard"
          params={{ lang: getLangParam() }}
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className: "-ms-2 w-fit ps-2"
          })}
        >
          <ArrowLeft aria-hidden />
          {m.back_to_leaderboard()}
        </Link>
        <span className="text-xs text-muted-foreground md:hidden">{updatedLabel}</span>
        <div className="flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 md:w-auto md:justify-end">
          <SocialLinks login={player.login} links={player.socialLinks} owner={player.name} />
          {playerCountry(player) ? (
            <>
              <span aria-hidden className="h-4 w-px bg-border" />
              <CountryLink player={player} />
            </>
          ) : null}
          {companies.length > 0 ? (
            <>
              <span aria-hidden className="h-4 w-px bg-border" />
              <CompanyLinks companies={companies} />
            </>
          ) : null}
          <span aria-hidden className="hidden h-4 w-px bg-border md:block" />
          <span className="hidden text-xs text-muted-foreground md:inline">{updatedLabel}</span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[20rem_1fr] md:items-start">
        {/* Sticky only where the whole column fits the screen; on shorter ones it scrolls with the page. */}
        <aside className="flex flex-col items-center gap-4 md:top-[calc(var(--site-header-h)+--spacing(6))] md:[@media(min-height:40rem)]:sticky">
          {birthday ? <BirthdayConfetti /> : null}
          <div
            data-rarity={shownCard.rarity}
            style={
              creatorCard ? { "--frame-2": CREATOR_CARD_BY_ID[creatorCard].theme.line } : undefined
            }
            className="relative flex w-full max-w-80 justify-center"
          >
            {/* Inside the rarity scope so the pieces pick up the card's own frame colours. */}
            {revealDone && !birthday && CELEBRATED_RARITIES.has(cardPlayer.rarity) ? (
              <RevealConfetti />
            ) : null}
            {/* Keyed by tier so the glow flares again each time the counting card levels up. */}
            <div
              key={revealing ? shownCard.rarity : undefined}
              aria-hidden
              className={cn(
                "scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10",
                revealing && "card-reveal-glow"
              )}
            />
            <div className="card-lift relative">
              <div className={revealing ? "card-reveal" : undefined}>
                <CardTilt idle>
                  <PlayerCard player={shownCard} ref={cardRef} occasion={shownOccasion} />
                </CardTilt>
              </div>
            </div>
          </div>
          <PlayerRank ranking={player.ranking} position={player.position} />
          {player.weeklyRise ? <WeeklyRiseBadge rise={player.weeklyRise} /> : null}
          {/* Uses the real score: a birthday card shows 100, and during the reveal it would give it away. */}
          {showScoreNotes ? <NextRarityProgress ovr={player.ovr} /> : null}
          {isGithubStar(player.login) || creatorCard ? (
            <div className="flex flex-wrap justify-center gap-2">
              {isGithubStar(player.login) ? <GithubStarBadge /> : null}
              {creatorCard ? <HallOfFameBadge /> : null}
            </div>
          ) : null}
          <CardActions
            player={player}
            onDownload={download}
            isDownloading={isDownloading}
            isSaveReady={isSaveReady}
            readmeBadgeId={README_BADGE_ID}
            isOwner={isOwner}
            isOwnerPending={!revealing && isViewerPending}
          />
          {revealDone ? (
            <OwnerNudge player={player} />
          ) : lookedUp && !player.verified ? (
            <OwnerNudge player={player} placement="card_lookup" />
          ) : null}
          <PrivateContributionsTip login={player.login} placement="profile" />
          <SeasonLinks login={player.login} seasons={player.seasons} />
          {/* Most visits land on a profile, and none of them saw a way to star the project before. */}
          <GithubStarLink placement="profile" className="self-center" />
          {/* Loads after the page, so it sits last: nothing above it moves when it arrives. */}
          {isOwner && !revealing ? (
            <OwnerProgress rank={player.ranking.overall} total={player.ranking.total} />
          ) : null}
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          {/* Name, title, position and club are on the card; the heading is for screen readers only. */}
          <h1 className="sr-only">
            {m.player_heading({
              name: player.name,
              rarity: rarityLabel(player.rarity),
              ovr: player.ovr
            })}
          </h1>

          {/* Waits for a new card's reveal so it doesn't compete with the flip and the owner nudge. */}
          {setup.open && (!revealing || revealDone) ? (
            <Suspense fallback={null}>
              <ProfileSetup
                player={player}
                viewer={setup.viewer}
                preview={setup.preview}
                onPreviewFace={setSetupFace}
                onPreviewCountry={setSetupCountry}
                onClose={setup.close}
              />
            </Suspense>
          ) : null}

          <RecapPreviewPanel login={player.login} />

          <section aria-labelledby="stats-heading">
            <h2 id="stats-heading" className="sr-only">
              {m.stats_heading()}
            </h2>
            {/* Radar and repos side by side at equal height. */}
            <div className="grid gap-6 lg:grid-cols-2">
              <StatRadar stats={radarStats} />
              <TopRepos login={player.login} repos={player.topRepos} />
            </div>
          </section>

          {/* The scouting report leads the analysis; badges back it up, the role breakdown closes it. */}
          <ScoutReport
            player={player}
            ovr={showScoreNotes ? player.ovr : null}
            strong={showScoreNotes ? strongStat(player.stats, player.rarity) : null}
            isOwner={isOwner && !revealing}
          />
          <AiTools usage={player.aiTools} />
          <BadgeList badges={player.badges} />
          <PositionBreakdown position={player.position} breakdown={player.positionBreakdown} />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-6">
        {/* A Turkish page suggests players in Türkiye first for a card from Türkiye. */}
        <SimilarPlayers
          login={player.login}
          players={
            getLocale() === "tr" && playerCountry(player) === "TR"
              ? player.similarTr
              : player.similar
          }
        />
        <ProfileMentors stats={player.stats} mentors={player.mentors} />
        <DreamTeamSection owner={player} players={player.dreamTeam} />
        {/* The badge serves the profile's owner; the side column changes with who is viewing. */}
        {/* The same gap as between the side column's cards, so the badge reads as one more of them. */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-3">
          <ReadmeBadgeSection
            id={README_BADGE_ID}
            player={player}
            viewer={
              isOwner
                ? { kind: "owner" }
                : viewer
                  ? { kind: "other", login: viewer.login }
                  : { kind: "unknown" }
            }
            className="w-full scroll-mt-6 sm:p-5"
          />
          <ProfilePrompts player={player} />
        </div>
        <RemoveCardLink />
      </div>
    </main>
  )
}
