import { useCallback, useEffect, useMemo, useState } from "react"
import { keyframes } from "@emotion/react"
import Box from "@mui/material/Box"
import CardMedia from "@mui/material/CardMedia"
import Chip from "@mui/material/Chip"
import CircularProgress from "@mui/material/CircularProgress"
import Dialog from "@mui/material/Dialog"
import DialogContent from "@mui/material/DialogContent"
import IconButton from "@mui/material/IconButton"
import Link from "@mui/material/Link"
import Tooltip from "@mui/material/Tooltip"
import Typography from "@mui/material/Typography"
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft"
import ChevronRightIcon from "@mui/icons-material/ChevronRight"
import CloseIcon from "@mui/icons-material/Close"
import HelpOutlineIcon from "@mui/icons-material/HelpOutline"
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined"
import OpenInNewIcon from "@mui/icons-material/OpenInNew"
import StarIcon from "@mui/icons-material/Star"
import { ExifPanel } from "./ExifPanel"
import { formatFileSize } from "../lib/exif"
import { buildThumbUrl, buildVideoUrls } from "../lib/photo-url"
import { m3Tokens } from "../lib/theme"
import type { GpdItemExif, GpdMediaItem } from "../lib/types"

/**
 * Sizes a thumbnail URL to the current viewport (not necessarily the source
 * photo's full resolution — a genuinely higher-res photo is still downscaled
 * to fit the window).
 */
function getViewportSizedThumbUrl(thumb: string): string {
  const width = Math.round(window.innerWidth * (window.devicePixelRatio || 1))
  const height = Math.round(window.innerHeight * (window.devicePixelRatio || 1))
  return buildThumbUrl(thumb, { width, height })
}

/**
 * Preloads full-res blob URLs for all items in the group as soon as the modal
 * opens. Returns a stable map of mediaKey → blobUrl so navigating between
 * images is instant (no per-image fetch on demand).
 */
function useGroupBlobUrls(items: GpdMediaItem[]): Record<string, string | undefined> {
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({})

  const thumbKey = items.map((i) => i.thumb).join("|")

  useEffect(() => {
    const controllers: AbortController[] = []
    const createdUrls: string[] = []
    let cancelled = false

    setBlobUrls({})

    items.forEach((item) => {
      const controller = new AbortController()
      controllers.push(controller)

      const fetchUrl = getViewportSizedThumbUrl(item.thumb)
      fetch(fetchUrl, { credentials: "include", signal: controller.signal })
        .then((r) => (r.ok ? r.blob() : null))
        .then((blob) => {
          if (blob && !cancelled) {
            const url = URL.createObjectURL(blob)
            createdUrls.push(url)
            setBlobUrls((prev) => ({ ...prev, [item.mediaKey]: url }))
          }
        })
        .catch(() => {})
    })

    return () => {
      cancelled = true
      controllers.forEach((c) => c.abort())
      createdUrls.forEach((url) => URL.revokeObjectURL(url))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thumbKey])

  return blobUrls
}

interface FullResImageProps {
  item: GpdMediaItem
  blobUrl: string | undefined
}

function FullResImage({ item, blobUrl }: FullResImageProps) {
  if (!blobUrl) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
        }}>
        <CircularProgress sx={{ color: "white" }} />
      </Box>
    )
  }
  return (
    <CardMedia
      component="img"
      image={blobUrl}
      alt={item.fileName || item.mediaKey}
      sx={{
        maxWidth: "100%",
        maxHeight: "100%",
        objectFit: "contain",
        display: "block",
        mx: "auto",
      }}
    />
  )
}

/**
 * Streams a video directly from Google Photos. Unlike images this does not go
 * through a blob: host_permissions let the element send cookies itself, and the
 * redirect target (googlevideo.com) would be blocked by CORS in fetch().
 */
