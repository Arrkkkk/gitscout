import { Suspense, useEffect, useState } from "react"
import type { ComponentType, ReactNode } from "react"

import { Link, useHydrated } from "@tanstack/react-router"
import { ArrowLeft } from "lucide-react"
import { cn } from "cn"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ProfileSetupProps } from "@/types/profile-setup.types"
import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"
import type { CountryCode } from "@/constants/player-country.constants"

import { trackFeatureOnce } from "@/lib/analytics"
import { BIRTHDAY_OVR } from "@/helpers/birthday"
import { creatorCardFor } from "@/helpers/card/creator-card"
import { isHalloween, isNewYear, isRepublicDay } from "@/helpers/card/special-days"
import { profileCompanies } from "@/helpers/company/company-name"
import { isGithubStar } from "@/helpers/github-star"
import { getLangParam } from "@/helpers/localized-url"
import { playerCountry } from "@/helpers/player-country"
import { rarityLabel } from "@/helpers/player-text"
import { sameLogin } from "@/helpers/same-login"
import { computeRarity } from "@/helpers/scoring/score-player"

import { usePlayerCompanyLeague } from "@/hooks/use-league"
import { usePlayer } from "@/hooks/use-player"
import { useViewer } from "@/hooks/use-viewer"

import { CardTilt } from "@/components/shared/player/CardTilt"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { SocialLinks } from "@/components/shared/SocialLinks"
import { buttonVariants } from "@/components/ui/button"
import { AiTools } from "@/features/players/components/AiTools"
import { BadgeList } from "@/features/players/components/BadgeList"
import { BirthdayConfetti } from "@/features/players/components/BirthdayConfetti"
import { CardActions } from "@/features/players/components/CardActions"
import { CompanyLinks } from "@/features/players/components/CompanyLinks"
import { CountryLink } from "@/features/players/components/CountryLink"
import { DreamTeamSection } from "@/features/players/components/DreamTeamSection"
import { GithubStarBadge } from "@/features/players/components/GithubStarBadge"
import { HallOfFameBadge } from "@/features/players/components/HallOfFameBadge"
import { LevelUpDialog } from "@/features/players/components/LevelUpDialog"
import { LevelUpReplayButton } from "@/features/players/components/LevelUpReplayButton"
import { NextRarityProgress } from "@/features/players/components/NextRarityProgress"
import { OwnerNudge } from "@/features/players/components/OwnerNudge"
import { OwnerProgress } from "@/features/players/components/OwnerProgress"
import { PlayerRank } from "@/features/players/components/PlayerRank"
import { PositionBreakdown } from "@/features/players/components/PositionBreakdown"
import { ProfileCta } from "@/features/players/components/ProfileCta"
import { ProfileMentors } from "@/features/players/components/ProfileMentors"
import { ProfilePrompts } from "@/features/players/components/ProfilePrompts"
import { ReadmeBadgeSection } from "@/features/players/components/ReadmeBadgeSection"
import { RecapPreviewPanel } from "@/features/players/components/RecapPreviewPanel"
import { RefreshNote } from "@/features/players/components/RefreshNote"
import { RemoveCardLink } from "@/features/players/components/RemoveCardLink"
import { RevealConfetti } from "@/features/players/components/RevealConfetti"
import { RevealReplayButton } from "@/features/players/components/RevealReplayButton"
import { ScoreIncludes } from "@/features/players/components/ScoreIncludes"
import { ScoutReport } from "@/features/players/components/ScoutReport"
import { SeasonLinks } from "@/features/players/components/SeasonLinks"
import { SimilarPlayers } from "@/features/players/components/SimilarPlayers"
import { StatRadar } from "@/features/players/components/StatRadar"
import { TopRepos } from "@/features/players/components/TopRepos"
import { WeeklyRiseBadge } from "@/features/players/components/WeeklyRiseBadge"
import { isProgrammersDay } from "@/features/players/helpers/programmers-day"
import { revealStats } from "@/features/players/helpers/reveal-stats"
import { strongStat } from "@/features/players/helpers/strong-stat"
import { useCardDownload } from "@/features/players/hooks/use-card-download"
import { useCardLookup } from "@/features/players/hooks/use-card-lookup"
import { useCardReveal } from "@/features/players/hooks/use-card-reveal"
import { useEasedCount } from "@/features/players/hooks/use-eased-count"
import { useLevelUp } from "@/features/players/hooks/use-level-up"
import { useProfileSetupOffer } from "@/features/players/hooks/use-profile-setup-offer"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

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
  /** The owner's setup, drawn by the account feature; pass it lazy, so visitors never load it. */
  ProfileSetup: ComponentType<ProfileSetupProps>
  /** The tip about private contributions, drawn by the account feature. */
  renderPrivateTip: (login: string) => ReactNode
}

