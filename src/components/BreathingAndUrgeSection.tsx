import { useEffect, useRef, useState } from 'react';
import { IMAGE_ASSETS, PROTOCOLS } from '../data/breatheData';
import type { BreathingProtocolId } from '../types/breathe';
import { burstConfetti, playSoftChime } from '../utils/audioEngine';
import { TiltCard } from './TiltCard';

interface BreathingAndUrgeSectionProps {
  onAddXP: (pts: number) => void;
  onBreathEnergyChange: (energy: number) => void;
}

const CIRCUMFERENCE = 565.48;

export function BreathingAndUrgeSection({
  onAddXP,
  onBreathEnergyChange,
}: BreathingAndUrgeSectionProps) {
  const [protoKey, setProtoKey] = useState<BreathingProtocolId>('box');
  const [isBreathing, setIsBreathing] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [countdownText, setCountdownText] = useState(PROTOCOLS.box.signature);
  const [ringOffset, setRingOffset] = useState(CIRCUMFERENCE);
  const [cyclesDone, setCyclesDone] = useState(0);
  const [chimeEnabled, setChimeEnabled] = useState(true);

  const [urgeRunning, setUrgeRunning] = useState(false);
  const [urgeRemaining, setUrgeRemaining] = useState(90);
  const [urgeStatusMsg, setUrgeStatusMsg] = useState(
    'לחץ כדי להחזיק 90 שניות בלי לגעת במסך מסיח'
  );
  const [groundDone, setGroundDone] = useState<boolean[]>([false, false, false]);

  const chimeRef = useRef(chimeEnabled);
  chimeRef.current = chimeEnabled;
  const onAddXPRef = useRef(onAddXP);
  onAddXPRef.current = onAddXP;
  const onEnergyRef = useRef(onBreathEnergyChange);
  onEnergyRef.current = onBreathEnergyChange;

  const activeProtocol = PROTOCOLS[protoKey];
  const currentPhase = activeProtocol.phases[phaseIdx];

  useEffect(() => {
    if (!isBreathing) {
      onEnergyRef.current(0);
      setRingOffset(CIRCUMFERENCE);
      setCountdownText(PROTOCOLS[protoKey].signature);
      return;
    }

    let localPhaseIdx = 0;
    let phaseElapsed = 0;
    const phases = PROTOCOLS[protoKey].phases;

    const triggerPhase = (idx: number) => {
      const ph = phases[idx];
      setPhaseIdx(idx);
      onEnergyRef.current(ph.expand ? 1 : 0);
      if (chimeRef.current) {
        playSoftChime(ph.freq, 0.7);
      }
    };

    triggerPhase(0);

    const timer = window.setInterval(() => {
      phaseElapsed += 0.1;
      const ph = phases[localPhaseIdx];
      const rem = Math.max(0, Math.ceil(ph.sec - phaseElapsed));
      setCountdownText(`${rem} שניות`);
      const frac = Math.min(1, phaseElapsed / ph.sec);
      setRingOffset(CIRCUMFERENCE * (1 - frac));

      if (phaseElapsed >= ph.sec) {
        phaseElapsed = 0;
        localPhaseIdx = (localPhaseIdx + 1) % phases.length;
        if (localPhaseIdx === 0) {
          setCyclesDone((c) => c + 1);
          onAddXPRef.current(15);
        }
        triggerPhase(localPhaseIdx);
      }
    }, 100);

    return () => {
      window.clearInterval(timer);
      onEnergyRef.current(0);
    };
  }, [isBreathing, protoKey]);

  useEffect(() => {
    if (!urgeRunning) return;
    const interval = window.setInterval(() => {
      setUrgeRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setUrgeRunning(false);
          setUrgeStatusMsg('ניצחת את הגל! השליטה חזרה אליך (+25 XP)');
          playSoftChime(587, 1.0);
          onAddXPRef.current(25);
          burstConfetti();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [urgeRunning]);

  const selectProtocol = (id: BreathingProtocolId) => {
    setIsBreathing(false);
    setProtoKey(id);
    setPhaseIdx(0);
    setCountdownText(PROTOCOLS[id].signature);
  };

  const toggleUrge = () => {
    if (urgeRunning) {
      setUrgeRunning(false);
      setUrgeRemaining(90);
      setUrgeStatusMsg('לחץ כדי להחזיק 90 שניות בלי לגעת במסך מסיח');
      return;
    }
    setUrgeRemaining(90);
    setUrgeRunning(true);
    setUrgeStatusMsg('התבונן בדחף מרחוק. הוא עולה ועובר מעצמו.');
  };

  const formatTimer = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const groundingItems = [
    '👁️ 5 דברים שאתה רואה סביבך עכשיו',
    '✋ 4 דברים שאתה מרגיש במגע (רצפה, כיסא)',
    '👂 3 צלילים שאתה שומע בחדר / בחוץ',
  ];

  return (
    <section
      id="sos"
      className="relative py-16 px-4 sm:px-6 border-y border-[var(--border)] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center opacity-25 pointer-events-none"
        style={{ backgroundImage: `url(${IMAGE_ASSETS.mindfulDeck})` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[var(--bg)]/85 via-[var(--bg)]/80 to-[var(--bg)]/90 pointer-events-none"
      />

      <div className="relative max-w-[1180px] mx-auto grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-stretch">
        <TiltCard className="p-6 sm:p-7 text-center flex flex-col justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[var(--lime)] mb-1.5">
              מרגיש הצפה? סטודיו נשימה חי
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              תרגל בישיבה, לא בזמן נהיגה או במים. אם יש סחרחורת, חזור לנשום רגיל.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {(Object.keys(PROTOCOLS) as BreathingProtocolId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectProtocol(id)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold border transition-all whitespace-nowrap cursor-pointer ${
                    protoKey === id
                      ? 'bh-grad-bg border-transparent shadow-md'
                      : 'bg-white/5 border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {PROTOCOLS[id].name}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-[210px] h-[210px] mx-auto my-5 flex items-center justify-center">
            <svg
              className="absolute inset-0 w-full h-full -rotate-90"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="breathGrad"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor="var(--primary)" />
                  <stop offset="50%" stopColor="var(--lime)" />
                  <stop offset="100%" stopColor="var(--accent)" />
                </linearGradient>
              </defs>
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="6"
              />
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="url(#breathGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-100 linear"
              />
            </svg>

            <button
              type="button"
              onClick={() => setIsBreathing((b) => !b)}
              style={{
                transitionDuration: isBreathing
                  ? `${currentPhase.sec}s`
                  : '0.4s',
              }}
              className={`breath-circle z-10 cursor-pointer border-0 ${
                isBreathing && currentPhase.expand ? 'expand' : ''
              }`}
            >
              <span className="font-black text-base leading-tight">
                {isBreathing ? currentPhase.label : 'לחץ להתחלה'}
              </span>
              <span className="font-tabular text-xs font-extrabold opacity-85 mt-1">
                {countdownText}
              </span>
            </button>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setIsBreathing((b) => !b)}
                className="bh-grad-bg min-h-[44px] px-6 py-2.5 rounded-xl font-extrabold text-sm sm:text-base cursor-pointer shadow-lg hover:scale-[1.02] transition-transform whitespace-nowrap"
              >
                {isBreathing ? 'עצור תרגול' : 'הפעל תרגול'}
              </button>
              <label className="text-xs sm:text-sm text-[var(--muted)] flex items-center gap-2 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={chimeEnabled}
                  onChange={(e) => setChimeEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--lime)]"
                />
                <span>צליל גונג במעבר</span>
              </label>
            </div>
            <p className="mt-2.5 text-sm text-[var(--accent)] font-tabular">
              מחזורים שהושלמו היום: {cyclesDone}
            </p>
          </div>
        </TiltCard>

        <TiltCard className="p-6 sm:p-7 text-center flex flex-col justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[var(--warm)] mb-1.5">
              🌊 גלישה על גל הדחף (90 שניות)
            </h2>
            <p className="text-sm text-[var(--muted)]">
              דחף מתנהג כמו גל בים: הוא עולה, מגיע לשיא ונשבר מעצמו אם לא נכנעים לו.
            </p>

            <div className="bg-black/35 border border-[var(--border)] rounded-2xl p-4 my-4">
              <div className="font-tabular text-4xl font-black bh-warm-text leading-tight">
                {formatTimer(urgeRemaining)}
              </div>
              <p className="text-xs sm:text-sm text-[var(--muted)] mt-1.5 mb-3">
                {urgeStatusMsg}
              </p>
              <button
                type="button"
                onClick={toggleUrge}
                className="bh-warm-bg min-h-[44px] px-5 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:scale-[1.02] transition-transform whitespace-nowrap"
              >
                {urgeRunning ? 'אפס טיימר' : 'התחל טיימר 90 שניות'}
              </button>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs sm:text-sm text-[var(--lime)] font-extrabold mb-2">
              קרקוע מיידי 5-4-3 (סמן תוך כדי):
            </div>
            <div className="grid gap-2">
              {groundingItems.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() =>
                    setGroundDone((prev) =>
                      prev.map((v, i) => (i === idx ? !v : v))
                    )
                  }
                  className={`flex items-center gap-2.5 text-right min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer ${
                    groundDone[idx]
                      ? 'bg-emerald-500/20 border-[var(--lime)] text-[var(--lime)]'
                      : 'bg-white/5 border-[var(--border)] text-[var(--text)] hover:bg-white/10'
                  }`}
                >
                  <span className="font-bold">
                    {groundDone[idx] ? '✓' : '○'}
                  </span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </TiltCard>
      </div>
    </section>
  );
}
