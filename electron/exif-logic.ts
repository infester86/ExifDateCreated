import type { Tags } from 'exiftool-vendored';
import { ExifDateTime } from 'exiftool-vendored';
import type { ScanStatus } from '../shared/types';

export type ExifSource = 'DateTimeOriginal' | 'CreateDate' | 'MediaCreateDate';

export const TOLERANCE_MS = 2000;

export function datesClose(a: Date, b: Date): boolean {
  return Math.abs(a.getTime() - b.getTime()) <= TOLERANCE_MS;
}

export function pickExifDate(
  tags: Tags
): { dt: ExifDateTime; source: ExifSource } | null {
  const pairs: [ExifSource, unknown][] = [
    ['DateTimeOriginal', tags.DateTimeOriginal],
    ['CreateDate', tags.CreateDate],
    ['MediaCreateDate', tags.MediaCreateDate],
  ];
  for (const [source, v] of pairs) {
    if (v == null) continue;
    if (v instanceof ExifDateTime) return { dt: v, source };
    if (typeof v === 'string') {
      const parsed =
        ExifDateTime.fromEXIF(v) ??
        ExifDateTime.fromExifLoose(v) ??
        ExifDateTime.fromISO(v);
      if (parsed) return { dt: parsed, source };
    }
  }
  return null;
}

export function birthtimeOrNull(st: {
  birthtime: Date;
}): number | null {
  const b = st.birthtime;
  if (!b || b.getTime() === 0) return null;
  if (b.getFullYear() < 1980) return null;
  return b.getTime();
}

/** Resolve scan row status from filesystem times vs EXIF date (platform-aware). */
export function resolveScanStatus(opts: {
  platform: NodeJS.Platform;
  fileModifiedMs: number;
  fileCreatedMs: number | null;
  exifDate: Date;
}): ScanStatus {
  const { platform, fileModifiedMs, fileCreatedMs, exifDate } = opts;
  const mtimeOk = datesClose(new Date(fileModifiedMs), exifDate);
  const birthOk =
    fileCreatedMs == null
      ? true
      : datesClose(new Date(fileCreatedMs), exifDate);

  if (platform === 'linux') {
    if (mtimeOk) return 'unchanged';
    return 'linux-mtime-only';
  }
  if (mtimeOk && birthOk) return 'unchanged';
  return 'would-change';
}
