import { useState } from "react"
import type { CSSProperties, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import {
  Download,
  History,
  IdCard,
  ImageDown,
  LoaderCircle,
  Play,
  Presentation,
  TriangleAlert
} from "lucide-react"
import { cn } from "cn"

import type { SeasonReport } from "@/types/season.types"
import { RECAP_STYLES } from "@/constants/recap-theme.constants"

import { trackRecapEventOnce } from "@/lib/analytics"
import { recapOgPath, recapOgVersion } from "@/helpers/card/og-version"
import { getLangParam } from "@/helpers/localized-url"
import { seasonStorySlides } from "@/helpers/season/season-story"

import { useViewer } from "@/hooks/use-viewer"

import { GithubStarLink } from "@/components/shared/GithubStarLink"
import { HeroDotField } from "@/components/shared/HeroDotField"
import { Button, buttonVariants } from "@/components/ui/button"
import { Facebook } from "@/components/ui/svgs/facebook"
import { Instagram } from "@/components/ui/svgs/instagram"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { Tiktok } from "@/components/ui/svgs/tiktok"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RecapCoverShare } from "@/features/recaps/components/RecapCoverShare"
import { RecapCoverStill } from "@/features/recaps/components/RecapCoverStill"
import { RecapCoverStory } from "@/features/recaps/components/RecapCoverStory"
import { RecapCoverTiles } from "@/features/recaps/components/RecapCoverTiles"
import { RecapReadmeDialog } from "@/features/recaps/components/RecapReadmeDialog"
import { RecapWideStill, WIDE_FRAME } from "@/features/recaps/components/RecapWideStill"
import { SeasonSnow } from "@/features/recaps/components/SeasonSnow"
import { SEASON_SHARE_TIER } from "@/features/recaps/constants/season-share.constants"
import type { SeasonShareInput } from "@/features/recaps/helpers/season-share-text"
import { useStoryScreen } from "@/features/recaps/hooks/use-story-screen"
import * as m from "@/paraglide/messages.js"
import { localizeHref } from "@/paraglide/runtime.js"

/**
 * The landscape summary drawn on the page, in the link preview's shape (1200×630) but laid out at a larger size,
 * as the live story is on a wide screen, so the title fits on one line. Loading the cover costs no image; the
 * button still downloads the server's PNG, only when pressed.
 */

/** Lighter than the recap's home page: the numbers and the picture should stay the calmest things here. */
const SNOW_FLAKES = 100

type RecapCoverProps = {
  report: SeasonReport
  onWatch: () => void
  shareInput: SeasonShareInput
}

/**
 * What a recap's address shows before its story: who it is (avatar, card, field), the year in four numbers, a
 * button that plays the story and one to the card, then the summary picture (the same one link previews use)
 * to save or share. A shared link lands here, so whoever just wants the picture gets it without sitting through
 * the story, and the story starts with sound on the tap.
 */
