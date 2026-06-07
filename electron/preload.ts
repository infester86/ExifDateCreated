import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type {
  ApplyOptions,
  ApplyProgressEvent,
  ApplySummary,
  PlatformMeta,
  ScanOptions,
  ScanRow,
} from '../shared/types';

contextBridge.exposeInMainWorld('electronAPI', {
  getPlatformMeta: (): Promise<PlatformMeta> =>
    ipcRenderer.invoke('app:getPlatformMeta') as Promise<PlatformMeta>,

  selectFolder: (): Promise<string | null> =>
    ipcRenderer.invoke('dialog:selectFolder') as Promise<string | null>,

  scanFolder: (opts: ScanOptions): Promise<ScanRow[]> =>
    ipcRenderer.invoke('scan:folder', opts) as Promise<ScanRow[]>,

  applyDates: (opts: ApplyOptions): Promise<ApplySummary> =>
    ipcRenderer.invoke('apply:dates', opts) as Promise<ApplySummary>,

  onApplyProgress: (callback: (ev: ApplyProgressEvent) => void): (() => void) => {
    const listener = (_e: IpcRendererEvent, data: ApplyProgressEvent) => {
      callback(data);
    };
    ipcRenderer.on('apply:progress', listener);
    return () => {
      ipcRenderer.removeListener('apply:progress', listener);
    };
  },
});
