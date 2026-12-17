import { useRef, useState } from 'react';
import {
  EVENTS,
  FAQ_ITEMS,
  IMAGE_ASSETS,
  KNOWLEDGE_CARDS,
  MASCULINITY_CARDS,
  PRACTICAL_GUIDES,
  VIDEOS,
  WHATSAPP_DIRECT_URL,
  WHATSAPP_GROUP_URL,
} from '../data/breatheData';
import type { VideoItem } from '../types/breathe';
import { SwipeCarousel } from './SwipeCarousel';
import { TiltCard } from './TiltCard';

type VideoFilter = 'all' | VideoItem['cat'];

function ResilientImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-[var(--lime)] text-sm font-bold p-4 text-center ${
          className || ''
        }`}
      >
        <span>🌿 {alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function VideosAndCommunitySections() {
  const [videoFilter, setVideoFilter] = useState<VideoFilter>('all');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const playerWrapRef = useRef<HTMLDivElement | null>(null);

  const [contactName, setContactName] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [preparedWaUrl, setPreparedWaUrl] = useState<string | null>(null);

  const filteredVideos = VIDEOS.filter(
    (v) => videoFilter === 'all' || v.cat === videoFilter
  );

  const handlePlayVideo = (id: string) => {
    setActiveVideoId(id);
    window.setTimeout(() => {
      playerWrapRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const url = `${WHATSAPP_DIRECT_URL}?text=${encodeURIComponent(
      `${contactName.trim()}: ${contactMsg.trim()}`
    )}`;
    setPreparedWaUrl(url);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const filterButtons: { id: VideoFilter; label: string }[] = [
    { id: 'all', label: 'הכל' },
    { id: 'נשימות', label: 'נשימות' },
    { id: 'יוגה', label: 'יוגה' },
    { id: 'מיינדפולנס', label: 'מיינדפולנס' },
    { id: 'שינה', label: 'שינה וטבע' },
  ];

  return (
    <>
      {/* VIDEOS THEATER */}
      <section
        id="videos"
        className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto"
      >
        <SwipeCarousel
          title="סרטונים לתרגול"
          tag="תיאטרון חי"
          subtitle="החלק בין הסרטונים ולחץ לצפייה ישירה באתר"
          headerExtra={
            <>
              <p className="text-xs sm:text-sm text-[var(--muted)] mb-3.5 leading-relaxed">
                נשימות בשיטת וים הוף: רק בישיבה או בשכיבה, אף פעם לא במים או בנהיגה. בהריון, באפילפסיה או במחלת לב, התייעץ קודם עם רופא.
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
                {filterButtons.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setVideoFilter(btn.id)}
                    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      videoFilter === btn.id
                        ? 'bh-grad-bg border-transparent'
                        : 'bg-[var(--card)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {activeVideoId && (
                <div className="mb-6">
                  <p className="text-center text-[var(--accent)] mb-2.5 text-sm">
                    אם הסרטון לא נטען בדפדפן:{' '}
                    <a
                      href={`https://www.youtube.com/watch?v=${activeVideoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--lime)] font-extrabold underline"
                    >
                      פתח ביוטיוב ↗
                    </a>
                  </p>
                  <div
                    ref={playerWrapRef}
                    className="mx-auto max-w-[900px] aspect-video rounded-2xl overflow-hidden border border-[var(--border-strong)] bg-black shadow-2xl animate-pop-in"
                  >
                    <iframe
                      title="נגן תרגול Breathe Hub"
                      src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=1&rel=0`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                </div>
              )}
            </>
          }
        >
          {filteredVideos.map((video) => (
            <TiltCard
              key={video.id}
              onClick={() => handlePlayVideo(video.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePlayVideo(video.id);
                }
              }}
              className="cursor-pointer group"
            >
              <div className="relative h-[185px] overflow-hidden bg-[#090e0b]">
                <ResilientImage
                  src={video.thumb}
                  alt={video.alt}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-black/70 backdrop-blur-md border-2 border-[var(--lime)] flex items-center justify-center text-xl text-[var(--lime)] group-hover:scale-110 transition-transform">
                    ▶
                  </div>
                </div>
                <span className="absolute bottom-2.5 left-3 font-tabular text-xs font-bold text-[var(--lime)] bg-black/75 px-2 py-0.5 rounded-md">
                  {video.duration}
                </span>
              </div>
              <div className="p-4">
                <div className="text-xs text-[var(--lime)] font-bold mb-1">
                  {video.badge} · {video.author}
                </div>
                <h3 className="text-base font-extrabold leading-snug mb-2">
                  {video.title}
                </h3>
                <div className="text-xs text-[var(--muted)]">לחץ לצפייה</div>
              </div>
            </TiltCard>
          ))}
        </SwipeCarousel>
      </section>

      {/* KNOWLEDGE */}
      <section
        id="knowledge"
        className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto"
      >
        <SwipeCarousel
          title="ידע קצר וחד"
          tag="מיינדפולנס"
          subtitle="מה באמת עובד (החלק הצידה)"
          gridToggleLabel="רשת"
        >
          {KNOWLEDGE_CARDS.map((card) => (
            <TiltCard key={card.title} className="p-6">
              <div className="text-3xl mb-2.5">{card.icon}</div>
              <h3 className="text-lg font-extrabold text-[var(--lime)] mb-2">
                {card.title}
              </h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                {card.description}
              </p>
            </TiltCard>
          ))}
        </SwipeCarousel>
      </section>

      {/* MASCULINITY & STRENGTH */}
      <section
        id="masculinity"
        className="relative py-16 px-4 sm:px-6 border-y border-[var(--border)] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-15 pointer-events-none"
          style={{ backgroundImage: `url(${IMAGE_ASSETS.mindfulDeck})` }}
        />
        <div className="relative max-w-[1180px] mx-auto">
          <SwipeCarousel
            title="חיזוק הגבריות"
            tag="כוח"
            subtitle="משמעת, אנרגיה ואחריות – דפדף בין העקרונות"
            gridToggleLabel="רשת"
          >
            {MASCULINITY_CARDS.map((card, index) => (
              <TiltCard key={card.title} className="p-6">
                <div className="text-xs text-[var(--accent)] font-tabular font-bold mb-1">
                  0{index + 1}. עיקרון מרכזי
                </div>
                <h3 className="text-lg font-extrabold text-[var(--lime)] mb-2">
                  {card.title}
                </h3>
                <p className="text-sm text-[var(--muted)] leading-relaxed">
                  {card.description}
                </p>
              </TiltCard>
            ))}
          </SwipeCarousel>
        </div>
      </section>

      {/* EVENTS */}
      <section
        id="events"
        className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto"
      >
        <SwipeCarousel
          title="מפגשים וטיולים"
          tag="קהילה"
          subtitle="צא מהמסך אל החוויה האמיתית"
          gridToggleLabel="רשת"
        >
          {EVENTS.map((ev) => (
            <TiltCard key={ev.header} className="flex flex-col justify-between">
              <div>
                <div className="bh-grad-bg px-5 py-4 font-black text-base sm:text-lg">
                  {ev.header}
                </div>
                <div className="p-5">
                  <p className="text-sm text-[var(--muted)] mb-3 leading-relaxed">
                    {ev.description}
                  </p>
                  <div className="text-xs sm:text-sm text-[var(--lime)] font-bold mb-4">
                    📅 {ev.day} · 🕖 {ev.time} · 📍 {ev.location}
                  </div>
                  <a
                    href={ev.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-xl font-extrabold text-sm transition-transform hover:-translate-y-0.5 ${
                      ev.isCommunity
                        ? 'bg-gradient-to-br from-[#25D366] to-[#128C7E] text-[#02140c]'
                        : 'bh-grad-bg'
                    }`}
                  >
                    {ev.ctaLabel}
                  </a>
                </div>
              </div>
            </TiltCard>
          ))}
        </SwipeCarousel>
      </section>

      {/* PRACTICAL TOOLS */}
      <section
        id="guides"
        className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto"
      >
        <div className="flex flex-wrap justify-between items-end gap-3 pb-3.5 mb-7 border-b border-[var(--border)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-black">כלים מעשיים</h2>
            <span className="text-xs font-extrabold text-[var(--lime)]">
              · מיידי
            </span>
          </div>
          <span className="text-sm text-[var(--muted)]">
            מה לעשות ברגע אמת
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PRACTICAL_GUIDES.map((g) => (
            <TiltCard key={g.title} className="p-6">
              <div className="text-3xl mb-2.5">{g.icon}</div>
              <h3 className="text-lg font-extrabold text-[var(--lime)] mb-2">
                {g.title}
              </h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                {g.description}
              </p>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* NATURE BANNER */}
      <div
        id="nature"
        className="relative max-w-[1180px] mx-auto my-8 px-6 sm:px-9 py-12 rounded-[26px] border border-[var(--border-strong)] overflow-hidden shadow-2xl"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center pointer-events-none"
          style={{ backgroundImage: `url(${IMAGE_ASSETS.forestTrail})` }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[var(--bg)]/90 via-[var(--bg)]/70 to-[var(--bg)]/50 pointer-events-none"
        />
        <div className="relative z-10 flex flex-wrap justify-between items-center gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-[var(--lime)] mb-2">
              התרופה הכי חזקה נמצאת בחוץ
            </h2>
            <p className="text-sm sm:text-base text-[#e4efe4] max-w-[560px]">
              המסך מצמצם אותך. הליכה, אור שמש, עצים ונשימה באוויר הפתוח מאפסים את המוח ומחזירים פרופורציה.
            </p>
          </div>
          <a
            href="#events"
            className="bh-grad-bg min-h-[46px] px-6 py-3 rounded-xl font-extrabold text-sm sm:text-base hover:-translate-y-0.5 transition-transform whitespace-nowrap"
          >
            למפגשים וטיולים
          </a>
        </div>
      </div>

      {/* COMMUNITY */}
      <section
        id="community"
        className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto"
      >
        <TiltCard className="relative p-8 sm:p-12 text-center border border-[var(--border-strong)]">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none"
            style={{ backgroundImage: `url(${IMAGE_ASSETS.heroForest})` }}
          />
          <div className="relative z-10">
            <h2 className="text-2xl sm:text-4xl font-black mb-3">
              אתה לא לבד במסע הזה
            </h2>
            <p className="text-base sm:text-lg text-[var(--muted)] max-w-[640px] mx-auto">
              קהילה שקטה, מכבדת ולא שיפוטית. חיזוקים יומיים, שותפים לדרך, וכלים אמיתיים. בוא פנימה – אנחנו מחכים לך.
            </p>
            <div className="flex flex-wrap justify-center gap-4 mt-7">
              <a
                href={WHATSAPP_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-br from-[#25D366] to-[#128C7E] text-[#02140c] min-h-[46px] px-6 py-3 rounded-xl font-extrabold text-sm sm:text-base shadow-lg hover:-translate-y-0.5 transition-transform"
              >
                💬 הצטרף לקבוצת הוואטסאפ
              </a>
              <a
                href={WHATSAPP_DIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bh-grad-bg min-h-[46px] px-6 py-3 rounded-xl font-extrabold text-sm sm:text-base shadow-lg hover:-translate-y-0.5 transition-transform"
              >
                📱 שלח הודעה ישירה
              </a>
            </div>
            <p className="mt-5 text-xs sm:text-sm text-[var(--lime)]">
              * פרטיות מלאה · כבוד הדדי · שיח נקי ומעצים
            </p>
          </div>
        </TiltCard>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto">
        <h2 className="text-2xl sm:text-3xl font-black text-center mb-6">
          שאלות נפוצות
        </h2>
        <div className="max-w-[780px] mx-auto grid gap-3">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.q}
              className="bg-[var(--card)] border border-[var(--border)] rounded-2xl px-5 py-4"
            >
              <summary className="cursor-pointer font-extrabold text-base text-[var(--lime)]">
                {item.q}
              </summary>
              <p className="mt-2.5 text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section
        id="contact"
        className="py-16 px-4 sm:px-6 max-w-[1180px] mx-auto text-center"
      >
        <h2 className="text-2xl sm:text-3xl font-black mb-2">כתוב לנו</h2>
        <p className="text-sm sm:text-base text-[var(--muted)]">
          שאלה, הצעה לטיול, או סתם צריך מישהו לדבר איתו – שלח הודעה ישירות לוואטסאפ.
        </p>

        <form
          onSubmit={handleContactSubmit}
          className="max-w-[540px] mx-auto mt-5 grid gap-3"
        >
          <input
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="השם שלך"
            aria-label="שם"
            required
            className="w-full px-4 py-3.5 rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] focus:outline-none focus:border-[var(--lime)]"
          />
          <textarea
            value={contactMsg}
            onChange={(e) => setContactMsg(e.target.value)}
            rows={4}
            placeholder="במה אפשר לעזור?"
            aria-label="הודעה"
            required
            className="w-full px-4 py-3.5 rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--text)] focus:outline-none focus:border-[var(--lime)]"
          />
          <button
            type="submit"
            className="bh-grad-bg min-h-[46px] px-6 py-3 rounded-xl font-extrabold text-base cursor-pointer hover:brightness-110 transition-all"
          >
            שלח בוואטסאפ 💬
          </button>

          {preparedWaUrl && (
            <div className="text-sm text-[var(--lime)] mt-1">
              הודעה מוכנה לשליחה:{' '}
              <a
                href={preparedWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-extrabold text-[var(--accent)]"
              >
                פתח שיחת וואטסאפ ↗
              </a>
            </div>
          )}
        </form>
      </section>
    </>
  );
}
