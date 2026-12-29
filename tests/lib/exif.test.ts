import { describe, it, expect } from "vitest"
import {
  evaluateTimestampHealth,
  formatCameraName,
  formatExposureSummary,
  formatFileSize,
  formatMegapixels,
  formatSource,
  formatTimezoneOffset,
  normalizeItemInfoExt,
  parseCameraInfo,
  parseDateFromFilename,
} from "../../lib/exif"

describe("exif helpers", () => {
  it("formats file sizes clearly", () => {
    expect(formatFileSize(undefined)).toBeNull()
    expect(formatFileSize(0)).toBeNull()
    expect(formatFileSize(512)).toBe("512 B")
    expect(formatFileSize(1024 * 812)).toBe("812 KB")
    expect(formatFileSize(1024 * 1024 * 3.4)).toBe("3.4 MB")
    expect(formatFileSize(1024 * 1024 * 24.6)).toBe("25 MB")
  })

  it("formats megapixels", () => {
    expect(formatMegapixels(undefined, 1000)).toBeNull()
    expect(formatMegapixels(4032, 3024)).toBe("12 MP")
    expect(formatMegapixels(3000, 2000)).toBe("6.0 MP")
  })

  it("formats upload source tuple", () => {
    expect(formatSource(undefined)).toBeNull()
    expect(formatSource([null, null])).toBeNull()
    expect(formatSource(["mobile", "ios"])).toBe("Mobile · iOS")
    expect(formatSource(["web", null])).toBe("Web")
  })

  it("parses camera info and formats name without duplicate make", () => {
    const cam = parseCameraInfo(["Apple", "iPhone 15 Pro", 1.78, 0.0083, 24, 100])
    expect(cam).toEqual({
      make: "Apple",
      model: "iPhone 15 Pro",
      fNumber: 1.78,
      exposureTime: "1/120s",
      focalLength: 24,
      iso: 100,
    })
    expect(formatCameraName(cam)).toBe("Apple iPhone 15 Pro")
    expect(formatCameraName({ make: "Canon", model: "Canon EOS R5" })).toBe("Canon EOS R5")
    expect(formatExposureSummary(cam)).toBe("f/1.78 · 1/120s · 24mm · ISO 100")
  })

  it("normalizes GPTK ItemInfoExt payloads safely", () => {
    const normalized = normalizeItemInfoExt("k1", {
      fileName: "IMG_1234.HEIC",
      descriptionFull: "  Sunset photo  ",
      size: 4_200_000,
      isOriginalQuality: true,
      resWidth: 4032,
      resHeight: 3024,
      source: ["mobile", "ios"],
      albums: [{ title: "Trip" }],
      geoLocation: { name: "Tokyo", coordinates: [35.6762, 139.6503] },
      cameraInfo: ["Apple", "iPhone 15 Pro"],
    })
    expect(normalized).toMatchObject({
      mediaKey: "k1",
      fileName: "IMG_1234.HEIC",
      descriptionFull: "Sunset photo",
      size: 4_200_000,
      isOriginalQuality: true,
      source: ["mobile", "ios"],
      albums: ["Trip"],
      geoLocationName: "Tokyo",
      geoCoordinates: [35.6762, 139.6503],
      camera: { make: "Apple", model: "iPhone 15 Pro" },
    })
    expect(normalizeItemInfoExt("k2", null)).toBeNull()
  })

  it("formats timezone offsets from milliseconds", () => {
    expect(formatTimezoneOffset(undefined)).toBeNull()
    expect(formatTimezoneOffset(0)).toBe("UTC+00:00")
    expect(formatTimezoneOffset(8 * 3600_000)).toBe("UTC+08:00")
    expect(formatTimezoneOffset(-5 * 3600_000)).toBe("UTC-05:00")
    expect(formatTimezoneOffset(5.5 * 3600_000)).toBe("UTC+05:30")
  })

  it("parses dates from common camera filenames", () => {
    const ts1 = parseDateFromFilename("IMG_20230814_184211.jpg")
    expect(ts1).not.toBeNull()
    expect(new Date(ts1!).getFullYear()).toBe(2023)
    expect(new Date(ts1!).getMonth()).toBe(7)
    expect(new Date(ts1!).getDate()).toBe(14)

    const ts2 = parseDateFromFilename("2022-05-09 10.22.33.heic")
    expect(ts2).not.toBeNull()
    expect(new Date(ts2!).getFullYear()).toBe(2022)

    const ts3 = parseDateFromFilename("IMG-20210302-WA0001.jpg")
    expect(ts3).not.toBeNull()
    expect(new Date(ts3!).getFullYear()).toBe(2021)

    expect(parseDateFromFilename("DSC02190.JPG")).toBeNull()
  })

  it("evaluates timestamp health across signals", () => {
    const goodTs = new Date(2023, 7, 14, 18, 42, 11).getTime()
    const good = evaluateTimestampHealth(
      {
        timestamp: goodTs,
        creationTimestamp: goodTs + 3600_000,
        fileName: "IMG_20230814_184211.jpg",
      },
      {
        mediaKey: "k1",
        timestamp: goodTs,
        timezoneOffset: 8 * 3600_000,
        camera: { make: "Apple", model: "iPhone 15 Pro" },
      },
      [goodTs, goodTs]
    )
    expect(good.status).toBe("good")
    expect(good.label).toBe("Time OK")
    expect(good.timezone).toBe("UTC+08:00")
    expect(good.reasons).toContain("Matches filename")

    const wrongTs = new Date(2025, 1, 1, 12, 0, 0).getTime()
    const warn = evaluateTimestampHealth(
      {
        timestamp: wrongTs,
        creationTimestamp: wrongTs,
        fileName: "IMG_20230814_184211.jpg",
      },
      {
        mediaKey: "k2",
        timestamp: wrongTs,
      },
      [goodTs, wrongTs]
    )
    expect(warn.status).toBe("warn")
    expect(warn.reasons).toEqual(
      expect.arrayContaining(["Taken = Upload", "Later than dup", "No timezone"])
    )

    const bad = evaluateTimestampHealth(
      { timestamp: 0, creationTimestamp: 0, fileName: "old.jpg" },
      null
    )
    expect(bad.status).toBe("bad")
    expect(bad.label).toBe("Bad time")
  })
})
