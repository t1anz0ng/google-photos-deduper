import { useCallback, useEffect, useRef, useState } from "react"
import { normalizeItemInfoExt } from "../lib/exif"
import { APP_ID } from "../lib/types"
import type { AppMessage, GpdItemExif, GptkResultMessage } from "../lib/types"

const BATCH_SIZE = 10
const FLUSH_DEBOUNCE_MS = 80

function generateRequestId(): string {
  return `exif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export interface ExifCacheState {
  exifByKey: Record<string, GpdItemExif | null>
  loadingKeys: Set<string>
  exifError: string | null
  clearExifError: () => void
  requestExif: (mediaKeys: string[]) => void
}

/**
 * Lazily fetches and caches extended metadata / EXIF info from Google Photos
 * via GPTK's `getBatchMediaInfo` + `getItemInfoExt`.
 *
 * Uses a single sequential queue so mounting dozens of duplicate groups at
 * once never floods Google Photos with parallel RPC calls.
 */
export function useExifCache(): ExifCacheState {
  const [exifByKey, setExifByKey] = useState<Record<string, GpdItemExif | null>>({})
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(() => new Set())
  const [exifError, setExifError] = useState<string | null>(null)

  const cacheRef = useRef<Record<string, GpdItemExif | null>>({})
  const queuedSetRef = useRef<Set<string>>(new Set())
  const queueRef = useRef<string[]>([])
  const activeRequestRef = useRef<{ requestId: string; keys: string[] } | null>(null)
  const flushTimerRef = useRef<number | null>(null)

  const clearExifError = useCallback(() => setExifError(null), [])

  const flushNextBatch = useCallback(() => {
    if (activeRequestRef.current) return
    if (queueRef.current.length === 0) return

    const batch = queueRef.current.splice(0, BATCH_SIZE)
    const requestId = generateRequestId()
    activeRequestRef.current = { requestId, keys: batch }

    chrome.runtime.sendMessage({
      app: APP_ID,
      action: "gptkCommand",
      command: "getItemsExif",
      requestId,
      args: { mediaKeys: batch },
    } as AppMessage)
  }, [])

  const scheduleFlush = useCallback(() => {
    if (flushTimerRef.current !== null || activeRequestRef.current) return
    flushTimerRef.current = window.setTimeout(() => {
      flushTimerRef.current = null
      flushNextBatch()
    }, FLUSH_DEBOUNCE_MS)
  }, [flushNextBatch])

  useEffect(() => {
    return () => {
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const listener = (message: AppMessage, sender: chrome.runtime.MessageSender) => {
      if (message?.app !== APP_ID) return
      if (sender.tab) return
      if (message.action !== "gptkResult") return

      const result = message as GptkResultMessage
      if (result.command !== "getItemsExif") return

      const active = activeRequestRef.current
      if (!active || result.requestId !== active.requestId) return
      activeRequestRef.current = null

      const requestedKeys = active.keys
      const nextEntries: Record<string, GpdItemExif | null> = {}
      const data = result.success
        ? (result.data as { items?: Record<string, unknown>; lastError?: string } | undefined)
        : undefined
      const payload = data?.items

      if (!result.success) {
        console.warn("[GPD] getItemsExif failed:", result.error)
        setExifError(result.error || "Failed to fetch EXIF info. Reload Google Photos tab and try again.")
        // Clear pending queue on hard connection failure so we don't spam error messages
        for (const k of queueRef.current) queuedSetRef.current.delete(k)
        queueRef.current = []
        setLoadingKeys(new Set())
        for (const key of requestedKeys) queuedSetRef.current.delete(key)
        return
      }

      if (data?.lastError) {
        console.warn("[GPD] getItemsExif partial error:", data.lastError)
      }

      let gotAny = false
      for (const key of requestedKeys) {
        queuedSetRef.current.delete(key)
        const normalized = payload ? normalizeItemInfoExt(key, payload[key]) : null
        if (normalized) {
          gotAny = true
          cacheRef.current[key] = normalized
          nextEntries[key] = normalized
        } else if (!data?.lastError) {
          // Only cache null when there was no RPC error
          cacheRef.current[key] = null
          nextEntries[key] = null
        }
      }

      if (!gotAny && data?.lastError) {
        setExifError(`EXIF error: ${data.lastError}`)
      } else if (gotAny) {
        setExifError(null)
      }

      if (Object.keys(nextEntries).length > 0) {
        setExifByKey((prev) => ({ ...prev, ...nextEntries }))
      }
      setLoadingKeys((prev) => {
        const next = new Set(prev)
        for (const key of requestedKeys) next.delete(key)
        return next
      })

      // Continue draining remaining queued batches sequentially
      scheduleFlush()
    }

    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [scheduleFlush])

  const requestExif = useCallback(
    (mediaKeys: string[]) => {
      const needed = mediaKeys.filter(
        (key) => key && !(key in cacheRef.current) && !queuedSetRef.current.has(key)
      )
      if (needed.length === 0) return

      for (const key of needed) {
        queuedSetRef.current.add(key)
        queueRef.current.push(key)
      }

      setLoadingKeys((prev) => {
        const next = new Set(prev)
        for (const key of needed) next.add(key)
        return next
      })

      scheduleFlush()
    },
    [scheduleFlush]
  )

  return { exifByKey, loadingKeys, exifError, clearExifError, requestExif }
}
