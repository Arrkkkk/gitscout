import "@fontsource-variable/bricolage-grotesque/index.css"

import { useEffect, useRef, useState } from "react"
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react"

import {
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  Share2,
  TriangleAlert,
  Volume2,
  VolumeX,
  X
} from "lucide-react"
import { cn } from "cn"

import type { CardOccasion } from "@/types/card-preview.types"
import type { SeasonReport } from "@/types/season.types"

import { trackFeatureOnce, trackRecapEventOnce } from "@/lib/analytics"
import { recapOgPath, recapOgVersion } from "@/helpers/card/og-version"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"
import { SEASON_YEAR } from "@/helpers/season/season"
import {
  seasonStorySlideMs,
  seasonStorySlides,
  STORY_FINALE_CHROME,
  STORY_WIDE_CARD_SHARE,
  STORY_WIDE_FINALE_CHROME,
  storyCardScale,
  storyScreenName
} from "@/helpers/season/season-story"

import { HeroDotField } from "@/components/shared/HeroDotField"
import { RecapShareButton } from "@/features/recaps/components/RecapShareButton"
import { SeasonStoryBrand } from "@/features/recaps/components/SeasonStoryBrand"
import { SeasonStorySlide } from "@/features/recaps/components/SeasonStorySlide"
import { SeasonStoryStill } from "@/features/recaps/components/SeasonStoryStill"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/recaps/constants/season-share.constants"
import {
  SEASON_STORY_SCREEN_IDS,
  SEASON_STORY_TONE
} from "@/features/recaps/constants/season-story.constants"
import type { SeasonStoryScreenId } from "@/features/recaps/constants/season-story.constants"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"
import { storyScreenColor } from "@/features/recaps/helpers/season-story-color"
import { seasonStorySlideTitle } from "@/features/recaps/helpers/season-story-text"
import { useSeasonMusic } from "@/features/recaps/hooks/use-season-music"
import { useStoryScreen } from "@/features/recaps/hooks/use-story-screen"
import type { SeasonStoryActions } from "@/features/recaps/types/season-story.types"
import * as m from "@/paraglide/messages.js"
import { localizeHref } from "@/paraglide/runtime.js"

/** A press shorter than this is a tap; a longer one only holds the screen. */
const TAP_MS = 250
/** The longest a screen's entrance holds the arrows back, whatever runs on it. */
const SETTLE_MAX_MS = 3500
/** The local dev server skips that wait, so screens can be stepped through quickly while testing. */
const WAIT_FOR_ENTRANCE = import.meta.env.MODE !== "development"

/** The left part of the frame goes back, the rest goes forward, as in story apps. */
const BACK_ZONE = 0.3
/** How far a finger has to travel sideways before a press counts as a swipe rather than a tap. */
const SWIPE_PX = 40
type SeasonStoryProps = {
  report: SeasonReport
  voice: "own" | "other"
  /** The card face the share images use, so the finale shows the same one. */
  occasion: CardOccasion | null
  onClose: () => void
  /** Starts with the music off, for a story that opened without a tap. */
  startMuted?: boolean
  /** What the finale's share button shares. */
  shareInput: SeasonShareInput
  /** The screen to open on, from the address; the first one when missing or not in this story. */
  initialScreen?: SeasonStoryScreenId
  /** Told each screen the story moves to, so the page can keep it in the address. */
  onScreenChange?: (screen: SeasonStoryScreenId) => void
  /**
   * Holds the story on its first screen, music off, until a tap starts it: for a story that opened from a menu,
   * so the person sees what is about to play before it runs.
   */
  waitForStart?: boolean
}

/**
 * The recap as a full-screen story over the report: one large fact per screen, the card's own colour behind
 * it, ending on the summary around the card; any screen can be saved as an image. Screens move on by themselves; a tap on the right goes on, on
 * the left goes back, a swipe turns the page and a press holds. Arrow keys, Space and Esc do the same from a keyboard, and the report
 * stays underneath for the details.
 */
