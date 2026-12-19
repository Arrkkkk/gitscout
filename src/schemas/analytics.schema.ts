import { z } from "zod"

import { RECAP_YEAR } from "@/constants/recap.constants"

/** GitHub username format; the database function merges letter-case differences. */
const LOGIN = "[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}"

/** Pages whose own address is the whole path. */
const FIXED_PAGES = [
  "leaderboard",
  "about",
  "privacy",
  "rating",
  "special-cards",
  "hall-of-fame",
  "github-stars",
  "recap",
  "history",
  "risers",
  "thanks",
  "login",
  "settings",
  "top",
  "top/\\[page\\]",
  "league",
  "league/\\[code\\]"
].join("|")

/**
 * The site's page paths: an optional language prefix, then a fixed page, a duel, a profile or a profile's year
 * recap. The query string is
 * never sent, and paths outside the list (404s, random requests) aren't recorded. A league's code is its invite
 * and a top page's segment is free text, so both arrive as placeholders (see `analyticsPath`).
 */
const PAGE_PATH = new RegExp(
  `^(?=/)(?:/(?:tr|en))?(?:/(?:${FIXED_PAGES}|vs(?:/${LOGIN}/${LOGIN})?|u/${LOGIN}(?:/recap)?))?/?$`
)

export const pagePathSchema = z.string().max(2048).regex(PAGE_PATH)

// Only real GitHub logins; the database also drops events whose login isn't a registered player.
const login = z.string().regex(new RegExp(`^${LOGIN}$`))

/** Error codes a failed card request reports; anything else is sent as `other`. */
export const CARD_FAILURE_REASONS = [
  "github:not-found",
  "github:rate-limit",
  "github:missing-token",
  "github:request",
  "limit:too-many-requests",
  "limit:ip-lookups",
  "other"
] as const

/**
 * Where a card was asked for: the home page's hero, the home page reached from a profile's "get your card" box,
 * the call at the foot of a duel, a profile that wasn't found, the duel picker, swapping a side on a duel, or the recap's home page.
 */
export const CARD_REQUEST_SOURCES = [
  "home",
  "profile",
  "duel",
  "not_found",
  "duel_picker",
  "duel_swap",
  "recap",
  "leaderboard",
  "settings"
] as const

export type CardRequestSource = (typeof CARD_REQUEST_SOURCES)[number]

/** Where a card was shared from its menu. */
export const CARD_SHARE_TARGETS = ["whatsapp", "x", "linkedin", "link", "challenge"] as const

/** Where a year recap was shared: the phone's share sheet, X, LinkedIn or WhatsApp. */
const RECAP_SHARE_TARGETS = ["x", "linkedin", "whatsapp", "link"] as const

/** How an invite to a top page or a league left the page. */
const INVITE_VIAS = ["native", "copy_link", "copy_message"] as const

/** Where a GitHub sign-in was started from. */
export const SIGN_IN_PLACEMENTS = [
  "login",
  "settings",
  "league",
  "league_invite",
  "card_reveal",
  "card_lookup",
  "company_league",
  "history",
  "dream_team",
  "updated_date",
  "header",
  "menu"
] as const

export type SignInPlacement = (typeof SIGN_IN_PLACEMENTS)[number]

/**
 * Why a sign-in that came back from GitHub didn't finish: the person pressed Cancel on GitHub (`denied`), GitHub
 * came back without a code (`no_code`), a direct sign-in came back with a state that doesn't match the browser's
 * (`state`), the code couldn't be turned into a session (`exchange`), an organization
 * account tried to sign in (`not_personal`), the account couldn't be saved (`sync`) or the site's own session
 * couldn't be written (`session`). A sign-in whose GitHub tab was simply closed never comes back, so it shows
 * only as started minus completed minus failed.
 */
export const SIGN_IN_FAILURE_REASONS = [
  "denied",
  "no_code",
  "state",
  "exchange",
  "not_personal",
  "sync",
  "session"
] as const

export type SignInFailureReason = (typeof SIGN_IN_FAILURE_REASONS)[number]

/** How someone reached the recap's home page: the menu's link or the hero's announcement. */
export const RECAP_LANDING_ENTRIES = ["header", "hero"] as const

export type RecapLandingEntry = (typeof RECAP_LANDING_ENTRIES)[number]

