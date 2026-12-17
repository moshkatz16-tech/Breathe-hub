import type { User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
  BALANCE_LIBRARY,
  QUOTES,
  VIDEOS,
} from '../data/breatheData';
import type { JournalMap, LibraryCategory, ThemeId } from '../types/breathe';
import { burstConfetti } from '../utils/audioEngine';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from '../utils/googleAuth';
import {
  deleteDriveFile,
  downloadDriveFileText,
  DriveAuthError,
  type DriveFileItem,
  findDriveFileByName,
  findOrCreateBreatheHubFolder,
  listDriveFiles,
  uploadOrUpdateDriveFile,
} from '../utils/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';
import { TiltCard } from './TiltCard';

interface GoogleDriveSectionProps {
  theme: ThemeId;
  xp: number;
  cleanDays: number;
  lastCleanDate: string;
  onRestoreState: (data: {
    xp?: number;
    cleanDays?: number;
    lastCleanDate?: string;
    theme?: ThemeId;
    journalLog?: JournalMap;
    journalToday?: string;
    habitsToday?: string[];
  }) => void;
}

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  isDanger?: boolean;
  execute: () => Promise<void>;
}

interface BreatheHubBackupPayload {
  app: string;
  version: string;
  savedAt: string;
  theme: ThemeId;
  xp: number;
  cleanDays: number;
  lastCleanDate: string;
  journalLog: JournalMap;
  journalToday: string;
  habitsToday: string[];
  gameBests: {
    reactionBest: string | null;
    seqBest: string | null;
    schulteBest: string | null;
  };
}

