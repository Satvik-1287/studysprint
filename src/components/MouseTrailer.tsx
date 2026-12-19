import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  Droplets,
  Flame,
  Pencil,
  PenLine,
  Search,
  Settings,
  Timer,
  Trash2,
} from 'lucide-react';

type CursorKind =
  | 'default'
  | 'pointer'
  | 'timer'
  | 'streak'
  | 'water'
  | 'edit'
  | 'delete'
  | 'settings'
  | 'alert'
  | 'chart'
  | 'search'
  | 'calendar'
  | 'input';

function detectCursorKind(target: EventTarget | null): CursorKind {
  if (!(target instanceof Element)) return 'default';

  const tagged = target.closest('[data-cursor]');
  if (tagged) {
    const val = tagged.getAttribute('data-cursor') as CursorKind | null;
    if (val) return val;
  }

  const interactive = target.closest(
    'button, a, select, input, textarea, [role="button"], [role="tab"], [role="switch"], [role="radio"]',
  );
  if (!interactive) return 'default';

  const label = (
    interactive.getAttribute('aria-label') ||
    interactive.textContent ||
    ''
  ).toLowerCase();

  if (interactive.tagName === 'INPUT' || interactive.tagName === 'TEXTAREA') {
    const type = interactive.getAttribute('type') || '';
    if (type === 'search') return 'search';
    if (type === 'date') return 'calendar';
    return 'input';
  }

  if (label.includes('delete') || label.includes('clear')) return 'delete';
  if (label.includes('edit')) return 'edit';
  if (label.includes('setting')) return 'settings';
  if (label.includes('streak')) return 'streak';
  if (
    label.includes('timer') ||
    label.includes('focus') ||
    label.includes('start') ||
    label.includes('pause')
  ) {
    return 'timer';
  }
  if (label.includes('goal') || label.includes('water')) return 'water';
  if (label.includes('search')) return 'search';

  return 'pointer';
}

function renderKindIcon(kind: CursorKind) {
  const cls = 'h-4 w-4 text-black';
  switch (kind) {
    case 'timer':
      return <Timer className={cls} />;
    case 'streak':
      return <Flame className={cls} />;
    case 'water':
      return <Droplets className={cls} />;
    case 'edit':
      return <Pencil className={cls} />;
    case 'delete':
      return <Trash2 className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    case 'alert':
      return <Bell className={cls} />;
    case 'chart':
      return <BarChart3 className={cls} />;
    case 'search':
      return <Search className={cls} />;
    case 'calendar':
      return <Calendar className={cls} />;
    case 'input':
      return <PenLine className="h-3.5 w-3.5 text-black" />;
    case 'pointer':
      return <ArrowUpRight className={cls} />;
    default:
      return null;
  }
}

export function MouseTrailer() {
  const [enabled, setEnabled] = useState(false);
  const [kind, setKind] = useState<CursorKind>('default');

  const nodeRef = useRef<HTMLDivElement>(null);
  const targetPos = useRef({ x: -100, y: -100 });
  const currentPos = useRef({ x: -100, y: -100 });
  const visibleRef = useRef(false);
  const scaleRef = useRef(0.36);

  useEffect(() => {
    const checkEligibility = () => {
      const finePointer =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      const largeEnough = window.innerWidth >= 768 && window.innerHeight >= 500;
      const reducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setEnabled(Boolean(finePointer && largeEnough && !reducedMotion));
    };

    checkEligibility();
    window.addEventListener('resize', checkEligibility);
    return () => window.removeEventListener('resize', checkEligibility);
  }, []);

  useEffect(() => {
    const targetScale = kind === 'default' ? 0.36 : kind === 'input' ? 0.78 : 1;
    scaleRef.current = targetScale;
  }, [kind]);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    let currentScale = scaleRef.current;

    const tick = () => {
      currentPos.current.x += (targetPos.current.x - currentPos.current.x) * 0.45;
      currentPos.current.y += (targetPos.current.y - currentPos.current.y) * 0.45;
      const desiredScale = visibleRef.current ? scaleRef.current : 0.15;
      currentScale += (desiredScale - currentScale) * 0.24;

      if (nodeRef.current) {
        nodeRef.current.style.transform = `translate3d(${currentPos.current.x}px, ${currentPos.current.y}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const handleMove = (e: MouseEvent) => {
      targetPos.current.x = e.clientX;
      targetPos.current.y = e.clientY;
      if (!visibleRef.current) {
        currentPos.current.x = e.clientX;
        currentPos.current.y = e.clientY;
        visibleRef.current = true;
        if (nodeRef.current) {
          nodeRef.current.style.opacity = '1';
        }
      }
      const nextKind = detectCursorKind(e.target);
      setKind((prev) => (prev === nextKind ? prev : nextKind));
    };

    const handleLeave = () => {
      if (visibleRef.current) {
        visibleRef.current = false;
        if (nodeRef.current) {
          nodeRef.current.style.opacity = '0';
        }
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isExpanded = kind !== 'default';

  return (
    <div
      ref={nodeRef}
      aria-hidden="true"
      style={{ opacity: 0, willChange: 'transform, opacity' }}
      className="pointer-events-none fixed top-0 left-0 z-[110] flex h-11 w-11 items-center justify-center rounded-full bg-white mix-blend-difference transition-opacity duration-300 ease-out"
    >
      {isExpanded && renderKindIcon(kind)}
    </div>
  );
}