/**
 * Where a recap story was opened from: the recap's home page, named by how it was reached (the menu, the
 * hero, or `landing` when opened some other way), the card page's banner, the recap's own cover (a shared
 * link opens there first), or its address opened at a screen directly.
 */
export const RECAP_STORY_SOURCES = [
  ...RECAP_LANDING_ENTRIES,
  "landing",
  "profile",
  "cover",
  "link"
] as const

export type RecapStorySource = (typeof RECAP_STORY_SOURCES)[number]

/** The recap story's screens as they appear in its address (`?s=`), in story order. */
export const RECAP_STORY_SCREENS = [
  "intro",
  "contributions",
  "month",
  "day",
  "streak",
  "career",
  "languages",
  "repos",
  "rank",
  "rival",
  "mentors",
  "start",
  "scout-note",
  "support",
  "summary"
] as const

export type RecapStoryScreen = (typeof RECAP_STORY_SCREENS)[number]

/** Where a profile's "get your card" box sends a visitor: the home page counts the card it makes as theirs. */
export type CardFromState = Extract<CardRequestSource, "profile">

/**
 * How a duel was set up: on the picker, how the pick that completed the pair was made; `preset` is a ready-made
 * duel opened from its list, `swap` a side changed on a duel's own page.
 */
export const DUEL_START_VIAS = [
  "search",
  "new_card",
  "own",
  "random",
  "rival",
  "preset",
  "swap"
] as const

export type DuelStartVia = (typeof DUEL_START_VIAS)[number]

/** A change to a friend league, as seen by the person making it. */
export const LEAGUE_ACTIONS = ["created", "joined", "left", "deleted"] as const

export type LeagueAction = (typeof LEAGUE_ACTIONS)[number]

/** The profile fields an owner can save, in settings or in the profile's setup box. */
export const PROFILE_FIELDS = [
  "country",
  "city",
  "gender",
  "dream_team",
  "favorite_team",
  "card_face",
  "birth_date",
  "email"
] as const

export type ProfileField = (typeof PROFILE_FIELDS)[number]

const EMAIL_PREF_CHANGES = ["weekly_on", "weekly_off", "news_on", "news_off"] as const

/** The profile setup box's steps; `done` is its closing screen. */
const PROFILE_SETUP_STEPS = ["team", "place", "personal", "email", "done"] as const

/** A player's own links, opened from their profile or a duel. */
export const PLAYER_LINKS = ["github", "website", "x", "linkedin", "repo"] as const

export type PlayerLink = (typeof PLAYER_LINKS)[number]

/** The site's own links that leave it. */
export const OUTBOUND_TARGETS = [
  "sponsor",
  "github_issue",
  "github_pulls",
  "github_settings",
  "github_new_repo",
  "github_stars_program",
  "gitscout_x",
  "author_site",
  "virastack",
  "virastack_academy",
  "football_logos",
  "github_source"
] as const

export type OutboundTarget = (typeof OUTBOUND_TARGETS)[number]

/** Where an outbound link sits. */
export const OUTBOUND_PLACEMENTS = [
  "home",
  "profile",
  "settings",
  "about",
  "privacy",
  "rating",
  "thanks",
  "special_cards",
  "github_stars",
  "recap",
  // The support screen inside the recap story, apart from the recap landing page.
  "recap_story",
  "duel",
  "footer"
] as const

export type OutboundPlacement = (typeof OUTBOUND_PLACEMENTS)[number]

/**
 * The site's internal calls to action: page views show where a visitor landed, these show which box sent them.
 */
export const CTA_PLACEMENTS = [
  "home_leaderboard",
  "home_my_card",
  "home_duel",
  "home_duel_preset",
  "home_league",
  "home_special_cards",
  "home_risers",
  "home_countries",
  "home_thanks",
  "home_supporter",
  "profile_get_card",
  "profile_similar",
  "profile_mentor",
  "profile_dream_team",
  "profile_league",
  "profile_company_league",
  "profile_company_link",
  "profile_duel",
  // The duel button in the row under the card, apart from the duel card further down.
  "profile_card_duel",
  "profile_readme",
  "profile_share_readme",
  "profile_birthday",
  "profile_email",
  "profile_risers",
  // The rank cells under the card, each counted apart.
  "profile_rank_overall",
  "profile_rank_position",
  "profile_rank_country",
  "profile_position",
  "profile_country",
  "profile_hall_of_fame",
  "profile_github_stars",
  "profile_weekly_rise",
  "profile_season",
  "profile_dream_team_card",
  "profile_remove_card",
  "duel_recap",
  "duel_leaderboard",
  "duel_league",
  "duel_risers",
  "bell_recap",
  "bell_sign_in",
  "bell_league",
  "bell_duel",
  // The header bar's links on wide screens.
  "header_logo",
  "header_recap",
  "header_leaderboard",
  "header_duel",
  "header_league",
  // The same pages from the phone menu's sheet, counted apart from the bar.
  "menu_home",
  "menu_recap",
  "menu_leaderboard",
  "menu_duel",
  "menu_league",
  "menu_top",
  "menu_risers",
  "menu_special_cards",
  "menu_rating",
  "menu_about",
  "menu_sign_in"
] as const

