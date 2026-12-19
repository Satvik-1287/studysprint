import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Info,
  TrendingDown,
} from 'lucide-react';
import type { AlertSeverity, SmartAlert } from '../types/study';
import { TiltCard } from './TiltCard';
import { WaterGlass } from './WaterGlass';

interface SmartAlertsBannerProps {
  alerts: SmartAlert[];
  weeklyGoalPercent: number;
  onQuickLogSubject: (subject: string) => void;
}

const SEVERITY_STYLES: Record<
  AlertSeverity,
  {
    container: string;
    icon: string;
    button: string;
  }
> = {
  danger: {
    container:
      'border-red-300 bg-red-50/90 text-red-950 dark:border-red-900/70 dark:bg-neutral-950 dark:text-red-100',
    icon: 'text-red-600 dark:text-red-500',
    button:
      'bg-red-600 text-white hover:bg-red-700',
  },
  warning: {
    container:
      'border-amber-300 bg-amber-50/85 text-amber-950 dark:border-amber-900/60 dark:bg-neutral-950 dark:text-amber-100',
    icon: 'text-amber-600 dark:text-amber-400',
    button:
      'bg-red-600 text-white hover:bg-red-700',
  },
  info: {
    container:
      'border-neutral-200 bg-white text-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100',
    icon: 'text-red-600 dark:text-red-500',
    button:
      'bg-red-600 text-white hover:bg-red-700',
  },
  success: {
    container:
      'border-emerald-300 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/60 dark:bg-neutral-950 dark:text-emerald-100',
    icon: 'text-emerald-600 dark:text-emerald-400',
    button:
      'bg-emerald-600 text-white hover:bg-emerald-700',
  },
};

function renderAlertVisual(alert: SmartAlert, iconClass: string, weeklyGoalPercent: number) {
  if (alert.kind === 'goal') {
    return <WaterGlass percent={weeklyGoalPercent} size="sm" />;
  }
  if (alert.kind === 'inactivity') return <AlertTriangle className={`h-4 w-4 shrink-0 ${iconClass}`} />;
  if (alert.kind === 'confidence') return <TrendingDown className={`h-4 w-4 shrink-0 ${iconClass}`} />;
  if (alert.kind === 'exam') return <CalendarClock className={`h-4 w-4 shrink-0 ${iconClass}`} />;
  if (alert.severity === 'success') return <CheckCircle2 className={`h-4 w-4 shrink-0 ${iconClass}`} />;
  return <Info className={`h-4 w-4 shrink-0 ${iconClass}`} />;
}

export function SmartAlertsBanner({
  alerts,
  weeklyGoalPercent,
  onQuickLogSubject,
}: SmartAlertsBannerProps) {
  if (alerts.length === 0) return null;

  return (
    <section aria-label="Reminders" className="space-y-2">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {alerts.map((alert) => {
          const style = SEVERITY_STYLES[alert.severity];
          return (
            <TiltCard
              key={alert.id}
              maxTiltDeg={2.5}
              className={`rounded-xl border px-4 py-3 ${style.container}`}
            >
              <div
                data-testid={`alert-${alert.id}`}
                data-cursor="alert"
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="shrink-0">
                    {renderAlertVisual(alert, style.icon, weeklyGoalPercent)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug">{alert.message}</p>
                    {alert.detail && (
                      <p className="mt-0.5 text-xs opacity-75">{alert.detail}</p>
                    )}
                  </div>
                </div>

                {alert.actionSubject && (
                  <button
                    type="button"
                    onClick={() => onQuickLogSubject(alert.actionSubject!)}
                    className={`btn-interactive inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${style.button}`}
                  >
                    Focus
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </TiltCard>
          );
        })}
      </div>
    </section>
  );
}
