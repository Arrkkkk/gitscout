import { HeroDotField } from "@/components/shared/HeroDotField"

/**
 * The home hero's faint light and pointer-following dots behind the top of a main page (leaderboard, duel,
 * league), so those pages share the home page's ground. Render it before `<main>`: it hangs from the top of the
 * page, so a page column that clips sideways can't cut it.
 */
export function PageBackdrop() {
  return (
    <div aria-hidden className="home-hero-bg page-backdrop">
      <HeroDotField />
    </div>
  )
}
