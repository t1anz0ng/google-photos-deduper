import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Divider from "@mui/material/Divider"
import FormControlLabel from "@mui/material/FormControlLabel"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Switch from "@mui/material/Switch"
import ToggleButton from "@mui/material/ToggleButton"
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup"
import Typography from "@mui/material/Typography"
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined"
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined"
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank"
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded"
import PhotoOutlinedIcon from "@mui/icons-material/PhotoOutlined"
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded"
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined"
import { m3Tokens } from "../lib/theme"

export type MediaFilter = "all" | "photo" | "video"

interface ActionBarProps {
  totalItems: number
  groupCount: number
  duplicateCount: number
  mediaFilter?: MediaFilter
  photoGroupCount?: number
  videoGroupCount?: number
  onMediaFilterChange?: (filter: MediaFilter) => void
  showExif?: boolean
  onToggleExif?: (show: boolean) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  onTrash: () => void
  onRescan: () => void
}

export function ActionBar({
  totalItems,
  groupCount,
  duplicateCount,
  mediaFilter = "all",
  photoGroupCount,
  videoGroupCount,
  onMediaFilterChange,
  showExif = false,
  onToggleExif,
  onSelectAll,
  onDeselectAll,
  onTrash,
  onRescan,
}: ActionBarProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: "sticky",
        top: 64,
        zIndex: 9,
        px: 2.5,
        py: 1.25,
        mt: 2.5,
        borderRadius: 7,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: m3Tokens.surfaceContainerLow,
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1.5,
      }}>
      <Stack
        direction="row"
        alignItems="center"
        divider={<Divider orientation="vertical" flexItem sx={{ my: 0.75 }} />}
        spacing={1.5}
        sx={{ pl: 0.5 }}>
        <Typography
          variant="body2"
          sx={{ fontWeight: 500, color: m3Tokens.onSurfaceVariant, fontVariantNumeric: "tabular-nums" }}>
          {totalItems.toLocaleString()} items scanned
        </Typography>
        <Typography
          variant="body2"
          sx={{ fontWeight: 500, color: m3Tokens.onSurfaceVariant, fontVariantNumeric: "tabular-nums" }}>
          {groupCount} duplicate group{groupCount !== 1 ? "s" : ""}
        </Typography>
      </Stack>

      {groupCount > 0 && (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          {onMediaFilterChange && (
            <>
              <ToggleButtonGroup
                value={mediaFilter}
                exclusive
                size="small"
                aria-label="Filter by media type"
                onChange={(_, value: MediaFilter | null) => {
                  if (value !== null) onMediaFilterChange(value)
                }}
                sx={{
                  bgcolor: m3Tokens.surfaceContainerLowest,
                  borderRadius: 999,
                  "& .MuiToggleButton-root": {
                    py: 0.5,
                    px: 1.5,
                    fontSize: 13,
                    fontWeight: 500,
                    textTransform: "none",
                    borderColor: m3Tokens.outlineVariant,
                    color: m3Tokens.onSurfaceVariant,
                    gap: 0.5,
                    fontVariantNumeric: "tabular-nums",
                    "&:first-of-type": {
                      borderTopLeftRadius: 999,
                      borderBottomLeftRadius: 999,
                    },
                    "&:last-of-type": {
                      borderTopRightRadius: 999,
                      borderBottomRightRadius: 999,
                    },
                    "&.Mui-selected": {
                      bgcolor: m3Tokens.primaryContainer,
                      color: m3Tokens.onPrimaryContainer,
                      borderColor: m3Tokens.primaryContainer,
                      fontWeight: 600,
                      "&:hover": {
                        bgcolor: "#C2D7FA",
                      },
                    },
                  },
                }}>
                <ToggleButton value="all" aria-label="All media">
                  All ({groupCount})
                </ToggleButton>
                <ToggleButton value="photo" aria-label="Photos only">
                  <PhotoOutlinedIcon sx={{ fontSize: 16 }} />
                  Photos{photoGroupCount !== undefined ? ` (${photoGroupCount})` : ""}
                </ToggleButton>
                <ToggleButton value="video" aria-label="Videos only">
                  <VideocamOutlinedIcon sx={{ fontSize: 16 }} />
                  Videos{videoGroupCount !== undefined ? ` (${videoGroupCount})` : ""}
                </ToggleButton>
              </ToggleButtonGroup>
              <Divider orientation="vertical" flexItem sx={{ my: 0.75 }} />
            </>
          )}
          {onToggleExif && (
            <>
              <Box
                sx={{
                  px: 1.25,
                  py: 0.3,
                  borderRadius: 999,
                  border: "1px solid",
                  borderColor: showExif ? m3Tokens.primaryContainer : m3Tokens.outlineVariant,
                  bgcolor: showExif ? m3Tokens.primaryContainer : m3Tokens.surfaceContainerLowest,
                  transition: "background-color 150ms cubic-bezier(0.2, 0, 0, 1), border-color 150ms cubic-bezier(0.2, 0, 0, 1)",
                }}>
                <FormControlLabel
                  sx={{ m: 0, gap: 0.5 }}
                  control={
                    <Switch
                      size="small"
                      checked={showExif}
                      onChange={(e) => onToggleExif(e.target.checked)}
                      inputProps={{ "aria-label": "Show EXIF info" }}
                    />
                  }
                  label={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      <CameraAltOutlinedIcon
                        sx={{
                          fontSize: 16,
                          color: showExif ? m3Tokens.onPrimaryContainer : m3Tokens.onSurfaceVariant,
                        }}
                      />
                      <Typography
                        variant="body2"
                        sx={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: showExif ? m3Tokens.onPrimaryContainer : m3Tokens.onSurfaceVariant,
                          userSelect: "none",
                        }}>
                        EXIF Info
                      </Typography>
                    </Box>
                  }
                />
              </Box>
              <Divider orientation="vertical" flexItem sx={{ my: 0.75 }} />
            </>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RefreshRoundedIcon />}
            onClick={onRescan}
            sx={{ color: m3Tokens.onSurfaceVariant, px: 1.25 }}>
            Re-scan
          </Button>
          <Button
            size="small"
            color="inherit"
            startIcon={<CheckBoxOutlinedIcon />}
            onClick={onSelectAll}
            sx={{ color: m3Tokens.onSurfaceVariant, px: 1.25 }}>
            Select All
          </Button>
          <Button
            size="small"
            color="inherit"
            startIcon={<CheckBoxOutlineBlankIcon />}
            onClick={onDeselectAll}
            sx={{ color: m3Tokens.onSurfaceVariant, px: 1.25 }}>
            Deselect All
          </Button>
          <Button
            variant="contained"
            color="error"
            size="small"
            startIcon={<DeleteOutlineRoundedIcon />}
            disabled={duplicateCount === 0}
            onClick={onTrash}
            sx={{ px: 2, py: 0.75, fontWeight: 600 }}>
            Move {duplicateCount} Duplicate{duplicateCount !== 1 ? "s" : ""} to Trash
          </Button>
        </Stack>
      )}
    </Paper>
  )
}
