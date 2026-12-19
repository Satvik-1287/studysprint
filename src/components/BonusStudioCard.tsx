import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  Plus,
  Trash2,
} from 'lucide-react';
import { diffCalendarDays, formatDisplayDate } from '../lib/dates';
import { validateExamInput } from '../lib/validation';
import type {
  CoachSuggestion,
  ExamCountdown,
  ExamFormInput,
  ExamValidationErrors,
} from '../types/study';
import { TiltCard } from './TiltCard';

interface BonusStudioCardProps {
  suggestions: CoachSuggestion[];
  exams: ExamCountdown[];
  hasSessions: boolean;
  todayStr: string;
  onStartFocusWith: (payload: { subject?: string; minutes?: number }) => void;
  onAddExam: (exam: { title: string; subject: string; examDate: string }) => void;
  onDeleteExam: (examId: string) => void;
}

type BonusTab = 'coach' | 'exams';

const PRIORITY_STYLES: Record<CoachSuggestion['priority'], string> = {
  High: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  Medium: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  'Keep Up': 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
};

export function BonusStudioCard({
  suggestions,
  exams,
  hasSessions,
  todayStr,
  onStartFocusWith,
  onAddExam,
  onDeleteExam,
}: BonusStudioCardProps) {
  const [activeTab, setActiveTab] = useState<BonusTab>('exams');

  const [examForm, setExamForm] = useState<ExamFormInput>({
    title: '',
    subject: '',
    examDate: '',
  });
  const [examErrors, setExamErrors] = useState<ExamValidationErrors>({});

  const sortedExams = [...exams]
    .map((exam) => ({
      exam,
      daysUntil: diffCalendarDays(todayStr, exam.examDate),
    }))
    .sort((a, b) => a.daysUntil - b.daysUntil);

  const handleExamSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateExamInput(examForm, todayStr);
    if (!res.valid || !res.sanitized) {
      setExamErrors(res.errors);
      return;
    }
    onAddExam(res.sanitized);
    setExamForm({ title: '', subject: '', examDate: '' });
    setExamErrors({});
  };

  return (
    <TiltCard
      id="bonus-studio"
      ariaLabel="Study tools"
      maxTiltDeg={1.5}
      className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
          Exams &amp; Coach
        </h2>
      </div>

      <div
        role="tablist"
        aria-label="Study tools"
        className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exams'}
          onClick={() => setActiveTab('exams')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 transition-colors cursor-pointer ${
            activeTab === 'exams'
              ? 'bg-red-600 text-white'
              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5 shrink-0" />
          <span>Exams ({exams.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'coach'}
          onClick={() => setActiveTab('coach')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 transition-colors cursor-pointer ${
            activeTab === 'coach'
              ? 'bg-red-600 text-white'
              : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
          }`}
        >
          <BrainCircuit className="h-3.5 w-3.5 shrink-0" />
          <span>Coach</span>
        </button>
      </div>

      {/* Tab 1: Exams */}
      {activeTab === 'exams' && (
        <div className="mt-3 space-y-3" role="tabpanel" aria-label="Exam Countdown">
          <form onSubmit={handleExamSubmit} noValidate className="space-y-2 rounded-lg border border-neutral-100 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-neutral-900/60">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <input
                  type="text"
                  aria-label="Exam title"
                  placeholder="Exam title"
                  value={examForm.title}
                  onChange={(e) => {
                    setExamForm((p) => ({ ...p, title: e.target.value }));
                    if (examErrors.title) setExamErrors((p) => ({ ...p, title: undefined }));
                  }}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-black dark:text-white"
                />
                {examErrors.title && (
                  <p role="alert" className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                    {examErrors.title}
                  </p>
                )}
              </div>

              <div>
                <input
                  type="text"
                  aria-label="Exam subject"
                  placeholder="Subject"
                  value={examForm.subject}
                  onChange={(e) => {
                    setExamForm((p) => ({ ...p, subject: e.target.value }));
                    if (examErrors.subject) setExamErrors((p) => ({ ...p, subject: undefined }));
                  }}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-black dark:text-white"
                />
                {examErrors.subject && (
                  <p role="alert" className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                    {examErrors.subject}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              <div className="flex-1">
                <input
                  type="date"
                  aria-label="Exam date"
                  value={examForm.examDate}
                  onChange={(e) => {
                    setExamForm((p) => ({ ...p, examDate: e.target.value }));
                    if (examErrors.examDate) setExamErrors((p) => ({ ...p, examDate: undefined }));
                  }}
                  className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-black dark:text-white"
                />
                {examErrors.examDate && (
                  <p role="alert" className="mt-1 text-[11px] text-red-600 dark:text-red-400">
                    {examErrors.examDate}
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="btn-interactive inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </form>

          {sortedExams.length === 0 ? (
            <p className="py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
              No exams scheduled.
            </p>
          ) : (
            <ul className="space-y-2">
              {sortedExams.map(({ exam, daysUntil }) => {
                const isPast = daysUntil < 0;
                const badgeText =
                  daysUntil === 0
                    ? 'Today'
                    : daysUntil > 0
                      ? `D-${daysUntil}`
                      : `${Math.abs(daysUntil)}d ago`;

                return (
                  <li
                    key={exam.id}
                    className="animate-pop-in flex items-center justify-between gap-2 rounded-lg border border-neutral-100 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-neutral-900/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-tabular rounded px-1.5 py-0.5 text-[11px] font-bold ${
                            isPast
                              ? 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                              : daysUntil <= 3
                                ? 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                          }`}
                        >
                          {badgeText}
                        </span>
                        <span className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                          {exam.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                        {exam.subject} · {formatDisplayDate(exam.examDate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label={`Delete exam ${exam.title}`}
                      className="btn-interactive rounded-md p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Tab 2: Study Coach */}
      {activeTab === 'coach' && (
        <div className="mt-3 space-y-2.5" role="tabpanel" aria-label="Study Coach">
          {!hasSessions ? (
            <p className="rounded-lg border border-dashed border-neutral-200 py-6 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
              Log a session to see study suggestions.
            </p>
          ) : (
            suggestions.map((item) => (
              <div
                key={item.id}
                className="animate-pop-in rounded-lg border border-neutral-100 bg-neutral-50 p-3 space-y-1.5 dark:border-neutral-800 dark:bg-neutral-900/70"
              >
                <span
                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    PRIORITY_STYLES[item.priority]
                  }`}
                >
                  {item.priority}
                </span>
                <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">{item.rationale}</p>
                {item.actionLabel && (
                  <button
                    type="button"
                    onClick={() =>
                      onStartFocusWith({
                        subject: item.actionSubject,
                        minutes: item.actionMinutes,
                      })
                    }
                    className="btn-interactive inline-flex items-center gap-1 pt-0.5 text-xs font-semibold text-red-600 hover:underline dark:text-red-400 cursor-pointer"
                  >
                    {item.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </TiltCard>
  );
}