function VideoPlayer({ item, posterUrl }: { item: GpdMediaItem; posterUrl: string | undefined }) {
  const urls = useMemo(() => buildVideoUrls(item.thumb), [item.thumb])
  const [urlIndex, setUrlIndex] = useState(0)

  if (urlIndex >= urls.length) {
    return (
      <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
        <FullResImage item={item} blobUrl={posterUrl} />
        <Typography
          role="alert"
          variant="body2"
          sx={{
            position: "absolute",
            bottom: 24,
            left: "50%",
            transform: "translateX(-50%)",
            px: 2,
            py: 1,
            borderRadius: 2,
            color: "white",
            bgcolor: "rgba(0,0,0,0.7)",
          }}>
          This video can't be played here. Open it in Google Photos instead.
        </Typography>
      </Box>
    )
  }

  return (
    <video
      data-testid="viewer-video"
      aria-label={item.fileName || item.mediaKey}
      src={urls[urlIndex]}
      poster={posterUrl}
      controls
      playsInline
      preload="metadata"
      onError={() => setUrlIndex((i) => i + 1)}
      style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
    />
  )
}

function usePrefetchNextGroup(nextItems: GpdMediaItem[]) {
  useEffect(() => {
    if (nextItems.length === 0) return

    const controllers: AbortController[] = []

    nextItems.forEach((item) => {
      const controller = new AbortController()
      controllers.push(controller)
      const fetchUrl = getViewportSizedThumbUrl(item.thumb)
      fetch(fetchUrl, { credentials: "include", signal: controller.signal }).catch(() => {})
    })

    return () => {
      controllers.forEach((c) => c.abort())
    }
  }, [nextItems])
}

export interface PhotoViewerModalProps {
  open: boolean
  items: GpdMediaItem[]
  nextGroupItems?: GpdMediaItem[]
  initialIndex: number
  keptSet: Set<string>
  isGroupSelected: boolean
  showExif?: boolean
  onToggleExif?: (show: boolean) => void
  exifByKey?: Record<string, GpdItemExif | null>
  exifLoadingKeys?: Set<string>
  onRequestExif?: (mediaKeys: string[]) => void
  onClose: () => void
  onToggleKept?: (mediaKey: string) => void
  onToggleGroup?: () => void
  onNextGroup?: () => void
  onPrevGroup?: () => void
}

const slideInFromRight = keyframes`
  from { transform: translateX(10px); opacity: 0; }
  to   { transform: translateX(0);    opacity: 1; }
`
const slideInFromLeft = keyframes`
  from { transform: translateX(-10px); opacity: 0; }
  to   { transform: translateX(0);     opacity: 1; }
`

const EMPTY_EXIF_MAP: Record<string, GpdItemExif | null> = {}
const EMPTY_LOADING_SET: Set<string> = new Set()

