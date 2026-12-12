/**
 * A word whose letters stand up one after another like dominoes. Screen readers get the word whole; the
 * letters are only drawn.
 */
export function SeasonStoryLetters({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      {/* One line, so a long month never breaks inside the word. */}
      <span aria-hidden className="whitespace-nowrap">
        {Array.from(text).map((letter, index) => (
          <span
            // Letters repeat ("Çarşamba"), so the place keeps each one apart.
            key={`${index}-${letter}`}
            data-enter="letter"
            style={{ "--l": index }}
            className="inline-block whitespace-pre"
          >
            {letter}
          </span>
        ))}
      </span>
    </>
  )
}
