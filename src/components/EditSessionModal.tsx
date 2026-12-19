import { useEffect, useState, type FormEvent } from 'react';
import { Save, X } from 'lucide-react';
import { getTodayDateString } from '../lib/dates';
import { validateSessionInput, type SanitizedSessionValues } from '../lib/validation';
import type { SessionFormInput, SessionValidationErrors, StudySession } from '../types/study';

interface EditSessionModalProps {
  session: StudySession | null;
  onClose: () => void;
  onSave: (sessionId: string, updated: SanitizedSessionValues) => void;
}

export function EditSessionModal({ session, onClose, onSave }: EditSessionModalProps) {
  const [form, setForm] = useState<SessionFormInput>({
    date: '',
    subject: '',
    topic: '',
    minutes: '',
    confidence: 3,
  });
  const [errors, setErrors] = useState<SessionValidationErrors>({});

  useEffect(() => {
    if (!session) return;
    setForm({
      date: session.date,
      subject: session.subject,
      topic: session.topic,
      minutes: String(session.minutes),
      confidence: session.confidence,
    });
    setErrors({});
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [session, onClose]);

  if (!session) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateSessionInput(form, getTodayDateString());
    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      return;
    }
    onSave(session.id, result.sanitized);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between gap-2">
          <h3 id="edit-session-title" className="text-base font-bold text-neutral-900 dark:text-white">
            Edit Session
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="edit-date" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Date
            </label>
            <input
              id="edit-date"
              type="date"
              value={form.date}
              onChange={(e) => {
                setForm((p) => ({ ...p, date: e.target.value }));
                if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
              }}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
            />
            {errors.date && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.date}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="edit-subject" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Subject
            </label>
            <input
              id="edit-subject"
              type="text"
              value={form.subject}
              onChange={(e) => {
                setForm((p) => ({ ...p, subject: e.target.value }));
                if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
              }}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
            />
            {errors.subject && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.subject}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="edit-topic" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Topic / Note <span className="font-normal text-neutral-400">(optional)</span>
            </label>
            <input
              id="edit-topic"
              type="text"
              value={form.topic}
              onChange={(e) => {
                setForm((p) => ({ ...p, topic: e.target.value }));
                if (errors.topic) setErrors((p) => ({ ...p, topic: undefined }));
              }}
              className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
            />
            {errors.topic && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.topic}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="edit-minutes" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Minutes studied
            </label>
            <input
              id="edit-minutes"
              type="number"
              min="1"
              max="1440"
              step="1"
              value={form.minutes}
              onChange={(e) => {
                setForm((p) => ({ ...p, minutes: e.target.value }));
                if (errors.minutes) setErrors((p) => ({ ...p, minutes: undefined }));
              }}
              className="font-tabular mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
            />
            {errors.minutes && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.minutes}
              </p>
            )}
          </div>

          <div>
            <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Confidence (1–5)
            </span>
            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setForm((p) => ({ ...p, confidence: val }));
                    if (errors.confidence) setErrors((p) => ({ ...p, confidence: undefined }));
                  }}
                  className={`btn-interactive font-tabular rounded-lg border py-2 text-sm font-bold cursor-pointer ${
                    form.confidence === val
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
            {errors.confidence && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.confidence}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-interactive rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-interactive inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
