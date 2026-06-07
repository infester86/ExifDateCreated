import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ApplyProgressEvent,
  ApplySummary,
  ExtensionFlags,
  PlatformMeta,
  ScanRow,
} from '@shared/types';

function getApi() {
  return typeof window !== 'undefined' ? window.electronAPI : undefined;
}

export function useExifSync() {
  const [folderPath, setFolderPath] = useState<string | null>(null);
  const [recursive, setRecursive] = useState(true);
  const [extensions, setExtensions] = useState<ExtensionFlags>({
    jpg: true,
    jpeg: true,
    rw2: true,
  });
  const [dryRun, setDryRun] = useState(false);
  const [rows, setRows] = useState<ScanRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const [applying, setApplying] = useState(false);
  const [platformMeta, setPlatformMeta] = useState<PlatformMeta | null>(null);
  const [progress, setProgress] = useState<ApplyProgressEvent | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [summary, setSummary] = useState<ApplySummary | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const isElectron = typeof window !== 'undefined' && getApi() != null;

  useEffect(() => {
    const api = getApi();
    if (!api) return;
    void api
      .getPlatformMeta()
      .then(setPlatformMeta)
      .catch((e: unknown) => {
        console.error('[getPlatformMeta]', e);
        setPlatformMeta({
          isLinux: false,
          hint: '',
        });
      });
  }, []);

  const pickFolder = useCallback(async () => {
    const api = getApi();
    if (!api) return;
    const p = await api.selectFolder();
    setFolderPath(p);
    setRows([]);
    setSummary(null);
    setScanError(null);
    setLogs([]);
  }, []);

  const scan = useCallback(async () => {
    const api = getApi();
    if (!folderPath || !api) return;
    setScanning(true);
    setScanError(null);
    setSummary(null);
    setLogs([]);
    try {
      const result = await api.scanFolder({
        folderPath,
        recursive,
        extensions,
      });
      setRows(result);
    } catch (e) {
      setScanError(e instanceof Error ? e.message : String(e));
    } finally {
      setScanning(false);
    }
  }, [folderPath, recursive, extensions]);

  const applyTargets = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.exifDateIso &&
          (r.status === 'would-change' || r.status === 'linux-mtime-only')
      ),
    [rows]
  );

  const apply = useCallback(async () => {
    const api = getApi();
    if (applyTargets.length === 0 || !api) return;
    setApplying(true);
    setSummary(null);
    setProgress(null);
    setLogs([]);
    const items = applyTargets.map((r) => ({
      path: r.path,
      exifDateIso: r.exifDateIso!,
    }));
    const unsub = api.onApplyProgress((ev) => {
      if (ev.kind === 'progress') {
        setProgress(ev);
      }
      if (ev.kind === 'log' && ev.message) {
        const line = ev.file ? `${ev.file}: ${ev.message}` : ev.message;
        setLogs((prev) => [...prev.slice(-400), line]);
      }
    });
    try {
      const s = await api.applyDates({ items, dryRun });
      setSummary(s);
      if (!dryRun && s.errors === 0 && folderPath) {
        const refreshed = await api.scanFolder({
          folderPath,
          recursive,
          extensions,
        });
        setRows(refreshed);
      }
    } catch (e) {
      setLogs((prev) => [
        ...prev,
        `Fehler: ${e instanceof Error ? e.message : String(e)}`,
      ]);
    } finally {
      unsub();
      setApplying(false);
      setProgress(null);
    }
  }, [applyTargets, dryRun, folderPath, recursive, extensions]);

  const clearSummary = useCallback(() => setSummary(null), []);

  return {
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
    applyTargetsCount: applyTargets.length,
    clearSummary,
  };
}