export function PhotoViewerModal({
  open,
  items,
  nextGroupItems = [],
  initialIndex,
  keptSet,
  isGroupSelected,
  showExif = false,
  onToggleExif,
  exifByKey = EMPTY_EXIF_MAP,
  exifLoadingKeys = EMPTY_LOADING_SET,
  onRequestExif,
  onClose,
  onToggleKept,
  onToggleGroup,
  onNextGroup,
  onPrevGroup,
}: PhotoViewerModalProps) {
  const [index, setIndex] = useState(initialIndex)
  const [slideDir, setSlideDir] = useState<"forward" | "backward">("forward")
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [localInfoOpen, setLocalInfoOpen] = useState(showExif)

  const infoOpen = onToggleExif ? showExif : localInfoOpen
  const toggleInfo = useCallback(() => {
    if (onToggleExif) {
      onToggleExif(!showExif)
    } else {
      setLocalInfoOpen((prev) => !prev)
    }
  }, [onToggleExif, showExif])

  // Sync local state when showExif prop changes
  useEffect(() => {
    setLocalInfoOpen(showExif)
  }, [showExif])

  // Lazily fetch EXIF for the group when the inspector is open. Videos are
  // always fetched because their file size is shown even without the inspector.
  useEffect(() => {
    if (!open || !onRequestExif) return
    const keys = items.filter((i) => infoOpen || i.duration).map((i) => i.mediaKey)
    if (keys.length > 0) onRequestExif(keys)
  }, [open, infoOpen, onRequestExif, items])

  // Preload all images in the group up front
  const blobUrls = useGroupBlobUrls(items)

  // Prefetch the next group into browser cache so it's instant if the user navigates
  usePrefetchNextGroup(nextGroupItems)

  // Reset index when the modal opens, the initial photo changes, or the items change
  useEffect(() => {
    setIndex(initialIndex)
  }, [open, initialIndex, items])

  const navigate = useCallback((newIndex: number) => {
    setIndex((prev) => {
      if (newIndex === prev) return prev
      setSlideDir(newIndex > prev ? "forward" : "backward")
      return newIndex
    })
  }, [])

  // Keyboard navigation
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.shiftKey) {
        if (e.key === "ArrowUp") {
          e.preventDefault()
          if (!isGroupSelected) {
            onToggleGroup?.()
          }
          onNextGroup?.()
        } else if (e.key === "ArrowDown") {
          e.preventDefault()
          if (isGroupSelected) {
            onToggleGroup?.()
          }
        } else if (e.key === "ArrowLeft") {
          e.preventDefault()
          onPrevGroup?.()
        } else if (e.key === "ArrowRight") {
          e.preventDefault()
          onNextGroup?.()
        }
      } else {
        if (e.key === "ArrowLeft") {
          navigate(Math.max(0, index - 1))
        } else if (e.key === "ArrowRight") {
          navigate(Math.min(items.length - 1, index + 1))
        } else if (e.key === "ArrowUp") {
          e.preventDefault()
          const item = items[Math.min(index, items.length - 1)]
          if (item && !keptSet.has(item.mediaKey)) {
            onToggleKept?.(item.mediaKey)
          }
        } else if (e.key === "ArrowDown") {
          e.preventDefault()
          const item = items[Math.min(index, items.length - 1)]
          if (item && keptSet.has(item.mediaKey)) {
            onToggleKept?.(item.mediaKey)
          }
        } else if (e.key === "i" || e.key === "I") {
          e.preventDefault()
          toggleInfo()
        }
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [
    open,
    index,
    items,
    keptSet,
    isGroupSelected,
    onToggleKept,
    onToggleGroup,
    onNextGroup,
    onPrevGroup,
    navigate,
    toggleInfo,
  ])

  const groupTimestamps = useMemo(
    () =>
      items
        .map((it) => exifByKey[it.mediaKey]?.timestamp ?? it.timestamp)
        .filter((t): t is number => typeof t === "number" && t > 0),
    [items, exifByKey]
  )

  const { maxFileSize, maxPixels } = useMemo(() => {
    let maxSz = 0
    let countSz = 0
    let maxPx = 0
    let countPx = 0
    for (const it of items) {
      const sz = exifByKey[it.mediaKey]?.size ?? it.size ?? 0
      if (sz > 0) {
        countSz++
        if (sz > maxSz) maxSz = sz
      }
      const w = exifByKey[it.mediaKey]?.resWidth ?? it.resWidth ?? 0
      const h = exifByKey[it.mediaKey]?.resHeight ?? it.resHeight ?? 0
      const px = w * h
      if (px > 0) {
        countPx++
        if (px > maxPx) maxPx = px
      }
    }
    return {
      maxFileSize: countSz > 1 ? maxSz : 0,
      maxPixels: countPx > 1 ? maxPx : 0,
    }
  }, [items, exifByKey])

  if (items.length === 0) return null

  const safeIndex = Math.min(index, items.length - 1)
  const item = items[safeIndex]
  const isKept = keptSet.has(item.mediaKey)
  const isFirst = safeIndex === 0
  const isLast = safeIndex === items.length - 1
  const currentExif = exifByKey[item.mediaKey]
  const currentSize = currentExif?.size ?? item.size ?? 0
  const isLargestSize = maxFileSize > 0 && currentSize === maxFileSize
  const currentW = currentExif?.resWidth ?? item.resWidth ?? 0
  const currentH = currentExif?.resHeight ?? item.resHeight ?? 0
  const isHighestRes = maxPixels > 0 && currentW * currentH === maxPixels

  const takenDate = item.timestamp
    ? new Date(item.timestamp).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null

  const uploadedDate = item.creationTimestamp
    ? new Date(item.creationTimestamp).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      aria-label="Photo viewer"
      PaperProps={{
        sx: {
          bgcolor: m3Tokens.darkSurface,
          color: "white",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        },
      }}>
      {/* Header bar */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          px: 2,
          py: 1,
          borderBottom: `1px solid ${m3Tokens.darkOutlineVariant}`,
          bgcolor: m3Tokens.darkSurfaceContainer,
        }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, pl: 0.5, minWidth: 0 }}>
          {item.isFavorite === true && (
            <StarIcon
              data-testid="viewer-favorite-badge"
              titleAccess="Favorite in Google Photos"
              sx={{ fontSize: 15, color: "#FBBF24", flexShrink: 0 }}
            />
          )}
          <Typography
            variant="caption"
            noWrap
            sx={{ color: "rgba(255,255,255,0.6)", fontWeight: 500 }}>
            {item.fileName || ""}
          </Typography>
        </Box>

        {/* Counter — centered */}
        {items.length > 1 && (
          <Typography
            key={safeIndex}
            variant="body2"
            fontWeight={600}
            sx={{
              color: "white",
              textAlign: "center",
              letterSpacing: "0.04em",
              fontVariantNumeric: "tabular-nums",
              animation: `${slideDir === "forward" ? slideInFromRight : slideInFromLeft} 150ms ease-out`,
            }}>
            {safeIndex + 1} / {items.length}
          </Typography>
        )}

        <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 0.5 }}>
          <Tooltip title={infoOpen ? "Hide EXIF info (I)" : "Show EXIF info (I)"}>
            <IconButton
              onClick={toggleInfo}
              aria-label="Toggle EXIF info"
              aria-pressed={infoOpen}
              size="small"
              sx={{
                color: infoOpen ? "#93C5FD" : "rgba(255,255,255,0.7)",
                bgcolor: infoOpen ? "rgba(59,130,246,0.18)" : "transparent",
                minWidth: 38,
                minHeight: 38,
                "&:hover": {
                  bgcolor: infoOpen ? "rgba(59,130,246,0.28)" : "rgba(255,255,255,0.08)",
                },
              }}>
              <InfoOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <IconButton
            onClick={onClose}
            aria-label="Close photo viewer"
            size="small"
            sx={{ color: "white", minWidth: 40, minHeight: 40 }}>
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Main area: image + optional EXIF sidebar */}
      <Box sx={{ display: "flex", flex: 1, minHeight: 0, overflow: "hidden" }}>
        <DialogContent
          sx={{
            p: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            bgcolor: "#0D0F12",
            flex: 1,
            overflow: "hidden",
          }}>
          {/* Previous */}
          <IconButton
            onClick={() => navigate(Math.max(0, safeIndex - 1))}
            disabled={isFirst}
            aria-label="Previous photo"
            sx={{
              position: "absolute",
              left: 12,
              color: "white",
              bgcolor: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(6px)",
              minWidth: 44,
              minHeight: 44,
              zIndex: 1,
              "&:hover": { bgcolor: "rgba(0,0,0,0.7)" },
              "&.Mui-disabled": { color: "rgba(255,255,255,0.2)" },
            }}>
            <ChevronLeftIcon />
          </IconButton>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "100%",
            }}>
            {item.duration ? (
              <VideoPlayer
                key={item.mediaKey}
                item={item}
                posterUrl={blobUrls[item.mediaKey]}
              />
            ) : (
              <FullResImage item={item} blobUrl={blobUrls[item.mediaKey]} />
            )}
          </Box>

          {/* Next */}
          <IconButton
            onClick={() => navigate(Math.min(items.length - 1, safeIndex + 1))}
            disabled={isLast}
            aria-label="Next photo"
            sx={{
              position: "absolute",
              right: 12,
              color: "white",
              bgcolor: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(6px)",
              minWidth: 44,
              minHeight: 44,
              zIndex: 1,
              "&:hover": { bgcolor: "rgba(0,0,0,0.7)" },
              "&.Mui-disabled": { color: "rgba(255,255,255,0.2)" },
            }}>
            <ChevronRightIcon />
          </IconButton>
        </DialogContent>

        {/* EXIF & Metadata inspector sidebar */}
        {infoOpen && (
          <Box
            sx={{
              width: 312,
              flexShrink: 0,
              bgcolor: m3Tokens.darkSurfaceContainer,
              borderLeft: `1px solid ${m3Tokens.darkOutlineVariant}`,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}>
            <ExifPanel
              item={item}
              exif={currentExif}
              loading={exifLoadingKeys.has(item.mediaKey)}
              variant="viewer"
              isLargestSize={isLargestSize}
              isHighestRes={isHighestRes}
              groupTimestamps={groupTimestamps}
            />
          </Box>
        )}
      </Box>

      {/* Footer bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
          px: 2,
          py: 1.25,
          borderTop: `1px solid ${m3Tokens.darkOutlineVariant}`,
          bgcolor: m3Tokens.darkSurfaceContainer,
        }}>
        {/* Metadata */}
        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", flex: 1 }}>
          {item.resWidth && item.resHeight && (
            <Typography
              variant="caption"
              sx={{
                color: "rgba(255,255,255,0.7)",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontVariantNumeric: "tabular-nums",
              }}>
              {item.resWidth}×{item.resHeight}
            </Typography>
          )}
          {!!item.duration && currentSize > 0 && (
            <Typography
              data-testid="viewer-file-size"
              variant="caption"
              sx={{
                color: isLargestSize ? "#6EE7B7" : "rgba(255,255,255,0.7)",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontVariantNumeric: "tabular-nums",
              }}>
              {formatFileSize(currentSize)}
            </Typography>
          )}
          {takenDate && (
            <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)" }}>
              <span style={{ opacity: 0.6 }}>Taken </span>
              {takenDate}
            </Typography>
          )}
          {uploadedDate && (
            <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.65)" }}>
              <span style={{ opacity: 0.6 }}>Uploaded </span>
              {uploadedDate}
            </Typography>
          )}
        </Box>

        {/* Keep/Delete chip */}
        {isKept ? (
          <Chip
            label="Keep"
            size="small"
            sx={{
              height: 24,
              fontSize: 11.5,
              fontWeight: 600,
              color: m3Tokens.successContainer,
              bgcolor: "rgba(109, 213, 140, 0.2)",
            }}
          />
        ) : isGroupSelected ? (
          <Chip
            label="Delete"
            size="small"
            sx={{
              height: 24,
              fontSize: 11.5,
              fontWeight: 600,
              color: m3Tokens.errorContainer,
              bgcolor: "rgba(242, 184, 181, 0.2)",
            }}
          />
        ) : null}

        {/* View in Google Photos link */}
        {item.productUrl && (
          <Link
            href={item.productUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="caption"
            sx={{
              color: "rgba(255,255,255,0.75)",
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              textDecoration: "none",
              "&:hover": { color: "white" },
            }}>
            View in Google Photos
            <OpenInNewIcon sx={{ fontSize: 12 }} />
          </Link>
        )}

        {/* Shortcuts Help Button */}
        <IconButton
          onClick={() => setShortcutsOpen(true)}
          size="small"
          aria-label="Keyboard shortcuts"
          sx={{ color: "rgba(255,255,255,0.7)", "&:hover": { color: "white" } }}>
          <HelpOutlineIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Box>

      {/* Shortcuts Modal */}
      <Dialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        maxWidth="xs"
        fullWidth
        aria-label="Keyboard shortcuts"
        PaperProps={{
          sx: {
            bgcolor: "#1A1E24",
            color: "white",
            borderRadius: 3,
          },
        }}>
        <Box
          sx={{
            p: 2,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}>
          <Typography variant="h6" sx={{ fontSize: "1.05rem", fontWeight: 600 }}>
            Keyboard Shortcuts
          </Typography>
          <IconButton onClick={() => setShortcutsOpen(false)} size="small" sx={{ color: "white" }}>
            <CloseIcon />
          </IconButton>
        </Box>
        <DialogContent sx={{ p: 0 }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, p: 2 }}>
            {[
              ["Previous / Next photo", "← / →"],
              ["Keep photo", "↑"],
              ["Trash photo", "↓"],
              ["Toggle EXIF info", "I"],
              ["Previous / Next group", "Shift + ← / →"],
              ["Confirm group's choices & Next", "Shift + ↑"],
              ["Unconfirm group", "Shift + ↓"],
            ].map(([label, keys]) => (
              <Box key={label} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.72)" }}>
                  {label}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    fontSize: 12,
                    px: 1,
                    py: 0.25,
                    borderRadius: 1,
                    bgcolor: "rgba(255,255,255,0.08)",
                    color: "white",
                  }}>
                  {keys}
                </Typography>
              </Box>
            ))}
          </Box>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
