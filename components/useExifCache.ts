import { useCallback, useEffect, useRef, useState } from "react"
import { normalizeItemInfoExt } from "../lib/exif"
import { APP_ID } from "../lib/types"
import type { AppMessage, GpdItemExif, GptkResultMessage } from "../lib/types"

const BATCH_SIZE = 12

function generateRequestId(): string {
  return `exif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export interface ExifCacheState {
  exifByKey: Record<string, GpdItemExif | null>
  loadingKeys: Set<string>
  requestExif: (mediaKeys: string[]) => void
}

/**
 * Lazily fetches and caches extended metadata / EXIF info from Google Photos
 * via GPTK's `getItemInfoExt` command. Deduplicates requests and batches them
 * in small chunks so scrolling through duplicate groups stays smooth.
 */
export function useExifCache(): ExifCacheState {
  const [exifByKey, setExifByKey] = useState<Record<string, GpdItemExif | null>>({})
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(() => new Set())

  const cacheRef = useRef<Record<string, GpdItemExif | null>>({})
  const inFlightRef = useRef<Set<string>>(new Set())
  const activeRequestIdsRef = useRef<Map<string, string[]>>(new Map())

  useEffect(() => {
    const listener = (message: AppMessage, sender: chrome.runtime.MessageSender) => {
      if (message?.app !== APP_ID) return
      if (sender.tab) return
      if (message.action !== "gptkResult") return

      const result = message as GptkResultMessage
      if (result.command !== "getItemsExif") return

      const requestedKeys = activeRequestIdsRef.current.get(result.requestId)
      if (!requestedKeys) return
      activeRequestIdsRef.current.delete(result.requestId)

      const nextEntries: Record<string, GpdItemExif | null> = {}
      const payload = result.success
        ? (result.data as { items?: Record<string, unknown> } | undefined)?.items
        : undefined

      for (const key of requestedKeys) {
        inFlightRef.current.delete(key)
        if (!result.success) {
          // Do not permanently cache transport/tab failures so toggling EXIF retries cleanly.
          continue
        }
        const normalized = payload ? normalizeItemInfoExt(key, payload[key]) : null
        cacheRef.current[key] = normalized
        nextEntries[key] = normalized
      }

      if (Object.keys(nextEntries).length > 0) {
        setExifByKey((prev) => ({ ...prev, ...nextEntries }))
      }
      setLoadingKeys((prev) => {
        const next = new Set(prev)
        for (const key of requestedKeys) next.delete(key)
        return next
      })
    }

    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  const requestExif = useCallback((mediaKeys: string[]) => {
    const needed = mediaKeys.filter(
      (key) => key && !(key in cacheRef.current) && !inFlightRef.current.has(key)
    )
    if (needed.length === 0) return

    for (const key of needed) inFlightRef.current.add(key)

    setLoadingKeys((prev) => {
      const next = new Set(prev)
      for (const key of needed) next.add(key)
      return next
    })

    for (let i = 0; i < needed.length; i += BATCH_SIZE) {
      const batch = needed.slice(i, i + BATCH_SIZE)
      const requestId = generateRequestId()
      activeRequestIdsRef.current.set(requestId, batch)
      chrome.runtime.sendMessage({
        app: APP_ID,
        action: "gptkCommand",
        command: "getItemsExif",
        requestId,
        args: { mediaKeys: batch },
      } as AppMessage)
    }
  }, [])

  return { exifByKey, loadingKeys, requestExif }
}
