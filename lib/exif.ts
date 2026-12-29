import type { ExifCameraInfo, GpdItemExif, GpdMediaItem } from "./types"

/**
 * Format a byte count into a human-readable file size (e.g. "3.4 MB", "812 KB").
 */
export function formatFileSize(bytes?: number | null): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return null
  }
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

/**
 * Format dimensions as megapixels (e.g. "12.2 MP").
 */
export function formatMegapixels(width?: number, height?: number): string | null {
  if (!width || !height || width <= 0 || height <= 0) return null
  const mp = (width * height) / 1_000_000
  return mp >= 10 ? `${mp.toFixed(0)} MP` : `${mp.toFixed(1)} MP`
}

/**
 * Format a timestamp with date and time (including seconds for comparing duplicates).
 */
export function formatDateTime(ts?: number | null): string | null {
  if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0) return null
  return new Date(ts).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

/**
 * Format a short date string (e.g. "Sep 24, 2023").
 */
export function formatShortDate(ts?: number | null): string | null {
  if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0) return null
  return new Date(ts).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

/**
 * Format Google Photos upload source tuple (e.g. ["mobile", "ios"] -> "Mobile · iOS").
 */
export function formatSource(source?: [string | null, string | null]): string | null {
  if (!source) return null
  const labels: Record<string, string> = {
    mobile: "Mobile",
    web: "Web",
    shared: "Shared",
    partnerShared: "Partner shared",
    drive: "Google Drive",
    pc: "Desktop",
    gmail: "Gmail",
    android: "Android",
    ios: "iOS",
  }
  const parts = source
    .filter((s): s is string => typeof s === "string" && s.length > 0)
    .map((s) => labels[s] ?? s)
  return parts.length > 0 ? parts.join(" · ") : null
}

/**
 * Parse Google Photos' raw `fDcn4b` `cameraInfo` array (itemData[0]?.[23])
 * into structured EXIF fields.
 *
 * The raw payload is positional and may vary across Google Photos versions,
 * so every access is guarded and returns undefined when absent.
 */
export function parseCameraInfo(raw: unknown): ExifCameraInfo | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined

  // In Google Photos batchexecute fDcn4b responses, itemData[0][23] is typically:
  // [null, make, model, ...] or nested inside sub-arrays.
  const result: ExifCameraInfo = {}

  const asString = (v: unknown): string | undefined =>
    typeof v === "string" && v.trim().length > 0 ? v.trim() : undefined

  const asNumber = (v: unknown): number | undefined =>
    typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined

  // Try common positional layout for make/model
  if (raw.length >= 2) {
    const maybeMake = asString(raw[0]) ?? asString(raw[1])
    const maybeModel = asString(raw[0]) ? asString(raw[1]) : asString(raw[2])
    if (maybeMake) result.make = maybeMake
    if (maybeModel) result.model = maybeModel
  }

  // Some responses carry exposure metadata as a nested array (f-stop, exposure, focal, iso)
  const nested = raw.find((el) => Array.isArray(el) && el.length >= 2) as unknown[] | undefined
  if (nested) {
    // Check nested strings for make/model if top-level didn't yield them
    if (!result.make && asString(nested[0])) result.make = asString(nested[0])
    if (!result.model && asString(nested[1])) result.model = asString(nested[1])

    // Numeric EXIF values when present
    if (asNumber(nested[2])) result.fNumber = asNumber(nested[2])
    if (asNumber(nested[3])) {
      const exp = asNumber(nested[3])!
      result.exposureTime = exp < 1 ? `1/${Math.round(1 / exp)}s` : `${exp}s`
    }
    if (asNumber(nested[4])) result.focalLength = asNumber(nested[4])
    if (asNumber(nested[5])) result.iso = asNumber(nested[5])
  }

  // Also check top-level numeric fields for exposure tuple
  if (!result.fNumber && asNumber(raw[2]) && raw[2] < 64) {
    result.fNumber = asNumber(raw[2])
  }
  if (!result.exposureTime && typeof raw[3] === "number" && raw[3] > 0) {
    result.exposureTime = raw[3] < 1 ? `1/${Math.round(1 / raw[3])}s` : `${raw[3]}s`
  }
  if (!result.focalLength && asNumber(raw[4]) && raw[4] < 2000) {
    result.focalLength = asNumber(raw[4])
  }
  if (!result.iso && asNumber(raw[5]) && raw[5] >= 25 && raw[5] <= 409600) {
    result.iso = Math.round(asNumber(raw[5])!)
  }

  return Object.keys(result).length > 0 ? result : undefined
}

/**
 * Build a concise one-line exposure summary (e.g. "f/1.8 · 1/120s · 26mm · ISO 100").
 */
export function formatExposureSummary(camera?: ExifCameraInfo): string | null {
  if (!camera) return null
  const parts: string[] = []
  if (camera.fNumber) parts.push(`f/${camera.fNumber}`)
  if (camera.exposureTime) parts.push(camera.exposureTime)
  if (camera.focalLength) parts.push(`${Math.round(camera.focalLength)}mm`)
  if (camera.iso) parts.push(`ISO ${camera.iso}`)
  return parts.length > 0 ? parts.join(" · ") : null
}

