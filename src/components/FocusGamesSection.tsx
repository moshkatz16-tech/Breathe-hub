import { useEffect, useRef, useState } from 'react';
import { burstConfetti, playSoftChime } from '../utils/audioEngine';
import { TiltCard } from './TiltCard';

interface FocusGamesSectionProps {
  onAddXP: (pts: number) => void;
}

const MEMORY_SYMBOLS = ['🌿', '🔥', '💪', '🧠', '⚡', '🌊', '🎯', '🛡️'];
const PAD_FREQS = [0, 392, 440, 493.88, 523.25];

interface MemoryCard {
  id: number;
  sym: string;
  revealed: boolean;
  matched: boolean;
}

function createShuffledDeck(): MemoryCard[] {
  return [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS]
    .sort(() => Math.random() - 0.5)
    .map((sym, idx) => ({
      id: idx,
      sym,
      revealed: false,
      matched: false,
    }));
}

function createShuffledSchulte(): number[] {
  return Array.from({ length: 16 }, (_, i) => i + 1).sort(
    () => Math.random() - 0.5
  );
}

export function FocusGamesSection({ onAddXP }: FocusGamesSectionProps) {
  // 1. Reaction Game
  const [reactionState, setReactionState] = useState<
    'idle' | 'waiting' | 'ready' | 'done' | 'early'
  >('idle');
  const [reactionScore, setReactionScore] = useState<number | null>(null);
  const [reactionBest, setReactionBest] = useState<number | null>(() => {
    try {
      const v = localStorage.getItem('bhReactBest');
      return v ? parseInt(v, 10) : null;
    } catch {
      return null;
    }
  });
  const reactionTimeoutRef = useRef<number | null>(null);
  const reactionStartRef = useRef(0);

  useEffect(() => {
    return () => {
      if (reactionTimeoutRef.current) {
        window.clearTimeout(reactionTimeoutRef.current);
      }
    };
  }, []);

  const startReaction = () => {
    if (reactionTimeoutRef.current) {
      window.clearTimeout(reactionTimeoutRef.current);
    }
    setReactionScore(null);
    setReactionState('waiting');
    reactionTimeoutRef.current = window.setTimeout(() => {
      reactionStartRef.current = performance.now();
      setReactionState('ready');
    }, 1100 + Math.random() * 2600);
  };

  const handleEarlyClick = () => {
    if (reactionState !== 'waiting') return;
    if (reactionTimeoutRef.current) {
      window.clearTimeout(reactionTimeoutRef.current);
    }
    setReactionState('early');
  };

  const handleHitReaction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionState !== 'ready') return;
    const ms = Math.round(performance.now() - reactionStartRef.current);
    setReactionScore(ms);
    setReactionState('done');
    if (reactionBest === null || ms < reactionBest) {
      setReactionBest(ms);
      try {
        localStorage.setItem('bhReactBest', String(ms));
      } catch {
        // Ignore
      }
      onAddXP(15);
    }
  };

  // 2. 3D Flip Memory Game
  const [cards, setCards] = useState<MemoryCard[]>(() => createShuffledDeck());
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [lockBoard, setLockBoard] = useState(false);
  const [memMoves, setMemMoves] = useState(0);
  const [memMatched, setMemMatched] = useState(0);

  const resetMemory = () => {
    setCards(createShuffledDeck());
    setFlippedIds([]);
    setLockBoard(false);
    setMemMoves(0);
    setMemMatched(0);
  };

  const handleFlipCard = (cardId: number) => {
    if (lockBoard) return;
    const target = cards.find((c) => c.id === cardId);
    if (!target || target.revealed || target.matched) return;

    const updated = cards.map((c) =>
      c.id === cardId ? { ...c, revealed: true } : c
    );
    setCards(updated);
    const nextFlipped = [...flippedIds, cardId];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setLockBoard(true);
      setMemMoves((m) => m + 1);
      const [firstId, secondId] = nextFlipped;
      const first = updated.find((c) => c.id === firstId)!;
      const second = updated.find((c) => c.id === secondId)!;

      if (first.sym === second.sym) {
        const nextMatched = memMatched + 1;
        setCards((prev) =>
          prev.map((c) =>
            c.id === firstId || c.id === secondId ? { ...c, matched: true } : c
          )
        );
        setMemMatched(nextMatched);
        setFlippedIds([]);
        setLockBoard(false);
        if (nextMatched === 8) {
          onAddXP(20);
          burstConfetti();
        }
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId
                ? { ...c, revealed: false }
                : c
            )
          );
          setFlippedIds([]);
          setLockBoard(false);
        }, 650);
      }
    }
  };

  // 3. Sequence Pads Game
  const [seq, setSeq] = useState<number[]>([]);
  const [userIdx, setUserIdx] = useState(0);
  const [seqLevel, setSeqLevel] = useState(0);
  const [showingSeq, setShowingSeq] = useState(false);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [seqStatus, setSeqStatus] = useState('לחץ להתחלה');
  const [seqBest, setSeqBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('bhSeqBest') || '0', 10);
    } catch {
      return 0;
    }
  });
  const seqTimeoutsRef = useRef<number[]>([]);

  const clearSeqTimeouts = () => {
    seqTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    seqTimeoutsRef.current = [];
  };

  useEffect(() => {
    return () => clearSeqTimeouts();
  }, []);

  const flashPad = (n: number) => {
    setLitPad(n);
    playSoftChime(PAD_FREQS[n], 0.25);
    const tid = window.setTimeout(() => {
      setLitPad((curr) => (curr === n ? null : curr));
    }, 360);
    seqTimeoutsRef.current.push(tid);
  };

  const playSequenceRound = (nextSeq: number[], nextLvl: number) => {
    clearSeqTimeouts();
    setSeq(nextSeq);
    setSeqLevel(nextLvl);
    setUserIdx(0);
    setShowingSeq(true);
    setSeqStatus('התבונן ברצף...');

    nextSeq.forEach((pad, idx) => {
      const tid = window.setTimeout(() => {
        flashPad(pad);
      }, (idx + 1) * 600);
      seqTimeoutsRef.current.push(tid);
    });

    const endTid = window.setTimeout(() => {
      setShowingSeq(false);
      setSeqStatus('תורך! לחץ בסדר');
    }, (nextSeq.length + 1) * 600);
    seqTimeoutsRef.current.push(endTid);
  };

  const startSequence = () => {
    const first = [Math.floor(Math.random() * 4) + 1];
    playSequenceRound(first, 1);
  };

  const handlePadPress = (n: number) => {
    if (showingSeq || seq.length === 0) return;
    flashPad(n);
    if (seq[userIdx] !== n) {
      const reached = seqLevel - 1;
      setSeqStatus(`טעות! הגעת לרמה ${reached}`);
      setSeq([]);
      if (reached > seqBest) {
        setSeqBest(reached);
        try {
          localStorage.setItem('bhSeqBest', String(reached));
        } catch {
          // Ignore
        }
      }
      return;
    }

    const nextIdx = userIdx + 1;
    if (nextIdx === seq.length) {
      setSeqStatus('מעולה! ✓');
      onAddXP(10);
      const nextSeq = [...seq, Math.floor(Math.random() * 4) + 1];
      const tid = window.setTimeout(() => {
        playSequenceRound(nextSeq, seqLevel + 1);
      }, 750);
      seqTimeoutsRef.current.push(tid);
    } else {
      setUserIdx(nextIdx);
    }
  };

  // 4. Schulte Focus Grid 1-16
  const [schulteNums, setSchulteNums] = useState<number[]>(() =>
    createShuffledSchulte()
  );
  const [schulteNext, setSchulteNext] = useState(1);
  const [schulteRunning, setSchulteRunning] = useState(false);
  const [schulteElapsed, setSchulteElapsed] = useState(0);
  const [schulteBest, setSchulteBest] = useState<number | null>(() => {
    try {
      const v = localStorage.getItem('bhSchulteBest');
      return v ? parseFloat(v) : null;
    } catch {
      return null;
    }
  });
  const schulteStartRef = useRef(0);

  useEffect(() => {
    if (!schulteRunning) return;
    const id = window.setInterval(() => {
      setSchulteElapsed(
        parseFloat(((performance.now() - schulteStartRef.current) / 1000).toFixed(1))
      );
    }, 100);
    return () => window.clearInterval(id);
  }, [schulteRunning]);

  const startSchulte = () => {
    setSchulteNums(createShuffledSchulte());
    setSchulteNext(1);
    setSchulteElapsed(0);
    schulteStartRef.current = performance.now();
    setSchulteRunning(true);
  };

  const handleSchulteClick = (num: number) => {
    if (!schulteRunning) {
      if (num === 1) {
        schulteStartRef.current = performance.now();
        setSchulteRunning(true);
        setSchulteNext(2);
      }
      return;
    }
    if (num !== schulteNext) return;

    if (num === 16) {
      const total = parseFloat(
        ((performance.now() - schulteStartRef.current) / 1000).toFixed(1)
      );
      setSchulteElapsed(total);
      setSchulteRunning(false);
      setSchulteNext(17);
      onAddXP(20);
      burstConfetti();
      if (schulteBest === null || total < schulteBest) {
        setSchulteBest(total);
        try {
          localStorage.setItem('bhSchulteBest', String(total));
        } catch {
          // Ignore
        }
      }
    } else {
      setSchulteNext(num + 1);
    }
  };

  return (
    <section id="games" className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto">
      <div className="flex flex-wrap justify-between items-end gap-3 pb-3.5 mb-7 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-2xl sm:text-3xl font-black">משחקי מיקוד למוח</h2>
          <span className="text-xs font-extrabold text-[var(--lime)]">
            · נגד דחף
          </span>
        </div>
        <span className="text-sm text-[var(--muted)]">
          הסטת קשב מיידית ואימון קוגניטיבי
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Game 1: Reaction */}
        <TiltCard className="p-5 text-center flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-[var(--lime)] mb-1">
              ⚡ תגובה מהירה
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted)] mb-3">
              לחץ על הכדור הירוק מיד כשהוא מופיע.
            </p>
            <div
              onClick={handleEarlyClick}
              className="bg-black/50 border border-[var(--border)] rounded-2xl min-h-[195px] flex flex-col items-center justify-center p-3.5 mb-3 cursor-pointer"
            >
              {reactionState === 'ready' ? (
                <button
                  type="button"
                  onClick={handleHitReaction}
                  aria-label="לחץ עכשיו"
                  className="w-[90px] h-[90px] rounded-full bh-grad-bg cursor-pointer shadow-[0_0_30px_var(--glow-lime)] border-0"
                />
              ) : (
                <div className="text-sm font-semibold text-[var(--muted)]">
                  {reactionState === 'idle' && 'לחץ "התחל"'}
                  {reactionState === 'waiting' && 'המתן לירוק...'}
                  {reactionState === 'early' && 'מוקדם מדי! לחץ "התחל"'}
                  {reactionState === 'done' &&
                    (reactionScore !== null && reactionScore < 280
                      ? 'חד כתער! ⚡'
                      : 'כל הכבוד!')}
                </div>
              )}
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={startReaction}
              className="bh-grad-bg min-h-[40px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all"
            >
              התחל
            </button>
            <div className="text-[var(--lime)] font-extrabold text-sm mt-2 font-tabular">
              {reactionScore !== null
                ? `זמן תגובה: ${reactionScore} מ״ש`
                : 'תוצאה: —'}
            </div>
            <div className="text-[var(--accent)] text-xs font-bold font-tabular">
              שיא אישי: {reactionBest !== null ? `${reactionBest} מ״ש` : '—'}
            </div>
          </div>
        </TiltCard>

        {/* Game 2: 3D Memory */}
        <TiltCard className="p-5 text-center flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-[var(--lime)] mb-1">
              🃏 זיכרון 3D
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted)] mb-3">
              מצא את כל הזוגות. מקרר את הדחף.
            </p>
            <div className="bg-black/50 border border-[var(--border)] rounded-2xl min-h-[195px] flex items-center justify-center p-3 mb-3">
              <div className="memory-grid grid grid-cols-4 gap-1.5 w-full max-w-[224px]">
                {cards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleFlipCard(c.id)}
                    aria-label={c.revealed || c.matched ? c.sym : 'קלף סגור'}
                    className={`memory-cell border-0 bg-transparent p-0 ${
                      c.revealed ? 'revealed' : ''
                    } ${c.matched ? 'matched' : ''}`}
                  >
                    <div className="memory-face memory-front text-sm">✦</div>
                    <div className="memory-face memory-back text-xl">
                      {c.sym}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={resetMemory}
              className="bh-grad-bg min-h-[40px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all"
            >
              משחק חדש
            </button>
            <div className="text-[var(--lime)] font-extrabold text-sm mt-2 font-tabular">
              {memMatched === 8
                ? `ניצחת ב-${memMoves} מהלכים! ✓`
                : `זוגות: ${memMatched}/8 · מהלכים: ${memMoves}`}
            </div>
          </div>
        </TiltCard>

        {/* Game 3: Sequence */}
        <TiltCard className="p-5 text-center flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-[var(--lime)] mb-1">
              🔢 מיקוד מספרים
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted)] mb-3">
              זכור את הרצף המהבהב ולחץ בסדר הנכון.
            </p>
            <div className="bg-black/50 border border-[var(--border)] rounded-2xl min-h-[195px] flex flex-col items-center justify-center p-3.5 mb-3">
              <div className="text-base text-[var(--lime)] font-extrabold min-h-[28px] mb-3">
                {seqStatus}
              </div>
              <div className="flex gap-2 justify-center" dir="ltr">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handlePadPress(n)}
                    className={`w-12 h-12 rounded-xl border border-[var(--border-strong)] font-black text-lg cursor-pointer transition-all font-tabular ${
                      litPad === n
                        ? 'bh-grad-bg scale-110 shadow-[0_0_22px_var(--glow-lime)]'
                        : 'bg-white/10 text-white hover:bg-white/15'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={startSequence}
              className="bh-grad-bg min-h-[40px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all"
            >
              התחל רצף
            </button>
            <div className="text-[var(--lime)] font-extrabold text-sm mt-2 font-tabular">
              רמה: {seqLevel}
            </div>
            <div className="text-[var(--accent)] text-xs font-bold font-tabular">
              שיא רמה: {seqBest}
            </div>
          </div>
        </TiltCard>

        {/* Game 4: Schulte 1-16 */}
        <TiltCard className="p-5 text-center flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-extrabold text-[var(--lime)] mb-1">
              🎯 טבלת מיקוד 1–16
            </h3>
            <p className="text-xs sm:text-sm text-[var(--muted)] mb-3">
              לחץ על המספרים מ-1 עד 16 ברצף הכי מהר שאפשר.
            </p>
            <div className="bg-black/50 border border-[var(--border)] rounded-2xl min-h-[195px] flex items-center justify-center p-3 mb-3">
              <div
                className="grid grid-cols-4 gap-1.5 w-full max-w-[224px]"
                dir="ltr"
              >
                {schulteNums.map((num) => {
                  const isHit = num < schulteNext;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSchulteClick(num)}
                      className={`aspect-square rounded-lg border font-extrabold text-sm sm:text-base cursor-pointer flex items-center justify-center transition-all font-tabular ${
                        isHit
                          ? 'bh-grad-bg border-transparent scale-95'
                          : 'bg-white/10 border-[var(--border)] text-[var(--text)] hover:bg-white/15'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={startSchulte}
              className="bh-grad-bg min-h-[40px] px-4 py-2 rounded-xl font-extrabold text-sm cursor-pointer hover:brightness-110 transition-all"
            >
              ערבב והתחל
            </button>
            <div className="text-[var(--lime)] font-extrabold text-sm mt-2 font-tabular">
              {schulteNext > 16
                ? `הושלם ב-${schulteElapsed.toFixed(1)} שניות! ✓`
                : `הבא: ${schulteNext} · זמן: ${schulteElapsed.toFixed(1)} שנ׳`}
            </div>
            <div className="text-[var(--accent)] text-xs font-bold font-tabular">
              שיא: {schulteBest !== null ? `${schulteBest.toFixed(1)} שנ׳` : '—'}
            </div>
          </div>
        </TiltCard>
      </div>
    </section>
  );
}
