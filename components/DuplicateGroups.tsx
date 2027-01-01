import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Alert from "@mui/material/Alert"
import Box from "@mui/material/Box"
import Card from "@mui/material/Card"
import CardActionArea from "@mui/material/CardActionArea"
import CardContent from "@mui/material/CardContent"
import CardMedia from "@mui/material/CardMedia"
import Checkbox from "@mui/material/Checkbox"
import Chip from "@mui/material/Chip"
import IconButton from "@mui/material/IconButton"
import Paper from "@mui/material/Paper"
import Skeleton from "@mui/material/Skeleton"
import Tooltip from "@mui/material/Tooltip"
import Typography from "@mui/material/Typography"
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep"
import OpenInFullIcon from "@mui/icons-material/OpenInFull"
import StarIcon from "@mui/icons-material/Star"
import { ExifPanel } from "./ExifPanel"
import { PhotoViewerModal } from "./PhotoViewerModal"
import { useBlobUrl } from "./useBlobUrl"
import { isWholeGroupTrashed } from "../lib/kept-overrides"
import { formatFileSize } from "../lib/exif"
import { buildThumbUrl } from "../lib/photo-url"
import { m3Tokens } from "../lib/theme"
import type { DuplicateGroup, GpdItemExif, GpdMediaItem } from "../lib/types"

const PAGE_SIZE = 30

/**
 * Label a group as "videos", "photos", or "items" depending on the kinds of
 * media inside. Groups with both kinds (rare, only possible if a video's
 * poster happens to match a still) fall back to the neutral "items".
 */
function groupItemKind(
  group: DuplicateGroup,
  mediaItems: Record<string, GpdMediaItem>,
): string {
  let videos = 0
  let total = 0
  for (const key of group.mediaKeys) {
    const item = mediaItems[key]
    if (!item) continue
    total++
    if (item.duration) videos++
  }
  if (total === 0) return "items"
  if (videos === total) return total === 1 ? "video" : "videos"
  if (videos === 0) return total === 1 ? "photo" : "photos"
  return "items"
}

// ── Hoisted static sx objects (Material Design 3 tonal surfaces) ───────
const sxPaperBase = {
  mb: 2.5,
  overflow: "hidden",
  borderRadius: 5,
  borderColor: m3Tokens.outlineVariant,
  bgcolor: m3Tokens.surfaceContainerLowest,
  transition: "opacity 150ms cubic-bezier(0.2, 0, 0, 1)",
}
const sxGroupHeader = {
  display: "flex",
  alignItems: "center",
  gap: 1,
  px: 2,
  py: 1.25,
  backgroundColor: m3Tokens.surfaceContainerLow,
  borderBottom: "1px solid",
  borderColor: m3Tokens.outlineVariant,
  cursor: "pointer",
  userSelect: "none",
}
const sxCheckbox = { p: 0.5 }
const sxChipSimilarity = {
  fontSize: 11.5,
  height: 24,
  fontVariantNumeric: "tabular-nums",
  bgcolor: m3Tokens.surfaceContainerLowest,
  borderColor: m3Tokens.outlineVariant,
  color: m3Tokens.onSurfaceVariant,
}
const sxThumbnailsWrapper = { display: "flex", flexWrap: "wrap", gap: 2, p: 2 }
const sxCardBase = {
  width: "100%",
  borderRadius: 3.5,
  transition: "border-color 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1)",
  "&:hover": {
    borderColor: m3Tokens.outline,
  },
}
const sxCardContent = {
  p: 1.5,
  "&:last-child": { pb: 1.5 },
  display: "flex",
  flexDirection: "column",
  gap: 0.5,
}
const sxViewerBtn = {
  position: "absolute",
  top: 8,
  right: 8,
  bgcolor: "rgba(19, 19, 20, 0.72)",
  color: "white",
  transition: "opacity 150ms cubic-bezier(0.2, 0, 0, 1), background-color 150ms cubic-bezier(0.2, 0, 0, 1)",
  minWidth: 32,
  minHeight: 32,
  "&:hover": { bgcolor: "rgba(19, 19, 20, 0.9)" },
}
const sxOpenInFullIcon = { fontSize: 15 }
const sxFavoriteBadge = {
  position: "absolute",
  top: 8,
  left: 8,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 26,
  height: 26,
  borderRadius: "50%",
  bgcolor: "rgba(19, 19, 20, 0.72)",
  color: "#FDD663",
  pointerEvents: "none",
}
const sxFavoriteIcon = { fontSize: 15 }
const sxStatusChip = {
  width: "fit-content",
  height: 22,
  fontSize: 11.5,
  fontWeight: 600,
  mt: 0.5,
}
// ──────────────────────────────────────────────────────────────────────

