import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'node:path';
import type { ApplyOptions, ScanOptions } from '../shared/types';
import {
  applyDates,
  scanFolder,
  setOperationsAllowed,
  shutdownExifTool,
} from './exif';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  const devUrl = process.env.VITE_DEV_SERVER_URL;

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 780,
    minWidth: 800,
    minHeight: 560,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (devUrl) {
    void mainWindow.loadURL(devUrl);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    const indexHtml = path.join(__dirname, '../../dist/index.html');
    void mainWindow.loadFile(indexHtml);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  setOperationsAllowed(false);
  await shutdownExifTool();
});

ipcMain.handle('app:getPlatformMeta', () => {
  const isLinux = process.platform === 'linux';
  return {
    isLinux,
    hint: isLinux
      ? 'Unter Linux kann die Erstellungszeit der Datei oft nicht gesetzt werden; die Änderungszeit wird an das EXIF-Datum angeglichen.'
      : '',
  };
});

ipcMain.handle('dialog:selectFolder', async () => {
  try {
    const win = BrowserWindow.getFocusedWindow() ?? mainWindow;
    const opts = { properties: ['openDirectory' as const] };
    const { canceled, filePaths } =
      win != null
        ? await dialog.showOpenDialog(win, opts)
        : await dialog.showOpenDialog(opts);
    if (canceled || filePaths.length === 0) return null;
    return filePaths[0]!;
  } catch (e) {
    throw ipcError('[dialog:selectFolder]', e);
  }
});

function ipcError(prefix: string, err: unknown): Error {
  console.error(prefix, err);
  return err instanceof Error ? err : new Error(`${prefix} ${String(err)}`);
}

ipcMain.handle('scan:folder', async (_evt, opts: ScanOptions) => {
  try {
    return await scanFolder(opts);
  } catch (e) {
    throw ipcError('[scan:folder]', e);
  }
});

ipcMain.handle('apply:dates', async (event, opts: ApplyOptions) => {
  try {
    return await applyDates(opts, (ev) => {
      event.sender.send('apply:progress', ev);
    });
  } catch (e) {
    throw ipcError('[apply:dates]', e);
  }
});
