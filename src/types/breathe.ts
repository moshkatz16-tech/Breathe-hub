export type ThemeId = 'emerald' | 'ocean' | 'sunset' | 'violet';

export type BreathingProtocolId = 'box' | 'relax' | 'calm';

export interface BreathPhase {
  label: string;
  sec: number;
  expand: boolean;
  freq: number;
}

export interface JournalEntry {
  text: string;
  mood: string;
}

export type JournalMap = Record<string, JournalEntry | string>;

export type AmbientSoundId = 'rain' | 'ocean' | 'wind' | 'tone432';

export type LibraryCategory = 'גוף' | 'נפש' | 'מידות ואופי' | 'צמיחה';

export interface LibraryEntry {
  title: string;
  body: string;
}

export interface VideoItem {
  id: string;
  cat: 'נשימות' | 'יוגה' | 'מיינדפולנס' | 'שינה';
  badge: string;
  duration: string;
  title: string;
  author: string;
  thumb: string;
  alt: string;
}

export interface InfoCardItem {
  icon: string;
  title: string;
  description: string;
}

export interface EventItem {
  header: string;
  description: string;
  day: string;
  time: string;
  location: string;
  href: string;
  ctaLabel: string;
  isCommunity?: boolean;
}
