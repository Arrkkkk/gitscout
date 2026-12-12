/** A story screen's size on the page when drawn still; a saved screen is captured at twice this. */
export const STORY_FRAME = { width: 540, height: 960 } as const
/** A saved screen's size: a phone story, 9:16, as Instagram, TikTok and X expect it. */
export const STORY_IMAGE_SIZE = { width: 1080, height: 1920 } as const

/** A single story screen's file name: the player, the year and which screen it is. */
export function storyScreenFileName(login: string, year: number, kind: string): string {
  return `gitscout-${login.toLowerCase()}-${year}-${kind}.png`
}