export type CtaPlacement = (typeof CTA_PLACEMENTS)[number]

/**
 * Smaller controls, counted once per session each: whether anyone uses them at all, not how often.
 */
export const FEATURES = [
  "leaderboard_search",
  "leaderboard_sort",
  "leaderboard_filter",
  "leaderboard_columns",
  "leaderboard_more",
  "leaderboard_my_rank",
  "leaderboard_row_open",
  "own_profile_view",
  "language_switch",
  "sign_out",
  "home_top_switch",
  "top_view_switch",
  "featured_next",
  "recap_landing_next",
  "duel_presets_view",
  "duel_presets_shuffle",
  "badges_expand",
  "card_occasion",
  "team_card_pick",
  "snow_toggle",
  "recap_music",
  "announcements_open",
  "level_up",
  "score_includes_open",
  "ai_tools_open",
  "refresh_note_open",
  "level_up_replay",
  "reveal_replay",
  "readme_style_switch",
  "readme_locale_switch",
  "readme_code_open"
] as const

export type Feature = (typeof FEATURES)[number]

/** A special card's id: an occasion, a team or a creator, all lowercase slugs. */
const occasion = z.string().regex(/^[a-z0-9-]{1,40}$/)

/** A recap's year: only the current one, so made-up years can't add rows. */
const recapYear = z.literal(RECAP_YEAR)

/** The recap story's screens, each of which can be saved as an image from inside the story. */
const RECAP_IMAGES = [
  "open",
  "volume",
  "month",
  "weekday",
  "rhythm",
  "career",
  "languages",
  "repos",
  "place",
  "rival",
  "mentors",
  "start",
  "scout",
  "support",
  "summary"
] as const

/**
 * The site's custom events. No cookies or personal data; only GitHub usernames, which are already public,
 * error codes and which button was pressed are sent.
 */
