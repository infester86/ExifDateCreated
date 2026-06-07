import { useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { ScanRow } from '@shared/types';
import { formatIso, formatMs } from '../lib/format';

function badgeFor(status: ScanRow['status']): { text: string; className: string } {
  switch (status) {
    case 'unchanged':
      return {
        text: 'OK',
        className:
          'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
      };
    case 'would-change':
      return {
        text: 'Anpassen',
        className:
          'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100',
      };
    case 'linux-mtime-only':
      return {
        text: 'mtime',
        className:
          'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100',
      };
    case 'no-exif':
      return {
        text: 'Kein EXIF',
        className: 'bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400',
      };
    case 'error':
      return {
        text: 'Fehler',
        className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
      };
    default:
      return { text: status, className: 'bg-zinc-100 text-zinc-700' };
  }
}

type Props = {
  rows: ScanRow[];
  emptyMessage?: string;
};

const ROW_H = 44;

export function FileTable({ rows, emptyMessage = 'Keine Dateien' }: Props) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_H,
    overscan: 12,
  });

  if (rows.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-zinc-300 text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      ref={parentRef}
      className="h-[min(52vh,520px)] overflow-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div
        className="sticky top-0 z-10 grid border-b border-zinc-200 bg-zinc-50 px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
        style={{
          gridTemplateColumns: 'minmax(120px,1.2fr) 120px 120px 120px 100px 72px',
        }}
      >
        <span className="pl-1">Datei</span>
        <span>Erstellt</span>
        <span>Geändert</span>
        <span>EXIF</span>
        <span>Tag</span>
        <span>Status</span>
      </div>
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((vi) => {
          const row = rows[vi.index]!;
          const b = badgeFor(row.status);
          return (
            <div
              key={row.path}
              className="absolute left-0 top-0 grid w-full items-center border-b border-zinc-100 px-2 text-xs hover:bg-zinc-50 dark:border-zinc-800/80 dark:hover:bg-zinc-800/50"
              style={{
                height: `${vi.size}px`,
                transform: `translateY(${vi.start}px)`,
                gridTemplateColumns:
                  'minmax(120px,1.2fr) 120px 120px 120px 100px 72px',
              }}
              title={row.errorMessage ?? row.path}
            >
              <span className="truncate pl-1 font-mono text-zinc-800 dark:text-zinc-200">
                {row.relPath}
              </span>
              <span className="truncate text-zinc-600 dark:text-zinc-400">
                {formatMs(row.fileCreatedMs)}
              </span>
              <span className="truncate text-zinc-600 dark:text-zinc-400">
                {formatMs(row.fileModifiedMs)}
              </span>
              <span className="truncate text-zinc-600 dark:text-zinc-400">
                {formatIso(row.exifDateIso)}
              </span>
              <span className="truncate text-zinc-500 dark:text-zinc-500">
                {row.exifSourceTag ?? '—'}
              </span>
              <span>
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${b.className}`}
                >
                  {b.text}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
