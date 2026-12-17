import { GITSCOUT_MARK_CELLS, GITSCOUT_MARK_PIXELS } from "@/constants/gitscout-mark.constants"

type PixelGitscoutMarkProps = { scale: number; color: string }

/** The site logo in square blocks, for the address on the pixel card. Decorative. */
export function PixelGitscoutMark({ scale, color }: PixelGitscoutMarkProps) {
  const columns = GITSCOUT_MARK_PIXELS[0].length
  const rows = GITSCOUT_MARK_PIXELS.length
  return (
    <svg
      aria-hidden
      width={columns * scale}
      height={rows * scale}
      viewBox={`0 0 ${columns} ${rows}`}
      shapeRendering="crispEdges"
      fill={color}
      className="block shrink-0"
    >
      {GITSCOUT_MARK_CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} />
      ))}
    </svg>
  )
}
