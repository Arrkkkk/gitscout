import { useLayoutEffect, useState } from "react"
import type { ReactNode } from "react"

import { Download, LoaderCircle, Share2, TriangleAlert } from "lucide-react"
import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"
import { RECAP_DEFAULT_THEMES, RECAP_STYLES, RECAP_THEMES } from "@/constants/recap-theme.constants"
import type { RecapStyle, RecapTheme } from "@/constants/recap-theme.constants"

import { trackRecapEventOnce } from "@/lib/analytics"
import { rarityLabel } from "@/helpers/player-text"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"
import { seasonStorySlides } from "@/helpers/season/season-story"

import { RecapCoverStill } from "@/features/recaps/components/RecapCoverStill"
import { RecapPicture } from "@/features/recaps/components/RecapPicture"
import { RecapThemeSwatch } from "@/features/recaps/components/RecapThemeSwatch"
import { SEASON_SHARE_TIER } from "@/features/recaps/constants/season-share.constants"
import { recapStyleLabel, recapThemeLabel } from "@/features/recaps/helpers/recap-picture-text"
import { step } from "@/features/recaps/helpers/season-story-step"
import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"
import { useStoryScreen } from "@/features/recaps/hooks/use-story-screen"
import * as m from "@/paraglide/messages.js"

/** The space between two pictures in the row. */
const GAP = 12
/** The most of the row's width one picture takes, so the next one's edge always shows beside it. */
const PICTURE_SHARE = 0.72
/** Room kept above and below a picture, so the row never cuts its edge or shadow. */
const PICTURE_AIR = 20

type SeasonStoryPickerProps = {
  report: SeasonReport
  /** The share button the story hands its finale. */
  share: ReactNode
}

/**
 * The story's last screen on an upright frame: the recap's four pictures in a row to swipe through, the next
 * one peeking at the edge, then the open picture's colours and a share and a download button. The download
 * saves the open picture in its chosen colour, drawn in the browser as on the cover page.
 */
