/**
 * Faint rows of words drifting sideways behind a screen's chart, each row the other way and with its own
 * words: the screen's subject in the background, moving, under everything in front. The rows climb a
 * little to the right.
 */
export function SeasonStoryMarquee({ rows }: { rows: readonly (readonly string[])[] }) {
  return (
    <span
      aria-hidden
      className="season-story-outline-layer pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {/* Wider than the screen, so the tilted rows still reach both edges; raised above the middle. */}
      <span className="absolute inset-y-0 -right-1/4 -left-1/4 flex -translate-y-[12cqh] -rotate-8 flex-col justify-center gap-[2cqw]">
        {rows.map((words, row) => {
          // Repeated so one copy is wider than the frame; sliding by half then loops without a seam.
          const line = Array.from({ length: 3 }, () => words.join(" · ")).join(" · ")
          return (
            <span key={words.join()} data-row={row} className="season-story-marquee-row">
              <span>{line} · </span>
              <span>{line} · </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