export const analyticsEventSchema = z.discriminatedUnion("name", [
  z.object({
    name: z.literal("card_requested"),
    login,
    from: z.enum(CARD_REQUEST_SOURCES),
    // False when the card already existed and the person only looked it up.
    new: z.boolean()
  }),
  z.object({ name: z.literal("card_request_failed"), reason: z.enum(CARD_FAILURE_REASONS) }),
  z.object({ name: z.literal("card_downloaded"), login }),
  z.object({ name: z.literal("card_shared"), login, target: z.enum(CARD_SHARE_TARGETS) }),
  z.object({
    name: z.literal("duel_shared"),
    left: login,
    right: login,
    via: z.enum(["link", "x", "linkedin", "whatsapp"])
  }),
  z.object({
    name: z.literal("github_star_clicked"),
    placement: z.enum([
      "header",
      "hero",
      "recap",
      "recap_story",
      "footer",
      "profile",
      "duel",
      "recap_cover"
    ])
  }),
  z.object({ name: z.literal("sign_in_started"), placement: z.enum(SIGN_IN_PLACEMENTS) }),
  z.object({
    name: z.literal("recap_story_opened"),
    login,
    year: recapYear,
    from: z.enum(RECAP_STORY_SOURCES)
  }),
  // The story reached its last screen; skipping ahead with the arrows counts.
  z.object({ name: z.literal("recap_finale_reached"), login, year: recapYear }),
  // The story closed or the tab was left before the last screen; `screen` is the furthest one reached.
  z.object({
    name: z.literal("recap_story_left"),
    login,
    year: recapYear,
    screen: z.enum(RECAP_STORY_SCREENS)
  }),
  z.object({
    name: z.literal("recap_image_downloaded"),
    login,
    year: recapYear,
    image: z.enum(RECAP_IMAGES)
  }),
  z.object({
    name: z.literal("recap_shared"),
    login,
    year: recapYear,
    target: z.enum(RECAP_SHARE_TARGETS)
  }),
  // A league's code is its invite, so only the kind of page goes out, never which one.
  z.object({
    name: z.literal("invite_shared"),
    kind: z.enum(["top", "league", "company"]),
    via: z.enum(INVITE_VIAS)
  }),
  // Someone opened a challenge link; `login` is the player who sent it.
  z.object({ name: z.literal("challenge_opened"), login }),
  z.object({
    name: z.literal("duel_started"),
    left: login,
    right: login,
    via: z.enum(DUEL_START_VIAS)
  }),
  // A league's code is its invite, so only what happened goes out.
  z.object({ name: z.literal("league_action"), action: z.enum(LEAGUE_ACTIONS) }),
  z.object({
    name: z.literal("profile_updated"),
    field: z.enum(PROFILE_FIELDS),
    // `profile`: the dream team button under another player's card.
    from: z.enum(["settings", "setup", "profile"]),
    // For the email field: which choice was turned on or off, so a new subscriber shows apart from one leaving.
    change: z.enum(EMAIL_PREF_CHANGES).optional()
  }),
  z.object({
    name: z.literal("profile_setup"),
    step: z.enum(PROFILE_SETUP_STEPS),
    action: z.enum(["saved", "skipped", "closed"])
  }),
  z.object({
    name: z.literal("special_card_saved"),
    login,
    occasion,
    via: z.enum(["download", "copy"])
  }),
  z.object({
    name: z.literal("recap_embed_copied"),
    login,
    year: recapYear,
    format: z.enum(["markdown", "html", "url"])
  }),
  z.object({
    name: z.literal("player_link_clicked"),
    login,
    link: z.enum(PLAYER_LINKS),
    placement: z.enum(["profile", "duel"])
  }),
  z.object({
    name: z.literal("outbound_clicked"),
    target: z.enum(OUTBOUND_TARGETS),
    placement: z.enum(OUTBOUND_PLACEMENTS)
  }),
  z.object({ name: z.literal("cta_clicked"), placement: z.enum(CTA_PLACEMENTS) }),
  z.object({ name: z.literal("feature_used"), feature: z.enum(FEATURES) }),
  z.object({
    name: z.literal("readme_badge_copied"),
    login,
    via: z.enum(["prompt", "markdown"]),
    // The size choice came later; events from older tabs may have no size.
    size: z.enum(["mini", "medium", "full"]).optional(),
    // The code badge came later still, then the pixel art and LEGO cards; none of them has a card size.
    type: z.enum(["card", "code", "pixel", "lego"]).optional(),
    locale: z.enum(["en", "tr"]).optional()
  })
])

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>

/**
 * How a sign-in ended, recorded by the server on GitHub's way back, never sent from the browser. `placement` is
 * the button that started it; it is missing when the sign-in began on an older build or its cookie expired.
 */
export const signInOutcomeEventSchema = z.discriminatedUnion("name", [
  z.object({
    name: z.literal("sign_in_completed"),
    placement: z.enum(SIGN_IN_PLACEMENTS).optional(),
    // True when this sign-in created the account.
    new: z.boolean()
  }),
  z.object({
    name: z.literal("sign_in_failed"),
    placement: z.enum(SIGN_IN_PLACEMENTS).optional(),
    reason: z.enum(SIGN_IN_FAILURE_REASONS)
  })
])

export type SignInOutcomeEvent = z.infer<typeof signInOutcomeEventSchema>

/** The other sites a visit can arrive from; any other site is `other`. */
export const REFERRER_CHANNELS = [
  "google",
  "bing",
  "duckduckgo",
  "x",
  "linkedin",
  "reddit",
  "devto",
  "github",
  "producthunt",
  "hackernews",
  "facebook",
  "instagram",
  "youtube",
  "whatsapp",
  "telegram",
  "chatgpt",
  "perplexity",
  "other"
] as const

export type ReferrerChannel = (typeof REFERRER_CHANNELS)[number]

/** A visit that arrived from another site, recorded by the server alongside the first page view. */
export type SiteReferredEvent = { name: "site_referred"; from: ReferrerChannel }
