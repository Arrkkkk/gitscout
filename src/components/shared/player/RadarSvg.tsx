import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import type { PointerEvent, ReactNode } from "react"

/**
 * Layout in CSS pixels, following Recharts' `RadarChart`: the radius is `outerRatio` of half the smaller side
 * of the box inside the margins. The width is measured, so the chart matches Recharts at every size.
 */
export type RadarGeometry = {
  height: number
  outerRatio: number
  /** Side and top/bottom margins; the tooltip is also kept inside them. */
  margin: { x: number; y: number }
  /** Width used for the server render, before the box is measured. */
  fallbackWidth: number
}

export type RadarSeries = {
  /** One value per axis, 0–100, in axis order. */
  values: readonly number[]
  /** CSS color, e.g. `var(--chart-home)`. */
  color: string
  fillOpacity: number
  dotRadius: number
}

type RadarSvgProps = {
  labels: readonly string[]
  series: readonly RadarSeries[]
  geometry: RadarGeometry
  /** Tooltip body for the axis under the pointer. */
  tooltip: (index: number) => ReactNode
  /**
   * Keyboard and screen-reader layer: one focusable button per axis that opens the same tooltip. Omit it
   * when the page already shows the same numbers as text.
   */
  axes?: readonly { name: string; description: string }[]
  /**
   * "pointer" keeps the tooltip inside the chart beside the pointer. "outside" opens it right after the hovered
   * axis's label, level with it, so it never covers the shape; below the chart when neither side has room.
   */
  tooltipPlacement?: "pointer" | "outside"
  className?: string
}

/** Grid rings, like Recharts' default `PolarGrid` (its innermost ring has zero radius). */
const RINGS = 4
/** Gap between the outer ring and the axis labels. */
const LABEL_GAP = 8
/** Distance between the pointer and the tooltip. */
const TOOLTIP_OFFSET = 10
/** Gap below the chart for a tooltip that has no room at the side, and the least room kept to the window's edge. */
const OUTSIDE_GAP = 12
/** Gap between an axis label and the tooltip that opens right after it. */
const LABEL_TOOLTIP_GAP = 10
const WINDOW_EDGE = 8
/** Side of the focusable axis buttons: the WCAG 2.5.8 minimum target. */
const AXIS_BUTTON = 24

/** The first axis points straight up and the rest follow clockwise. */
function axisAngle(index: number, count: number): number {
  return Math.PI / 2 - (index * 2 * Math.PI) / count
}

function point(cx: number, cy: number, radius: number, angle: number) {
  return { x: cx + radius * Math.cos(angle), y: cy - radius * Math.sin(angle) }
}

const polygon = (points: readonly { x: number; y: number }[]) =>
  points.map(({ x, y }) => `${x},${y}`).join(" ")

/**
 * A dependency-free radar chart: hexagon grid, axis labels, one filled shape per series and a tooltip for
 * the axis nearest the pointer. Replaces Recharts, which cost ~95 KB gzip for these two charts.
 */
