import { useState } from "react"

import { Download, LoaderCircle, Share2, TriangleAlert } from "lucide-react"

import type { SeasonReport } from "@/types/season.types"
import { RECAP_DEFAULT_THEMES, RECAP_THEMES } from "@/constants/recap-theme.constants"
import type { RecapStyle, RecapTheme } from "@/constants/recap-theme.constants"

import { trackRecapEventOnce } from "@/lib/analytics"
import { cn } from "@/lib/utils"
import { rarityLabel } from "@/helpers/player-text"
import type { SeasonStorySlide } from "@/helpers/season/season-story"

import { Button } from "@/components/ui/button"
import { RecapCoverStill } from "@/features/recaps/components/RecapCoverStill"
import { FRAMED_SIZES, RecapFramedStill } from "@/features/recaps/components/RecapFramedStill"
import type { FramedFormat } from "@/features/recaps/components/RecapFramedStill"
import { RecapPicture } from "@/features/recaps/components/RecapPicture"
import { RecapThemeSwatch } from "@/features/recaps/components/RecapThemeSwatch"
import { SEASON_SHARE_TIER } from "@/features/recaps/constants/season-share.constants"
import { recapStyleLabel, recapThemeLabel } from "@/features/recaps/helpers/recap-picture-text"
import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"
import { useStoryScreen } from "@/features/recaps/hooks/use-story-screen"
import * as m from "@/paraglide/messages.js"

type RecapCoverStoryProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
  /** Which of the four pictures: the bento, the poster, the terminal or the player card. */
  variant: RecapStyle
  /** The upright story, or the same picture set in a 4:5 or 4:3 frame. */
  format?: "story" | FramedFormat
}

/**
 * One upright story picture of the recap, drawn on the page at the story's 540×960 and scaled to its column,
 * with its save button. Saving captures that same drawing in the browser, as the story does, so the server
 * draws nothing for it.
 */
export function RecapCoverStory({
  report,
  slides,
  variant,
  format = "story"
}: RecapCoverStoryProps) {
  const index = slides.findIndex((slide) => slide.kind === "finale")
  const finale = slides[index]
  const themes: readonly RecapTheme[] = RECAP_THEMES[variant]
  const [theme, setTheme] = useState<RecapTheme>(RECAP_DEFAULT_THEMES[variant])
  const { capturing, failed, shareReady, stillRef, save, share } = useStoryScreen({
    login: report.card.login,
    year: report.season.year,
    current: index,
    onSaved: () =>
      trackRecapEventOnce(
        report.season.year,
        { name: "recap_image_downloaded", login: report.card.login, image: "summary" },
        `cover:${variant}`
      ),
    fileName: format === "story" ? undefined : `${variant}-${format}`,
    look: theme.id
  })

  const rarity = rarityLabel(report.card.rarity)

  if (!finale) return null
  const busy = capturing !== null
  const story = format === "story"
  const status = busy ? "busy" : shareReady ? "ready" : failed ? "failed" : "idle"
  const picture = <RecapPicture report={report} slides={slides} variant={variant} theme={theme} />

  return (
    <figure className="flex w-full flex-col gap-3">
      <RecapCoverStill
        frame={format === "story" ? STORY_FRAME : FRAMED_SIZES[format]}
        stillRef={stillRef}
        label={m.recap_cover_story_alt({ name: report.card.name, year: report.season.year })}
      >
        {format === "story" ? (
          picture
        ) : (
          <RecapFramedStill
            format={format}
            login={report.card.login}
            year={report.season.year}
            accent={theme.accent ?? SEASON_SHARE_TIER[report.card.rarity]}
          >
            {picture}
          </RecapFramedStill>
        )}
      </RecapCoverStill>
      {/*
        Under an upright story the name, colours and download stack centred in its narrow column; under the
        wider 4:5 and 4:3 pictures they share one row, the name and colours left and the download right.
      */}
      <div
        className={cn(
          "flex w-full gap-3 pt-1",
          story ? "flex-col items-center" : "items-center justify-between"
        )}
      >
        {/* The picture's name over its colour choices. */}
        <div className={cn("flex min-w-0 flex-col gap-2.5", story && "items-center")}>
          <figcaption className="max-w-full truncate font-mono text-sm font-semibold">
            {recapStyleLabel(variant)}
            <span className="text-muted-foreground"> · {recapThemeLabel(theme, rarity)}</span>
          </figcaption>
          <div role="group" aria-label={m.recap_theme_label()} className="flex gap-3">
            {themes.map((item) => (
              <RecapThemeSwatch
                key={item.id}
                theme={item}
                label={recapThemeLabel(item, rarity)}
                tier={SEASON_SHARE_TIER[report.card.rarity]}
                selected={item.id === theme.id}
                onSelect={() => setTheme(item)}
              />
            ))}
          </div>
        </div>
        <Button
          variant="outline"
          className="shrink-0"
          disabled={busy}
          aria-busy={busy}
          // The short label leans on the picture above; the accessible name says which one it saves.
          aria-label={busy ? undefined : `${m.recap_download_short()}: ${recapStyleLabel(variant)}`}
          onClick={() => void (shareReady ? share() : save(index, "finale"))}
        >
          {busy ? (
            <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          ) : shareReady ? (
            <Share2 aria-hidden />
          ) : failed ? (
            <TriangleAlert aria-hidden />
          ) : (
            <Download aria-hidden />
          )}
          {/*
            Every label is laid in the same cell and only the current one shows, so the button is as wide as
            its longest label and keeps that width from "Download" to "Downloading" and back.
          */}
          <span className="grid justify-items-center">
            {DOWNLOAD_LABELS.map(({ state, label }) => (
              <span
                key={state}
                aria-hidden={state !== status}
                className={cn("col-start-1 row-start-1", state !== status && "invisible")}
              >
                {label()}
              </span>
            ))}
          </span>
        </Button>
      </div>
    </figure>
  )
}

/** The download button's labels by its state, all measured so its width never changes. */
const DOWNLOAD_LABELS = [
  { state: "idle", label: m.recap_download_short },
  { state: "busy", label: m.recap_downloading },
  { state: "ready", label: m.save_image_ready },
  { state: "failed", label: m.recap_download_failed }
] as const
