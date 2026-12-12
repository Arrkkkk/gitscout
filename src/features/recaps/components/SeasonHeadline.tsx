import { Fragment } from "react"

import { cn } from "cn"

type SeasonHeadlineProps = {
  text: string
  className: string
  as?: "h2" | "p"
}

/**
 * Messages mark the accented words with `*…*` and the line break with `\n`, so each language places its own
 * emphasis.
 */
export function SeasonHeadline({ text, className, as: Tag = "h2" }: SeasonHeadlineProps) {
  const lines = text.split("\n")
  return (
    <Tag className={cn("season-share-headline", className)}>
      {lines.map((line, lineIndex) => (
        <Fragment key={lineIndex}>
          {lineIndex > 0 ? <br /> : null}
          {line.split("*").map((part, partIndex) =>
            partIndex % 2 === 1 ? (
              <span key={partIndex} className="text-(--accent)">
                {part}
              </span>
            ) : (
              part
            )
          )}
        </Fragment>
      ))}
    </Tag>
  )
}