function ThumbnailImage({ src, alt, height }: { src: string; alt: string; height: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: "300px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { blobUrl } = useBlobUrl(visible ? src : undefined)

  return (
    <div ref={ref}>
      {blobUrl ? (
        <CardMedia
          component="img"
          image={blobUrl}
          alt={alt}
          sx={{ height, objectFit: "cover", bgcolor: "#F3F4F6" }}
        />
      ) : (
        <Skeleton variant="rectangular" height={height} animation="wave" />
      )}
    </div>
  )
}

interface DuplicateGroupRowProps {
  group: DuplicateGroup
  mediaItems: Record<string, GpdMediaItem>
  isSelected: boolean
  keptSet: Set<string>
  showExif: boolean
  exifByKey: Record<string, GpdItemExif | null>
  exifLoadingKeys: Set<string>
  onRequestExif?: (mediaKeys: string[]) => void
  onToggleGroup: (groupId: string) => void
  onToggleKept: (group: DuplicateGroup, mediaKey: string) => void
  onTrashWholeGroup: (group: DuplicateGroup) => void
  onOpenViewer: (group: DuplicateGroup, index: number) => void
  onMouseEnterPhoto: (group: DuplicateGroup, index: number) => void
  onMouseLeavePhoto: () => void
}

const DuplicateGroupRow = memo(function DuplicateGroupRow({
  group,
  mediaItems,
  isSelected,
  keptSet,
  showExif,
  exifByKey,
  exifLoadingKeys,
  onRequestExif,
  onToggleGroup,
  onToggleKept,
  onTrashWholeGroup,
  onOpenViewer,
  onMouseEnterPhoto,
  onMouseLeavePhoto,
}: DuplicateGroupRowProps) {
  const allTrashed = isWholeGroupTrashed(keptSet)

  // Lazily fetch EXIF for this group's items whenever the switch is turned on.
  // Videos are always fetched because their file size is shown either way (the
  // library listing used by the scan doesn't include sizes).
  useEffect(() => {
    if (!onRequestExif) return
    const keys = showExif
      ? group.mediaKeys
      : group.mediaKeys.filter((key) => mediaItems[key]?.duration)
    if (keys.length > 0) onRequestExif(keys)
  }, [showExif, onRequestExif, group.mediaKeys, mediaItems])

  // Determine the largest known file size and highest resolution in the group
  const { maxFileSize, maxPixels } = useMemo(() => {
    let maxSz = 0
    let countSz = 0
    let maxPx = 0
    let countPx = 0
    for (const key of group.mediaKeys) {
      const sz = exifByKey[key]?.size ?? mediaItems[key]?.size ?? 0
      if (sz > 0) {
        countSz++
        if (sz > maxSz) maxSz = sz
      }
      const w = exifByKey[key]?.resWidth ?? mediaItems[key]?.resWidth ?? 0
      const h = exifByKey[key]?.resHeight ?? mediaItems[key]?.resHeight ?? 0
      const px = w * h
      if (px > 0) {
        countPx++
        if (px > maxPx) maxPx = px
      }
    }
    return {
      maxFileSize: countSz > 1 ? maxSz : 0,
      maxPixels: showExif && countPx > 1 ? maxPx : 0,
    }
  }, [showExif, group.mediaKeys, exifByKey, mediaItems])

  const groupTimestamps = useMemo(() => {
    if (!showExif) return undefined
    return group.mediaKeys
      .map((k) => exifByKey[k]?.timestamp ?? mediaItems[k]?.timestamp)
      .filter((t): t is number => typeof t === "number" && t > 0)
  }, [showExif, group.mediaKeys, exifByKey, mediaItems])

  const cardWidth = showExif ? 268 : 192
  const thumbHeight = showExif ? 150 : 140

  return (
    <Paper
      variant="outlined"
      sx={[sxPaperBase, { opacity: isSelected ? 1 : 0.55 }]}>
      {/* Group header */}
      <Box onClick={() => onToggleGroup(group.id)} sx={sxGroupHeader}>
        <Checkbox
          size="small"
          checked={isSelected}
          onChange={() => onToggleGroup(group.id)}
          onClick={(e) => e.stopPropagation()}
          sx={sxCheckbox}
        />
        <Typography variant="subtitle2" sx={{ flex: 1, fontWeight: 600 }}>
          {group.mediaKeys.length} {groupItemKind(group, mediaItems)}
        </Typography>
        <Chip
          label={`${Math.round(group.similarity * 100)}% similar`}
          size="small"
          variant="outlined"
          sx={sxChipSimilarity}
        />
        <Tooltip
          title={
            allTrashed
              ? "Keep the best photo again"
              : "Trash every photo in this group"
          }>
          {/* stopPropagation: the header itself toggles group selection */}
          <IconButton
            size="small"
            data-testid={`trash-whole-group-${group.id}`}
            aria-label={
              allTrashed
                ? "Keep the best photo in this group"
                : "Trash every photo in this group"
            }
            aria-pressed={allTrashed}
            color={allTrashed ? "error" : "default"}
            onClick={(e) => {
              e.stopPropagation()
              onTrashWholeGroup(group)
            }}>
            <DeleteSweepIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Thumbnails */}
      <Box sx={sxThumbnailsWrapper}>
        {group.mediaKeys.map((key, itemIndex) => {
          const item = mediaItems[key]
          if (!item) return null
          const isKept = keptSet.has(key)
          const exif = exifByKey[key]
          const isExifLoading = exifLoadingKeys.has(key)
          const itemSize = exif?.size ?? item.size ?? 0
          const isLargestSize = maxFileSize > 0 && itemSize === maxFileSize
          const itemW = exif?.resWidth ?? item.resWidth ?? 0
          const itemH = exif?.resHeight ?? item.resHeight ?? 0
          const isHighestRes = maxPixels > 0 && itemW * itemH === maxPixels

          return (
            <Box
              key={key}
              sx={{
                position: "relative",
                width: cardWidth,
                flexShrink: 0,
                transition: "width 0.15s ease",
                "& .viewer-btn": { opacity: 0 },
                "&:hover .viewer-btn": { opacity: 1 },
              }}
              onMouseEnter={() => onMouseEnterPhoto(group, itemIndex)}
              onMouseLeave={() => onMouseLeavePhoto()}>
              <Card
                variant="outlined"
                sx={[
                  sxCardBase,
                  {
                    borderColor: isKept
                      ? m3Tokens.success
                      : isSelected
                        ? "#E4B4B0"
                        : m3Tokens.outlineVariant,
                    borderWidth: isKept ? 2 : 1,
                    bgcolor: isKept ? "#F3FBF5" : m3Tokens.surfaceContainerLowest,
                  },
                ]}>
                <CardActionArea onClick={() => onToggleKept(group, key)}>
                  <ThumbnailImage
                    src={buildThumbUrl(item.thumb, { height: 240 })}
                    alt={item.fileName || item.mediaKey}
                    height={thumbHeight}
                  />
                  <CardContent sx={sxCardContent}>
                    {item.fileName && (
                      <Typography
                        variant="caption"
                        display="block"
                        noWrap
                        title={item.fileName}
                        sx={{ fontWeight: 500, color: "text.primary" }}>
                        {item.fileName}
                      </Typography>
                    )}
                    {item.resWidth && item.resHeight && (
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                          fontVariantNumeric: "tabular-nums",
                          fontWeight: isHighestRes ? 700 : 400,
                          color: isHighestRes ? "success.main" : "text.secondary",
                        }}>
                        {item.resWidth}×{item.resHeight}
                      </Typography>
                    )}
                    {!showExif && item.duration && itemSize > 0 ? (
                      <Typography
                        data-testid={`file-size-${key}`}
                        variant="caption"
                        display="block"
                        sx={{
                          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                          fontVariantNumeric: "tabular-nums",
                          fontWeight: isLargestSize ? 700 : 400,
                          color: isLargestSize ? "success.main" : "text.secondary",
                        }}>
                        {formatFileSize(itemSize)}
                      </Typography>
                    ) : null}
                    {!showExif && item.timestamp ? (
                      <Typography variant="caption" color="text.secondary" display="block">
                        <span style={{ opacity: 0.6 }}>Taken </span>
                        {new Date(item.timestamp).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </Typography>
                    ) : null}
                    {!showExif && item.creationTimestamp ? (
                      <Typography variant="caption" color="text.secondary" display="block">
                        <span style={{ opacity: 0.6 }}>Uploaded </span>
                        {new Date(item.creationTimestamp).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </Typography>
                    ) : null}

                    {showExif && (
                      <ExifPanel
                        item={item}
                        exif={exif}
                        loading={isExifLoading}
                        variant="card"
                        isLargestSize={isLargestSize}
                        isHighestRes={isHighestRes}
                        groupTimestamps={groupTimestamps}
                      />
                    )}

                    {isKept ? (
                      <Chip
                        label="Keep"
                        size="small"
                        sx={{
                          ...sxStatusChip,
                          bgcolor: m3Tokens.successContainer,
                          color: m3Tokens.onSuccessContainer,
                        }}
                      />
                    ) : isSelected ? (
                      <Chip
                        label="Delete"
                        size="small"
                        sx={{
                          ...sxStatusChip,
                          bgcolor: m3Tokens.errorContainer,
                          color: m3Tokens.onErrorContainer,
                        }}
                      />
                    ) : null}
                  </CardContent>
                </CardActionArea>
              </Card>

              {/*
                Favorite marker. Purely informational — it reports Google
                Photos state we cannot change from here, so it is not a
                control and does not swallow the card's keep/trash click.
              */}
              {item.isFavorite === true && (
                <Box
                  sx={sxFavoriteBadge}
                  data-testid={`favorite-badge-${key}`}
                  title="Favorite in Google Photos — kept by default"
                  aria-label="Favorite in Google Photos">
                  <StarIcon sx={sxFavoriteIcon} />
                </Box>
              )}

              {/* Zoom overlay — secondary action, does not trigger Keep toggle */}
              <IconButton
                className="viewer-btn"
                size="small"
                aria-label="View full size"
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenViewer(group, itemIndex)
                }}
                sx={sxViewerBtn}>
                <OpenInFullIcon sx={sxOpenInFullIcon} />
              </IconButton>
            </Box>
          )
        })}
      </Box>
    </Paper>
  )
})

