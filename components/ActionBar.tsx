import Box from "@mui/material/Box"
import Button from "@mui/material/Button"
import Divider from "@mui/material/Divider"
import FormControlLabel from "@mui/material/FormControlLabel"
import Paper from "@mui/material/Paper"
import Stack from "@mui/material/Stack"
import Switch from "@mui/material/Switch"
import Typography from "@mui/material/Typography"
import CameraAltOutlinedIcon from "@mui/icons-material/CameraAltOutlined"
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined"
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank"
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded"
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded"

interface ActionBarProps {
  totalItems: number
  groupCount: number
  duplicateCount: number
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
        mt: 2,
        borderRadius: 2.5,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "rgba(255, 255, 255, 0.88)",
        backdropFilter: "blur(12px)",
        boxShadow: "0 1px 3px rgba(17, 24, 39, 0.04)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1.5,
      }}>
      <Stack
        direction="row"
        alignItems="center"
        divider={<Divider orientation="vertical" flexItem sx={{ my: 0.5 }} />}
        spacing={1.5}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
          {totalItems.toLocaleString()} items scanned
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>
          {groupCount} duplicate group{groupCount !== 1 ? "s" : ""}
        </Typography>
      </Stack>

      {groupCount > 0 && (
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
          {onToggleExif && (
            <>
              <Box
                sx={{
                  px: 1.25,
                  py: 0.25,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: showExif ? "primary.light" : "divider",
                  bgcolor: showExif ? "rgba(37, 99, 235, 0.06)" : "transparent",
                  transition: "all 0.15s ease",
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
                          fontSize: 15,
                          color: showExif ? "primary.main" : "text.secondary",
                        }}
                      />
                      <Typography
                        variant="body2"
                        sx={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: showExif ? "primary.main" : "text.secondary",
                          userSelect: "none",
                        }}>
                        EXIF Info
                      </Typography>
                    </Box>
                  }
                />
              </Box>
              <Divider orientation="vertical" flexItem sx={{ my: 0.5 }} />
            </>
          )}
          <Button
            size="small"
            color="inherit"
            startIcon={<RefreshRoundedIcon />}
            onClick={onRescan}
            sx={{ color: "text.secondary" }}>
            Re-scan
          </Button>
          <Divider orientation="vertical" flexItem sx={{ my: 0.5 }} />
          <Button
            size="small"
            color="inherit"
            startIcon={<CheckBoxOutlinedIcon />}
            onClick={onSelectAll}
            sx={{ color: "text.secondary" }}>
            Select All
          </Button>
          <Button
            size="small"
            color="inherit"
            startIcon={<CheckBoxOutlineBlankIcon />}
            onClick={onDeselectAll}
            sx={{ color: "text.secondary" }}>
            Deselect All
          </Button>
          <Divider orientation="vertical" flexItem sx={{ my: 0.5 }} />
          <Button
            variant="contained"
            color="error"
            size="small"
            startIcon={<DeleteOutlineRoundedIcon />}
            disabled={duplicateCount === 0}
            onClick={onTrash}
            sx={{ px: 1.75, py: 0.75, fontWeight: 600 }}>
            Move {duplicateCount} Duplicate{duplicateCount !== 1 ? "s" : ""} to Trash
          </Button>
        </Stack>
      )}
    </Paper>
  )
}
