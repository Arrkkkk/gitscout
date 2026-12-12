import { useEffect, useState } from "react"

import { avatarSrc } from "@/helpers/avatar-src"
import { sampleAvatar } from "@/helpers/card/avatar-cells"
import type { AvatarCells } from "@/helpers/card/avatar-cells"

/**
 * The profile photo as `size`×`size` cells, read in the browser once the image loads. `null` until then and on the
 * server, so the card first draws without the portrait.
 */
export function useAvatarCells(url: string, size: number): AvatarCells | null {
  const [cells, setCells] = useState<{ key: string; cells: AvatarCells | null } | null>(null)
  const key = `${url}|${size}`
  useEffect(() => {
    const image = new Image()
    // The canvas must stay readable: GitHub avatars answer with open CORS.
    image.crossOrigin = "anonymous"
    image.onload = () => setCells({ key, cells: sampleAvatar(image, size) })
    image.src = avatarSrc(url, 160)
    return () => {
      image.onload = null
    }
  }, [key, url, size])
  return cells?.key === key ? cells.cells : null
}