/**
 * Build a clean camera display name avoiding duplicate make prefix (e.g. "Apple iPhone 15 Pro").
 */
export function formatCameraName(camera?: ExifCameraInfo): string | null {
  if (!camera) return null
  const make = camera.make?.trim()
  const model = camera.model?.trim()
  if (make && model) {
    if (model.toLowerCase().startsWith(make.toLowerCase())) return model
    return `${make} ${model}`
  }
  return model || make || null
}

/**
 * Normalize a raw GPTK `ItemInfoExt` object into our `GpdItemExif` shape.
 */
export function normalizeItemInfoExt(mediaKey: string, raw: unknown): GpdItemExif | null {
  if (!raw || typeof raw !== "object") return null
  const info = raw as Record<string, unknown>
  const geo = info.geoLocation as
    | { name?: unknown; coordinates?: unknown }
    | undefined
  const owner = info.owner as { name?: unknown } | undefined
  const albums = Array.isArray(info.albums)
    ? info.albums
        .map((a) => (a && typeof a === "object" ? (a as { title?: unknown }).title : undefined))
        .filter((t): t is string => typeof t === "string" && t.length > 0)
    : undefined

  let geoCoordinates: [number, number] | undefined
  if (
    geo &&
    Array.isArray(geo.coordinates) &&
    geo.coordinates.length >= 2 &&
    typeof geo.coordinates[0] === "number" &&
    typeof geo.coordinates[1] === "number"
  ) {
    geoCoordinates = [geo.coordinates[0], geo.coordinates[1]]
  }

  return {
    mediaKey,
    fileName: typeof info.fileName === "string" ? info.fileName : undefined,
    descriptionFull:
      typeof info.descriptionFull === "string" && info.descriptionFull.trim().length > 0
        ? info.descriptionFull.trim()
        : undefined,
    size: typeof info.size === "number" ? info.size : undefined,
    spaceTaken: typeof info.spaceTaken === "number" ? info.spaceTaken : undefined,
    takesUpSpace:
      typeof info.takesUpSpace === "boolean" ? info.takesUpSpace : info.takesUpSpace === null ? null : undefined,
    isOriginalQuality:
      typeof info.isOriginalQuality === "boolean"
        ? info.isOriginalQuality
        : info.isOriginalQuality === null
          ? null
          : undefined,
    resWidth: typeof info.resWidth === "number" ? info.resWidth : undefined,
    resHeight: typeof info.resHeight === "number" ? info.resHeight : undefined,
    timestamp: typeof info.timestamp === "number" ? info.timestamp : undefined,
    timezoneOffset: typeof info.timezoneOffset === "number" ? info.timezoneOffset : undefined,
    source: Array.isArray(info.source)
      ? [
          typeof info.source[0] === "string" ? info.source[0] : null,
          typeof info.source[1] === "string" ? info.source[1] : null,
        ]
      : undefined,
    ownerName: owner && typeof owner.name === "string" ? owner.name : undefined,
    albums: albums && albums.length > 0 ? albums : undefined,
    geoLocationName:
      geo && typeof geo.name === "string" && geo.name.trim().length > 0
        ? geo.name.trim()
        : undefined,
    geoCoordinates,
    camera: parseCameraInfo(info.cameraInfo),
    other:
      typeof info.other === "string" && info.other.trim().length > 0
        ? info.other.trim()
        : undefined,
  }
}

/**
 * Format a timezone offset (Google Photos returns milliseconds, e.g. 28800000 -> "UTC+08:00").
 */
export function formatTimezoneOffset(offsetMs?: number | null): string | null {
  if (typeof offsetMs !== "number" || !Number.isFinite(offsetMs)) return null
  // Guard against extreme/bogus values (valid UTC offsets are -12h to +14h)
  const totalMinutes = Math.round(offsetMs / 60_000)
  if (totalMinutes < -12 * 60 || totalMinutes > 14 * 60) return null
  const sign = totalMinutes >= 0 ? "+" : "-"
  const absMinutes = Math.abs(totalMinutes)
  const hours = String(Math.floor(absMinutes / 60)).padStart(2, "0")
  const mins = String(absMinutes % 60).padStart(2, "0")
  return `UTC${sign}${hours}:${mins}`
}

/**
 * Extract a plausible capture date from common camera/phone filenames
 * (e.g. IMG_20230814_184211.jpg, 2023-08-14 18.42.11.heic, IMG-20230814-WA0001.jpg).
 * Returns epoch ms (local) or null when no plausible date is found.
 */