export function RadarSvg({
  labels,
  series,
  geometry,
  tooltip,
  axes,
  tooltipPlacement = "pointer",
  className
}: RadarSvgProps) {
  const { height, outerRatio, margin, fallbackWidth } = geometry
  const descId = useId()
  const boxRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const [measured, setMeasured] = useState<number | null>(null)
  // The pointer and keyboard focus are tracked apart, so leaving with the pointer keeps a focused tooltip.
  const [active, setActive] = useState<{ index: number; x: number; y: number } | null>(null)
  const [focused, setFocused] = useState<number | null>(null)

  // Follow the box width like Recharts' ResponsiveContainer did.
  useLayoutEffect(() => {
    const box = boxRef.current
    if (!box) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setMeasured(entry.contentRect.width)
    })
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  const width = measured || fallbackWidth
  const radius =
    (outerRatio * Math.max(0, Math.min(width - 2 * margin.x, height - 2 * margin.y))) / 2
  const cx = width / 2
  const cy = height / 2
  const count = labels.length
  const angles = labels.map((_, index) => axisAngle(index, count))
  // Axis buttons sit just past the labels' anchor, so the focus ring frames the label's end of the axis.
  const anchors = angles.map((angle) => point(cx, cy, radius + LABEL_GAP + AXIS_BUTTON / 2, angle))
  const focusedAnchor = focused === null ? undefined : anchors[focused]
  const shown =
    active ?? (focused !== null && focusedAnchor ? { index: focused, ...focusedAnchor } : null)

  // The nearest axis by angle from the centre, like Recharts' radar tooltip.
  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const svg = svgRef.current
    const box = boxRef.current
    const matrix = svg?.getScreenCTM()
    if (!box || !matrix) return
    const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const angle = Math.atan2(cy - local.y, local.x - cx)
    const step = (2 * Math.PI) / count
    const index = ((Math.round((Math.PI / 2 - angle) / step) % count) + count) % count
    const rect = box.getBoundingClientRect()
    setActive({ index, x: event.clientX - rect.left, y: event.clientY - rect.top })
  }

  // A click opens an axis without focusing it in Safari and on touch, so no blur ever closes it there.
  // Pressing anywhere outside the chart does.
  useEffect(() => {
    if (focused === null) return
    const close = (event: globalThis.PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setFocused(null)
    }
    document.addEventListener("pointerdown", close)
    return () => document.removeEventListener("pointerdown", close)
  }, [focused])

  const shownIndex = shown?.index
  const shownX = shown?.x
  const shownY = shown?.y

  // The tooltip's size is only known once it's in the DOM, so it's placed right after layout, before paint.
  // It stays inside the chart box, flipping to the other side of the pointer when it would overflow.
  useLayoutEffect(() => {
    const box = boxRef.current
    const tip = tooltipRef.current
    if (shownIndex === undefined || shownX === undefined || shownY === undefined) return
    if (!box || !tip) return
    // Recharts' rule: right of / below the pointer if it fits inside the margins, else the other side,
    // never past the left or top margin.
    const place = (pointer: number, size: number, start: number, end: number) => {
      const after = pointer + TOOLTIP_OFFSET
      return after + size > end
        ? Math.max(start, pointer - size - TOOLTIP_OFFSET)
        : Math.max(start, after)
    }
    let x = place(shownX, tip.offsetWidth, margin.x, box.clientWidth - margin.x)
    let y = place(shownY, tip.offsetHeight, margin.y, box.clientHeight - margin.y)
    if (tooltipPlacement === "outside") {
      const angle = axisAngle(shownIndex, count)
      const level = cy - (radius + LABEL_GAP) * Math.sin(angle)
      // Past the outermost label on its side, so a tall tooltip never reaches a neighbouring label.
      const labelRects = [...box.querySelectorAll("svg text")].map((text) =>
        text.getBoundingClientRect()
      )
      const ends =
        labelRects.length > 0
          ? {
              left: Math.min(...labelRects.map((r) => r.left)),
              right: Math.max(...labelRects.map((r) => r.right))
            }
          : null
      ;({ x, y } = placeOutside(box, tip, ends, Math.cos(angle) >= -1e-6, level))
      // Beside the chart there's nothing to glide over: a slide between sides would cross the shape.
      tip.style.transition = "none"
      tip.style.transform = `translate(${x}px, ${y}px)`
      return
    }
    // The first placement jumps straight there; later moves glide, as Recharts' tooltip did.
    const first = tip.dataset.placed !== "true"
    if (first) tip.style.transition = "none"
    tip.style.transform = `translate(${x}px, ${y}px)`
    if (first) {
      void tip.offsetHeight
      tip.style.transition = ""
      tip.dataset.placed = "true"
    }
  }, [shownIndex, shownX, shownY, margin.x, margin.y, tooltipPlacement, count, cy, radius])

  return (
    // The pointer handlers sit on the box, not the svg: the axis buttons are the svg's siblings, so
    // hovering one would otherwise fire the svg's pointerleave.
    <div
      ref={boxRef}
      className={className}
      style={{ position: "relative", height }}
      onPointerMove={handlePointer}
      onPointerDown={handlePointer}
      onPointerLeave={() => setActive(null)}
    >
      <svg
        ref={svgRef}
        aria-hidden
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        className="overflow-visible text-xs"
      >
        <g fill="none" stroke="var(--border)">
          {Array.from({ length: RINGS }, (_, ring) => {
            const r = (radius * (ring + 1)) / RINGS
            return <polygon key={ring} points={polygon(angles.map((a) => point(cx, cy, r, a)))} />
          })}
          {angles.map((angle, index) => {
            const end = point(cx, cy, radius, angle)
            return <line key={labels[index]} x1={cx} y1={cy} x2={end.x} y2={end.y} />
          })}
        </g>

        <g fontSize={12} fill="var(--muted-foreground)">
          {angles.map((angle, index) => {
            const { x, y } = point(cx, cy, radius + LABEL_GAP, angle)
            const cos = Math.cos(angle)
            const anchor = Math.abs(cos) < 1e-6 ? "middle" : cos > 0 ? "start" : "end"
            // Same baseline shifts Recharts uses: top label sits above, bottom below, sides centred.
            const dy = anchor !== "middle" ? "0.355em" : y < cy ? "0em" : "0.71em"
            return (
              <text key={labels[index]} x={x} y={y} dy={dy} textAnchor={anchor}>
                {labels[index]}
              </text>
            )
          })}
        </g>

        {series.map((item) => {
          const points = angles.map((angle, index) =>
            point(
              cx,
              cy,
              (radius * Math.min(100, Math.max(0, item.values[index] ?? 0))) / 100,
              angle
            )
          )
          return (
            <g key={item.color} fill={item.color} stroke={item.color} strokeWidth={2}>
              <polygon points={polygon(points)} fillOpacity={item.fillOpacity} />
              {points.map((p, index) => (
                <circle key={labels[index]} cx={p.x} cy={p.y} r={item.dotRadius} />
              ))}
            </g>
          )
        })}
      </svg>

      {axes?.map((axis, index) => {
        const anchor = anchors[index]
        if (!anchor) return null
        return (
          <button
            key={axis.name}
            type="button"
            aria-label={axis.name}
            aria-describedby={`${descId}-${index}`}
            onFocus={() => setFocused(index)}
            onBlur={() => setFocused(null)}
            // Safari doesn't focus a button on click, and screen-reader taps arrive as clicks.
            onClick={() => setFocused(index)}
            onKeyDown={(event) => {
              // Only while open, so Escape still reaches a parent dialog.
              if (event.key === "Escape" && focused === index) {
                event.stopPropagation()
                setFocused(null)
              }
            }}
            style={{ left: anchor.x, top: anchor.y, width: AXIS_BUTTON, height: AXIS_BUTTON }}
            className="absolute -translate-1/2 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          />
        )
      })}
      {axes?.map((axis, index) => (
        // Read through aria-describedby; `hidden` keeps it out of the reading order.
        <span key={axis.name} id={`${descId}-${index}`} hidden>
          {axis.description}
        </span>
      ))}

      {shown ? (
        <div
          ref={tooltipRef}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-50 transition-transform duration-300 ease-out motion-reduce:transition-none"
        >
          {tooltip(shown.index)}
        </div>
      ) : null}
    </div>
  )
}

