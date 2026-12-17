import { useEffect, useRef, useState } from 'react';
import {
  BALANCE_LIBRARY,
  COMPASS_TASKS,
  DAILY_HABITS,
  IMAGE_ASSETS,
  LIBRARY_CATEGORIES_META,
} from '../data/breatheData';
import type { LibraryCategory } from '../types/breathe';
import { burstConfetti } from '../utils/audioEngine';
import { TiltCard } from './TiltCard';

interface BalanceLibrarySectionProps {
  onAddXP: (pts: number) => void;
}

const getTodayHabitKey = () =>
  `bh-h-${new Date().toLocaleDateString('sv')}`;

export function BalanceLibrarySection({ onAddXP }: BalanceLibrarySectionProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [activeCat, setActiveCat] = useState<LibraryCategory>('גוף');
  const [searchQuery, setSearchQuery] = useState('');
  const [compassTask, setCompassTask] = useState('פעולה קטנה אחת להיום');
  const [doneHabits, setDoneHabits] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(getTodayHabitKey());
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(getTodayHabitKey(), JSON.stringify(doneHabits));
    } catch {
      // Ignore storage failures
    }
  }, [doneHabits]);

  const openModal = (cat?: LibraryCategory) => {
    if (cat) setActiveCat(cat);
    setSearchQuery('');
    dialogRef.current?.showModal();
  };

  const closeModal = () => {
    dialogRef.current?.close();
  };

  const toggleHabit = (habit: string) => {
    const adding = !doneHabits.includes(habit);
    const updated = adding
      ? [...doneHabits, habit]
      : doneHabits.filter((h) => h !== habit);
    setDoneHabits(updated);
    if (adding) {
      onAddXP(10);
      if (updated.length === DAILY_HABITS.length) {
        burstConfetti();
      }
    }
  };

  const pickCompass = () => {
    const idx = Math.floor(Math.random() * COMPASS_TASKS.length);
    setCompassTask(COMPASS_TASKS[idx]);
  };

  const trimmedQuery = searchQuery.trim();
  const filteredEntries: { title: string; body: string }[] = [];

  (Object.keys(BALANCE_LIBRARY) as LibraryCategory[]).forEach((cat) => {
    BALANCE_LIBRARY[cat].forEach((entry) => {
      if (trimmedQuery) {
        if (
          entry.title.includes(trimmedQuery) ||
          entry.body.includes(trimmedQuery)
        ) {
          filteredEntries.push(entry);
        }
      } else if (cat === activeCat) {
        filteredEntries.push(entry);
      }
    });
  });

  const habitPct = (doneHabits.length / DAILY_HABITS.length) * 100;

  return (
    <section
      id="library"
      className="relative max-w-[1180px] mx-auto my-6 px-5 sm:px-8 py-12 rounded-[28px] border border-[var(--border-strong)] overflow-hidden text-center shadow-2xl"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center opacity-25 pointer-events-none"
        style={{ backgroundImage: `url(${IMAGE_ASSETS.mindfulDeck})` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[var(--bg)]/70 via-[var(--bg)]/85 to-[var(--bg)]/95 pointer-events-none"
      />

      <div className="relative z-10">
        <h2 className="text-3xl font-black text-[var(--lime)] mb-2">
          ספריית האיזון
        </h2>
        <p className="text-[var(--text)]/85 max-w-[600px] mx-auto text-sm sm:text-base">
          גוף, נפש, אופי וצמיחה. ידע תמציתי, מדויק וללא רעש מיותר – במקום אחד.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 my-6">
          {LIBRARY_CATEGORIES_META.map((cat) => (
            <TiltCard
              key={cat.id}
              onClick={() => openModal(cat.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openModal(cat.id);
                }
              }}
              className="p-4 sm:p-5 text-center cursor-pointer"
            >
              <div className="text-3xl mb-1.5">{cat.icon}</div>
              <h3 className="text-lg font-extrabold text-[var(--lime)]">
                {cat.id}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
                {cat.subtitle}
              </p>
            </TiltCard>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openModal()}
          className="bh-grad-bg min-h-[46px] px-6 py-2.5 rounded-full font-extrabold text-sm sm:text-base cursor-pointer hover:-translate-y-0.5 transition-transform shadow-lg"
        >
          📚 פתח וחקור את הספרייה המלאה
        </button>

        <div className="mt-8 pt-6 border-t border-[var(--border)]">
          <h3 className="text-lg font-extrabold text-[var(--lime)] mb-1.5">
            המצפן היומי
          </h3>
          <p
            aria-live="polite"
            className="text-lg font-bold min-h-[30px] mb-3 text-[var(--text)]"
          >
            {compassTask}
          </p>
          <button
            type="button"
            onClick={pickCompass}
            className="bg-[var(--card-solid)] text-[var(--text)] border border-[var(--border)] min-h-[42px] px-5 py-2 rounded-full font-extrabold text-sm cursor-pointer hover:border-[var(--lime)] transition-colors"
          >
            🎲 תן לי משימה להיום
          </button>
        </div>

        <div className="mt-7">
          <p className="text-sm text-[var(--muted)] mb-3">
            ההרגלים של היום (נשמרים רק במכשיר שלך)
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {DAILY_HABITS.map((habit) => {
              const active = doneHabits.includes(habit);
              return (
                <button
                  key={habit}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleHabit(habit)}
                  className={`min-h-[42px] px-5 py-2 rounded-full font-extrabold text-sm border transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bh-grad-bg border-transparent shadow-md'
                      : 'bg-[var(--card-solid)] text-[var(--text)] border-[var(--border)] hover:border-[var(--lime)]'
                  }`}
                >
                  {active ? `✓ ${habit}` : habit}
                </button>
              );
            })}
          </div>

          <div className="max-w-[420px] mx-auto mt-4">
            <div className="h-3 bg-white/10 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bh-grad-bg rounded-full transition-all duration-500"
                style={{ width: `${habitPct}%` }}
              />
            </div>
            <p className="text-sm text-[var(--lime)] font-bold font-tabular">
              {doneHabits.length} מתוך {DAILY_HABITS.length} הושלמו היום
              {doneHabits.length === DAILY_HABITS.length ? ' 🎉 כל הכבוד!' : ''}
            </p>
          </div>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label="ספריית האיזון"
        className="w-[min(780px,94vw)] max-h-[88vh] m-auto p-6 rounded-3xl border border-[var(--border-strong)] bg-[#0a100d]/95 backdrop-blur-xl text-[var(--text)] text-right shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >
        <div className="flex justify-between items-center mb-3 gap-3">
          <strong className="text-xl text-[var(--lime)]">
            📚 ספריית האיזון
          </strong>
          <button
            type="button"
            onClick={closeModal}
            className="bg-[var(--card-solid)] text-[var(--text)] border border-[var(--border)] min-h-[40px] px-4 py-1.5 rounded-full font-bold text-sm cursor-pointer hover:border-[var(--lime)]"
          >
            סגור ✕
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {(Object.keys(BALANCE_LIBRARY) as LibraryCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={!trimmedQuery && activeCat === cat}
              onClick={() => {
                setActiveCat(cat);
                setSearchQuery('');
              }}
              className={`min-h-[40px] px-4 py-1.5 rounded-full font-bold text-sm border cursor-pointer transition-colors ${
                !trimmedQuery && activeCat === cat
                  ? 'bh-grad-bg border-transparent'
                  : 'bg-[var(--card-solid)] text-[var(--text)] border-[var(--border)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="חיפוש מהיר: שינה, דופמין, משמעת, עסק..."
          aria-label="חיפוש בספריית האיזון"
          className="w-full px-4 py-3 rounded-xl bg-[var(--card-solid)] text-[var(--text)] border border-[var(--border)] mb-3 focus:outline-none focus:border-[var(--lime)]"
        />

        <div className="divide-y divide-[var(--border)]">
          {filteredEntries.length === 0 ? (
            <p className="py-4 text-[var(--muted)]">
              לא נמצא. נסה מילה אחרת.
            </p>
          ) : (
            filteredEntries.map((entry) => (
              <details
                key={entry.title}
                open={Boolean(trimmedQuery)}
                className="py-3 leading-relaxed"
              >
                <summary className="cursor-pointer font-extrabold text-[var(--lime)] text-base">
                  {entry.title}
                </summary>
                <p className="mt-2 text-sm sm:text-base text-[var(--text)]/90">
                  {entry.body}
                </p>
              </details>
            ))
          )}
        </div>

        <p className="text-xs sm:text-sm mt-5 text-[var(--muted)] leading-relaxed">
          מידע כללי, לא ייעוץ רפואי, נפשי או פיננסי. לקריאה נוספת:{' '}
          <a
            href="https://www.who.int"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] underline"
          >
            ארגון הבריאות העולמי
          </a>
          ,{' '}
          <a
            href="https://www.cdc.gov/sleep"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] underline"
          >
            CDC: שינה
          </a>
          ,{' '}
          <a
            href="https://ods.od.nih.gov"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent)] underline"
          >
            NIH: תוספים
          </a>
          . במצוקה: ער״ן 1201.
        </p>
      </dialog>
    </section>
  );
}
