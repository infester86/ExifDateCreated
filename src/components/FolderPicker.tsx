type Props = {
  folderPath: string | null;
  onPick: () => void;
  disabled?: boolean;
};

export function FolderPicker({ folderPath, onPick, disabled }: Props) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={onPick}
        disabled={disabled}
        className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-500 dark:hover:bg-emerald-400"
      >
        Verzeichnis wählen…
      </button>
      <div className="min-w-0 flex-1 truncate rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
        {folderPath ?? 'Kein Ordner gewählt'}
      </div>
    </div>
  );
}
