export function formatMs(ms: number | null): string {
  if (ms == null) return '—';
  try {
    return new Date(ms).toLocaleString('de-DE', {
      dateStyle: 'short',
      timeStyle: 'medium',
    });
  } catch {
    return '—';
  }
}

export function formatIso(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('de-DE', {
      dateStyle: 'short',
      timeStyle: 'medium',
    });
  } catch {
    return iso;
  }
}

function q(cell: string): string {
  return `"${String(cell).replace(/"/g, '""')}"`;
}

export function scanRowsToCsv(rows: import('@shared/types').ScanRow[]): string {
  const header = [
    'Pfad',
    'Erstellt (Datei)',
    'Geändert (Datei)',
    'EXIF Datum',
    'EXIF Tag',
    'Status',
    'Fehler',
  ];
  const headerLine = header.map((h) => q(h)).join(',');
  const lines = rows.map((r) =>
    [
      r.path,
      r.fileCreatedMs != null ? new Date(r.fileCreatedMs).toISOString() : '',
      new Date(r.fileModifiedMs).toISOString(),
      r.exifDateIso ?? '',
      r.exifSourceTag ?? '',
      r.status,
      r.errorMessage ?? '',
    ]
      .map((cell) => q(String(cell)))
      .join(',')
  );
  return [headerLine, ...lines].join('\n');
}
