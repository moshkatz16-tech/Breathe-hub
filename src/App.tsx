import { useCallback, useEffect, useState } from 'react';
import { BalanceLibrarySection } from './components/BalanceLibrarySection';
import { BreathingAndUrgeSection } from './components/BreathingAndUrgeSection';
import { Canvas3DBackground } from './components/Canvas3DBackground';
import { DailyJournalSection } from './components/DailyJournalSection';
import { FocusGamesSection } from './components/FocusGamesSection';
import { GoogleDriveSection } from './components/GoogleDriveSection';
import { JourneySection } from './components/JourneySection';
import { VideosAndCommunitySections } from './components/VideosAndCommunitySections';
import {
  IMAGE_ASSETS,
  THEMES,
  WHATSAPP_DIRECT_URL,
  WHATSAPP_GROUP_URL,
} from './data/breatheData';
import type { AmbientSoundId, JournalMap, ThemeId } from './types/breathe';
import {
  setAmbientVolume,
  startAmbientSound,
  stopAmbientSound,
} from './utils/audioEngine';

const THEME_IDS: ThemeId[] = ['emerald', 'ocean', 'sunset', 'violet'];

export default function App() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem('bhTheme') as ThemeId | null;
      return saved && THEME_IDS.includes(saved) ? saved : 'emerald';
    } catch {
      return 'emerald';
    }
  });

  const [xp, setXp] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('bhXP') || '0', 10);
    } catch {
      return 0;
    }
  });

  const [cleanDays, setCleanDays] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('bhCleanDays') || '0', 10);
    } catch {
      return 0;
    }
  });

  const [lastCleanDate, setLastCleanDate] = useState<string>(() => {
    try {
      return localStorage.getItem('bhCleanLastDate') || '';
    } catch {
      return '';
    }
  });

  const [breathPulseEnergy, setBreathPulseEnergy] = useState(0);
  const [restoreNonce, setRestoreNonce] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundDrawerOpen, setSoundDrawerOpen] = useState(false);
  const [activeSound, setActiveSound] = useState<AmbientSoundId | null>(null);
  const [ambientVol, setAmbientVolState] = useState(0.4);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('bhTheme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const denom = h.scrollHeight - window.innerHeight || 1;
      setScrollPct(Math.min(100, Math.max(0, (window.scrollY / denom) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setSoundDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopAmbientSound();
    };
  }, []);

  const handleAddXP = useCallback((pts: number) => {
    setXp((prev) => {
      const next = prev + pts;
      try {
        localStorage.setItem('bhXP', String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handleCheckInCleanDay = useCallback(() => {
    const today = new Date().toLocaleDateString('en-CA');
    if (lastCleanDate === today) {
      return false;
    }
    const nextDays = cleanDays + 1;
    setCleanDays(nextDays);
    setLastCleanDate(today);
    try {
      localStorage.setItem('bhCleanDays', String(nextDays));
      localStorage.setItem('bhCleanLastDate', today);
    } catch {
      // Ignore
    }
    handleAddXP(30);
    return true;
  }, [cleanDays, lastCleanDate, handleAddXP]);

  const handleResetCleanDays = useCallback(() => {
    setCleanDays(0);
    setLastCleanDate('');
    try {
      localStorage.setItem('bhCleanDays', '0');
      localStorage.removeItem('bhCleanLastDate');
    } catch {
      // Ignore
    }
  }, []);

  const handleRestoreFromDrive = useCallback(
    (data: {
      xp?: number;
      cleanDays?: number;
      lastCleanDate?: string;
      theme?: ThemeId;
      journalLog?: JournalMap;
      journalToday?: string;
      habitsToday?: string[];
    }) => {
      if (typeof data.xp === 'number') {
        setXp(data.xp);
        try {
          localStorage.setItem('bhXP', String(data.xp));
        } catch {
          // Ignore
        }
      }
      if (typeof data.cleanDays === 'number') {
        setCleanDays(data.cleanDays);
        try {
          localStorage.setItem('bhCleanDays', String(data.cleanDays));
        } catch {
          // Ignore
        }
      }
      if (typeof data.lastCleanDate === 'string') {
        setLastCleanDate(data.lastCleanDate);
        try {
          if (data.lastCleanDate) {
            localStorage.setItem('bhCleanLastDate', data.lastCleanDate);
          }
        } catch {
          // Ignore
        }
      }
      if (data.theme && THEME_IDS.includes(data.theme)) {
        setTheme(data.theme);
      }
      try {
        if (data.journalLog) {
          localStorage.setItem('bhLog', JSON.stringify(data.journalLog));
        }
        if (typeof data.journalToday === 'string') {
          localStorage.setItem('breatheJournalToday', data.journalToday);
        }
        if (Array.isArray(data.habitsToday)) {
          const habitKey = `bh-h-${new Date().toLocaleDateString('sv')}`;
          localStorage.setItem(habitKey, JSON.stringify(data.habitsToday));
        }
      } catch {
        // Ignore
      }
      setRestoreNonce((n) => n + 1);
    },
    []
  );

  const cycleTheme = () => {
    const idx = THEME_IDS.indexOf(theme);
    setTheme(THEME_IDS[(idx + 1) % THEME_IDS.length]);
  };

  const handleToggleAmbient = (id: AmbientSoundId) => {
    const next = startAmbientSound(id, ambientVol);
    setActiveSound(next);
  };

  const handleVolumeChange = (v: number) => {
    setAmbientVolState(v);
    setAmbientVolume(v);
  };

  const level = Math.floor(xp / 100) + 1;

  const ambientOptions: { id: AmbientSoundId; label: string }[] = [
    { id: 'rain', label: '🌧️ גשם ביער' },
    { id: 'ocean', label: '🌊 גלי ים' },
    { id: 'wind', label: '🍃 רוח רגועה' },
    { id: 'tone432', label: '🔔 תדר 432Hz' },
  ];

  return (
    <div className="min-h-screen pb-20 text-[var(--text)] relative">
      {/* Scroll progress bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 right-0 h-[3px] z-50 bh-grad-bg transition-[width] duration-75"
        style={{ width: `${scrollPct}%` }}
      />

      <Canvas3DBackground breathPulseEnergy={breathPulseEnergy} />

      {/* Side Drawer */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
        />
      )}
      <aside
        aria-label="תפריט צד"
        className={`fixed top-0 h-screen w-[min(320px,88vw)] bg-[#0a100d]/95 backdrop-blur-xl border-l border-[var(--border-strong)] z-50 transition-[right] duration-300 p-5 pb-24 overflow-y-auto ${
          menuOpen ? 'right-0' : '-right-[340px]'
        }`}
      >
        <button
          type="button"
          onClick={() => setMenuOpen(false)}
          aria-label="סגור תפריט"
          className="float-left w-10 h-10 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--text)] text-xl cursor-pointer"
        >
          ×
        </button>
        <div className="clear-both" />

        <h3 className="text-[var(--lime)] text-xs font-extrabold mt-5 mb-2">
          אווירה וצבע
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                theme === t.id
                  ? 'border-[var(--lime)] bg-[var(--lime)]/15 text-[var(--lime)]'
                  : 'bg-[var(--card)] border-[var(--border)] text-[var(--text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <h3 className="text-[var(--lime)] text-xs font-extrabold mt-5 mb-2">
          ראשי
        </h3>
        <nav className="grid gap-1">
          {[
            { href: '#', label: '🏠 מסך בית' },
            { href: '#sos', label: '🆘 עצור ונשום + גל הדחף' },
            { href: '#journey', label: '🏆 מד מסע וימים נקיים' },
            { href: '#drive', label: '☁️ שמירה ב-Google Drive' },
            { href: '#daily', label: '📝 יומן + מוטיבציה' },
            { href: '#games', label: '🎮 4 משחקי מיקוד' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex items-center min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm hover:bg-[var(--card-hover)] hover:text-[var(--lime)] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <h3 className="text-[var(--lime)] text-xs font-extrabold mt-5 mb-2">
          תוכן
        </h3>
        <nav className="grid gap-1">
          {[
            { href: '#videos', label: '🎬 סרטונים' },
            { href: '#library', label: '📚 ספריית האיזון' },
            { href: '#knowledge', label: '🧠 ידע ומיינדפולנס' },
            { href: '#masculinity', label: '💪 חיזוק גבריות' },
            { href: '#events', label: '📅 מפגשים וטיולים' },
            { href: '#guides', label: '🛠 כלים מעשיים' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex items-center min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm hover:bg-[var(--card-hover)] hover:text-[var(--lime)] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <h3 className="text-[var(--lime)] text-xs font-extrabold mt-5 mb-2">
          קהילה
        </h3>
        <nav className="grid gap-1">
          <a
            href="#community"
            onClick={() => setMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm hover:bg-[var(--card-hover)] hover:text-[var(--lime)] transition-colors"
          >
            👥 הקהילה שלנו
          </a>
          <a
            href={WHATSAPP_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm hover:bg-[var(--card-hover)] hover:text-[var(--lime)] transition-colors"
          >
            💬 קבוצת וואטסאפ
          </a>
          <a
            href={WHATSAPP_DIRECT_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMenuOpen(false)}
            className="flex items-center min-h-[44px] px-3.5 py-2 rounded-xl font-semibold text-sm hover:bg-[var(--card-hover)] hover:text-[var(--lime)] transition-colors"
          >
            📱 הודעה ישירה
          </a>
        </nav>
      </aside>

      {/* Clean Single-Row Top Header */}
      <header className="sticky top-0 z-30 bg-[#060a08]/80 backdrop-blur-xl border-b border-[var(--border)] px-4 sm:px-[4%] py-2 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#"
          dir="ltr"
          className="flex items-center gap-1.5 font-black text-xl sm:text-2xl tracking-tight whitespace-nowrap shrink-0"
        >
          <span className="text-white">Breathe</span>
          <span className="bh-grad-bg px-2.5 py-0.5 rounded-lg text-base">
            Hub
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[var(--muted)]">
          <a
            href="#sos"
            className="hover:text-[var(--lime)] transition-colors whitespace-nowrap shrink-0"
          >
            סטודיו נשימה
          </a>
          <a
            href="#library"
            className="hover:text-[var(--lime)] transition-colors whitespace-nowrap shrink-0"
          >
            ספריית האיזון
          </a>
          <a
            href="#daily"
            className="hover:text-[var(--lime)] transition-colors whitespace-nowrap shrink-0"
          >
            יומן יומי
          </a>
          <a
            href="#games"
            className="hover:text-[var(--lime)] transition-colors whitespace-nowrap shrink-0"
          >
            משחקי מיקוד
          </a>
          <a
            href="#drive"
            className="hover:text-[var(--lime)] transition-colors whitespace-nowrap shrink-0"
          >
            שמירה בדרייב
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundDrawerOpen((o) => !o)}
            title="צלילי טבע ומיקוד"
            aria-label="מיקסר צלילי טבע"
            className={`w-10 h-10 rounded-xl bg-[var(--card)] border flex items-center justify-center text-lg cursor-pointer transition-all ${
              activeSound
                ? 'border-[var(--accent)] text-[var(--accent)] shadow-[0_0_14px_rgba(34,211,238,0.4)]'
                : 'border-[var(--border)] text-[var(--text)] hover:border-[var(--lime)]'
            }`}
          >
            🎧
          </button>
          <button
            type="button"
            onClick={cycleTheme}
            title="החלף אווירת צבע"
            aria-label="החלף אווירת צבע"
            className="w-10 h-10 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center text-lg cursor-pointer hover:border-[var(--lime)] transition-all"
          >
            🎨
          </button>
          <a
            href="#sos"
            className="bh-warm-bg min-h-[40px] px-4 py-2 rounded-full font-black text-xs sm:text-sm flex items-center whitespace-nowrap shrink-0 shadow-lg hover:scale-105 transition-transform"
          >
            עצור ונשום
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="תפריט"
            className="w-10 h-10 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center text-xl cursor-pointer hover:border-[var(--lime)] transition-all"
          >
            ⋮
          </button>
        </div>
      </header>

      {/* Ambient Soundscape Mixer Drawer */}
      {soundDrawerOpen && (
        <div
          role="region"
          aria-label="מיקסר סאונד"
          className="fixed top-[66px] left-[4%] z-40 bg-[#0a120e]/95 backdrop-blur-xl border border-[var(--border-strong)] rounded-2xl p-4 w-[min(310px,90vw)] shadow-2xl animate-pop-in"
        >
          <div className="flex justify-between items-center mb-2.5">
            <strong className="text-sm text-[var(--lime)]">
              🎧 מיקסר טבע ומיקוד (חי)
            </strong>
            <button
              type="button"
              onClick={() => setSoundDrawerOpen(false)}
              aria-label="סגור מיקסר"
              className="bg-transparent border-0 text-[var(--muted)] cursor-pointer text-lg px-2"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {ambientOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleToggleAmbient(opt.id)}
                className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                  activeSound === opt.id
                    ? 'bh-grad-bg border-transparent'
                    : 'bg-[var(--card)] border-[var(--border)] text-[var(--text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <span>עוצמה:</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambientVol}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="flex-1 accent-[var(--lime)]"
            />
          </label>
        </div>
      )}

      {/* HERO */}
      <section className="relative min-h-[82vh] flex items-center justify-center text-center px-5 py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -inset-4 bg-cover bg-center animate-ken-burns pointer-events-none"
          style={{ backgroundImage: `url(${IMAGE_ASSETS.heroForest})` }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#060a08]/55 via-[#060a08]/70 to-[var(--bg)] pointer-events-none"
        />

        <div
          aria-hidden="true"
          className="absolute w-[min(440px,82vw)] h-[min(440px,82vw)] rounded-full border border-dashed border-[var(--lime)]/25 animate-spin-slow pointer-events-none"
        />

        <div className="relative z-10 max-w-[860px] mx-auto">
          <p className="text-sm sm:text-base font-extrabold text-[var(--lime)] mb-4">
            האלטרנטיבה האמיתית לדחפים ולמסכים · רמה {level} ({xp} XP)
          </p>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black leading-[1.08] mb-5 text-balance drop-shadow-2xl">
            תפסיק לברוח.
            <br />
            <span className="bh-grad-text">תתחיל לנשום.</span>
          </h1>

          <p className="text-base sm:text-xl text-[#dde8e2] max-w-[660px] mx-auto mb-8 leading-relaxed">
            Breathe Hub זה המקום שלך לעצור את הרעש, להחזיר שליטה, ולתעל את האנרגיה לדברים שבאמת בונים אותך. סרטונים, משחקי מיקוד, יומן, ספריית איזון וקהילה – הכל במקום אחד.
          </p>

          <div className="flex flex-wrap justify-center gap-3.5">
            <a
              href="#sos"
              className="bh-grad-bg min-h-[48px] px-7 py-3 rounded-2xl font-extrabold text-base shadow-xl hover:-translate-y-0.5 transition-transform flex items-center whitespace-nowrap"
            >
              🌬️ תתחיל נשימה של דקה
            </a>
            <a
              href="#videos"
              className="bg-[var(--card)] backdrop-blur-md text-[var(--text)] border border-[var(--border-strong)] min-h-[48px] px-7 py-3 rounded-2xl font-extrabold text-base hover:bg-[var(--card-hover)] transition-colors flex items-center whitespace-nowrap"
            >
              ▶ סרטוני תרגול
            </a>
            <a
              href={WHATSAPP_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-br from-[#25D366] to-[#128C7E] text-[#02140c] min-h-[48px] px-7 py-3 rounded-2xl font-extrabold text-base shadow-lg hover:-translate-y-0.5 transition-transform flex items-center whitespace-nowrap"
            >
              💬 הצטרף לקהילה
            </a>
          </div>

          <div className="mt-9 text-sm text-[var(--muted)] font-tabular">
            <strong className="text-[var(--lime)]">3</strong> שיטות נשימה חיות
            <span className="mx-2.5" aria-hidden="true">
              ·
            </span>
            <strong className="text-[var(--lime)]">4</strong> משחקי מיקוד למוח
            <span className="mx-2.5" aria-hidden="true">
              ·
            </span>
            <strong className="text-[var(--lime)]">24</strong> ערכים בספריית האיזון
          </div>
        </div>
      </section>

      <main>
        <BreathingAndUrgeSection
          onAddXP={handleAddXP}
          onBreathEnergyChange={setBreathPulseEnergy}
        />

        <JourneySection
          xp={xp}
          cleanDays={cleanDays}
          lastCleanDate={lastCleanDate}
          onCheckInCleanDay={handleCheckInCleanDay}
          onResetCleanDays={handleResetCleanDays}
        />

        <GoogleDriveSection
          theme={theme}
          xp={xp}
          cleanDays={cleanDays}
          lastCleanDate={lastCleanDate}
          onRestoreState={handleRestoreFromDrive}
        />

        <BalanceLibrarySection key={`lib-${restoreNonce}`} onAddXP={handleAddXP} />

        <DailyJournalSection key={`journal-${restoreNonce}`} onAddXP={handleAddXP} />

        <FocusGamesSection onAddXP={handleAddXP} />

        <VideosAndCommunitySections />
      </main>

      <footer className="bg-[#040705] border-t border-[var(--border)] py-10 px-4 text-center text-[var(--muted)]">
        <div
          dir="ltr"
          className="inline-flex items-center gap-1.5 text-xl font-black mb-2.5"
        >
          <span className="text-white">Breathe</span>
          <span className="bh-grad-bg px-2.5 py-0.5 rounded-md text-sm">
            Hub
          </span>
        </div>
        <p className="text-sm sm:text-base">
          לנשום חופש. לבחור בחיים. להתחבר לעצמך.
        </p>
        <p className="text-xs mt-2 opacity-80">© 2026 Breathe Hub</p>
      </footer>

      {/* Compact Floating Bottom Quick-Nav Dock */}
      <nav
        aria-label="ניווט מהיר"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#080e0b]/90 backdrop-blur-xl border border-[var(--border-strong)] shadow-2xl max-w-[94vw] overflow-x-auto no-scrollbar"
      >
        {[
          { href: '#sos', label: '🌬️ נשימה' },
          { href: '#drive', label: '☁️ דרייב' },
          { href: '#library', label: '📚 ספרייה' },
          { href: '#daily', label: '📝 יומן' },
          { href: '#games', label: '🎮 משחקים' },
          { href: '#videos', label: '🎬 סרטונים' },
          { href: '#events', label: '📅 מפגשים' },
          { href: '#community', label: '👥 קהילה' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="text-[var(--muted)] hover:text-[#03100a] hover:bg-[var(--lime)] text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap transition-colors"
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* Floating WhatsApp Direct Button */}
      <a
        href={WHATSAPP_DIRECT_URL}
        target="_blank"
        rel="noopener noreferrer"
        title="וואטסאפ ישיר"
        aria-label="וואטסאפ ישיר"
        className="fixed bottom-[68px] left-4 z-30 w-12 h-12 rounded-full bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white flex items-center justify-center text-2xl shadow-xl hover:scale-110 transition-transform"
      >
        💬
      </a>
    </div>
  );
}