export function RecapCover({ report, onWatch, shareInput }: RecapCoverProps) {
  const lang = getLangParam()
  const { player, card, season } = report
  const image = localizeHref(`${recapOgPath(player.login)}?v=${recapOgVersion(player.fetchedAt)}`)
  // The server draws this picture; on phones it goes to the share sheet, so it can be saved to Photos.
  const wideImage = useStoryScreen({
    login: player.login,
    year: season.year,
    current: 0,
    onSaved: () =>
      trackRecapEventOnce(
        season.year,
        { name: "recap_image_downloaded", login: player.login, image: "summary" },
        "cover:summary"
      ),
    fileName: "summary-wide"
  })
  const wideBusy = wideImage.capturing !== null
  const title = m.recap_cover_title({ name: player.name, year: season.year })
  // The same lines as the story's last screen and the picture, so the three never disagree.
  const slides = seasonStorySlides(report)
  const style = { "--tier": SEASON_SHARE_TIER[card.rarity] } as CSSProperties
  const { data: viewer } = useViewer()
  // Once the year is frozen, the person's own cover leads to where that year's card is kept.
  const ownFinal = report.final && viewer?.login.toLowerCase() === player.login.toLowerCase()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      style={style}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center gap-12 px-4 pt-6 pb-20 outline-none sm:px-6 sm:pt-10"
    >
      <SeasonSnow count={SNOW_FLAKES} />
      {/* The home hero's glow and pointer-following dots, tinted by the stat cards' rarity through `:has()`. */}
      {/* Tighter on a phone, so the buttons and the star link show without scrolling. */}
      <section className="home-hero relative isolate flex w-full flex-col items-center gap-6 sm:gap-8">
        <div aria-hidden className="home-hero-bg">
          <HeroDotField />
        </div>
        <header className="flex flex-col items-center gap-3 text-center sm:gap-4">
          <img
            src={card.avatarUrl}
            alt=""
            width={96}
            height={96}
            className="size-16 rounded-[1.25rem] bg-muted ring-2 ring-(--tier) ring-offset-4 ring-offset-background sm:size-24 sm:rounded-3xl"
          />
          <p className="font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground">
            {m.season_story_open_eyebrow({ year: season.year })}
          </p>
          <h1 className="season-share-headline text-4xl text-balance sm:text-6xl">{title}</h1>
        </header>

        <div className="flex flex-col items-center gap-2">
          <RecapCoverTiles report={report} slides={slides} />
          {/* The profile counts the last 365 days; this names the calendar year so the two numbers don't clash. */}
          <p className="text-xs text-balance text-muted-foreground">
            {report.final
              ? m.recap_cover_range_final({ year: report.season.year })
              : m.recap_cover_range_live({ year: report.season.year })}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={onWatch}>
            <Play aria-hidden className="fill-current" />
            {m.recap_cover_watch()}
          </Button>
          <Link
            to="/{-$lang}/u/$username"
            params={{ lang, username: player.login }}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <IdCard aria-hidden />
            {m.recap_cover_card()}
          </Link>
          {ownFinal ? (
            <Link
              to="/{-$lang}/history"
              params={{ lang }}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <History aria-hidden />
              {m.history_title()}
            </Link>
          ) : null}
        </div>
        <GithubStarLink placement="recap_cover" className="-mt-2" />
      </section>

      <section
        aria-labelledby="recap-cover-download"
        className="flex w-full flex-col items-center gap-6"
      >
        {/* Two styles of the same summary: around the player card, and the numbers alone as a bento. */}
        <RecapFormats
          header={
            <header className="flex max-w-xl flex-col items-center gap-2 text-center lg:items-start lg:text-left">
              <h2
                id="recap-cover-download"
                className="season-share-headline text-2xl text-balance sm:text-4xl"
              >
                {m.recap_cover_download_title()}
              </h2>
              <p className="text-balance text-muted-foreground">{m.recap_cover_download_lead()}</p>
            </header>
          }
          pictures={(format) => (
            // Four upright stories fit a row; the 4:5 and 4:3 pictures go two by two, larger.
            <div
              className={cn(
                "mx-auto grid w-full grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-5",
                format === "story"
                  ? "max-w-xs sm:max-w-none lg:grid-cols-4"
                  : "max-w-md sm:max-w-none"
              )}
            >
              {RECAP_STYLES.map((variant) => (
                <RecapCoverStory
                  key={variant}
                  report={report}
                  slides={slides}
                  variant={variant}
                  format={format}
                />
              ))}
            </div>
          )}
        />
        {/* The link preview's own picture, under the formats whatever is open: the one shared most. Beside it on
            wide screens, every way to take it away, so none hides behind a menu. */}
        {/* With no heading of its own, more room above keeps it apart from the stories. */}
        {/*
          On wide screens the figure dissolves into the grid so its caption takes a row of its own: the share
          column then spans only the picture, its first button level with the picture's top and its last with
          the bottom.
        */}
        <div className="mt-10 grid w-full items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-6 lg:gap-y-3">
          <figure className="flex w-full flex-col items-center gap-3 lg:contents">
            <div className="relative isolate w-full lg:col-start-1 lg:row-start-1">
              {/* The card's colour glowing behind the picture, so it reads as the thing to take away. */}
              <span
                aria-hidden
                className="absolute inset-x-10 inset-y-6 -z-10 rounded-full bg-(--tier) opacity-25 blur-3xl"
              />
              <RecapCoverStill
                frame={WIDE_FRAME}
                label={m.recap_cover_image_alt({ name: player.name, year: season.year })}
              >
                <RecapWideStill report={report} slides={slides} />
              </RecapCoverStill>
            </div>
            <figcaption className="font-mono text-xs text-muted-foreground lg:col-start-1 lg:row-start-2 lg:justify-self-center">
              {m.recap_cover_image_meta()}
            </figcaption>
          </figure>
          <RecapCoverShare
            input={shareInput}
            download={
              <Button
                size="lg"
                className="w-full"
                disabled={wideBusy}
                aria-busy={wideBusy}
                onClick={() =>
                  void (wideImage.shareReady
                    ? wideImage.share()
                    : wideImage.download(image, 0, "finale"))
                }
              >
                {wideBusy ? (
                  <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
                ) : wideImage.shareReady ? (
                  <ImageDown aria-hidden />
                ) : wideImage.failed ? (
                  <TriangleAlert aria-hidden />
                ) : (
                  <Download aria-hidden />
                )}
                {wideBusy
                  ? m.recap_downloading()
                  : wideImage.shareReady
                    ? m.save_image_ready()
                    : wideImage.failed
                      ? m.recap_download_failed()
                      : m.recap_cover_download()}
              </Button>
            }
          >
            <RecapReadmeDialog card={card} />
          </RecapCoverShare>
        </div>
      </section>
    </main>
  )
}

