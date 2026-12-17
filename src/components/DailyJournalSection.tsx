import { useMemo, useState } from 'react';
import {
  JOURNAL_PROMPTS,
  MOOD_OPTIONS,
  QUOTES,
} from '../data/breatheData';
import type { JournalMap } from '../types/breathe';
import { TiltCard } from './TiltCard';

interface DailyJournalSectionProps {
  onAddXP: (pts: number) => void;
}

const dateKey = (d: Date) => d.toLocaleDateString('en-CA');

function loadJournalLog(): JournalMap {
  try {
    const raw = localStorage.getItem('bhLog');
    return raw ? (JSON.parse(raw) as JournalMap) : {};
  } catch {
    return {};
  }
}

export function DailyJournalSection({ onAddXP }: DailyJournalSectionProps) {
  const [quote, setQuote] = useState(() => {
    const day = Math.floor(Date.now() / 86400000);
    return QUOTES[day % QUOTES.length];
  });
  const [selectedMood, setSelectedMood] = useState(MOOD_OPTIONS[0]);
  const [journalText, setJournalText] = useState(() => {
    try {
      return localStorage.getItem('breatheJournalToday') || '';
    } catch {
      return '';
    }
  });
  const [journalLog, setJournalLog] = useState<JournalMap>(() =>
    loadJournalLog()
  );
  const [statusMsg, setStatusMsg] = useState('');

  const streakCount = useMemo(() => {
    let n = 0;
    const d = new Date();
    if (!journalLog[dateKey(d)]) d.setDate(d.getDate() - 1);
    while (journalLog[dateKey(d)]) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }, [journalLog]);

  const sortedHistoryKeys = useMemo(
    () => Object.keys(journalLog).sort().reverse(),
    [journalLog]
  );

  const handleNewQuote = () => {
    const next = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    setQuote(next);
  };

  const handleCopyQuote = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(quote);
        setStatusMsg('המשפט הועתק ללוח ✓');
      }
    } catch {
      setStatusMsg('לא ניתן להעתיק בדפדפן זה.');
    }
  };

  const handleInsertPrompt = () => {
    const p =
      JOURNAL_PROMPTS[Math.floor(Math.random() * JOURNAL_PROMPTS.length)];
    setJournalText((prev) => `${prev ? `${prev}\n` : ''}${p}\n`);
  };

  const handleSaveJournal = () => {
    const trimmed = journalText.trim();
    if (!trimmed) {
      setStatusMsg('כתוב משהו קודם.');
      return;
    }
    const updated: JournalMap = {
      ...journalLog,
      [dateKey(new Date())]: { text: trimmed, mood: selectedMood },
    };
    setJournalLog(updated);
    try {
      localStorage.setItem('bhLog', JSON.stringify(updated));
      localStorage.setItem('breatheJournalToday', trimmed);
      setStatusMsg('נשמר בהצלחה ✓ (+25 XP)');
      onAddXP(25);
    } catch {
      setStatusMsg('הדפדפן לא מאפשר שמירה.');
    }
  };

  const handleClearJournal = () => {
    setJournalText('');
    try {
      localStorage.removeItem('breatheJournalToday');
    } catch {
      // Ignore
    }
    setStatusMsg('התיבה נוקתה.');
  };

  const handleExportJournal = () => {
    const lines = Object.keys(journalLog)
      .sort()
      .map((k) => {
        const entry = journalLog[k];
        return typeof entry === 'object'
          ? `[${k}] (${entry.mood})\n${entry.text}\n`
          : `[${k}]\n${entry}\n`;
      })
      .join('\n---\n');
    const blob = new Blob([lines || 'היומן עדיין ריק.'], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'BreatheHub-Journal.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="daily"
      className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto"
    >
      <div className="flex flex-wrap justify-between items-end gap-3 pb-3.5 mb-7 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-2xl sm:text-3xl font-black">
            יומן יומי + משפט חזק
          </h2>
          <span className="text-xs font-extrabold text-[var(--lime)]">
            · חי
          </span>
        </div>
        <span className="text-sm text-[var(--muted)]">
          מוטיבציה שמתחלפת · מעקב מצב רוח אישי
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-6">
        <TiltCard className="p-7 text-center flex flex-col justify-between bg-gradient-to-br from-[#102018]/90 to-[#0a100d]/95">
          <div className="text-sm text-[var(--muted)] font-bold">
            🔥 משפט היום
          </div>
          <blockquote className="text-xl sm:text-2xl font-extrabold bh-grad-text leading-relaxed my-6 min-h-[85px] flex items-center justify-center">
            {quote}
          </blockquote>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleNewQuote}
              className="bh-grad-bg min-h-[42px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all whitespace-nowrap"
            >
              🔄 עוד משפט חזק
            </button>
            <button
              type="button"
              onClick={handleCopyQuote}
              className="bg-white/10 text-[var(--text)] min-h-[42px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer hover:bg-white/15 transition-all whitespace-nowrap"
            >
              📋 העתק
            </button>
          </div>
        </TiltCard>

        <TiltCard className="p-6 sm:p-7">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="text-lg font-extrabold text-[var(--lime)]">
              יומן אישי
            </h3>
            <button
              type="button"
              onClick={handleInsertPrompt}
              className="bh-grad-bg min-h-[38px] px-3.5 py-1.5 rounded-xl font-extrabold text-xs cursor-pointer hover:brightness-110 transition-all whitespace-nowrap"
            >
              💡 שאלה לכתיבה
            </button>
          </div>

          <div className="flex flex-wrap gap-2 my-3">
            {MOOD_OPTIONS.map((mood) => (
              <button
                key={mood}
                type="button"
                onClick={() => setSelectedMood(mood)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  selectedMood === mood
                    ? 'bh-grad-bg border-transparent'
                    : 'bg-white/5 border-[var(--border)] text-[var(--text)] hover:border-[var(--lime)]'
                }`}
              >
                {mood}
              </button>
            ))}
          </div>

          <textarea
            value={journalText}
            onChange={(e) => setJournalText(e.target.value)}
            placeholder="היום הצלחתי לעצור כי... / הרגשתי... / מחר אני בוחר..."
            aria-label="כתיבה ביומן האישי"
            className="w-full min-h-[130px] bg-black/45 border border-[var(--border)] rounded-2xl text-[var(--text)] p-3.5 text-sm sm:text-base resize-y my-2 focus:outline-none focus:border-[var(--lime)]"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveJournal}
              className="bh-grad-bg min-h-[42px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all whitespace-nowrap"
            >
              שמור ✓
            </button>
            <button
              type="button"
              onClick={handleClearJournal}
              className="bg-white/10 text-[var(--text)] min-h-[42px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer hover:bg-white/15 transition-all whitespace-nowrap"
            >
              נקה תיבה
            </button>
            <button
              type="button"
              onClick={handleExportJournal}
              className="bg-cyan-400/20 text-[var(--accent)] min-h-[42px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:bg-cyan-400/30 transition-all whitespace-nowrap"
            >
              ⬇ ייצא לקובץ
            </button>
          </div>

          <p className="mt-3 font-extrabold text-[var(--accent)] text-sm font-tabular">
            🔥 ימים רצופים ביומן: {streakCount}
          </p>
          {statusMsg && (
            <p className="mt-1 text-sm text-[var(--lime)] font-semibold">
              {statusMsg}
            </p>
          )}

          {sortedHistoryKeys.length > 0 && (
            <div className="mt-3.5 max-h-[190px] overflow-y-auto grid gap-2 pr-0.5">
              {sortedHistoryKeys.map((k) => {
                const entry = journalLog[k];
                const text = typeof entry === 'object' ? entry.text : entry;
                const mood = typeof entry === 'object' ? entry.mood : '📝';
                return (
                  <div
                    key={k}
                    className="bg-white/5 border border-[var(--border)] rounded-xl p-3 text-xs sm:text-sm"
                  >
                    <div className="flex justify-between text-[var(--lime)] font-bold text-xs mb-1">
                      <span className="font-tabular">{k}</span>
                      <span>{mood}</span>
                    </div>
                    <div className="whitespace-pre-wrap text-[var(--text)]/90">
                      {text}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TiltCard>
      </div>
    </section>
  );
}
