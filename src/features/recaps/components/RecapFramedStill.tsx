import type { CSSProperties, ReactNode } from "react"

import { BADGE_SIGNATURE } from "@/constants/badge.constants"

import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"

/** The 4:5 and 4:3 pictures' size on the page; saved at twice this, 1080×1350 and 1440×1080. */
export const FRAMED_SIZES = {
  portrait: { width: 540, height: 675 },
  wide: { width: 720, height: 540 }
} as const

export type FramedFormat = keyof typeof FRAMED_SIZES

/**
 * How large the story is drawn inside each frame: tall enough to read, with room for the foot below it. The
 * taller 4:5 frame fits a larger story.
 */
const STORY_SCALE = { portrait: 0.64, wide: 0.52 } as const
/**
 * How much of the story's top and foot is cut off: its own address and year at the foot repeat what the
 * frame already says, and the same off the top keeps the content centred.
 */
const STORY_CROP = 80
/** The story's top in each frame: low enough to sit near the middle, high enough to clear the address. */
const STORY_TOP = { portrait: 44, wide: 34 } as const
/** The width of the coloured frame around the story. */
const FRAME = 4

/** The year's digits' size in each frame. */
const YEAR_FONT = { portrait: 220, wide: 190 } as const
/** A digit's width against its size, measured on Bricolage Bold. */
const DIGIT_EM = 0.62
/** The 4:5 frame's two rows of digits: their tops against the story's middle, with a small gap between. */
const PORTRAIT_ROWS = [-190, 14] as const
/** The space between the 4:3 frame's outer and inner digits. */
const WIDE_DIGIT_GAP = 4

/**
 * Where each of the year's four digits stands, by its centre: in the 4:5 frame on the story's edges (half
 * showing), in the 4:3 frame a row whose inner digits show a third beside the story.
 */
function yearDigits(
  format: FramedFormat,
  size: { width: number; height: number },
  halfStory: number,
  storyMiddle: number
): { index: number; left: number; top: number }[] {
  const middle = size.width / 2
  if (format === "portrait") {
    const top = storyMiddle + PORTRAIT_ROWS[0]
    const bottom = storyMiddle + PORTRAIT_ROWS[1]
    return [
      { index: 0, left: middle - halfStory, top },
      { index: 1, left: middle + halfStory, top },
      { index: 2, left: middle - halfStory, top: bottom },
      { index: 3, left: middle + halfStory, top: bottom }
    ]
  }
  const digit = YEAR_FONT.wide * DIGIT_EM
  // A third of each inner digit shows beside the story, the rest is behind it.
  const inner = halfStory - digit / 6
  const outer = inner + digit + WIDE_DIGIT_GAP
  const top = size.height / 2 - (YEAR_FONT.wide * 0.8) / 2 - 6
  return [
    { index: 0, left: middle - outer, top },
    { index: 1, left: middle - inner, top },
    { index: 2, left: middle + inner, top },
    { index: 3, left: middle + outer, top }
  ]
}

type RecapFramedStillProps = {
  format: FramedFormat
  login: string
  year: number
  /** The picture's colour, for the year behind the story and the frame around it. */
  accent: string
  /** The story picture itself, drawn at its own 540×960. */
  children: ReactNode
}

/**
 * A story picture set in a 4:5 or 4:3 frame for feeds that crop the upright one: the story smaller in the
 * middle in a frame of its colour, the year drawn huge in outline behind it, the site at the foot on the left
 * and the player's handle on the right.
 */
export function RecapFramedStill({ format, login, year, accent, children }: RecapFramedStillProps) {
  const size = FRAMED_SIZES[format]
  const scale = STORY_SCALE[format]
  const storyTop = STORY_TOP[format]
  const story = {
    width: STORY_FRAME.width * scale,
    height: (STORY_FRAME.height - STORY_CROP * 2) * scale
  }
  const outline = {
    WebkitTextStroke: "2px color-mix(in srgb, var(--frame-accent) 70%, transparent)"
  } satisfies CSSProperties
  const style = {
    width: size.width,
    height: size.height,
    "--frame-accent": accent
  } as CSSProperties

  return (
    <div style={style} className="season-share relative flex overflow-hidden text-white">
      {/*
        The year in outline behind the story, digit by digit. In the 4:5 frame "20" over "26", each digit on one
        of the story's side edges, half of it showing; in the 4:3 frame one row, the inner two a third out
        from behind the story and the outer two clear of it.
      */}
      <div aria-hidden style={outline} className="absolute inset-0">
        {yearDigits(format, size, story.width / 2 + FRAME, storyTop + FRAME + story.height / 2).map(
          ({ index, left, top }) => (
            <span
              key={index}
              style={{ left, top, fontSize: YEAR_FONT[format] }}
              className="season-share-headline absolute -translate-x-1/2 leading-[0.8] text-transparent"
            >
              {String(year)[index]}
            </span>
          )
        )}
      </div>

      {/* The story in a frame of the picture's colour, as the player cards wear their metal. */}
      <div
        style={{
          width: story.width + FRAME * 2,
          height: story.height + FRAME * 2,
          top: storyTop,
          padding: FRAME
        }}
        className="absolute left-1/2 -translate-x-1/2 rounded-[22px] bg-(--frame-accent) shadow-[inset_0_0_0_1px_rgb(255_255_255/0.35),0_24px_48px_-16px_rgb(0_0_0/0.8)]"
      >
        <div className="relative size-full overflow-hidden rounded-[18px]">
          <div
            style={{
              transform: `translateY(${-STORY_CROP * scale}px) scale(${scale})`
            }}
            className="absolute top-0 left-0 origin-top-left"
          >
            {children}
          </div>
        </div>
      </div>

      <div className="absolute inset-x-6 bottom-4 flex items-center justify-between font-mono text-[13px] font-bold">
        <p className="flex items-center gap-2">
          <img src="/logo.svg" alt="" width={16} height={16} className="size-4 shrink-0" />
          {BADGE_SIGNATURE}
        </p>
        <p className="text-white/80">@{login}</p>
      </div>
    </div>
  )
}
