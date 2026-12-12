import { useCallback, useEffect } from "react"

import {
  useCanGoBack,
  useHydrated,
  useLocation,
  useNavigate,
  useRouter
} from "@tanstack/react-router"

import { trackRecapEventOnce } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"
import { rememberRecapWatched } from "@/helpers/recap-watched"
import { sameLogin } from "@/helpers/same-login"
import { SEASON_YEAR } from "@/helpers/season/season"

import { useViewer } from "@/hooks/use-viewer"

import { RecapCover } from "@/features/recaps/components/RecapCover"
import { SeasonPageSkeleton } from "@/features/recaps/components/SeasonPageSkeleton"
import { SeasonStory } from "@/features/recaps/components/SeasonStory"
import type { SeasonStoryScreenId } from "@/features/recaps/constants/season-story.constants"
import { useSeason } from "@/features/recaps/hooks/use-season"

type SeasonPageProps = {
  username: string
  /** A past season to show; the current one when missing. */
  year?: number
  /** The story screen from the address (`?s=`). */
  screen?: SeasonStoryScreenId
}

/** Whose report it is: the person's own reads "you", anyone else's reads "they". */

export function SeasonPage({ username, year, screen }: SeasonPageProps) {
  const { data } = useSeason(username, year)
  const { player, season } = data
  const lang = getLangParam()
  const navigate = useNavigate()
  const router = useRouter()
  // True once the person got here by moving around the site; false on a shared link opened cold.
  const canGoBack = useCanGoBack()
  const from = useLocation({ select: (location) => location.state.recapFrom ?? "link" })
  const current = season.year === SEASON_YEAR
  // A link on the site plays the story at once (the menu's holds it on the first screen until a tap); the address opened on its own (a shared link, even one copied
  // mid-story with `?s=`) shows the cover first, so a silent story doesn't start over someone who may only want
  // the picture. Watching from there starts at that screen. A past season has no summary picture for a cover
  // and still opens straight into the story.
  const playing = !current || from !== "link"
  // The story only runs in the browser. The server draws its loading frame, so a shared link opened cold
  // shows the story's shape from the first paint instead of a page that vanishes under it.
  const hydrated = useHydrated()
  const { data: viewer } = useViewer()
  // The share text says "my year" only to the signed-in owner; anyone else shares it by name.
  const isOwner = hydrated && sameLogin(viewer?.login, player.login)
  const shareInput = {
    card: data.card,
    season,
    standing: data.standing,
    final: data.final,
    name: player.name,
    voice: isOwner ? ("own" as const) : ("neutral" as const)
  }

  useEffect(() => {
    if (!hydrated || !playing) return
    // Once opened, even if closed on its first screen, the menu opens this page next time; see SeasonNavLink.
    rememberRecapWatched(player.login, season.year)
    trackRecapEventOnce(season.year, {
      name: "recap_story_opened",
      login: player.login,
      from
    })
  }, [hydrated, playing, season.year, player.login, from])

  // Both swap the story and the cover in place, so Back still leaves the recap for wherever it was opened from.
  const watch = () => {
    void navigate({
      to: ".",
      search: (previous) => previous,
      state: { recapFrom: "cover" },
      replace: true,
      resetScroll: false
    })
  }

  // The current season's story closes onto its cover. A past season, which has none, goes back where the
  // person came from, or to their profile on a link opened cold.
  const closeStory = () => {
    if (current) {
      void navigate({
        to: ".",
        search: (previous) => ({ year: previous.year }),
        state: {},
        replace: true
      })
      return
    }
    if (canGoBack) {
      router.history.back()
      return
    }
    void navigate({
      to: "/{-$lang}/u/$username",
      params: { lang, username: player.login },
      replace: true
    })
  }

  // The address follows the story without adding to the history, so Back still leaves the recap. It keeps the
  // history state, which says the story is playing; without it the page would fall back to the cover.
  const showScreen = useCallback(
    (next: SeasonStoryScreenId) => {
      void navigate({
        to: ".",
        search: (previous) => ({ ...previous, s: next }),
        state: true,
        replace: true,
        resetScroll: false
      })
    },
    [navigate]
  )

  if (!playing) {
    return <RecapCover report={data} onWatch={watch} shareInput={shareInput} />
  }

  if (!hydrated) return <SeasonPageSkeleton />

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col outline-none"
    >
      <SeasonStory
        report={data}
        // The story speaks to the person whose year it is, whoever watches: anyone else knows whose it is.
        voice="own"
        occasion={null}
        onClose={closeStory}
        // Browsers only let sound start after a tap; a link opened cold starts quiet with the switch at hand.
        startMuted={from === "link" && !canGoBack}
        shareInput={shareInput}
        initialScreen={screen}
        onScreenChange={showScreen}
        // A link copied mid-story (`?s=`) opens where it was, with nothing to wait for.
        waitForStart={from === "header" && !screen}
      />
    </main>
  )
}
