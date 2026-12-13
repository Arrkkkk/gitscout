import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

type AnnouncementsState = {
  /** Ids of the announcements already shown in an opened bell in this browser. */
  readIds: string[]
  markRead: (ids: readonly string[]) => void
}

// Browser-only, so a module-level store is fine. Rehydrated after mount: the server renders nothing as unread,
// and the saved state takes over in the browser.
export const useAnnouncementsStore = create<AnnouncementsState>()(
  persist(
    (set) => ({
      readIds: [],
      markRead: (ids) =>
        set((state) => {
          const added = ids.filter((id) => !state.readIds.includes(id))
          return added.length > 0 ? { readIds: [...state.readIds, ...added] } : state
        })
    }),
    {
      name: "gitscout-announcements",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true
    }
  )
)
