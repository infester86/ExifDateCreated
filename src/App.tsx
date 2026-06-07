import { useCallback } from 'react';
import { scanRowsToCsv } from './lib/format';
import { useExifSync } from './hooks/useExifSync';
import { FileTable } from './components/FileTable';
import { FolderPicker } from './components/FolderPicker';
import { OptionsPanel } from './components/OptionsPanel';
import { ProgressBar } from './components/ProgressBar';
import { SummaryCard } from './components/SummaryCard';

function exportCsv(rows: Parameters<typeof scanRowsToCsv>[0]) {
  const csv = scanRowsToCsv(rows);
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `exif-scan-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const {
    isElectron,
    folderPath,
    recursive,
    setRecursive,
    extensions,
    setExtensions,
    dryRun,
    setDryRun,
    rows,
    scanning,
    applying,
    platformMeta,
    progress,
    logs,
    summary,
    scanError,
    pickFolder,
    scan,
    apply,
    applyTargetsCount,
    clearSummary,
  } = useExifSync();

  if (!isElectron) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-zinc-600">
        <p>
          Diese Oberfläche läuft in <strong>Electron</strong>. Bitte{' '}
          <code className="rounded bg-zinc-200 px-1 py-0.5 dark:bg-zinc-800">
            npm run dev
          </code>{' '}
          verwenden.
        </p>
      </div>
    );
  }

  const busy = scanning || applying;

  const onExport = useCallback(() => {
    if (rows.length) exportCsv(rows);
  }, [rows]);

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-zinc-200 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          EXIF Date Created
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
          Datei-Erstellungs- und Änderungszeit aus EXIF (
          <code className="text-xs">DateTimeOriginal</code> usw.) für JPG und
          Panasonic RW2 setzen — für chronologische Sortierung in Videos.
        </p>
        {platformMeta?.isLinux && platformMeta.hint ? (
          <p className="mt-3 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-100">
            <strong>Hinweis:</strong> {platformMeta.hint}
          </p>
        ) : null}
      </header>

      <main className="flex flex-1 flex-col gap-4 overflow-hidden p-4">
        <FolderPicker folderPath={folderPath} onPick={pickFolder} disabled={busy} />

        <OptionsPanel
          recursive={recursive}
          onRecursive={setRecursive}
          extensions={extensions}
          onExtensions={setExtensions}
          dryRun={dryRun}
          onDryRun={setDryRun}
          disabled={busy}
        />

        {scanError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {scanError}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!folderPath || busy}
            onClick={() => void scan()}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {scanning ? 'Scanne…' : 'Scannen'}
          </button>
          <button
            type="button"
            disabled={applyTargetsCount === 0 || busy}
            onClick={() => void apply()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            {applying
              ? dryRun
                ? 'Vorschau…'
                : 'Übernehme…'
              : dryRun
                ? `Vorschau (${applyTargetsCount})`
                : `Übernehmen (${applyTargetsCount})`}
          </button>
          <button
            type="button"
            disabled={rows.length === 0 || busy}
            onClick={onExport}
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            CSV exportieren
          </button>
          <span className="text-xs text-zinc-500">
            {rows.length > 0 ? `${rows.length} Datei(en)` : null}
          </span>
        </div>

        {summary ? (
          <SummaryCard summary={summary} dryRun={dryRun} onDismiss={clearSummary} />
        ) : null}

        {applying && progress && progress.total > 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <ProgressBar
              current={progress.current}
              total={progress.total}
              label={progress.file ? progress.file.split(/[/\\]/).pop() : 'Fortschritt'}
            />
          </div>
        ) : null}

        {logs.length > 0 ? (
          <div className="max-h-28 overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-2 font-mono text-[10px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            {logs.slice(-80).map((line, i) => (
              <div key={`${i}-${line.slice(0, 24)}`}>{line}</div>
            ))}
          </div>
        ) : null}

        <div className="min-h-0 flex-1">
          <FileTable
            rows={rows}
            emptyMessage={
              folderPath
                ? 'Noch nicht gescannt — auf „Scannen“ klicken.'
                : 'Ordner wählen und scannen.'
            }
          />
        </div>
      </main>
    </div>
  );
}
