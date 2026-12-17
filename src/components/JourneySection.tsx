import { useState } from 'react';
import { LEVEL_NAMES } from '../data/breatheData';
import { burstConfetti } from '../utils/audioEngine';
import { TiltCard } from './TiltCard';

interface JourneySectionProps {
  xp: number;
  cleanDays: number;
  lastCleanDate: string;
  onCheckInCleanDay: () => boolean;
  onResetCleanDays: () => void;
}

export function JourneySection({
  xp,
  cleanDays,
  onCheckInCleanDay,
  onResetCleanDays,
}: JourneySectionProps) {
  const [statusMessage, setStatusMessage] = useState('');

  const level = Math.floor(xp / 100) + 1;
  const progress = xp % 100;
  const levelTitle = LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)];

  const handleCheckIn = () => {
    const added = onCheckInCleanDay();
    if (added) {
      burstConfetti();
      setStatusMessage('יום נוסף נרשם לזכותך! +30 XP');
    } else {
      setStatusMessage('כבר סימנת ניצחון להיום – אלוף!');
    }
  };

  const handleReset = () => {
    onResetCleanDays();
    setStatusMessage('דף חדש ונקי. כל רגע אפשר להתחיל מחדש.');
  };

  return (
    <section
      id="journey"
      className="py-14 px-4 sm:px-6 max-w-[1180px] mx-auto"
    >
      <TiltCard className="p-6 sm:p-7 grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-6 items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-sm mb-2">
            <span className="text-[var(--muted)] font-semibold">
              פרופיל אישי במכשיר
            </span>
            <span aria-hidden="true" className="text-[var(--muted)]">
              ·
            </span>
            <span className="text-[var(--lime)] font-black">
              דרגה {level}: {levelTitle}
            </span>
          </div>

          <h2 className="text-2xl font-black mb-2">מד הכוח וההתמדה שלך</h2>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            כל מחזור נשימה (+15 XP), הרגל יומי (+10 XP), שורה ביומן (+25 XP) וניצחון במשחק (+20 XP) בונים את המומנטום שלך.
          </p>

          <div className="h-3 bg-white/10 rounded-full overflow-hidden my-3">
            <div
              className="h-full bh-grad-bg rounded-full transition-all duration-500"
              style={{ width: `${Math.max(6, progress)}%` }}
            />
          </div>

          <div className="flex justify-between text-xs sm:text-sm text-[var(--accent)] font-bold font-tabular">
            <span>{xp} XP סה״כ</span>
            <span>הדרגה הבאה בעוד {100 - progress} XP</span>
          </div>
        </div>

        <div className="bg-black/35 border border-[var(--border)] rounded-2xl p-5 text-center">
          <div className="text-sm text-[var(--muted)] mb-1">
            ימים רצופים של בחירה מודעת
          </div>
          <div className="font-tabular text-5xl font-black bh-grad-text leading-none my-1">
            {cleanDays}
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={handleCheckIn}
              className="bh-grad-bg min-h-[42px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all whitespace-nowrap"
            >
              ✓ סימנתי ניצחון היום
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="bg-white/10 text-[var(--text)] min-h-[42px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer hover:bg-white/15 transition-all whitespace-nowrap"
            >
              איפוס יום 0
            </button>
          </div>
          {statusMessage && (
            <p className="text-xs text-[var(--lime)] font-bold mt-2.5">
              {statusMessage}
            </p>
          )}
        </div>
      </TiltCard>
    </section>
  );
}
