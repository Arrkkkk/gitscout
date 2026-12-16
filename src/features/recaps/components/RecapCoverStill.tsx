import "@fontsource-variable/bricolage-grotesque/index.css"

import { useEffect, useRef, useState } from "react"
import type { ReactNode, Ref } from "react"

import { cn } from "cn"

type RecapCoverStillProps = {
  /** The picture's own size; it is drawn at that size and scaled to the box's width. */
  frame: { width: number; height: number }
  /** What the picture shows, for screen readers. */
  label: string
  /** The wrapper around the still, for a save that captures it. */
  stillRef?: Ref<HTMLDivElement>
  /** The picture itself, drawn at `frame`'s size. */
  children: ReactNode
  /** Lifts and tilts a little under the pointer, as a card picked up; off where the picture is only a preview. */
  lift?: boolean
}

/**
 * A recap picture drawn on the page rather than loaded as an image: drawn at its own size and scaled to the
 * width it is given. The page pays for no image download, and a save can capture this same still.
 */
export function RecapCoverStill({
  frame,
  label,
  stillRef,
  children,
  lift = true
}: RecapCoverStillProps) {
  const boxRef = useRef<HTMLDivElement>(null)
  // Unknown until the box is measured; the still stays hidden until then rather than drawn at a wrong size.
  const [scale, setScale] = useState<number | null>(null)

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / frame.width)
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [frame.width])

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label={label}
      style={{ aspectRatio: `${frame.width} / ${frame.height}` }}
      className={cn(
        "relative w-full overflow-hidden rounded-2xl bg-neutral-950 shadow-2xl ring-1 ring-border",
        lift &&
          "motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:-rotate-1"
      )}
    >
      {/* The scale sits on this wrapper, never on the screen itself, so a capture sees it at full size. */}
      <div
        ref={stillRef}
        aria-hidden
        inert
        style={{ transform: `scale(${scale ?? 1})`, opacity: scale === null ? 0 : 1 }}
        className="pointer-events-none absolute top-0 left-0 origin-top-left"
      >
        {children}
      </div>
    </div>
  )
}