function buildStandaloneVersionHtml(payload: BreatheHubBackupPayload): string {
  const libHtml = (Object.keys(BALANCE_LIBRARY) as LibraryCategory[])
    .map(
      (cat) => `
      <section style="margin-bottom:24px;">
        <h3 style="color:#a3e635;margin-bottom:8px;">${cat}</h3>
        ${BALANCE_LIBRARY[cat]
          .map(
            (item) =>
              `<div style="margin-bottom:10px;padding:12px;border:1px solid rgba(163,230,53,0.2);border-radius:12px;">
                <strong>${item.title}</strong>
                <p style="margin:6px 0 0;color:#c2d4ca;">${item.body}</p>
              </div>`
          )
          .join('')}
      </section>`
    )
    .join('');

  const journalHtml = Object.keys(payload.journalLog)
    .sort()
    .reverse()
    .map((date) => {
      const entry = payload.journalLog[date];
      const text = typeof entry === 'object' ? entry.text : entry;
      const mood = typeof entry === 'object' ? entry.mood : '📝';
      return `<div style="margin-bottom:10px;padding:12px;background:rgba(255,255,255,0.04);border-radius:10px;">
        <div style="color:#a3e635;font-size:0.85rem;">${date} · ${mood}</div>
        <div style="white-space:pre-wrap;margin-top:4px;">${text.replace(/</g, '&lt;')}</div>
      </div>`;
    })
    .join('');

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Breathe Hub — גרסה שמורה (${new Date(payload.savedAt).toLocaleDateString('he-IL')})</title>
</head>
<body style="font-family:Heebo,Assistant,sans-serif;background:#060a08;color:#f3f7f4;line-height:1.7;max-width:920px;margin:0 auto;padding:32px 20px;">
  <header style="border-bottom:1px solid rgba(163,230,53,0.25);padding-bottom:16px;margin-bottom:28px;">
    <h1 style="margin:0;color:#a3e635;">Breathe Hub — גיבוי גרסה חדשה</h1>
    <p style="margin:6px 0 0;color:#9eb3a8;">נשמר ב-Google Drive בתאריך ${new Date(payload.savedAt).toLocaleString('he-IL')} · רמה ${Math.floor(payload.xp / 100) + 1} (${payload.xp} XP) · ${payload.cleanDays} ימים נקיים</p>
  </header>
  <section style="margin-bottom:28px;">
    <h2 style="color:#22d3ee;">משפטים מחזקים</h2>
    <ul>${QUOTES.map((q) => `<li>${q}</li>`).join('')}</ul>
  </section>
  <section style="margin-bottom:28px;">
    <h2 style="color:#22d3ee;">סרטונים לתרגול</h2>
    <ul>${VIDEOS.map((v) => `<li><strong>${v.title}</strong> (${v.duration}) — <a style="color:#a3e635;" href="https://www.youtube.com/watch?v=${v.id}">https://www.youtube.com/watch?v=${v.id}</a></li>`).join('')}</ul>
  </section>
  <section style="margin-bottom:28px;">
    <h2 style="color:#22d3ee;">יומן אישי שמור</h2>
    ${journalHtml || '<p style="color:#9eb3a8;">אין עדיין רשומות יומן שמורות.</p>'}
  </section>
  <section>
    <h2 style="color:#22d3ee;">ספריית האיזון</h2>
    ${libHtml}
  </section>
  <script id="breathe-hub-backup-data" type="application/json">${JSON.stringify(payload)}</script>
</body>
</html>`;
}

function collectCurrentBackup(
  theme: ThemeId,
  xp: number,
  cleanDays: number,
  lastCleanDate: string
): BreatheHubBackupPayload {
  let journalLog: JournalMap = {};
  let journalToday = '';
  let habitsToday: string[] = [];
  let reactionBest: string | null = null;
  let seqBest: string | null = null;
  let schulteBest: string | null = null;

  try {
    const rawLog = localStorage.getItem('bhLog');
    journalLog = rawLog ? (JSON.parse(rawLog) as JournalMap) : {};
    journalToday = localStorage.getItem('breatheJournalToday') || '';
    const habitKey = `bh-h-${new Date().toLocaleDateString('sv')}`;
    const rawHabits = localStorage.getItem(habitKey);
    habitsToday = rawHabits ? (JSON.parse(rawHabits) as string[]) : [];
    reactionBest = localStorage.getItem('bhReactBest');
    seqBest = localStorage.getItem('bhSeqBest');
    schulteBest = localStorage.getItem('bhSchulteBest');
  } catch {
    // Ignore storage read errors
  }

  return {
    app: 'Breathe Hub',
    version: '2026.2',
    savedAt: new Date().toISOString(),
    theme,
    xp,
    cleanDays,
    lastCleanDate,
    journalLog,
    journalToday,
    habitsToday,
    gameBests: { reactionBest, seqBest, schulteBest },
  };
}

export function GoogleDriveSection({
  theme,
  xp,
  cleanDays,
  lastCleanDate,
  onRestoreState,
}: GoogleDriveSectionProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction | null>(null);

  const handleAuthExpired = useCallback(() => {
    clearCachedToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('החיבור ל-Google Drive פג תוקף. התחבר מחדש כדי להמשיך.');
  }, []);

  const fetchFiles = useCallback(
    async (accessToken: string) => {
      setIsLoadingFiles(true);
      setDriveError(null);
      try {
        const list = await listDriveFiles(accessToken);
        setFiles(list);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired();
        } else {
          setDriveError('לא הצלחנו לטעון את רשימת הקבצים מ-Google Drive.');
        }
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [handleAuthExpired]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void fetchFiles(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [fetchFiles]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setDriveError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setNeedsAuth(false);
        await fetchFiles(result.accessToken);
      }
    } catch {
      setAuthNotice(
        'הכניסה בוטלה או נחסמה על ידי הדפדפן. יש לאפשר חלונות קופצים ולנסות שוב.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setFiles([]);
    setNeedsAuth(true);
    setStatusMessage(null);
  };

  const saveNewVersionToDrive = async () => {
    if (!token) return;
    setIsSaving(true);
    setDriveError(null);
    setStatusMessage(null);

    try {
      const folderId = await findOrCreateBreatheHubFolder(token);
      const fileName = 'BreatheHub-New-Version.html';
      const existing = await findDriveFileByName(token, fileName, folderId);

      const performUpload = async (existingId?: string) => {
        setIsSaving(true);
        try {
          const payload = collectCurrentBackup(
            theme,
            xp,
            cleanDays,
            lastCleanDate
          );
          const htmlContent = buildStandaloneVersionHtml(payload);
          await uploadOrUpdateDriveFile(token, {
            name: fileName,
            content: htmlContent,
            mimeType: 'text/html',
            folderId,
            existingFileId: existingId,
          });
          setStatusMessage(
            existingId
              ? 'הגרסה החדשה עודכנה בהצלחה בתיקיית Breathe Hub ב-Google Drive ✓'
              : 'הגרסה החדשה נשמרה בהצלחה בתיקיית Breathe Hub ב-Google Drive ✓'
          );
          burstConfetti();
          await fetchFiles(token);
        } catch (err) {
          if (err instanceof DriveAuthError) {
            handleAuthExpired();
          } else {
            setDriveError('שמירת הגרסה החדשה ב-Google Drive נכשלה.');
          }
        } finally {
          setIsSaving(false);
        }
      };

      if (existing) {
        setIsSaving(false);
        setPendingConfirm({
          title: 'לעדכן את קובץ הגרסה הקיים בדרייב?',
          description: `הקובץ "${fileName}" כבר קיים בתיקיית Breathe Hub שלך ב-Google Drive. אישור יעדכן את התוכן שלו לגרסה החדשה.`,
          confirmLabel: 'עדכן קובץ בדרייב',
          execute: () => performUpload(existing.id),
        });
        return;
      }

      await performUpload();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleAuthExpired();
      } else {
        setDriveError('שגיאה בגישה אל Google Drive.');
      }
      setIsSaving(false);
    }
  };

  const saveProgressBackupToDrive = async () => {
    if (!token) return;
    setIsSaving(true);
    setDriveError(null);
    setStatusMessage(null);

    try {
      const folderId = await findOrCreateBreatheHubFolder(token);
      const jsonFileName = 'BreatheHub-Progress-Backup.json';
      const txtFileName = 'BreatheHub-Journal.txt';

      const [existingJson, existingTxt] = await Promise.all([
        findDriveFileByName(token, jsonFileName, folderId),
        findDriveFileByName(token, txtFileName, folderId),
      ]);

      const performBackup = async () => {
        setIsSaving(true);
        try {
          const payload = collectCurrentBackup(
            theme,
            xp,
            cleanDays,
            lastCleanDate
          );
          const journalLines = Object.keys(payload.journalLog)
            .sort()
            .map((k) => {
              const e = payload.journalLog[k];
              return typeof e === 'object'
                ? `[${k}] (${e.mood})\n${e.text}\n`
                : `[${k}]\n${e}\n`;
            })
            .join('\n---\n');

          await Promise.all([
            uploadOrUpdateDriveFile(token, {
              name: jsonFileName,
              content: JSON.stringify(payload, null, 2),
              mimeType: 'application/json',
              folderId,
              existingFileId: existingJson?.id,
            }),
            uploadOrUpdateDriveFile(token, {
              name: txtFileName,
              content: journalLines || 'היומן עדיין ריק.',
              mimeType: 'text/plain',
              folderId,
              existingFileId: existingTxt?.id,
            }),
          ]);

          setStatusMessage(
            'היומן, ההרגלים והניקוד גובו בהצלחה ל-Google Drive ✓'
          );
          burstConfetti();
          await fetchFiles(token);
        } catch (err) {
          if (err instanceof DriveAuthError) {
            handleAuthExpired();
          } else {
            setDriveError('שמירת הגיבוי ב-Google Drive נכשלה.');
          }
        } finally {
          setIsSaving(false);
        }
      };

      if (existingJson || existingTxt) {
        setIsSaving(false);
        const existingNames = [
          existingJson ? jsonFileName : null,
          existingTxt ? txtFileName : null,
        ]
          .filter(Boolean)
          .join(' ו-');

        setPendingConfirm({
          title: 'לעדכן קבצי גיבוי קיימים בדרייב?',
          description: `הקבצים (${existingNames}) כבר קיימים בתיקיית Breathe Hub ב-Google Drive. אישור יחליף אותם בגיבוי העדכני מהמכשיר.`,
          confirmLabel: 'עדכן גיבוי בדרייב',
          execute: performBackup,
        });
        return;
      }

      await performBackup();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleAuthExpired();
      } else {
        setDriveError('שגיאה בגישה אל Google Drive.');
      }
      setIsSaving(false);
    }
  };

  const requestRestoreFile = (file: DriveFileItem) => {
    if (!token) return;
    setPendingConfirm({
      title: `לשחזר גיבוי מתוך "${file.name}"?`,
      description:
        'שחזור הגיבוי יעדכן את רשומות היומן, הנקודות (XP) והימים הנקיים במכשיר לפי הקובץ שנשמר ב-Google Drive.',
      confirmLabel: 'שחזר נתונים',
      execute: async () => {
        try {
          const text = await downloadDriveFileText(token, file.id);
          const parsed = JSON.parse(text) as BreatheHubBackupPayload;
          onRestoreState({
            xp: parsed.xp,
            cleanDays: parsed.cleanDays,
            lastCleanDate: parsed.lastCleanDate,
            theme: parsed.theme,
            journalLog: parsed.journalLog,
            journalToday: parsed.journalToday,
            habitsToday: parsed.habitsToday,
          });
          setStatusMessage(`הנתונים שוחזרו בהצלחה מתוך "${file.name}" ✓`);
          burstConfetti();
        } catch (err) {
          if (err instanceof DriveAuthError) {
            handleAuthExpired();
          } else {
            setDriveError('לא ניתן לקרוא או לשחזר את קובץ הגיבוי שנבחר.');
          }
        }
      },
    });
  };

  const requestDeleteFile = (file: DriveFileItem) => {
    if (!token) return;
    setPendingConfirm({
      title: `למחוק את "${file.name}" מ-Google Drive?`,
      description:
        'פעולה זו תמחק לצמיתות את הקובץ שנבחר מתוך Google Drive שלך ולא ניתנת לביטול.',
      confirmLabel: 'מחק לצמיתות',
      isDanger: true,
      execute: async () => {
        try {
          await deleteDriveFile(token, file.id);
          setStatusMessage(`הקובץ "${file.name}" נמחק מ-Google Drive.`);
          await fetchFiles(token);
        } catch (err) {
          if (err instanceof DriveAuthError) {
            handleAuthExpired();
          } else {
            setDriveError(`מחיקת הקובץ "${file.name}" נכשלה.`);
          }
        }
      },
    });
  };

  return (
    <section
      id="drive"
      className="py-14 px-4 sm:px-6 max-w-[1180px] mx-auto"
    >
      <div className="flex flex-wrap justify-between items-end gap-3 pb-3.5 mb-7 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-2xl sm:text-3xl font-black">
            שמירה וגיבוי ב-Google Drive
          </h2>
          <span className="text-xs font-extrabold text-[var(--lime)]">
            · ענן אישי
          </span>
        </div>
        <span className="text-sm text-[var(--muted)]">
          שמור את הגרסה החדשה, היומן וההתקדמות ישירות ב-Google Drive שלך
        </span>
      </div>

      <TiltCard className="p-6 sm:p-8">
        {isCheckingAuth ? (
          <div className="py-8 text-center">
            <div className="w-10 h-10 border-4 border-[var(--lime)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-[var(--muted)]">
              בודק את החיבור ל-Google Drive...
            </p>
          </div>
        ) : needsAuth ? (
          <div className="max-w-[620px] mx-auto text-center py-4">
            <div className="text-4xl mb-3">☁️</div>
            <h3 className="text-xl sm:text-2xl font-black text-[var(--lime)] mb-2">
              חבר את Google Drive לשמירת הגרסה החדשה והגיבויים
            </h3>
            <p className="text-sm sm:text-base text-[var(--muted)] mb-6 leading-relaxed">
              החיבור אל <strong>Google Drive</strong> מאפשר לך לשמור את הגרסה החדשה של Breathe Hub (קובץ HTML מלא), לגבות ולשחזר את היומן האישי, ההרגלים ומד הימים הנקיים שלך ישירות בתיקיית <strong className="text-[var(--text)]">Breathe Hub</strong> בדרייב.
            </p>

            <div className="flex justify-center">
              <GoogleSignInButton
                onClick={handleLogin}
                disabled={isLoggingIn}
              />
            </div>

            {isLoggingIn && (
              <p className="text-xs text-[var(--accent)] mt-3">
                ממתין לאישור הכניסה בחלון Google...
              </p>
            )}
            {authNotice && (
              <p className="text-sm text-[var(--warm)] font-bold mt-3">
                {authNotice}
              </p>
            )}
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[var(--border)]">
              <div>
                <div className="text-xs text-[var(--lime)] font-bold">
                  מחובר אל Google Drive
                </div>
                <div className="text-base sm:text-lg font-extrabold">
                  {user?.displayName || 'משתמש Google'}
                  {user?.email ? (
                    <span className="text-sm font-normal text-[var(--muted)] mr-2">
                      · {user.email}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => token && void fetchFiles(token)}
                  disabled={isLoadingFiles}
                  className="bg-white/10 text-[var(--text)] min-h-[42px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer hover:bg-white/15 transition-colors whitespace-nowrap"
                >
                  🔄 רענן קבצים
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="bg-white/5 border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] min-h-[42px] px-4 py-2 rounded-xl font-bold text-sm cursor-pointer transition-colors whitespace-nowrap"
                >
                  התנתק
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 mb-5">
              <button
                type="button"
                onClick={saveNewVersionToDrive}
                disabled={isSaving}
                className="bh-grad-bg min-h-[46px] px-6 py-2.5 rounded-xl font-extrabold text-sm sm:text-base cursor-pointer shadow-lg hover:brightness-110 transition-all disabled:opacity-60"
              >
                {isSaving
                  ? 'שומר בדרייב...'
                  : '💾 שמור את הגרסה החדשה בדרייב'}
              </button>
              <button
                type="button"
                onClick={saveProgressBackupToDrive}
                disabled={isSaving}
                className="bg-[var(--card-solid)] border border-[var(--border-strong)] text-[var(--text)] min-h-[46px] px-6 py-2.5 rounded-xl font-extrabold text-sm sm:text-base cursor-pointer hover:border-[var(--lime)] transition-all disabled:opacity-60"
              >
                📝 גבה יומן והתקדמות בדרייב
              </button>
            </div>

            {statusMessage && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-500/15 border border-[var(--lime)] text-[var(--lime)] text-sm font-bold">
                {statusMessage}
              </div>
            )}

            {driveError && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-orange-500/15 border border-[var(--warm)] text-[var(--warm)] text-sm font-bold flex flex-wrap items-center justify-between gap-2">
                <span>{driveError}</span>
                <button
                  type="button"
                  onClick={() => token && void fetchFiles(token)}
                  className="underline font-extrabold cursor-pointer bg-transparent border-0 text-inherit"
                >
                  נסה שוב
                </button>
              </div>
            )}

            <div>
              <h3 className="text-sm font-extrabold text-[var(--muted)] mb-3">
                קבצי Breathe Hub השמורים ב-Google Drive שלך
              </h3>

              {isLoadingFiles ? (
                <div className="grid gap-2.5">
                  {[1, 2, 3].map((row) => (
                    <div
                      key={row}
                      className="h-14 rounded-xl bg-white/5 animate-pulse border border-[var(--border)]"
                    />
                  ))}
                </div>
              ) : files.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--muted)]">
                  עדיין לא נשמרו קבצים מתוך Breathe Hub. לחץ על{' '}
                  <strong className="text-[var(--lime)]">
                    "שמור את הגרסה החדשה בדרייב"
                  </strong>{' '}
                  כדי ליצור את השמירה הראשונה שלך.
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {files.map((file) => {
                    const isBackupJson = file.name.endsWith('.json');
                    const modifiedLabel = file.modifiedTime
                      ? new Date(file.modifiedTime).toLocaleString('he-IL')
                      : '';
                    const sizeKb = file.size
                      ? `${Math.max(1, Math.round(Number(file.size) / 1024))} KB`
                      : '';
                    return (
                      <div
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-3 bg-white/5 border border-[var(--border)] rounded-xl px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm sm:text-base text-[var(--text)] truncate">
                            {file.name}
                          </div>
                          <div className="text-xs text-[var(--muted)] font-tabular">
                            {modifiedLabel}
                            {sizeKb ? ` · ${sizeKb}` : ''}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white/10 text-[var(--text)] text-xs font-bold flex items-center hover:bg-white/15 transition-colors"
                            >
                              פתח בדרייב ↗
                            </a>
                          )}
                          {isBackupJson && (
                            <button
                              type="button"
                              onClick={() => requestRestoreFile(file)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-cyan-400/20 text-[var(--accent)] text-xs font-extrabold cursor-pointer hover:bg-cyan-400/30 transition-colors"
                            >
                              שחזר גיבוי
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => requestDeleteFile(file)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-extrabold cursor-pointer hover:bg-red-500/25 transition-colors"
                          >
                            מחק
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </TiltCard>

      {/* Mandatory User Confirmation Modal for Destructive / Overwriting Drive Operations */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-[460px] rounded-3xl bg-[#0a100d] border border-[var(--border-strong)] p-6 shadow-2xl animate-pop-in text-right">
            <h3
              id="drive-confirm-title"
              className="text-lg sm:text-xl font-black text-[var(--lime)] mb-2"
            >
              {pendingConfirm.title}
            </h3>
            <p className="text-sm text-[var(--muted)] leading-relaxed mb-6">
              {pendingConfirm.description}
            </p>
            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 text-[var(--text)] font-bold text-sm cursor-pointer hover:bg-white/15"
              >
                ביטול
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = pendingConfirm;
                  setPendingConfirm(null);
                  await action.execute();
                }}
                className={`min-h-[42px] px-5 py-2 rounded-xl font-extrabold text-sm cursor-pointer ${
                  pendingConfirm.isDanger
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bh-grad-bg hover:brightness-110'
                }`}
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
