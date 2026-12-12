import { SEASON_MUSIC_STORAGE_KEY } from "@/features/recaps/constants/season-music.constants"

/** Whether the music plays. On unless the person turned it off before; on where storage is blocked. */
export function readMusicPreference(): boolean {
  try {
    return localStorage.getItem(SEASON_MUSIC_STORAGE_KEY) !== "off"
  } catch {
    // Blocked storage only means a past "off" is forgotten, as on a first visit.
    return true
  }
}

/** Remembers the person's choice for the next story; only "off" needs keeping. */
export function rememberMusicPreference(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(SEASON_MUSIC_STORAGE_KEY)
    else localStorage.setItem(SEASON_MUSIC_STORAGE_KEY, "off")
  } catch {
    // Blocked or full storage: the choice holds for this story and is asked again next time.
  }
}
