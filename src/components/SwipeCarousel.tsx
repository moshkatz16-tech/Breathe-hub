import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

interface SwipeCarouselProps {
  title: string;
  tag?: string;
  subtitle: string;
  gridToggleLabel?: string;
  children: ReactNode;
  headerExtra?: ReactNode;
}

export function SwipeCarousel({
  title,
  tag,
  subtitle,
  gridToggleLabel = 'תצוגת רשת',
  children,
  headerExtra,
}: SwipeCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [gridMode, setGridMode] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
  });

  const slide = (dir: number) => {
    trackRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gridMode) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a')) return;
    const el = trackRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || gridMode) return;
    const el = trackRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    el.scrollLeft =
      dragStateRef.current.scrollLeft - (x - dragStateRef.current.startX) * 1.3;
  };

  const stopDrag = () => {
    dragStateRef.current.active = false;
    setDragging(false);
  };

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-3 pb-3.5 mb-6 border-b border-[var(--border)]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-black">{title}</h2>
            {tag && (
              <span className="text-xs font-extrabold text-[var(--lime)]">
                · {tag}
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--muted)] mt-1">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!gridMode && (
            <>
              <button
                type="button"
                onClick={() => slide(1)}
                aria-label="הקודם"
                className="w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border-strong)] text-[var(--lime)] font-black text-lg flex items-center justify-center cursor-pointer hover:bg-[var(--lime)] hover:text-[#03100a] transition-colors"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => slide(-1)}
                aria-label="הבא"
                className="w-10 h-10 rounded-full bg-[var(--card)] border border-[var(--border-strong)] text-[var(--lime)] font-black text-lg flex items-center justify-center cursor-pointer hover:bg-[var(--lime)] hover:text-[#03100a] transition-colors"
              >
                ‹
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setGridMode((g) => !g)}
            className="min-h-[40px] px-4 py-1.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--text)] text-xs sm:text-sm font-bold cursor-pointer hover:border-[var(--lime)] transition-colors whitespace-nowrap"
          >
            {gridMode ? 'תצוגת החלקה' : gridToggleLabel}
          </button>
        </div>
      </div>

      {headerExtra}

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerLeave={stopDrag}
        className={
          gridMode
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 py-3'
            : `flex gap-5 overflow-x-auto snap-x snap-mandatory py-3 px-1 no-scrollbar ${
                dragging ? 'cursor-grabbing select-none' : 'cursor-grab'
              } [&>*]:shrink-0 [&>*]:w-[min(320px,84vw)] [&>*]:snap-start`
        }
      >
        {children}
      </div>
    </>
  );
}
