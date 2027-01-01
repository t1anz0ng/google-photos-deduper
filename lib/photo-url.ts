// Google Photos media URLs (GpdMediaItem.thumb) are "bare" — no size suffix —
// and accept an appended directive to request a specific rendition:
// `=h{height}` scales to a height (preserving aspect ratio); `=w{width}-h{height}`
// scales/crops to fit both dimensions. This is the one place that builds those
// URLs; every call site should go through here rather than concatenating its
// own suffix.

export function buildThumbUrl(
  thumb: string,
  size: { height: number; width?: number }
): string {
  const { width, height } = size;
  return width ? `${thumb}=w${width}-h${height}` : `${thumb}=h${height}`;
}

/**
 * Playable URLs for a video item, in order of preference: 720p H.264, 360p
 * H.264, then the original file. Google has no transcodes for many short or
 * recent videos (those URLs 404), and the original may be HEVC, which not every
 * machine can decode — so players must fall through on error.
 */
export function buildVideoUrls(thumb: string): string[] {
  return [`${thumb}=m22`, `${thumb}=m18`, `${thumb}=dv`];
}
