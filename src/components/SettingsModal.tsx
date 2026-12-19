import { useEffect, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import type { ThemeMode } from '../types/study';

interface SettingsModalProps {
  open: boolean;
  theme: ThemeMode;
  demoMode: boolean;
  soundEnabled: boolean;
  onClose: () => void;
  onToggleTheme: (next: ThemeMode) => void;
  onToggleDemoMode: (next: boolean) => void;
  onToggleSound: (next: boolean) => void;
  onResetDemoData: () => void;
  onExportData: () => void;
  onClearCurrentWorkspace: () => void;
}

export function SettingsModal({
  open,
  theme,
  demoMode,
  soundEnabled,
  onClose,
  onToggleTheme,
  onToggleDemoMode,
  onToggleSound,
  onResetDemoData,
  onExportData,
  onClearCurrentWorkspace,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClear(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isDark = theme === 'dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <h2 id="settings-modal-title" className="text-base font-bold text-neutral-900 dark:text-white">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Dark Mode Toggle */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-red-400">
                {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                  Dark Mode
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Switch between light and pitch-black dark theme
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Toggle dark mode"
              onClick={() => onToggleTheme(isDark ? 'light' : 'dark')}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                isDark ? 'bg-red-600' : 'bg-neutral-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  isDark ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Sound Effects Toggle */}
          <div className="flex items-center justify-between gap-4 border-t border-neutral-100 pt-4 dark:border-neutral-800">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-red-400">
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                  Sound Effects
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Clicks, notifications, and timer completion chime
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label="Toggle sound effects"
              onClick={() => onToggleSound(!soundEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                soundEnabled ? 'bg-red-600' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Demo Mode Toggle */}
          <div className="flex items-start justify-between gap-4 border-t border-neutral-100 pt-4 dark:border-neutral-800">
            <div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                Demo Mode
              </p>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Shows sample sessions and exams. Turn off for a clean personal workspace.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              aria-label="Toggle demo mode"
              onClick={() => {
                setConfirmClear(false);
                onToggleDemoMode(!demoMode);
              }}
              className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                demoMode ? 'bg-red-600' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                  demoMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Workspace Actions */}
          <div className="space-y-2 border-t border-neutral-100 pt-4 dark:border-neutral-800">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider dark:text-neutral-400">
              {demoMode ? 'Demo Workspace' : 'Personal Workspace'}
            </p>

            <div className="flex flex-col gap-2">
              {demoMode && (
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmClear(false);
                  }}
                  className="btn-interactive flex w-full items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-red-500" />
                  Reset Demo Data
                </button>
              )}

              <button
                type="button"
                onClick={onExportData}
                className="btn-interactive flex w-full items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-emerald-500" />
                Export Data (JSON)
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!confirmClear) {
                    setConfirmClear(true);
                    return;
                  }
                  onClearCurrentWorkspace();
                  setConfirmClear(false);
                }}
                className={`btn-interactive flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  confirmClear
                    ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                    : 'border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/60'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmClear ? 'Click again to confirm clearing' : 'Clear Current Data'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
