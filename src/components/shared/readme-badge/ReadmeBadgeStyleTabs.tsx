import { BADGE_STYLES } from "@/constants/badge.constants"
import { badgeStyleSchema } from "@/schemas/badge.schema"
import type { BadgeStyle } from "@/schemas/badge.schema"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import * as m from "@/paraglide/messages.js"

const SIZE_LABELS = {
  mini: m.readme_size_mini,
  medium: m.readme_size_medium,
  full: m.readme_size_full,
  code: m.readme_size_code,
  pixel: m.readme_size_pixel,
  lego: m.readme_size_lego
} as const satisfies Record<BadgeStyle, () => string>

type ReadmeBadgeStyleTabsProps = {
  value: BadgeStyle
  onChange: (style: BadgeStyle) => void
}

/** Small tabs for the README badge: mini strip, medium card, full card, the code snippet, pixel art and LEGO. */
export function ReadmeBadgeStyleTabs({ value, onChange }: ReadmeBadgeStyleTabsProps) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        const parsed = badgeStyleSchema.safeParse(next)
        if (parsed.success) onChange(parsed.data)
      }}
    >
      <TabsList aria-label={m.readme_size_label()} className="h-8">
        {BADGE_STYLES.map((item) => (
          <TabsTrigger key={item} value={item} className="px-3 text-xs">
            {SIZE_LABELS[item]()}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
