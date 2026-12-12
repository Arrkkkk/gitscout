import { cn } from "cn"

import { LANGUAGE_ICONS } from "@/constants/language-icons.constants"

type LanguageIconProps = {
  name: string | null
  className?: string
  /** "eager" for images that get captured off screen, where a lazy one may never load. */
  loading?: "lazy" | "eager"
}

/** svgl.app icon; languages without an icon show their initial. Decorative because the language name is written next to it. */
export function LanguageIcon({ name, className, loading = "lazy" }: LanguageIconProps) {
  // No placeholder is shown for a repo without a language (only docs or config).
  if (!name) return null
  const icon = LANGUAGE_ICONS[name]
  if (icon) {
    return (
      <img
        src={`/icons/languages/${icon}.svg`}
        alt=""
        width={14}
        height={14}
        loading={loading}
        className={cn("size-3.5 shrink-0 object-contain", className)}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-3.5 shrink-0 place-items-center rounded-sm bg-muted text-[9px] font-semibold",
        className
      )}
    >
      {name.charAt(0)}
    </span>
  )
}
