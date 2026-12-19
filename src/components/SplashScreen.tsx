import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { WaterGlass } from './WaterGlass';

interface SplashScreenProps {
  visible: boolean;
  fadingOut: boolean;
  goalPercent: number;
}

export function SplashScreen({ visible, fadingOut, goalPercent }: SplashScreenProps) {
  const [fillLevel, setFillLevel] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setFillLevel(0);
    const fillTimer = window.setTimeout(() => {
      setFillLevel(goalPercent > 0 ? Math.max(goalPercent, 65) : 75);
    }, 180);
    return () => window.clearTimeout(fillTimer);
  }, [visible, goalPercent]);

  if (!visible) return null;

  return (
    <div
      data-testid="splash-screen"
      aria-label="Loading StudySprint"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-neutral-50 text-neutral-900 transition-opacity duration-400 dark:bg-black dark:text-white ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle warm radial glow behind splash centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-red-600/15 blur-3xl"
      />

      <div className="relative flex flex-col items-center gap-5 px-6 text-center">
        {/* Cozy animated Logo */}
        <div className="animate-splash-logo flex h-16 w-16 items-center justify-center rounded-2xl bg-red-600 text-white shadow-xl shadow-red-600/30">
          <Clock className="h-8 w-8" />
        </div>

        {/* Brand Name revealing */}
        <h1 className="animate-splash-text font-brand whitespace-nowrap text-3xl font-extrabold tracking-tight sm:text-4xl">
          StudySprint
        </h1>

        {/* Water Glass filling smoothly */}
        <div className="animate-splash-glass mt-1 flex flex-col items-center gap-2">
          <WaterGlass percent={fillLevel} size="lg" />
        </div>
      </div>
    </div>
  );
}
