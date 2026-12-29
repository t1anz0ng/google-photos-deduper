import Box from "@mui/material/Box"
import Chip from "@mui/material/Chip"
import Divider from "@mui/material/Divider"
import Skeleton from "@mui/material/Skeleton"
import Typography from "@mui/material/Typography"
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined"
import CollectionsOutlinedIcon from "@mui/icons-material/CollectionsOutlined"
import DevicesOutlinedIcon from "@mui/icons-material/DevicesOutlined"
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined"
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined"
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined"
import StorageOutlinedIcon from "@mui/icons-material/StorageOutlined"
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline"
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline"
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined"
import {
  evaluateTimestampHealth,
  formatCameraName,
  formatDateTime,
  formatExposureSummary,
  formatFileSize,
  formatMegapixels,
  formatSource,
} from "../lib/exif"
import type { GpdItemExif, GpdMediaItem } from "../lib/types"

interface ExifPanelProps {
  item: GpdMediaItem
  exif: GpdItemExif | null | undefined
  loading: boolean
  variant: "card" | "viewer"
  /** Optional: highlight when this item has the largest file size in its group. */
  isLargestSize?: boolean
  /** Optional: highlight when this item has the highest resolution in its group. */
  isHighestRes?: boolean
  /** Optional: taken timestamps of all items in the same duplicate group. */
  groupTimestamps?: number[]
}

function MetaRow({
  icon,
  label,
  value,
  dark,
  mono,
  highlight,
  muted,
}: {
  icon: React.ReactNode
  label?: string
  value: string
  dark?: boolean
  mono?: boolean
  highlight?: boolean
  muted?: boolean
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 0.75,
        minWidth: 0,
      }}>
      <Box
        sx={{
          color: dark ? "rgba(255,255,255,0.45)" : "text.disabled",
          display: "flex",
          alignItems: "center",
          mt: "1px",
          flexShrink: 0,
          "& svg": { fontSize: dark ? 15 : 13 },
        }}>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        {label && (
          <Typography
            variant="caption"
            sx={{
              display: "block",
              fontSize: 10,
              lineHeight: 1.2,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              color: dark ? "rgba(255,255,255,0.45)" : "text.disabled",
            }}>
            {label}
          </Typography>
        )}
        <Typography
          variant="caption"
          title={value}
          sx={{
            display: "block",
            fontSize: dark ? (muted ? 11.5 : 12.5) : muted ? 10.5 : 11,
            lineHeight: 1.35,
            fontFamily: mono ? "ui-monospace, SFMono-Regular, Menlo, monospace" : undefined,
            fontVariantNumeric: mono ? "tabular-nums" : undefined,
            fontWeight: highlight ? 600 : 400,
            color: highlight
              ? dark
                ? "#6EE7B7"
                : "success.main"
              : muted
                ? dark
                  ? "rgba(255,255,255,0.58)"
                  : "text.disabled"
                : dark
                  ? "rgba(255,255,255,0.92)"
                  : "text.secondary",
            wordBreak: "break-word",
          }}>
          {value}
        </Typography>
      </Box>
    </Box>
  )
}