type RecapFormat = "story" | "portrait" | "wide"

/** A place a picture is made for: its name, by the platform's own spelling, and its logo. */
type Place = { name: () => string; icon: ReactNode }

const ICON = "size-3.5 shrink-0"

const PLACES = {
  instagram: { name: () => "Instagram", icon: <Instagram aria-hidden className={ICON} /> },
  whatsapp: { name: () => "WhatsApp", icon: <Whatsapp aria-hidden className={ICON} /> },
  tiktok: { name: () => "TikTok", icon: <Tiktok aria-hidden className={ICON} /> },
  linkedin: { name: () => "LinkedIn", icon: <Linkedin aria-hidden className={ICON} /> },
  // X's mark is black or white; the site's theme picks which, as on the profile's links.
  x: {
    name: () => "X",
    icon: (
      <>
        <X aria-hidden className={cn(ICON, "dark:hidden")} />
        <XDark aria-hidden className={cn(ICON, "hidden dark:block")} />
      </>
    )
  },
  facebook: { name: () => "Facebook", icon: <Facebook aria-hidden className={ICON} /> },
  slides: { name: m.recap_cover_format_slides, icon: <Presentation aria-hidden className={ICON} /> }
} satisfies Record<string, Place>

/**
 * Each format's switch: its ratio beside the name, then the line under the switch: the picture's size and the
 * places it is made for, the platforms by their own names.
 */
const FORMATS: readonly {
  value: RecapFormat
  ratio: string
  size: string
  label: () => string
  places: readonly Place[]
}[] = [
  {
    value: "story",
    ratio: "9:16",
    size: "1080 × 1920",
    label: m.recap_cover_format_story,
    places: [PLACES.instagram, PLACES.whatsapp, PLACES.tiktok]
  },
  {
    value: "portrait",
    ratio: "4:5",
    size: "1080 × 1350",
    label: m.recap_cover_format_portrait,
    places: [PLACES.instagram, PLACES.linkedin]
  },
  {
    value: "wide",
    ratio: "4:3",
    size: "1440 × 1080",
    label: m.recap_cover_format_wide,
    places: [PLACES.x, PLACES.facebook, PLACES.slides]
  }
]

/** The open format's size and the platforms it is for, the names set apart so they read at a glance. */
function FormatHint({ format }: { format: (typeof FORMATS)[number] }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-sm text-muted-foreground lg:justify-end">
      {/* On a phone the size takes its own line, so the platforms stay together on the next. */}
      <span className="font-mono text-xs tabular-nums max-sm:basis-full max-sm:text-center">
        {format.size}
      </span>
      <span aria-hidden className="max-sm:hidden">
        ·
      </span>
      {format.places.map((place) => (
        <span
          key={place.name()}
          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground"
        >
          {place.icon}
          {place.name()}
        </span>
      ))}
    </p>
  )
}

/**
 * The download section's formats as tabs, with a line under the switch saying what the open format is for.
 * Each tab holds the same four pictures in its shape: upright, or set in a 4:5 or 4:3 frame.
 */
function RecapFormats({
  header,
  pictures
}: {
  header: ReactNode
  pictures: (format: RecapFormat) => ReactNode
}) {
  const [format, setFormat] = useState<RecapFormat>("story")
  const open = FORMATS.find((item) => item.value === format)

  return (
    <Tabs
      value={format}
      onValueChange={(value: RecapFormat) => setFormat(value)}
      className="w-full items-center gap-6"
    >
      {/*
        On wide screens the heading sits left and the switch right, the line under each level with the other's,
        so the pictures start higher without crowding the switch and its hint into one row.
      */}
      <div className="flex w-full flex-col items-center gap-5 lg:flex-row lg:items-end lg:justify-between">
        {header}
        <div className="flex flex-col items-center gap-2 lg:items-end">
          <TabsList aria-label={m.recap_cover_format_label()} className="h-10">
            {FORMATS.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="px-3">
                {item.label()}
                <span className="font-mono text-xs text-muted-foreground tabular-nums max-sm:hidden">
                  {item.ratio}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          {open ? <FormatHint format={open} /> : null}
        </div>
      </div>
      {FORMATS.map((item) => (
        <TabsContent key={item.value} value={item.value} className="flex w-full justify-center">
          {pictures(item.value)}
        </TabsContent>
      ))}
    </Tabs>
  )
}
