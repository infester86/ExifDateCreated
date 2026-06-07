import { readdir, stat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';
import type { Tags, WriteTags } from 'exiftool-vendored';
import { ExifTool } from 'exiftool-vendored';
import type {
  ApplyOptions,
  ApplyProgressEvent,
  ApplySummary,
  ExtensionFlags,
  ScanOptions,
  ScanRow,
} from '../shared/types';
import {
  birthtimeOrNull,
  pickExifDate,
  resolveScanStatus,
} from './exif-logic';

let exifToolSingleton: ExifTool | null = null;

/** Set false before shutdown so new scan/apply IPC work fails fast. */
let operationsAllowed = true;

export function setOperationsAllowed(allowed: boolean): void {
  operationsAllowed = allowed;
}

export function areOperationsAllowed(): boolean {
  return operationsAllowed;
}

function ensureOperationsAllowed(): void {
  if (!operationsAllowed) {
    throw new Error('Die Anwendung wird beendet. Bitte warten oder erneut starten.');
  }
}

export function getExifTool(): ExifTool {
  if (!exifToolSingleton) {
    exifToolSingleton = new ExifTool({
      taskTimeoutMillis: 60_000,
      maxTasksPerProcess: 500,
    });
  }
  return exifToolSingleton;
}

export async function shutdownExifTool(): Promise<void> {
  if (exifToolSingleton) {
    await exifToolSingleton.end();
    exifToolSingleton = null;
  }
}

function extMatches(file: string, ext: ExtensionFlags): boolean {
  const e = extname(file).toLowerCase();
  if (e === '.jpg' && ext.jpg) return true;
  if (e === '.jpeg' && ext.jpeg) return true;
  if (e === '.rw2' && ext.rw2) return true;
  return false;
}

export async function collectImagePaths(
  root: string,
  recursive: boolean,
  ext: ExtensionFlags
): Promise<string[]> {
  const out: string[] = [];

  async function walk(dir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const ent of entries) {
      const full = join(dir, ent.name);
      if (ent.isDirectory()) {
        if (recursive) await walk(full);
      } else if (ent.isFile() && extMatches(full, ext)) {
        out.push(full);
      }
    }
  }

  await walk(root);
  return out.sort((a, b) => a.localeCompare(b));
}

export async function scanOneFile(
  et: ExifTool,
  folderPath: string,
  filePath: string
): Promise<ScanRow> {
  const relPath = relative(folderPath, filePath) || filePath;
  let st;
  try {
    st = await stat(filePath);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      path: filePath,
      relPath,
      fileCreatedMs: null,
      fileModifiedMs: 0,
      exifDateIso: null,
      exifSourceTag: null,
      status: 'error',
      errorMessage: msg,
    };
  }

  const fileCreatedMs = birthtimeOrNull(st);
  const fileModifiedMs = st.mtime.getTime();

  let tags: Tags;
  try {
    tags = await et.read(filePath);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      path: filePath,
      relPath,
      fileCreatedMs,
      fileModifiedMs,
      exifDateIso: null,
      exifSourceTag: null,
      status: 'error',
      errorMessage: msg,
    };
  }

  const picked = pickExifDate(tags);
  if (!picked) {
    return {
      path: filePath,
      relPath,
      fileCreatedMs,
      fileModifiedMs,
      exifDateIso: null,
      exifSourceTag: null,
      status: 'no-exif',
    };
  }

  const exifDate = picked.dt.toDate();
  const exifDateIso = exifDate.toISOString();

  const status = resolveScanStatus({
    platform: process.platform,
    fileModifiedMs,
    fileCreatedMs,
    exifDate,
  });

  return {
    path: filePath,
    relPath,
    fileCreatedMs,
    fileModifiedMs,
    exifDateIso,
    exifSourceTag: picked.source,
    status,
  };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;
  async function worker(): Promise<void> {
    while (true) {
      const i = nextIndex++;
      if (i >= items.length) return;
      results[i] = await fn(items[i]!, i);
    }
  }
  const n = Math.min(Math.max(1, concurrency), Math.max(1, items.length));
  await Promise.all(Array.from({ length: n }, () => worker()));
  return results;
}

export async function scanFolder(opts: ScanOptions): Promise<ScanRow[]> {
  ensureOperationsAllowed();
  const paths = await collectImagePaths(opts.folderPath, opts.recursive, opts.extensions);
  const et = getExifTool();
  return mapWithConcurrency(paths, 6, (p) => scanOneFile(et, opts.folderPath, p));
}

export async function applyDates(
  opts: ApplyOptions,
  emit: (ev: ApplyProgressEvent) => void
): Promise<ApplySummary> {
  ensureOperationsAllowed();
  const et = getExifTool();
  const total = opts.items.length;
  let changed = 0;
  let skipped = 0;
  let errors = 0;
  const platformNote =
    process.platform === 'linux'
      ? 'Linux: Erstellungszeit (birthtime) kann auf diesem Dateisystem nicht gesetzt werden. Es wird nur die Änderungszeit (mtime) angepasst.'
      : undefined;

  for (let n = 0; n < opts.items.length; n++) {
    const item = opts.items[n]!;
    emit({
      kind: 'progress',
      current: n + 1,
      total,
      file: item.path,
      message: opts.dryRun ? 'Vorschau' : 'Schreiben',
      level: 'info',
    });

    if (opts.dryRun) {
      emit({
        kind: 'log',
        current: n + 1,
        total,
        file: item.path,
        message: `[Dry-Run] würde Zeitstempel auf EXIF-Datum setzen: ${item.exifDateIso}`,
        level: 'info',
      });
      skipped++;
      continue;
    }

    try {
      // File*Date are filesystem pseudo-tags; omitted from WriteTags typings but supported by ExifTool.
      const fsTags = {
        FileCreateDate: item.exifDateIso,
        FileModifyDate: item.exifDateIso,
      } as WriteTags;
      await et.write(item.path, fsTags, { writeArgs: ['-overwrite_original'] });
      changed++;
      emit({
        kind: 'log',
        current: n + 1,
        total,
        file: item.path,
        message: 'Zeitstempel aktualisiert',
        level: 'info',
      });
    } catch (e) {
      errors++;
      const msg = e instanceof Error ? e.message : String(e);
      emit({
        kind: 'log',
        current: n + 1,
        total,
        file: item.path,
        message: msg,
        level: 'error',
      });
    }
  }

  return {
    changed,
    /** Apply only processes rows that need updates; always 0 here. */
    unchanged: 0,
    skipped,
    errors,
    platformNote,
  };
}
