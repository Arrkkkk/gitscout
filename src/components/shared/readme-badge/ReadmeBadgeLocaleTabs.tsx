import { badgeLocaleSchema } from "@/schemas/badge.schema"
import type { BadgeLocale } from "@/schemas/badge.schema"

import { trackFeatureOnce } from "@/lib/analytics"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import * as m from "@/paraglide/messages.js"
import { locales } from "@/paraglide/runtime.js"

type ReadmeBadgeLocaleTabsProps = {
  value: BadgeLocale
  onChange: (locale: BadgeLocale) => void
}

/** The README badge's language picker, beside the style tabs wherever the badge can be copied. */
export function ReadmeBadgeLocaleTabs({ value, onChange }: ReadmeBadgeLocaleTabsProps) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        trackFeatureOnce("readme_locale_switch")
        const parsed = badgeLocaleSchema.safeParse(next)
        if (parsed.success) onChange(parsed.data)
      }}
    >
      <TabsList aria-label={m.readme_lang_label()} className="h-8">
        {locales.map((item) => (
          <TabsTrigger key={item} value={item} lang={item} className="px-2.5 font-mono text-xs">
            {item.toLocaleUpperCase("en")}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
