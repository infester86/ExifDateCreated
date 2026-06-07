import { describe, expect, it } from 'vitest';
import type { Tags } from 'exiftool-vendored';
import { ExifDateTime } from 'exiftool-vendored';
import {
  birthtimeOrNull,
  datesClose,
  pickExifDate,
  resolveScanStatus,
  TOLERANCE_MS,
} from './exif-logic';

describe('datesClose', () => {
  it('returns true within tolerance', () => {
    const a = new Date('2020-01-15T12:00:00.000Z');
    const b = new Date(a.getTime() + TOLERANCE_MS);
    expect(datesClose(a, b)).toBe(true);
  });

  it('returns false beyond tolerance', () => {
    const a = new Date('2020-01-15T12:00:00.000Z');
    const b = new Date(a.getTime() + TOLERANCE_MS + 1);
    expect(datesClose(a, b)).toBe(false);
  });
});

describe('resolveScanStatus', () => {
  const exif = new Date('2020-06-01T10:00:00.000Z');

  it('linux: unchanged when mtime matches', () => {
    expect(
      resolveScanStatus({
        platform: 'linux',
        fileModifiedMs: exif.getTime(),
        fileCreatedMs: null,
        exifDate: exif,
      })
    ).toBe('unchanged');
  });

  it('linux: linux-mtime-only when mtime differs', () => {
    expect(
      resolveScanStatus({
        platform: 'linux',
        fileModifiedMs: exif.getTime() + 60_000,
        fileCreatedMs: null,
        exifDate: exif,
      })
    ).toBe('linux-mtime-only');
  });

  it('win32: unchanged when mtime and birthtime match', () => {
    expect(
      resolveScanStatus({
        platform: 'win32',
        fileModifiedMs: exif.getTime(),
        fileCreatedMs: exif.getTime(),
        exifDate: exif,
      })
    ).toBe('unchanged');
  });

  it('win32: would-change when birthtime differs', () => {
    expect(
      resolveScanStatus({
        platform: 'win32',
        fileModifiedMs: exif.getTime(),
        fileCreatedMs: exif.getTime() + 60_000,
        exifDate: exif,
      })
    ).toBe('would-change');
  });
});

describe('pickExifDate', () => {
  it('prefers DateTimeOriginal over CreateDate', () => {
    const tags = {
      DateTimeOriginal: '2019:12:24 10:00:00',
      CreateDate: '2020:01:01 00:00:00',
    } as unknown as Tags;
    const picked = pickExifDate(tags);
    expect(picked?.source).toBe('DateTimeOriginal');
  });
});

describe('birthtimeOrNull', () => {
  it('returns null for invalid birthtime', () => {
    expect(birthtimeOrNull({ birthtime: new Date(0) })).toBeNull();
  });

  it('returns ms for plausible birthtime', () => {
    const d = new Date('2018-05-05T00:00:00.000Z');
    expect(birthtimeOrNull({ birthtime: d })).toBe(d.getTime());
  });
});

describe('pickExifDate with ExifDateTime instance', () => {
  it('uses first available ExifDateTime field', () => {
    const dt = ExifDateTime.fromEXIF('2021:01:01 00:00:00');
    expect(dt).toBeTruthy();
    const tags = {
      CreateDate: dt!,
    } as unknown as Tags;
    const picked = pickExifDate(tags);
    expect(picked?.source).toBe('CreateDate');
  });
});
