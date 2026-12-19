import {
  CalendarClock,
  CheckCircle2,
  Database,
  Download,
  Droplets,
  Flame,
  Moon,
  Pencil,
  RotateCcw,
  Sun,
  Timer,
  Trash2,
  Undo2,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export type ToastTone =
  | 'session-add'
  | 'timer-save'
  | 'session-edit'
  | 'session-delete'
  | 'session-undo'
  | 'goal-update'
  | 'theme-dark'
  | 'theme-light'
  | 'demo-on'
  | 'demo-off'
  | 'sound-on'
  | 'sound-off'
  | 'export'
  | 'reset'
  | 'clear'
  | 'exam-add'
  | 'exam-delete'
  | 'streak';

export interface AppNotification {
  id: number;
  tone: ToastTone;
  title: string;
  detail?: string;
  canUndo?: boolean;
  durationMs?: number;
}

interface ActionToastProps {
  notification: AppNotification | null;
  onUndo?: () => void;
  onDismiss: () => void;
}

const TONE_CLASSES: Record<ToastTone, { box: string; iconWrap: string }> = {
  'session-add': {
    box: 'border-emerald-300 bg-white text-neutral-900 dark:border-emerald-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  'timer-save': {
    box: 'border-emerald-300 bg-white text-neutral-900 dark:border-emerald-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  'session-edit': {
    box: 'border-amber-300 bg-white text-neutral-900 dark:border-amber-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  'session-delete': {
    box: 'border-red-300 bg-white text-neutral-900 dark:border-red-900/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
  'session-undo': {
    box: 'border-emerald-300 bg-white text-neutral-900 dark:border-emerald-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  'goal-update': {
    box: 'border-sky-300 bg-white text-neutral-900 dark:border-sky-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  'theme-dark': {
    box: 'border-neutral-700 bg-black text-white',
    iconWrap: 'bg-red-600/20 text-red-400',
  },
  'theme-light': {
    box: 'border-neutral-300 bg-white text-neutral-900',
    iconWrap: 'bg-amber-400/20 text-amber-600',
  },
  'demo-on': {
    box: 'border-red-300 bg-white text-neutral-900 dark:border-red-900/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
  'demo-off': {
    box: 'border-emerald-300 bg-white text-neutral-900 dark:border-emerald-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  'sound-on': {
    box: 'border-emerald-300 bg-white text-neutral-900 dark:border-emerald-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  'sound-off': {
    box: 'border-neutral-300 bg-white text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-neutral-500/15 text-neutral-600 dark:text-neutral-300',
  },
  export: {
    box: 'border-emerald-300 bg-white text-neutral-900 dark:border-emerald-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  reset: {
    box: 'border-red-300 bg-white text-neutral-900 dark:border-red-900/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
  clear: {
    box: 'border-red-300 bg-white text-neutral-900 dark:border-red-900/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
  'exam-add': {
    box: 'border-red-300 bg-white text-neutral-900 dark:border-red-900/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-red-500/15 text-red-600 dark:text-red-400',
  },
  'exam-delete': {
    box: 'border-amber-300 bg-white text-neutral-900 dark:border-amber-800/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  streak: {
    box: 'border-orange-300 bg-white text-neutral-900 dark:border-orange-900/80 dark:bg-neutral-950 dark:text-white',
    iconWrap: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  },
};

function renderToneIcon(tone: ToastTone) {
  const cls = 'h-4 w-4';
  switch (tone) {
    case 'session-add':
      return <CheckCircle2 className={cls} />;
    case 'timer-save':
      return <Timer className={cls} />;
    case 'session-edit':
      return <Pencil className={cls} />;
    case 'session-delete':
    case 'clear':
    case 'exam-delete':
      return <Trash2 className={cls} />;
    case 'session-undo':
      return <Undo2 className={cls} />;
    case 'goal-update':
      return <Droplets className={cls} />;
    case 'theme-dark':
      return <Moon className={cls} />;
    case 'theme-light':
      return <Sun className={cls} />;
    case 'demo-on':
      return <Database className={cls} />;
    case 'demo-off':
      return <UserCheck className={cls} />;
    case 'sound-on':
      return <Volume2 className={cls} />;
    case 'sound-off':
      return <VolumeX className={cls} />;
    case 'export':
      return <Download className={cls} />;
    case 'reset':
      return <RotateCcw className={cls} />;
    case 'exam-add':
      return <CalendarClock className={cls} />;
    case 'streak':
      return <Flame className={cls} />;
  }
}

export function ActionToast({ notification, onUndo, onDismiss }: ActionToastProps) {
  if (!notification) return null;

  const style = TONE_CLASSES[notification.tone];

  return (
    <div
      role="status"
      data-testid="action-toast"
      className="fixed top-3 left-1/2 z-[85] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 sm:top-4"
    >
      <div
        className={`animate-toast-upward flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-[0_14px_34px_-6px_rgba(0,0,0,0.45),0_0_0_1px_rgba(0,0,0,0.12)] dark:shadow-[0_14px_38px_-6px_rgba(255,255,255,0.28),0_0_0_1px_rgba(255,255,255,0.22)] ${style.box}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}>
            {renderToneIcon(notification.tone)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold">{notification.title}</p>
            {notification.detail && (
              <p className="truncate text-[11px] opacity-75">{notification.detail}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {notification.canUndo && onUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="btn-interactive inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <Undo2 className="h-3 w-3" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