export function SeasonStoryPicker({ report, share }: SeasonStoryPickerProps) {
  const slides = seasonStorySlides(report)
  // Kept in state rather than a ref, so the row is measured once it is on the page.
  const [row, setRow] = useState<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ width: number; inset: number } | null>(null)
  const [open, setOpen] = useState(0)
  const [themes, setThemes] = useState<Record<RecapStyle, RecapTheme>>(() => ({
    ...RECAP_DEFAULT_THEMES
  }))
  const variant = RECAP_STYLES[open] ?? RECAP_STYLES[0]
  const theme = themes[variant]
  const rarity = rarityLabel(report.card.rarity)
  const tier = SEASON_SHARE_TIER[report.card.rarity]

  const {
    capturing,
    failed,
    shareReady,
    stillRef,
    save,
    share: shareFile
  } = useStoryScreen({
    login: report.card.login,
    year: report.season.year,
    current: 0,
    onSaved: () =>
      trackRecapEventOnce(
        report.season.year,
        { name: "recap_image_downloaded", login: report.card.login, image: "summary" },
        `story:summary-${variant}`
      ),
    look: `${variant}:${theme.id}`
  })
  const busy = capturing !== null

  // Each picture is as tall as the row allows, but never so wide that the next one's edge can't show.
  useLayoutEffect(() => {
    if (!row) return
    const measure = () => {
      const width = Math.min(
        (row.clientHeight - PICTURE_AIR * 2) * (STORY_FRAME.width / STORY_FRAME.height),
        row.clientWidth * PICTURE_SHARE
      )
      // A row with no room yet draws no pictures rather than drawing them at nothing.
      if (width <= 0) return
      // The first and the last picture can stop in the middle too.
      setSize({ width, inset: (row.clientWidth - width) / 2 })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [row])

  const stride = size ? size.width + GAP : 0
  // Marked at once, so the name and colours follow the tap rather than the scroll.
  const show = (index: number) => {
    setOpen(index)
    row?.scrollTo({
      left: index * stride,
      behavior: prefersReducedMotion() ? "auto" : "smooth"
    })
  }

  return (
    <div className="season-story-picker flex h-full flex-col items-center gap-3">
      <div
        ref={setRow}
        // The story's own taps and swipes leave the row alone, so a swipe here changes the picture.
        data-story-control
        role="group"
        aria-label={m.season_story_picker_label()}
        onScroll={(event) => {
          if (stride) setOpen(Math.round(event.currentTarget.scrollLeft / stride))
        }}
        style={{
          ...step(0),
          gap: GAP,
          paddingInline: size?.inset
        }}
        className="-mx-6 flex min-h-0 w-[calc(100%+3rem)] flex-1 snap-x snap-mandatory [scrollbar-width:none] items-center overflow-x-auto overflow-y-hidden overscroll-x-contain [&::-webkit-scrollbar]:hidden"
      >
        {size
          ? RECAP_STYLES.map((item, index) => (
              <button
                key={item}
                type="button"
                tabIndex={-1}
                aria-hidden={index !== open}
                onClick={() => show(index)}
                style={{ width: size.width }}
                className="shrink-0 cursor-pointer snap-center"
              >
                <RecapCoverStill
                  frame={STORY_FRAME}
                  label={m.recap_cover_story_alt({
                    name: report.card.name,
                    year: report.season.year
                  })}
                >
                  <RecapPicture
                    report={report}
                    slides={slides}
                    variant={item}
                    theme={themes[item]}
                  />
                </RecapCoverStill>
              </button>
            ))
          : null}
      </div>

      <div style={step(1)} className="flex shrink-0 flex-col items-center gap-3">
        {/* Which picture is open: a dot each, the open one long, then its name and colour. */}
        <div className="flex items-center gap-1.5">
          {RECAP_STYLES.map((item, index) => (
            <button
              key={item}
              type="button"
              aria-label={recapStyleLabel(item)}
              aria-current={index === open}
              onClick={() => show(index)}
              className="relative h-2 cursor-pointer outline-none after:absolute after:-inset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ink)/60"
            >
              <span
                className={cn(
                  "block h-2 rounded-full transition-[width,background-color] duration-300",
                  index === open ? "w-5 bg-(--ink)" : "w-2 bg-(--ink)/35"
                )}
              />
            </button>
          ))}
        </div>
        <p aria-live="polite" className="font-mono text-xs font-semibold tracking-widest uppercase">
          {recapStyleLabel(variant)}
          <span className="text-(--ink-soft)"> · {recapThemeLabel(theme, rarity)}</span>
        </p>
        <div role="group" aria-label={m.recap_theme_label()} className="flex gap-3">
          {RECAP_THEMES[variant].map((item) => (
            <RecapThemeSwatch
              key={item.id}
              theme={item}
              label={recapThemeLabel(item, rarity)}
              tier={tier}
              selected={item.id === theme.id}
              onSelect={() => setThemes({ ...themes, [variant]: item })}
              surface="story"
            />
          ))}
        </div>
      </div>

      <div
        style={step(2)}
        className="grid w-full max-w-80 shrink-0 grid-cols-2 gap-2 pb-[max(0px,env(safe-area-inset-bottom))]"
      >
        {share}
        <button
          type="button"
          disabled={busy}
          aria-busy={busy}
          aria-label={busy ? undefined : `${m.recap_download_short()}: ${recapStyleLabel(variant)}`}
          onClick={() => void (shareReady ? shareFile() : save(0, "finale"))}
          className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 font-bold ring-2 ring-(--ink) outline-none ring-inset focus-visible:ring-4 disabled:opacity-80"
        >
          {busy ? (
            <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
          ) : shareReady ? (
            <Share2 aria-hidden className="size-4" />
          ) : failed ? (
            <TriangleAlert aria-hidden className="size-4" />
          ) : (
            <Download aria-hidden className="size-4" />
          )}
          {busy
            ? m.recap_downloading()
            : shareReady
              ? m.save_image_ready()
              : failed
                ? m.recap_download_failed()
                : m.recap_download_short()}
        </button>
      </div>

      {/* The open picture at its full size, off-screen, only while it is being saved. */}
      <div
        ref={stillRef}
        aria-hidden
        inert
        className="pointer-events-none fixed top-0 -left-[10000px]"
      >
        {busy ? (
          <RecapPicture report={report} slides={slides} variant={variant} theme={theme} />
        ) : null}
      </div>
    </div>
  )
}
