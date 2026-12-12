import { cn } from "cn"

import type { TopSubject } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"

import { FlagImage } from "@/components/shared/FlagImage"
import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"

type TopIconProps = {
  subject: TopSubject
  /** Flags are wider than tall, so they take a height. */
  flagClassName: string
  languageClassName?: string
}

/** The country's flag or the language's icon; decorative, the name is always written next to it. */
export function TopIcon({ subject, flagClassName, languageClassName }: TopIconProps) {
  if (subject.kind === "language") {
    return <LanguageIcon name={subject.language} className={languageClassName} />
  }
  return (
    <FlagImage src={COUNTRY_FLAG_URLS[subject.country]} className={cn(FLAG_CLASS, flagClassName)} />
  )
}
