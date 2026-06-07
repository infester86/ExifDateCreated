import type { ExtensionFlags } from '@shared/types';

type Props = {
  recursive: boolean;
  onRecursive: (v: boolean) => void;
  extensions: ExtensionFlags;
  onExtensions: (v: ExtensionFlags) => void;
  dryRun: boolean;
  onDryRun: (v: boolean) => void;
  disabled?: boolean;
};

function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 dark:border-zinc-600 dark:bg-zinc-800"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-zinc-700 dark:text-zinc-200">{label}</span>
    </label>
  );
}

export function OptionsPanel({
  recursive,
  onRecursive,
  extensions,
  onExtensions,
  dryRun,
  onDryRun,
  disabled,
}: Props) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Optionen
      </h2>
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:gap-x-8">
        <div className="flex flex-col gap-2">
          <Toggle
            label="Unterordner einbeziehen"
            checked={recursive}
            onChange={onRecursive}
            disabled={disabled}
          />
          <Toggle
            label="Nur Vorschau (keine Dateien ändern)"
            checked={dryRun}
            onChange={onDryRun}
            disabled={disabled}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-zinc-500">Dateitypen</span>
          <Toggle
            label=".jpg"
            checked={extensions.jpg}
            onChange={(jpg) => onExtensions({ ...extensions, jpg })}
            disabled={disabled}
          />
          <Toggle
            label=".jpeg"
            checked={extensions.jpeg}
            onChange={(jpeg) => onExtensions({ ...extensions, jpeg })}
            disabled={disabled}
          />
          <Toggle
            label=".rw2 (Panasonic)"
            checked={extensions.rw2}
            onChange={(rw2) => onExtensions({ ...extensions, rw2 })}
            disabled={disabled}
          />
        </div>
      </div>
    </div>
  );
}