/**
 * A tooltip hugging the chart's labels, level with its axis, in the box's coordinates: past the rightmost label
 * for the axes on the right half (and the vertical ones), before the leftmost for the left half, so it never
 * covers the shape or a label. When that side runs past the window it tries the other side, and
 * below the chart when neither fits, as on a phone.
 */
function placeOutside(
  box: HTMLElement,
  tip: HTMLElement,
  ends: { left: number; right: number } | null,
  preferRight: boolean,
  level: number
): { x: number; y: number } {
  const rect = box.getBoundingClientRect()
  const viewport = document.documentElement.clientWidth
  const width = tip.offsetWidth
  const height = tip.offsetHeight
  // The label's ends in viewport pixels; without a label, the box's own edges.
  const labelRight = ends ? ends.right : rect.right
  const labelLeft = ends ? ends.left : rect.left
  const right = labelRight + LABEL_TOOLTIP_GAP - rect.left
  const left = labelLeft - LABEL_TOOLTIP_GAP - width - rect.left
  const fitsRight = labelRight + LABEL_TOOLTIP_GAP + width <= viewport - WINDOW_EDGE
  const fitsLeft = labelLeft - LABEL_TOOLTIP_GAP - width >= WINDOW_EDGE
  const first = preferRight ? (fitsRight ? right : null) : fitsLeft ? left : null
  const side = first ?? (fitsRight ? right : fitsLeft ? left : null)
  if (side === null) {
    // Below the chart, kept inside the window.
    const x = Math.min(
      Math.max((rect.width - width) / 2, WINDOW_EDGE - rect.left),
      viewport - WINDOW_EDGE - rect.left - width
    )
    return { x, y: rect.height + OUTSIDE_GAP }
  }
  // Level with the label, kept inside the window's height.
  const y = Math.min(
    Math.max(level - height / 2, WINDOW_EDGE - rect.top),
    window.innerHeight - WINDOW_EDGE - rect.top - height
  )
  return { x: side, y }
}