export function PlayerDetail({ username, ProfileSetup, renderPrivateTip }: PlayerDetailProps) {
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
  // A card just created counts as the viewer's own too, so unverified owners see the challenge at the best moment.
  const isOwner = revealing || sameLogin(viewer?.login, player.login)
  const ownVisit = !revealing && sameLogin(viewer?.login, player.login)
  useEffect(() => {
    // Analytics is outside React: counted once a session, so owners coming back show apart from other visits.
    if (ownVisit) trackFeatureOnce("own_profile_view")
  }, [ownVisit])
  // Only the signed-in owner: anyone else opening the page first would otherwise see their moment.
  const levelUpState = useLevelUp(player.login, player.ovr, ownVisit && !birthday)
  // A reveal owns the card while it plays: a level-up under it would count, celebrate and open its dialog early.
  const levelUp = revealing
    ? { ...levelUpState, levelUp: null, ovr: player.ovr, done: false }
    : levelUpState
  const levelingUp = levelUp.levelUp !== null || (levelUp.ovr !== player.ovr && !birthday)
  const levelUpDone = levelUp.levelUp !== null && levelUp.done
  useEffect(() => {
    if (levelUpDone) trackFeatureOnce("level_up")
  }, [levelUpDone])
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
      : levelingUp
        ? { ...cardPlayer, ovr: levelUp.ovr, rarity: computeRarity(levelUp.ovr) }
        : cardPlayer
  const { cardRef, download, isDownloading, isSaveReady } = useCardDownload(
    shownOccasion ? `gitscout-${username}-${shownOccasion}` : `gitscout-${username}`
  )

  // Pinned to UTC: the server renders in UTC and the browser in the visitor's zone, so a card refreshed
  // near midnight would print two different days and break hydration (React #418).
  const updatedDate = new Intl.DateTimeFormat(getLocale(), {
    dateStyle: "medium",
    timeZone: "UTC"
  }).format(new Date(player.fetchedAt))
  const canVerify = hydrated && !viewerQuery.isPending && !viewer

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
        {/* For testing the reveal and the level-up; never part of a production build, and kept out of the
            row under the card so that row looks as visitors see it. */}
        {import.meta.env.DEV ? (
          <div className="me-auto flex gap-1">
            <RevealReplayButton />
            <LevelUpReplayButton />
          </div>
        ) : null}
        <RefreshNote
          date={updatedDate}
          verified={player.verified === true}
          canVerify={canVerify}
          className="md:hidden"
        />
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
          <RefreshNote
            date={updatedDate}
            verified={player.verified === true}
            canVerify={canVerify}
            className="max-md:hidden"
          />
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
            {(revealDone || levelUpDone) &&
            !birthday &&
            CELEBRATED_RARITIES.has(cardPlayer.rarity) ? (
              <RevealConfetti />
            ) : null}
            {/* Keyed by tier so the glow flares again each time the counting card levels up. */}
            <div
              key={revealing || levelingUp ? shownCard.rarity : undefined}
              aria-hidden
              className={cn(
                "scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10",
                (revealing || levelingUp) && "card-reveal-glow"
              )}
            />
            <div className="card-lift relative">
              <div className={revealing ? "card-reveal" : undefined}>
                <CardTilt idle>
                  {/* While it levels up the card wears its tier, so the move shows even on a holiday face. */}
                  <PlayerCard
                    player={shownCard}
                    ref={cardRef}
                    occasion={levelingUp ? undefined : shownOccasion}
                  />
                </CardTilt>
              </div>
            </div>
          </div>
          {/* Right under the card: its owner decides while the reveal is still on screen. */}
          {revealDone ? (
            <OwnerNudge player={player} />
          ) : lookedUp && !player.verified ? (
            <OwnerNudge player={player} placement="card_lookup" />
          ) : null}
          {levelUp.levelUp ? (
            <LevelUpDialog
              player={player}
              levelUp={levelUp.levelUp}
              ready={levelUpDone}
              onDismiss={levelUp.dismiss}
            />
          ) : null}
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
            viewerLogin={viewer?.login}
          />
          <ScoreIncludes player={player} />
          {renderPrivateTip(player.login)}
          {/* On phones these move to the end of the page, so the stats come right after the card. The project's
              star link left this column: 9 clicks in 17 days against 64 from the header's. */}
          <div className="flex w-full flex-col items-center gap-4 max-md:hidden">
            <SeasonLinks login={player.login} seasons={player.seasons} />
          </div>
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

          {/* Right under the stats, where visits still reach: the old spot at the foot of the page got few clicks. */}
          <ProfilePrompts player={player} readmeBadgeId={README_BADGE_ID} />
          {/* One percentage, read at a glance, so it comes before the longer scouting report. */}
          <AiTools usage={player.aiTools} />
          {/* The scouting report leads the analysis; badges back it up, the role breakdown closes it. */}
          <ScoutReport
            player={player}
            ovr={showScoreNotes ? player.ovr : null}
            strong={showScoreNotes ? strongStat(player.stats, player.rarity) : null}
            isOwner={isOwner && !revealing}
          />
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
        {/* The badge serves the profile's owner; a visitor known to be signed out also gets the box for their own
            card. Only once the session has answered, so the owner never sees it come and go. */}
        <div
          className={cn(
            "grid gap-4 lg:gap-3",
            canVerify ? "lg:grid-cols-[minmax(0,1fr)_20rem]" : undefined
          )}
        >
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
          {canVerify ? (
            <div className="flex flex-col">
              <ProfileCta player={player} />
            </div>
          ) : null}
        </div>
        <div className="flex flex-col items-center gap-4 md:hidden">
          <SeasonLinks login={player.login} seasons={player.seasons} />
        </div>
        <RemoveCardLink />
      </div>
    </main>
  )
}