export function ExifPanel({
  item,
  exif,
  loading,
  variant,
  isLargestSize,
  isHighestRes,
  groupTimestamps,
}: ExifPanelProps) {
  const dark = variant === "viewer"

  const fileSize = formatFileSize(exif?.size ?? item.size)
  const spaceTaken = formatFileSize(exif?.spaceTaken)
  const isOriginal =
    exif?.isOriginalQuality !== undefined
      ? exif.isOriginalQuality
      : item.isOriginalQuality
  const width = exif?.resWidth ?? item.resWidth
  const height = exif?.resHeight ?? item.resHeight
  const megapixels = formatMegapixels(width, height)
  const cameraName = formatCameraName(exif?.camera)
  const exposure = formatExposureSummary(exif?.camera)
  const timeHealth = evaluateTimestampHealth(item, exif, groupTimestamps)
  const takenBase = formatDateTime(exif?.timestamp ?? item.timestamp)
  const takenDateTime = takenBase
    ? timeHealth.timezone
      ? `${takenBase} (${timeHealth.timezone})`
      : takenBase
    : null
  const uploadedDateTime = formatDateTime(item.creationTimestamp)
  const source = formatSource(exif?.source)
  const location = exif?.geoLocationName
  const albums = exif?.albums
  const description = exif?.descriptionFull

  const healthColor =
    timeHealth.status === "good"
      ? "success"
      : timeHealth.status === "warn"
        ? "warning"
        : "error"

  const healthIcon =
    timeHealth.status === "good" ? (
      <CheckCircleOutlineIcon sx={{ fontSize: 12 }} />
    ) : timeHealth.status === "warn" ? (
      <WarningAmberOutlinedIcon sx={{ fontSize: 12 }} />
    ) : (
      <ErrorOutlineIcon sx={{ fontSize: 12 }} />
    )

  const qualityLabel =
    isOriginal === true
      ? "Original"
      : isOriginal === false
        ? "Storage saver"
        : null

  if (variant === "card") {
    return (
      <Box
        data-testid={`exif-panel-${item.mediaKey}`}
        sx={{
          mt: 0.75,
          pt: 0.75,
          borderTop: "1px dashed",
          borderColor: "divider",
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
        }}>
        {loading && !exif ? (
          <>
            <Skeleton variant="text" width="75%" height={14} />
            <Skeleton variant="text" width="60%" height={14} />
            <Skeleton variant="text" width="85%" height={14} />
          </>
        ) : (
          <>
            {(fileSize || qualityLabel || megapixels) && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 0.5,
                  mb: 0.25,
                }}>
                {fileSize && (
                  <Chip
                    label={fileSize}
                    size="small"
                    variant={isLargestSize ? "filled" : "outlined"}
                    color={isLargestSize ? "success" : "default"}
                    sx={{
                      height: 20,
                      fontSize: 11,
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                      fontWeight: isLargestSize ? 700 : 500,
                      bgcolor: isLargestSize ? "rgba(5, 150, 105, 0.14)" : undefined,
                      color: isLargestSize ? "#047857" : "text.secondary",
                      borderColor: isLargestSize ? "rgba(5, 150, 105, 0.45)" : "divider",
                      "& .MuiChip-label": { px: 0.85 },
                    }}
                  />
                )}
                {qualityLabel && (
                  <Chip
                    label={qualityLabel}
                    size="small"
                    color={isOriginal ? "primary" : "default"}
                    variant={isOriginal ? "filled" : "outlined"}
                    sx={{
                      height: 20,
                      fontSize: 10.5,
                      fontWeight: isOriginal ? 600 : 400,
                      opacity: isOriginal ? 1 : 0.8,
                      "& .MuiChip-label": { px: 0.8 },
                    }}
                  />
                )}
                {megapixels && (
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: 10.5,
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                      fontWeight: isHighestRes ? 700 : 400,
                      color: isHighestRes ? "success.main" : "text.disabled",
                    }}>
                    {megapixels}
                  </Typography>
                )}
              </Box>
            )}

            {takenDateTime && (
              <MetaRow
                icon={<ScheduleOutlinedIcon />}
                value={takenDateTime}
                mono
              />
            )}

            <Box
              data-testid={`time-health-${item.mediaKey}`}
              sx={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 0.5,
              }}>
              <Chip
                icon={healthIcon}
                label={timeHealth.label}
                size="small"
                color={healthColor}
                variant="outlined"
                sx={{
                  height: 18,
                  fontSize: 10,
                  fontWeight: 600,
                  "& .MuiChip-label": { px: 0.6 },
                  "& .MuiChip-icon": { ml: 0.5, mr: -0.25 },
                }}
              />
              {timeHealth.reasons.length > 0 && (
                <Typography
                  variant="caption"
                  color="text.disabled"
                  sx={{ fontSize: 10, lineHeight: 1.2 }}>
                  {timeHealth.reasons.join(" · ")}
                </Typography>
              )}
            </Box>

            {cameraName && (
              <MetaRow
                icon={<CameraAltOutlinedIcon />}
                value={cameraName}
                muted
              />
            )}

            {exposure && (
              <MetaRow
                icon={<Box component="span" sx={{ width: 13 }} />}
                value={exposure}
                mono
                muted
              />
            )}

            {source && (
              <MetaRow
                icon={<DevicesOutlinedIcon />}
                value={source}
                muted
              />
            )}

            {location && (
              <MetaRow
                icon={<LocationOnOutlinedIcon />}
                value={location}
                muted
              />
            )}

            {albums && albums.length > 0 && (
              <MetaRow
                icon={<CollectionsOutlinedIcon />}
                value={albums.join(", ")}
                muted
              />
            )}

            {!loading &&
              !fileSize &&
              !cameraName &&
              !exposure &&
              !source &&
              !location &&
              !albums?.length && (
                <Typography
                  variant="caption"
                  color="text.disabled"
                  sx={{ fontSize: 10.5, fontStyle: "italic" }}>
                  No extra EXIF data
                </Typography>
              )}
          </>
        )}
      </Box>
    )
  }

  // Full viewer sidebar inspector
  return (
    <Box
      data-testid="viewer-exif-panel"
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 2,
        p: 2,
        height: "100%",
        overflowY: "auto",
      }}>
      <Box>
        <Typography
          variant="overline"
          sx={{ color: "rgba(255,255,255,0.45)", letterSpacing: "0.08em", fontSize: 10 }}>
          EXIF &amp; Metadata
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
          {qualityLabel && (
            <Chip
              label={qualityLabel}
              size="small"
              sx={{
                height: 20,
                fontSize: 11,
                bgcolor: isOriginal ? "rgba(59,130,246,0.22)" : "rgba(255,255,255,0.08)",
                color: isOriginal ? "#93C5FD" : "rgba(255,255,255,0.75)",
              }}
            />
          )}
          {fileSize && (
            <Chip
              label={fileSize}
              size="small"
              sx={{
                height: 20,
                fontSize: 11,
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                bgcolor: isLargestSize ? "rgba(16,185,129,0.2)" : "rgba(255,255,255,0.08)",
                color: isLargestSize ? "#6EE7B7" : "rgba(255,255,255,0.8)",
              }}
            />
          )}
          {megapixels && (
            <Chip
              label={megapixels}
              size="small"
              sx={{
                height: 20,
                fontSize: 11,
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                bgcolor: "rgba(255,255,255,0.08)",
                color: "rgba(255,255,255,0.8)",
              }}
            />
          )}
        </Box>
      </Box>

      {loading && !exif ? (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Skeleton variant="text" width="80%" sx={{ bgcolor: "rgba(255,255,255,0.1)" }} />
          <Skeleton variant="text" width="60%" sx={{ bgcolor: "rgba(255,255,255,0.1)" }} />
          <Skeleton variant="text" width="90%" sx={{ bgcolor: "rgba(255,255,255,0.1)" }} />
          <Skeleton variant="text" width="70%" sx={{ bgcolor: "rgba(255,255,255,0.1)" }} />
        </Box>
      ) : (
        <>
          <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />

          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            <MetaRow
              dark
              icon={<InsertDriveFileOutlinedIcon />}
              label="File name"
              value={exif?.fileName || item.fileName || item.mediaKey}
            />
            {width && height && (
              <MetaRow
                dark
                mono
                highlight={isHighestRes}
                icon={<StorageOutlinedIcon />}
                label="Dimensions"
                value={`${width} × ${height}${megapixels ? ` (${megapixels})` : ""}`}
              />
            )}
            {fileSize && (
              <MetaRow
                dark
                mono
                highlight={isLargestSize}
                icon={<StorageOutlinedIcon />}
                label="File size"
                value={spaceTaken && spaceTaken !== fileSize ? `${fileSize} (quota: ${spaceTaken})` : fileSize}
              />
            )}
          </Box>

          <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />

          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            {takenDateTime && (
              <MetaRow
                dark
                mono
                icon={<ScheduleOutlinedIcon />}
                label="Taken"
                value={takenDateTime}
              />
            )}
            <Box
              data-testid="viewer-time-health"
              sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 0.75, pl: 2.75 }}>
              <Chip
                icon={healthIcon}
                label={timeHealth.label}
                size="small"
                sx={{
                  height: 20,
                  fontSize: 10.5,
                  fontWeight: 600,
                  bgcolor:
                    timeHealth.status === "good"
                      ? "rgba(16,185,129,0.18)"
                      : timeHealth.status === "warn"
                        ? "rgba(245,158,11,0.18)"
                        : "rgba(239,68,68,0.18)",
                  color:
                    timeHealth.status === "good"
                      ? "#6EE7B7"
                      : timeHealth.status === "warn"
                        ? "#FCD34D"
                        : "#FCA5A5",
                  "& .MuiChip-icon": { color: "inherit", ml: 0.6, mr: -0.25 },
                }}
              />
              {timeHealth.reasons.length > 0 && (
                <Typography
                  variant="caption"
                  sx={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }}>
                  {timeHealth.reasons.join(" · ")}
                </Typography>
              )}
            </Box>
            {uploadedDateTime && (
              <MetaRow
                dark
                mono
                icon={<ScheduleOutlinedIcon />}
                label="Uploaded"
                value={uploadedDateTime}
              />
            )}
            {cameraName && (
              <MetaRow
                dark
                muted
                icon={<CameraAltOutlinedIcon />}
                label="Camera"
                value={cameraName}
              />
            )}
            {exposure && (
              <MetaRow
                dark
                mono
                muted
                icon={<CameraAltOutlinedIcon />}
                label="Exposure"
                value={exposure}
              />
            )}
            {source && (
              <MetaRow
                dark
                muted
                icon={<DevicesOutlinedIcon />}
                label="Uploaded from"
                value={source}
              />
            )}
          </Box>

          {(location || albums?.length || description || exif?.other) && (
            <>
              <Divider sx={{ borderColor: "rgba(255,255,255,0.08)" }} />
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
                {location && (
                  <MetaRow
                    dark
                    icon={<LocationOnOutlinedIcon />}
                    label="Location"
                    value={location}
                  />
                )}
                {exif?.geoCoordinates && (
                  <MetaRow
                    dark
                    mono
                    icon={<LocationOnOutlinedIcon />}
                    label="Coordinates"
                    value={`${exif.geoCoordinates[0].toFixed(5)}, ${exif.geoCoordinates[1].toFixed(5)}`}
                  />
                )}
                {albums && albums.length > 0 && (
                  <MetaRow
                    dark
                    icon={<CollectionsOutlinedIcon />}
                    label="Albums"
                    value={albums.join(", ")}
                  />
                )}
                {description && (
                  <MetaRow
                    dark
                    icon={<InsertDriveFileOutlinedIcon />}
                    label="Description"
                    value={description}
                  />
                )}
                {exif?.other && (
                  <MetaRow
                    dark
                    icon={<InsertDriveFileOutlinedIcon />}
                    label="Other"
                    value={exif.other}
                  />
                )}
              </Box>
            </>
          )}
        </>
      )}
    </Box>
  )
}