export function SeasonStory({
  report,
  voice,
  occasion,
  onClose,
  startMuted = false,
  shareInput,
  initialScreen,
  onScreenChange,
  waitForStart = false
}: SeasonStoryProps) {
  const slides = seasonStorySlides(report)
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      slides.findIndex((item) => SEASON_STORY_SCREEN_IDS[item.kind] === initialScreen)
    )
  )
  // Bumped to restart the current screen's timer, as when going back from the first screen.
  const [run, setRun] = useState(0)
  const [paused, setPaused] = useState(false)
  const [held, setHeld] = useState(false)
  const [hidden, setHidden] = useState(false)
  // Read in the browser only; the story never renders on the server.
  const [reduced] = useState(prefersReducedMotion)
  // Only on the opening screen, and not when nothing moves on by itself anyway.
  const [waiting, setWaiting] = useState(() => waitForStart && index === 0 && !reduced)
  const [frame, setFrame] = useState({ width: 0, height: 0 })
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  // True while the current screen's entrance still plays; the arrows wait for it.
  const settlingRef = useRef(false)
  const press = useRef<{ at: number; x: number; y: number } | null>(null)

  const last = slides.length - 1
  const slide = slides[Math.min(index, last)]
  const atEnd = index >= last
  const {
    capturing: savingScreen,
    failed: screenFailed,
    shareReady,
    stillRef: screenStillRef,
    save: saveScreen,
    download: downloadScreen,
    share: shareScreen
  } = useStoryScreen({
    login: report.card.login,
    year: report.season.year,
    current: index,
    onSaved: (kind) => {
      trackRecapEventOnce(
        report.season.year,
        {
          name: "recap_image_downloaded",
          login: report.card.login,
          image: storyScreenName(kind)
        },
        `story:${storyScreenName(kind)}`
      )
    }
  })
  const savingSlide = savingScreen === null ? undefined : slides[savingScreen]
  // A screen being saved, or waiting for its share tap, holds the story where it is.
  const stopped = waiting || paused || held || hidden || savingScreen !== null || shareReady
  const autoplay = !reduced && !atEnd
  const music = useSeasonMusic({ kind: slide?.kind, playing: !stopped, startMuted })

  // The person read the opening screen while it waited, so the story goes straight on to the next one.
  const startStory = () => {
    setWaiting(false)
    setIndex(Math.min(1, last))
  }

  const next = () => {
    if (waiting) {
      startStory()
      return
    }
    if (settlingRef.current) return
    if (index < last) setIndex(index + 1)
  }
  const previous = () => {
    if (settlingRef.current) return
    if (index > 0) setIndex(index - 1)
    else setRun(run + 1)
  }
  const replay = () => {
    setIndex(0)
    setRun(run + 1)
    setPaused(false)
  }

  // A screen plays its entrance through before the arrows, keys or taps move on: until every finite
  // animation on it has finished (the timer bar and endless loops aside), or SETTLE_MAX_MS at the most.
  useEffect(() => {
    const element = frameRef.current
    if (!WAIT_FOR_ENTRANCE || !element || typeof element.getAnimations !== "function") return
    // The arrows show it too: dimmed while the entrance plays (a data attribute, so no render is needed).
    const mark = (settling: boolean) => {
      settlingRef.current = settling
      rootRef.current?.toggleAttribute("data-settling", settling)
    }
    mark(true)
    let cancelled = false
    const settle = () => {
      if (!cancelled) mark(false)
    }
    // Reading the animations flushes styles, so the new screen's entrances are already listed. No frame
    // wait: a hidden tab runs no frames and would hold the arrows until the cap.
    const entrances = element.getAnimations({ subtree: true }).filter((animation) => {
      const effect = animation.effect
      const target = effect instanceof KeyframeEffect ? effect.target : null
      return (
        effect?.getTiming().iterations !== Infinity &&
        !(target instanceof Element && target.classList.contains("season-story-progress"))
      )
    })
    void Promise.allSettled(entrances.map((animation) => animation.finished)).then(settle)
    const cap = setTimeout(settle, SETTLE_MAX_MS)
    return () => {
      cancelled = true
      clearTimeout(cap)
      mark(false)
    }
  }, [index, run])

  const screenKind = slide?.kind
  useEffect(() => {
    if (screenKind) onScreenChange?.(SEASON_STORY_SCREEN_IDS[screenKind])
  }, [screenKind, onScreenChange])

  // Reaching the last screen counts as having watched the recap; skipping ahead with the arrows counts too.
  useEffect(() => {
    if (!atEnd) return
    trackRecapEventOnce(report.season.year, {
      name: "recap_finale_reached",
      login: report.card.login
    })
  }, [atEnd, report.card.login, report.season.year])

  // The furthest screen reached, read when the viewer leaves; a ref, so leaving does not re-run on every screen.
  const furthest = useRef<{ index: number; screen: SeasonStoryScreenId } | null>(null)
  useEffect(() => {
    if (!screenKind || (furthest.current && furthest.current.index >= index)) return
    furthest.current = { index, screen: SEASON_STORY_SCREEN_IDS[screenKind] }
  }, [index, screenKind])

  // Where people stop: sent once per session, when the story closes or the tab is hidden before the last
  // screen. Hidden covers closing the tab, where a request started on unload may never leave the browser.
  // Closing is sent a tick later and cancelled if the effect runs again at once, so a remount that is not a
  // close (React's development double run) does not count as leaving on the first screen.
  const login = report.card.login
  const year = report.season.year
  const pendingLeave = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    clearTimeout(pendingLeave.current)
    const leave = () => {
      const reached = furthest.current
      if (!reached || reached.screen === SEASON_STORY_SCREEN_IDS.finale) return
      trackRecapEventOnce(year, { name: "recap_story_left", login, screen: reached.screen })
    }
    const onVisibility = () => {
      if (document.visibilityState === "hidden") leave()
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      pendingLeave.current = setTimeout(leave, 0)
    }
  }, [login, year])

  // The page under the story stays still. Where focus goes once it closes is the page's call.
  useEffect(() => {
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = "hidden"
    return () => {
      root.style.overflow = overflow
    }
  }, [])

  // Focus moves into the story as it opens; later, on a new screen or when the pause and replay
  // buttons swap, the focused button may be gone, and focus comes back so the keys keep working.
  useEffect(() => {
    const root = rootRef.current
    if (root && !root.contains(document.activeElement)) root.focus()
  }, [index, run, autoplay])

  // A story in a background tab shouldn't run on unseen.
  useEffect(() => {
    const sync = () => setHidden(document.visibilityState === "hidden")
    document.addEventListener("visibilitychange", sync)
    return () => document.removeEventListener("visibilitychange", sync)
  }, [])

  // The finale's card fits whatever height the frame has.
  useEffect(() => {
    const element = frameRef.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setFrame({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // Only the landscape screen's CSS makes the frame wider than tall.
  const wide = frame.width > frame.height
  const cardScale = wide
    ? storyCardScale(
        { width: frame.width * STORY_WIDE_CARD_SHARE, height: frame.height },
        STORY_WIDE_FINALE_CHROME
      )
    : storyCardScale(frame, STORY_FINALE_CHROME)

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const onControl = event.target instanceof HTMLElement && event.target.closest("button, a")
    if (event.key === "ArrowRight") {
      event.preventDefault()
      next()
    } else if (event.key === "ArrowLeft") {
      event.preventDefault()
      previous()
    } else if (event.key === "Escape") {
      event.preventDefault()
      onClose()
    } else if (event.key === " " && !onControl) {
      event.preventDefault()
      if (waiting) startStory()
      else setPaused(!paused)
    } else if (event.key === "Tab") {
      trapFocus(event, rootRef.current)
    }
  }

  // Buttons, links and rows that scroll on their own keep their presses; everywhere else is a tap zone.
  const isControl = (event: PointerEvent) =>
    event.target instanceof HTMLElement &&
    event.target.closest("button, a, [data-story-control]") !== null

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isControl(event) || event.button !== 0) return
    press.current = { at: performance.now(), x: event.clientX, y: event.clientY }
    setHeld(true)
  }
  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = press.current
    press.current = null
    setHeld(false)
    if (!start) return
    // A sideways swipe turns the page however long it took: right to left goes on, as in story apps.
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next()
      else previous()
      return
    }
    // A long press, or an upward or downward drag, only held the screen.
    if (performance.now() - start.at > TAP_MS || Math.abs(dy) >= SWIPE_PX) return
    const box = event.currentTarget.getBoundingClientRect()
    if (start.x - box.left < box.width * BACK_ZONE) previous()
    else next()
  }
  const pointerCancel = () => {
    press.current = null
    setHeld(false)
  }

  // On a landscape frame the summary is saved as the recap's link preview, a picture made for feeds like
  // LinkedIn's; only the current season has one, so other years keep the upright screen.
  const saveSummary = () => {
    if (wide && report.season.year === SEASON_YEAR) {
      const path = `${recapOgPath(report.card.login)}?v=${recapOgVersion(report.card.fetchedAt)}`
      void downloadScreen(localizeHref(path), last, "finale")
    } else {
      void saveScreen(last, "finale")
    }
  }

  const actions: SeasonStoryActions = {
    share: <RecapShareButton input={shareInput} />,
    start: waiting ? startStory : undefined
  }

  const screenColor = slide ? storyScreenColor(slide, report) : null
  const style: CSSProperties = {
    "--tier": SEASON_SHARE_TIER[report.card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    ...(screenColor
      ? {
          "--screen": screenColor.color
        }
      : {})
  }

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={m.season_story_label({ year: report.season.year })}
      tabIndex={-1}
      onKeyDown={keyDown}
      style={style}
      className="season-story fixed inset-0 z-[60] flex items-center justify-center bg-black text-white outline-none sm:gap-6"
    >
      <button
        type="button"
        onClick={previous}
        aria-label={m.season_story_previous()}
        data-side="previous"
        className="season-story-side inline-flex"
      >
        <ChevronLeft aria-hidden />
      </button>

      <div
        ref={frameRef}
        data-rarity={report.card.rarity}
        data-tone={slide ? (screenColor?.tone ?? SEASON_STORY_TONE[slide.kind]) : undefined}
        data-ink={screenColor?.ink}
        className="season-share season-story-frame season-story-live relative flex h-dvh w-full flex-col overflow-clip sm:aspect-9/16 sm:h-[min(100dvh-2rem,56rem)] sm:w-auto sm:rounded-3xl"
      >
        {screenColor?.backdrop ? (
          <div
            aria-hidden
            style={{ backgroundImage: `url(${screenColor.backdrop})` }}
            className="season-story-backdrop"
          />
        ) : null}
        {/* Every screen's dots react to the pointer and cover the whole frame, under the top bar too. Drawn
          again for each tone, since a tone sets the dots' ink. */}
        <HeroDotField key={slide ? (screenColor?.tone ?? SEASON_STORY_TONE[slide.kind]) : "none"} />
        <div className="relative z-10 flex flex-col gap-3 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          {/* The status line below says where the viewer is; the bars are for the eye. */}
          <ol aria-hidden className="flex gap-1">
            {slides.map((item, itemIndex) => (
              <li
                key={item.kind}
                className="h-[3px] flex-1 overflow-hidden rounded-full bg-(--track)"
              >
                <span
                  key={itemIndex === index ? `${index}-${run}` : undefined}
                  onAnimationEnd={itemIndex === index ? next : undefined}
                  style={{
                    animationPlayState: stopped ? "paused" : "running",
                    animationDuration: `${seasonStorySlideMs(item)}ms`
                  }}
                  className={cn(
                    "block h-full origin-left rounded-full bg-(--ink)",
                    itemIndex < index || (itemIndex === index && !autoplay)
                      ? "scale-x-100"
                      : itemIndex === index
                        ? "season-story-progress"
                        : "scale-x-0"
                  )}
                />
              </li>
            ))}
          </ol>
          <div className="flex items-center justify-between gap-2">
            <SeasonStoryBrand login={report.card.login} year={report.season.year} />
            <div className="flex shrink-0 items-center">
              {shareReady ? (
                // A fresh tap, so the share sheet opens: drawing the file took longer than the first one lasts.
                <button
                  type="button"
                  onClick={() => void shareScreen()}
                  aria-label={m.season_story_share_screen()}
                  className="season-story-icon"
                >
                  <Share2 aria-hidden />
                </button>
              ) : slide && slide.kind !== "support" && !(slide.kind === "finale" && !wide) ? (
                // An upright finale has its own download under the pictures; the support screen is no picture to keep.
                <button
                  type="button"
                  onClick={() =>
                    slide.kind === "finale" ? saveSummary() : void saveScreen(index, slide.kind)
                  }
                  disabled={savingScreen !== null}
                  aria-label={
                    savingScreen !== null
                      ? m.season_story_save_screen_busy()
                      : screenFailed
                        ? m.season_story_save_screen_failed()
                        : m.season_story_save_screen()
                  }
                  className="season-story-icon disabled:opacity-80"
                >
                  {savingScreen !== null ? (
                    <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
                  ) : screenFailed ? (
                    <TriangleAlert aria-hidden />
                  ) : (
                    <Download aria-hidden />
                  )}
                </button>
              ) : null}
              {atEnd ? (
                <button
                  type="button"
                  onClick={replay}
                  aria-label={m.season_story_replay()}
                  className="season-story-icon"
                >
                  <RotateCcw aria-hidden />
                </button>
              ) : null}
              {autoplay && !waiting ? (
                <button
                  type="button"
                  onClick={() => setPaused(!paused)}
                  aria-label={paused ? m.season_story_resume() : m.season_story_pause()}
                  className="season-story-icon"
                >
                  {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
                </button>
              ) : null}
              {music.available ? (
                <button
                  type="button"
                  onClick={() => {
                    trackFeatureOnce("recap_music")
                    music.toggle()
                  }}
                  aria-label={
                    music.enabled ? m.season_story_music_off() : m.season_story_music_on()
                  }
                  className="season-story-icon"
                >
                  {music.enabled ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label={m.season_story_close()}
                className="season-story-icon"
              >
                <X aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <p role="alert" className="sr-only">
          {screenFailed ? m.season_story_save_screen_failed() : null}
        </p>
        <p role="status" className="sr-only">
          {slide
            ? m.season_story_status({
                current: index + 1,
                total: slides.length,
                title: seasonStorySlideTitle(slide, report, voice)
              })
            : null}
        </p>

        <div
          onPointerDown={pointerDown}
          onPointerUp={pointerUp}
          onPointerCancel={pointerCancel}
          onPointerLeave={pointerCancel}
          onContextMenu={(event) => event.preventDefault()}
          // Sized by the frame, not its content, so a screen can size its type and charts to it. Sideways
          // moves stay with the story, so the browser doesn't take a swipe over and cancel the press.
          className="[container-type:size] relative min-h-0 flex-1 touch-pan-y touch-pinch-zoom overflow-clip px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] select-none"
        >
          {slide ? (
            <div key={`${index}-${run}`} className="h-full">
              <SeasonStorySlide
                slide={slide}
                report={report}
                voice={voice}
                occasion={occasion}
                cardScale={cardScale}
                wide={wide}
                actions={actions}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* The still copy of the screen being saved, off-screen while it is captured. */}
      <div
        ref={screenStillRef}
        aria-hidden
        inert
        className="pointer-events-none fixed top-0 -left-[10000px]"
      >
        {savingSlide ? (
          <SeasonStoryStill report={report} slide={savingSlide} voice={voice} occasion={occasion} />
        ) : null}
      </div>

      <button
        type="button"
        onClick={next}
        disabled={atEnd}
        aria-label={m.season_story_next()}
        data-side="next"
        className="season-story-side inline-flex"
      >
        <ChevronRight aria-hidden />
      </button>
    </div>
  )
}

/** A modal: Tab stays inside. */
function trapFocus(event: KeyboardEvent<HTMLDivElement>, root: HTMLElement | null) {
  const focusable = Array.from(
    root?.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]") ?? []
  ).filter((element) => element.offsetParent !== null)
  const first = focusable[0]
  const lastItem = focusable.at(-1)
  if (!first || !lastItem) return
  if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
    event.preventDefault()
    lastItem.focus()
  } else if (!event.shiftKey && document.activeElement === lastItem) {
    event.preventDefault()
    first.focus()
  }
}
