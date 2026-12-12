import { useEffect, useState } from "react"
import type { ComponentType, ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { Calculator, CircleHelp, Coffee, FileBadge, ShieldCheck } from "lucide-react"

import { getLangParam } from "@/helpers/localized-url"
import { RATING_CEILING, RATING_FLOOR } from "@/helpers/scoring/shown-rarity-range"

import { BuyMeACoffeeButton } from "@/components/shared/BuyMeACoffeeButton"
import { PageHeader } from "@/components/shared/PageHeader"
import { RichInlineText, RichText } from "@/components/shared/RichText"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion"
import { AboutBadgeExamples } from "@/features/content/components/AboutBadgeExamples"
import { AboutCardStrip } from "@/features/content/components/AboutCardStrip"
import { AboutDuelStrip } from "@/features/content/components/AboutDuelStrip"
import { AboutRoleBadges } from "@/features/content/components/AboutRoleBadges"
import { aboutFaqItems } from "@/features/content/helpers/about-faq"
import * as m from "@/paraglide/messages.js"

type SectionProps = {
  id: string
  title: string
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  children: ReactNode
}

function Section({ id, title, icon: Icon, children }: SectionProps) {
  return (
    // The container is as wide as other pages; sections stay in a narrow column for readability.
    <section className="flex max-w-3xl flex-col gap-3" aria-labelledby={id}>
      <h2 id={id} className="flex items-center gap-2.5 text-xl font-semibold text-balance">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon aria-hidden className="size-4" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

// Long prose uses Geist, one size up and in a softened foreground color instead of gray, for readability.
const bodyClass = "max-w-prose text-base/7 text-pretty text-foreground/80"

/** FAQ answers open from the address: `/about#faq-org` lands on that question, already open. */
const FAQ_HASH_PREFIX = "faq-"

type AboutPageProps = {
  /** The verified account's benefits, shown under their FAQ answer; the account feature draws them. */
  verifiedBenefits: ReactNode
}

export function AboutPage({ verifiedBenefits }: AboutPageProps) {
  const [openFaq, setOpenFaq] = useState<string[]>([])

  // The address is the outside system: the hash never reaches the server, so it is read in the browser, on
  // load and whenever it changes. The router resets the scroll after the page change, so the jump waits a tick.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const follow = () => {
      const hash = window.location.hash.slice(1)
      if (!hash.startsWith(FAQ_HASH_PREFIX)) return
      clearTimeout(timer)
      timer = setTimeout(() => {
        setOpenFaq([hash.slice(FAQ_HASH_PREFIX.length)])
        // A frame later the opened answer has its height, so the jump lands on the question.
        requestAnimationFrame(() =>
          document.getElementById(hash)?.scrollIntoView({ block: "start" })
        )
      }, 100)
    }
    follow()
    window.addEventListener("hashchange", follow)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("hashchange", follow)
    }
  }, [])

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={m.about_title()} className="max-w-3xl">
        <p className="font-mono text-balance text-muted-foreground">
          <RichInlineText text={m.about_lead()} />
        </p>
      </PageHeader>

      <AboutCardStrip />

      <Section id="about-stats" icon={Calculator} title={m.about_stats_title()}>
        <p className={bodyClass}>
          {m.about_rating_summary({ floor: RATING_FLOOR, ceiling: RATING_CEILING })}{" "}
          <Link
            to="/{-$lang}/rating"
            params={{ lang: getLangParam() }}
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            {m.about_rating_link()}
          </Link>
        </p>
      </Section>

      <Section id="about-faq" icon={CircleHelp} title={m.about_faq_title()}>
        <Accordion
          className="surface px-4"
          value={openFaq}
          onValueChange={(value) => setOpenFaq(value.map(String))}
        >
          {aboutFaqItems().map((item, index) => (
            <AccordionItem
              key={item.id}
              id={`${FAQ_HASH_PREFIX}${item.id}`}
              value={item.id}
              className="scroll-mt-6"
            >
              <AccordionTrigger className="group/faq gap-3 hover:no-underline">
                <span className="flex items-baseline gap-3">
                  <span
                    aria-hidden
                    className="w-5 shrink-0 text-end font-mono text-xs text-muted-foreground tabular-nums"
                  >
                    {index + 1}.
                  </span>
                  {/* Only the question underlines on hover, never its number. */}
                  <span className="text-balance underline-offset-4 group-hover/faq:underline">
                    {item.question}
                  </span>
                </span>
              </AccordionTrigger>
              {/* The answer is the same size as the question heading so long prose doesn't overpower it inside the accordion.
                  Soldaki boşluk ikonun genişliği kadar: metin soruyla aynı hizada başlar.
                      RichText's gap provides paragraph spacing; the accordion's default bottom padding is removed. */}
              <AccordionContent className="ps-8 text-sm/6 text-pretty text-foreground/80 [&_p:not(:last-child)]:mb-0">
                <RichText text={item.answer} />
                {/* The role tags sit right under the role line, before the line about badges. */}
                {item.id === "role" ? (
                  <div className="mt-2 pl-5">
                    <AboutRoleBadges />
                  </div>
                ) : null}
                {item.id === "verify" ? verifiedBenefits : null}
                {item.after ? <RichText className="mt-1.5" text={item.after} /> : null}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <AboutDuelStrip />

      <Section id="about-badge" icon={FileBadge} title={m.about_badge_title()}>
        <RichText className={bodyClass} text={m.about_badge_body()} />
        <AboutBadgeExamples />
      </Section>

      <Section id="about-support" icon={Coffee} title={m.about_support_title()}>
        <RichText className={bodyClass} text={m.about_support_body()} />
        <BuyMeACoffeeButton placement="about" className="self-start" />
      </Section>

      <Section id="about-privacy" icon={ShieldCheck} title={m.about_privacy_title()}>
        <p className={bodyClass}>
          {m.about_privacy_summary()}{" "}
          <Link
            to="/{-$lang}/privacy"
            params={{ lang: getLangParam() }}
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            {m.about_privacy_link()}
          </Link>
        </p>
      </Section>
    </main>
  )
}
