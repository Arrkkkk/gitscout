import type { CSSProperties } from "react"

import { STAR_POINTS } from "@/constants/star-shape.constants"

import { CrescentStarIcon } from "@/components/shared/icons/CrescentStarIcon"

function CrescentStar({ size, style }: { size: number; style: CSSProperties }) {
  return (
    <CrescentStarIcon
      width={size}
      height={size * 0.8}
      className="card-float-in absolute"
      style={{ color: "var(--card-accent)", ...style }}
    />
  )
}

function Star({ size, style }: { size: number; style: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className="card-float-in absolute"
      style={style}
    >
      <polygon points={STAR_POINTS} style={{ fill: "var(--card-accent)", opacity: 0.85 }} />
    </svg>
  )
}

/**
 * Crescent stars and stars scattered evenly on both sides over the empty areas of the Republic Day card.
 * The avatar and text stay where they are; they float the same way as the decorations of other special days.
 */
export function RepublicDayDecorations() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* Left: from below the score to the name's level (the flag isn't shown on this card, so its spot is empty) */}
      <Star
        size={12}
        style={{ top: "22%", left: "5%", rotate: "-8deg", animationDelay: "460ms" }}
      />
      <Star size={9} style={{ top: "28%", left: "18%", animationDelay: "520ms" }} />
      <CrescentStar
        size={38}
        style={{ top: "35%", left: "3%", rotate: "-10deg", animationDelay: "250ms" }}
      />
      <Star
        size={14}
        style={{ top: "50%", left: "6%", rotate: "-12deg", animationDelay: "400ms" }}
      />
      <CrescentStar
        size={20}
        style={{ top: "58%", left: "3%", rotate: "6deg", animationDelay: "540ms" }}
      />
      {/* Top right: just below the label */}
      <Star size={10} style={{ top: "12%", right: "30%", animationDelay: "600ms" }} />
      <CrescentStar
        size={24}
        style={{ top: "13%", right: "6%", rotate: "10deg", animationDelay: "300ms" }}
      />
      <Star
        size={13}
        style={{ top: "19%", right: "22%", rotate: "14deg", animationDelay: "560ms" }}
      />
      {/* Right: from beside the avatar to the name's level */}
      <CrescentStar
        size={30}
        style={{ top: "26%", right: "4%", rotate: "8deg", animationDelay: "340ms" }}
      />
      <Star size={12} style={{ top: "38%", right: "5%", animationDelay: "500ms" }} />
      <CrescentStar
        size={26}
        style={{ top: "47%", right: "3%", rotate: "-6deg", animationDelay: "440ms" }}
      />
      <Star
        size={10}
        style={{ top: "59%", right: "6%", rotate: "14deg", animationDelay: "580ms" }}
      />
      {/* Top middle: between the score and the label */}
      <Star size={9} style={{ top: "17%", left: "38%", animationDelay: "620ms" }} />
      <CrescentStar size={16} style={{ top: "16.5%", left: "47%", animationDelay: "640ms" }} />
    </div>
  )
}
