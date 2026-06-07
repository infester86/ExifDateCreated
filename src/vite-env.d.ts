/// <reference types="vite/client" />

import type {
  ApplyOptions,
  ApplyProgressEvent,
  ApplySummary,
  PlatformMeta,
  ScanOptions,
  ScanRow,
} from '@shared/types';

export {};

declare global {
  interface Window {
    /** Present only when running inside Electron with preload. */
    electronAPI?: {
      getPlatformMeta: () => Promise<PlatformMeta>;
      selectFolder: () => Promise<string | null>;
      scanFolder: (opts: ScanOptions) => Promise<ScanRow[]>;
      applyDates: (opts: ApplyOptions) => Promise<ApplySummary>;
      onApplyProgress: (cb: (ev: ApplyProgressEvent) => void) => () => void;
    };
  }
}
