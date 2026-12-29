export interface VibePreset {
  title: string;
  subtitle: string;
}

export const VIBE_QUOTES: VibePreset[] = [
  { title: 'soft hours only', subtitle: '@fotoabut' },
  { title: 'caught in 4k vibe', subtitle: '@analog.diary' },
  { title: 'core memory unlocked', subtitle: '@archive.026' },
  { title: 'main character energy', subtitle: '@daily.frames' },
  { title: 'no bad angles today', subtitle: '@studio.session' },
  { title: 'golden hour state', subtitle: '@warm.tones' },
  { title: 'certified good vibes', subtitle: '@lucky.pull' },
  { title: 'unfiltered moments', subtitle: '@film.roll' },
  { title: 'ctrl + s this moment', subtitle: '@cyber.booth' },
  { title: 'serotonin boost ✦', subtitle: '@pocket.memo' },
  { title: 'weekend moodboard', subtitle: '@slow.living' },
  { title: 'little snapshots of joy', subtitle: '@keepsake.id' },
];

export function getRandomVibeQuote(currentTitle?: string): VibePreset {
  const pool = VIBE_QUOTES.filter((q) => q.title !== currentTitle);
  const source = pool.length > 0 ? pool : VIBE_QUOTES;
  return source[Math.floor(Math.random() * source.length)];
}

export function formatTodayCardDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}
