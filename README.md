# EXIF Date Created

**EXIF Date Created** ist eine Desktop-Anwendung für Windows, macOS und Linux. Sie liest die für Fotos typischen EXIF-Zeitstempel (**`DateTimeOriginal`**, mit Fallback auf **`CreateDate`** bzw. **`MediaCreateDate`**) und setzt damit die **Erstellungs-** und **Änderungszeit** der gewählten Dateien im Dateisystem. Unterstützt werden **JPEG/JPG** und **Panasonic RW2**.

Technisch basiert die App auf **Electron** mit einer Oberfläche aus **Vite** und **React**; Metadaten und Schreiben der Zeitstempel erfolgen über das gebündelte **ExifTool** ([exiftool-vendored](https://www.npmjs.com/package/exiftool-vendored)).

## Voraussetzungen

- **Node.js 20+** (empfohlen für Toolchain und Tailwind CSS v4)

## Hinweis: Vibecode-Projekt

Dieses Projekt ist ein **Vibecode-Projekt**: Konzept und Implementierung sind im Rahmen von **Vibecoding** (KI-unterstützte Softwareentwicklung) entstanden.

## CI / Artefakte

Auf GitHub Actions wird für **Linux**, **macOS** und **Windows** gebaut (`npm run dist`). Die Installationspakete liegen als Workflow-Artefakte unter dem jeweiligen Lauf vor (Ordner `release/` mit z. B. AppImage/deb, DMG, NSIS-Setup).

## Entwicklung

```bash
npm install
npm run dev
```

- Renderer: Vite (`http://127.0.0.1:5173`)
- Main/Preload: `tsc --watch` nach `dist-electron/`

## Build

```bash
npm run build
npm run dist
```

Installer liegen unter `release/`.

### Windows: Pack ohne Code-Signing

Für `electron-builder` ist `signAndEditExecutable: false` gesetzt, damit lokale Builds ohne Entwickler-Modus für Symlinks durchlaufen.

### Tests

```bash
npm test
npm run test:smoke
```

- **`npm test`**: Vitest-Unit-Tests (u. a. EXIF-/Scan-Logik in `electron/exif-logic.ts`).
- **`npm run test:smoke`**: Prüft, dass **exiftool-vendored** startet und eine Version meldet.

## Linux

Auf vielen Linux-Dateisystemen lässt sich die **Erstellungszeit** nicht setzen; die App passt dann mindestens die **Änderungszeit** an. Hinweis erscheint in der Oberfläche.

## Technik (Stand)

| Bereich | Pakete / Konfiguration |
|--------|-------------------------|
| Desktop | Electron, electron-builder (`package.json` → `build`) |
| UI | React, Vite, Tailwind CSS **v4** (`src/index.css` mit `@import "tailwindcss"`, `postcss.config.cjs` mit `@tailwindcss/postcss`) |
| EXIF | **exiftool-vendored** (gebündeltes ExifTool) |
| Packaging | `asarUnpack` für `exiftool-vendored.*` (siehe `package.json` → `build`) |

TypeScript: Renderer (`tsconfig.json`) und Electron-Main (`tsconfig.electron.json`, `module`/`moduleResolution` **Node16**).
