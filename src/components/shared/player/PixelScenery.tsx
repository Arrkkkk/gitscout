import { pixelScenery, SCENE_H, SCENE_UNIT, SCENE_W } from "@/helpers/card/pixel-scenery"

type PixelSceneryProps = { sky: string; seed: number }

/** The pixel card's evening landscape, under everything else on the card. Decorative. */
export function PixelScenery({ sky, seed }: PixelSceneryProps) {
  return (
    <svg
      aria-hidden
      className="absolute inset-0 size-full"
      viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
      width={SCENE_W * SCENE_UNIT}
      height={SCENE_H * SCENE_UNIT}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      {pixelScenery(sky, seed).map((rect, index) => (
        <rect key={index} x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={rect.fill} />
      ))}
    </svg>
  )
}