export function parseDateFromFilename(fileName?: string | null): number | null {
  if (!fileName) return null
  const maxYear = new Date().getFullYear() + 1

  const isValid = (y: number, m: number, d: number) =>
    y >= 1990 && y <= maxYear && m >= 1 && m <= 12 && d >= 1 && d <= 31

  // YYYYMMDD[_-]HHMMSS
  let match = fileName.match(/(?:^|[^0-9])(19\d{2}|20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[_-]([01]\d|2[0-3])([0-5]\d)([0-5]\d)(?:[^0-9]|$)/)
  if (match) {
    const [, y, m, d, hh, mm, ss] = match
    if (isValid(+y, +m, +d)) return new Date(+y, +m - 1, +d, +hh, +mm, +ss).getTime()
  }

  // YYYY-MM-DD[_ .]HH[-.]MM[-.]SS
  match = fileName.match(/(?:^|[^0-9])(19\d{2}|20\d{2})[-_.](0[1-9]|1[0-2])[-_.](0[1-9]|[12]\d|3[01])[_ .]([01]\d|2[0-3])[-_.]([0-5]\d)[-_.]([0-5]\d)(?:[^0-9]|$)/)
  if (match) {
    const [, y, m, d, hh, mm, ss] = match
    if (isValid(+y, +m, +d)) return new Date(+y, +m - 1, +d, +hh, +mm, +ss).getTime()
  }

  // Date only: YYYYMMDD or YYYY-MM-DD
  match = fileName.match(/(?:^|[^0-9])(19\d{2}|20\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?:[^0-9]|$)/)
  if (match) {
    const [, y, m, d] = match
    if (isValid(+y, +m, +d)) return new Date(+y, +m - 1, +d, 12, 0, 0).getTime()
  }

  return null
}

export interface TimestampHealth {
  status: "good" | "warn" | "bad"
  label: string
  reasons: string[]
  timezone: string | null
  filenameDate: string | null
}

const ONE_MINUTE_MS = 60_000
const ONE_DAY_MS = 86_400_000

/**
 * Evaluate how trustworthy an item's taken timestamp is using filename date,
 * timezone offset, camera EXIF, upload timestamp, and sibling timestamps.
 */
export function evaluateTimestampHealth(
  item: Pick<GpdMediaItem, "timestamp" | "creationTimestamp" | "fileName">,
  exif: GpdItemExif | null | undefined,
  groupTimestamps?: number[],
): TimestampHealth {
  const taken = exif?.timestamp ?? item.timestamp
  const uploaded = item.creationTimestamp
  const fileName = exif?.fileName ?? item.fileName
  const timezone = formatTimezoneOffset(exif?.timezoneOffset)
  const filenameTs = parseDateFromFilename(fileName)
  const filenameDate = filenameTs ? formatShortDate(filenameTs) : null

  const reasons: string[] = []
  let status: "good" | "warn" | "bad" = "good"

  const escalate = (next: "warn" | "bad") => {
    if (next === "bad" || status === "good") status = next
  }

  // 1. Missing or obviously bogus timestamp
  if (!taken || !Number.isFinite(taken) || taken <= 0) {
    escalate("bad")
    reasons.push("Missing date")
  } else {
    const year = new Date(taken).getFullYear()
    if (year <= 1980) {
      escalate("bad")
      reasons.push(`Bogus year (${year})`)
    } else if (taken > Date.now() + ONE_DAY_MS) {
      escalate("bad")
      reasons.push("Future date")
    }
  }

  // 2. Filename date mismatch (> 1 day difference)
  if (taken && filenameTs && Math.abs(taken - filenameTs) > ONE_DAY_MS) {
    escalate("warn")
    reasons.push(`≠ filename ${filenameDate}`)
  }

  // 3. Taken equals Upload time (often indicates stripped EXIF fallback)
  if (taken && uploaded && Math.abs(taken - uploaded) <= 5_000) {
    escalate("warn")
    reasons.push("Taken = Upload")
  }

  // 4. Compare against other items in the same duplicate group
  if (taken && groupTimestamps && groupTimestamps.length > 1) {
    const realistic = groupTimestamps.filter(
      (ts) => Number.isFinite(ts) && ts > 0 && new Date(ts).getFullYear() > 1980 && ts <= Date.now() + ONE_DAY_MS
    )
    if (realistic.length > 1) {
      const earliest = Math.min(...realistic)
      if (taken - earliest > ONE_MINUTE_MS) {
        escalate("warn")
        reasons.push("Later than dup")
      }
    }
  }

  // 5. Missing timezone offset (only check once EXIF payload has loaded)
  if (exif && exif.timezoneOffset === undefined) {
    escalate("warn")
    reasons.push("No timezone")
  }

  // Positive signal when no issues found
  if (status === "good") {
    if (filenameTs && taken && Math.abs(taken - filenameTs) <= ONE_DAY_MS) {
      reasons.push("Matches filename")
    } else if (exif?.camera && timezone) {
      reasons.push("Has EXIF & TZ")
    }
  }

  const label = status === "good" ? "Time OK" : status === "warn" ? "Check time" : "Bad time"
  return { status, label, reasons, timezone, filenameDate }
}
