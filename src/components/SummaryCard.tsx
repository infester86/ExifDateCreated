import type { ApplySummary } from '@shared/types';

type Props = {
  summary: ApplySummary;
  dryRun: boolean;
  onDismiss: () => void;
};

export function SummaryCard({ summary, dryRun, onDismiss }: Props) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/40">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="font-semibold text-emerald-900 dark:text-emerald-100">
          {dryRun ? 'Vorschau abgeschlossen' : 'Fertig'}
        </h3>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-emerald-700 underline hover:no-underline dark:text-emerald-300"
        >
          Schließen
        </button>
      </div>
      <ul className="list-inside list-disc space-y-1 text-emerald-900/90 dark:text-emerald-100/90">
        {dryRun ? (
          <li>Dateien in Vorschau: {summary.skipped}</li>
        ) : (
          <li>Geändert: {summary.changed}</li>
        )}
        <li>Fehler: {summary.errors}</li>
      </ul>
      {summary.platformNote ? (
        <p className="mt-3 border-t border-emerald-200 pt-3 text-xs text-emerald-800 dark:border-emerald-800 dark:text-emerald-200/90">
          {summary.platformNote}
        </p>
      ) : null}
    </div>
  );
}