interface DuplicateGroupsProps {
  groups: DuplicateGroup[]
  mediaItems: Record<string, GpdMediaItem>
  selectedGroupIds: Set<string>
  onToggleGroup: (groupId: string) => void
  keptByGroupId: Map<string, Set<string>>
  onToggleKept: (group: DuplicateGroup, mediaKey: string) => void
  onTrashWholeGroup: (group: DuplicateGroup) => void
  showExif?: boolean
  onToggleExif?: (show: boolean) => void
  exifByKey?: Record<string, GpdItemExif | null>
  exifLoadingKeys?: Set<string>
  onRequestExif?: (mediaKeys: string[]) => void
  /**
   * Timestamp buckets split during the scan to keep pairwise comparison
   * bounded. Above zero, results are incomplete and we say so.
   */
  bucketsSplit?: number
}

const EMPTY_EXIF_MAP: Record<string, GpdItemExif | null> = {}
const EMPTY_LOADING_SET: Set<string> = new Set()

export function DuplicateGroups({
  groups,
  mediaItems,
  selectedGroupIds,
  onToggleGroup,
  keptByGroupId,
  onToggleKept,
  onTrashWholeGroup,
  showExif = false,
  onToggleExif,
  exifByKey = EMPTY_EXIF_MAP,
  exifLoadingKeys = EMPTY_LOADING_SET,
  onRequestExif,
  bucketsSplit = 0,
}: DuplicateGroupsProps) {
  // Measure time from first non-empty groups render to commit
  const renderLoggedRef = useRef(false)
  const renderStartRef = useRef<number | null>(null)
  if (groups.length > 0 && !renderLoggedRef.current && renderStartRef.current === null) {
    renderStartRef.current = performance.now()
  }
  useEffect(() => {
    if (renderLoggedRef.current || renderStartRef.current === null || groups.length === 0) return
    renderLoggedRef.current = true
    const elapsed = performance.now() - renderStartRef.current
    const totalThumbnails = groups.reduce((s, g) => s + g.mediaKeys.length, 0)
    console.log(
      `[GPD perf] Results render: ${elapsed.toFixed(0)}ms for ${groups.length} groups, ${totalThumbnails} thumbnails`
    )
  })

  const [viewerState, setViewerState] = useState<{
    group: DuplicateGroup
    index: number
  } | null>(null)
  const hoveredPhotoRef = useRef<{
    group: DuplicateGroup
    index: number
  } | null>(null)

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Reset pagination when groups change (new scan)
  useEffect(() => { setVisibleCount(PAGE_SIZE) }, [groups])

  // Infinite scroll: observe sentinel once per groups identity.
  // Functional setState needs no visibleCount in the closure.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisibleCount((c) => c + PAGE_SIZE)
      },
      { rootMargin: "400px" }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [groups])

  const onOpenViewer = useCallback((group: DuplicateGroup, index: number) => {
    setViewerState({ group, index })
  }, [])

  const onMouseEnterPhoto = useCallback((group: DuplicateGroup, index: number) => {
    hoveredPhotoRef.current = { group, index }
  }, [])

  const onMouseLeavePhoto = useCallback(() => {
    hoveredPhotoRef.current = null
  }, [])

  // Spacebar key opens preview for the photo under the cursor
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === " " && hoveredPhotoRef.current && !viewerState) {
        e.preventDefault()
        onOpenViewer(hoveredPhotoRef.current.group, hoveredPhotoRef.current.index)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [viewerState, onOpenViewer])

  const currentGroupIndex = useMemo(() => {
    return viewerState
      ? groups.findIndex((g) => g.id === viewerState.group.id)
      : -1
  }, [viewerState, groups])

  const handleNextGroup = useCallback(() => {
    if (currentGroupIndex !== -1 && currentGroupIndex < groups.length - 1) {
      setViewerState({ group: groups[currentGroupIndex + 1], index: 0 })
    }
  }, [currentGroupIndex, groups])

  const handlePrevGroup = useCallback(() => {
    if (currentGroupIndex > 0) {
      setViewerState({ group: groups[currentGroupIndex - 1], index: 0 })
    }
  }, [currentGroupIndex, groups])

  const viewerItems = useMemo(() => {
    if (!viewerState) return []
    return viewerState.group.mediaKeys
      .map((k) => mediaItems[k])
      .filter((item): item is GpdMediaItem => !!item)
  }, [viewerState, mediaItems])

  const nextGroupItems = useMemo(() => {
    if (!viewerState || currentGroupIndex === -1 || currentGroupIndex >= groups.length - 1) return []
    const nextGroup = groups[currentGroupIndex + 1]
    return nextGroup.mediaKeys
      .map((k) => mediaItems[k])
      .filter((item): item is GpdMediaItem => !!item)
  }, [viewerState, currentGroupIndex, groups, mediaItems])

  if (groups.length === 0) {
    const totalItems = Object.keys(mediaItems).length
    return (
      <Box sx={{ textAlign: "center", py: 8 }}>
        <Typography variant="h6" color="text.secondary" gutterBottom>
          No duplicates found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Scanned {totalItems.toLocaleString()} items. No duplicate groups
          detected at the current similarity threshold.
        </Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ pb: 8 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          py: 2.5,
        }}>
        <Typography variant="h6" fontWeight={700}>
          {groups.length} Duplicate Group{groups.length !== 1 ? "s" : ""} Found
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Click a photo to toggle Keep · Hover and press Space to inspect
        </Typography>
      </Box>

      {bucketsSplit > 0 && (
        <Alert severity="info" data-testid="split-buckets-notice" sx={{ mb: 2, borderRadius: 2 }}>
          {bucketsSplit} large time {bucketsSplit === 1 ? "group was" : "groups were"} split
          to keep the scan fast — duplicates spanning a split may be missed. Narrow the
          time window to compare fewer photos at once.
        </Alert>
      )}

      {groups.slice(0, visibleCount).map((group) => (
        <DuplicateGroupRow
          key={group.id}
          group={group}
          mediaItems={mediaItems}
          isSelected={selectedGroupIds.has(group.id)}
          keptSet={keptByGroupId.get(group.id)!}
          showExif={showExif}
          exifByKey={exifByKey}
          exifLoadingKeys={exifLoadingKeys}
          onRequestExif={onRequestExif}
          onToggleGroup={onToggleGroup}
          onToggleKept={onToggleKept}
          onTrashWholeGroup={onTrashWholeGroup}
          onOpenViewer={onOpenViewer}
          onMouseEnterPhoto={onMouseEnterPhoto}
          onMouseLeavePhoto={onMouseLeavePhoto}
        />
      ))}

      {/* Infinite scroll sentinel */}
      {visibleCount < groups.length && <div ref={sentinelRef} />}

      {/* Photo viewer modal — rendered once outside the map, state drives which photo */}
      {viewerState && (
        <PhotoViewerModal
          open={true}
          items={viewerItems}
          nextGroupItems={nextGroupItems}
          initialIndex={viewerState.index}
          keptSet={keptByGroupId.get(viewerState.group.id)!}
          isGroupSelected={selectedGroupIds.has(viewerState.group.id)}
          showExif={showExif}
          onToggleExif={onToggleExif}
          exifByKey={exifByKey}
          exifLoadingKeys={exifLoadingKeys}
          onRequestExif={onRequestExif}
          onClose={() => setViewerState(null)}
          onToggleKept={(mediaKey) => onToggleKept(viewerState.group, mediaKey)}
          onToggleGroup={() => onToggleGroup(viewerState.group.id)}
          onNextGroup={handleNextGroup}
          onPrevGroup={handlePrevGroup}
        />
      )}
    </Box>
  )
}
