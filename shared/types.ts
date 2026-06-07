/** Row shown after scanning a folder */
export type ScanStatus =
  | 'would-change'
  | 'unchanged'
  | 'no-exif'
  | 'error'
  /** Linux: only mtime can be set; creation time not supported by FS */
  | 'linux-mtime-only';

export interface ScanRow {
  path: string;
  relPath: string;
  /** Unix ms for file birthtime/creation (may be null on some Linux FS) */
  fileCreatedMs: number | null;
  fileModifiedMs: number;
  /** ISO 8601 for display and for apply */
  exifDateIso: string | null;
  /** Which tag supplied the date */
  exifSourceTag: 'DateTimeOriginal' | 'CreateDate' | 'MediaCreateDate' | null;
  status: ScanStatus;
  errorMessage?: string;
}

export interface ExtensionFlags {
  jpg: boolean;
  jpeg: boolean;
  rw2: boolean;
}

export interface ScanOptions {
  folderPath: string;
  recursive: boolean;
  extensions: ExtensionFlags;
}

export interface ApplyRowInput {
  path: string;
  exifDateIso: string;
}

export interface ApplyOptions {
  items: ApplyRowInput[];
  dryRun: boolean;
}

export interface ApplyProgressEvent {
  kind: 'progress' | 'log';
  current: number;
  total: number;
  file?: string;
  message?: string;
  level?: 'info' | 'warn' | 'error';
}

export interface ApplySummary {
  changed: number;
  unchanged: number;
  skipped: number;
  errors: number;
  /** Linux-only note */
  platformNote?: string;
}

export interface PlatformMeta {
  isLinux: boolean;
  /** Short hint for UI banner */
  hint: string;
}
