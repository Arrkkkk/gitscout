type Box = {
  width: number
  height: number
  /**
   * Maps each value before scaling, e.g. `Math.sqrt` so one huge week doesn't flatten the rest. Order is kept;
   * the default draws values as they are.
   */
  transform?: (value: number) => number
}

/** Keeps the stroke inside the box. */
const INSET = 1.5

/**
 * SVG paths for a small line chart: the line and the area under it. Scaled to the series' own peak, so it
 * shows one person's ups and downs, not who does more. Null when there is nothing to draw.
 */
export function sparklinePaths(
  values: readonly number[],
  { width, height, transform = (value) => value }: Box
): { line: string; area: string } | null {
  values = values.map(transform)
  const max = Math.max(0, ...values)
  if (values.length < 2 || max === 0) return null
  const step = (width - INSET * 2) / (values.length - 1)
  const bottom = height - INSET
  const points = values.map((value, index) => {
    const x = INSET + index * step
    const y = bottom - (value / max) * (height - INSET * 2)
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  })
  const line = `M${points.join("L")}`
  return {
    line,
    area: `${line}L${(width - INSET).toFixed(1)} ${bottom.toFixed(1)}L${INSET.toFixed(1)} ${bottom.toFixed(1)}Z`
  }
}
