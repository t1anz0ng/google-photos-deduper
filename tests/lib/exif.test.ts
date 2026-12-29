import { describe, it, expect } from "vitest"
import {
  formatCameraName,
  formatExposureSummary,
  formatFileSize,
  formatMegapixels,
  formatSource,
  normalizeItemInfoExt,
  parseCameraInfo,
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
})
