import { createTheme } from "@mui/material/styles"

/**
 * Material Design 3 (Material You) inspired theme tuned for an Operate tool.
 * Uses Google Photos-aligned tonal surfaces, full-pill controls, and crisp
 * semantic containers with ≥ 4.5:1 text contrast.
 */
export const m3Tokens = {
  surface: "#F8F9FA",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F0F4F9",
  surfaceContainer: "#E9EEF6",
  surfaceContainerHigh: "#DDE3EA",
  onSurface: "#1F1F1F",
  onSurfaceVariant: "#444746",
  outline: "#747775",
  outlineVariant: "#E0E3E7",
  primary: "#0B57D0",
  primaryContainer: "#D3E3FD",
  onPrimaryContainer: "#041E49",
  success: "#146C2E",
  successContainer: "#C4EED0",
  onSuccessContainer: "#072711",
  warning: "#9A5700",
  warningContainer: "#FEEFC3",
  onWarningContainer: "#412D00",
  error: "#B3261E",
  errorContainer: "#F9DEDC",
  onErrorContainer: "#410E0B",
  darkSurface: "#131314",
  darkSurfaceContainer: "#1E1F20",
  darkSurfaceContainerHigh: "#282A2C",
  darkOutlineVariant: "rgba(255, 255, 255, 0.12)",
} as const

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: m3Tokens.primary,
      dark: "#0842A0",
      light: "#A8C7FA",
      contrastText: "#FFFFFF",
    },
    success: {
      main: m3Tokens.success,
      light: "#6DD58C",
      contrastText: "#FFFFFF",
    },
    warning: {
      main: m3Tokens.warning,
      contrastText: "#FFFFFF",
    },
    error: {
      main: m3Tokens.error,
      dark: "#8C1D18",
      contrastText: "#FFFFFF",
    },
    background: {
      default: m3Tokens.surface,
      paper: m3Tokens.surfaceContainerLowest,
    },
    text: {
      primary: m3Tokens.onSurface,
      secondary: m3Tokens.onSurfaceVariant,
    },
    divider: m3Tokens.outlineVariant,
  },
  typography: {
    fontFamily: [
      '"DM Sans"',
      "-apple-system",
      "BlinkMacSystemFont",
      '"Segoe UI"',
      "sans-serif",
    ].join(","),
    h5: {
      fontWeight: 600,
      letterSpacing: "-0.015em",
    },
    h6: {
      fontWeight: 600,
      letterSpacing: "-0.01em",
    },
    subtitle2: {
      fontWeight: 600,
      letterSpacing: "0.005em",
    },
    button: {
      fontWeight: 500,
      letterSpacing: "0.005em",
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        "::selection": {
          backgroundColor: m3Tokens.primaryContainer,
          color: m3Tokens.onPrimaryContainer,
        },
        body: {
          backgroundColor: m3Tokens.surface,
          color: m3Tokens.onSurface,
        },
        "*:focus-visible": {
          outline: `2px solid ${m3Tokens.primary}`,
          outlineOffset: "2px",
        },
        "::-webkit-scrollbar": {
          width: "10px",
          height: "10px",
        },
        "::-webkit-scrollbar-track": {
          background: "transparent",
        },
        "::-webkit-scrollbar-thumb": {
          backgroundColor: "#C4C7C5",
          borderRadius: "999px",
          border: "2px solid transparent",
          backgroundClip: "content-box",
        },
        "::-webkit-scrollbar-thumb:hover": {
          backgroundColor: "#8E918F",
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 500,
          borderRadius: 999,
          paddingInline: 16,
          transition: "background-color 150ms cubic-bezier(0.2, 0, 0, 1), color 150ms cubic-bezier(0.2, 0, 0, 1)",
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: "background-color 150ms cubic-bezier(0.2, 0, 0, 1)",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          borderRadius: 999,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: {
          borderColor: m3Tokens.outlineVariant,
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        switchBase: {
          "&.Mui-checked": {
            color: "#FFFFFF",
            "& + .MuiSwitch-track": {
              backgroundColor: m3Tokens.primary,
              opacity: 1,
            },
          },
        },
        track: {
          borderRadius: 999,
          backgroundColor: "#C4C7C5",
          opacity: 1,
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          height: 6,
          backgroundColor: m3Tokens.surfaceContainer,
        },
        bar: {
          borderRadius: 999,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 24,
        },
      },
    },
  },
})

export default theme
