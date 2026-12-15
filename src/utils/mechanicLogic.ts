import type { EphemeralLiveSession, LanguageMode, VocabItem } from '../types/firstfive';

export const SESSION_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours max lifetime

export function getEnglishOrdinal(day: number): { num: string; suffix: string } {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return { num: String(day), suffix: 'th' };
  const mod10 = day % 10;
  if (mod10 === 1) return { num: String(day), suffix: 'st' };
  if (mod10 === 2) return { num: String(day), suffix: 'nd' };
  if (mod10 === 3) return { num: String(day), suffix: 'rd' };
  return { num: String(day), suffix: 'th' };
}

export function formatLessonDate(date: Date, lang: LanguageMode) {
  if (lang === 'de') {
    const months = [
      'JANUAR', 'FEBRUAR', 'MÄRZ', 'APRIL', 'MAI', 'JUNI',
      'JULI', 'AUGUST', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DEZEMBER',
    ];
    const weekdays = [
      'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag',
    ];
    const d = date.getDate();
    return {
      monthYear: `${months[date.getMonth()]} ${date.getFullYear()}`,
      weekday: weekdays[date.getDay()],
      dayNum: String(d),
      daySuffix: '.',
      sentence: `Heute ist ${weekdays[date.getDay()]}, der ${d}. ${
        months[date.getMonth()][0] + months[date.getMonth()].slice(1).toLowerCase()
      } ${date.getFullYear()}.`,
    };
  }

  const months = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
  ];
  const weekdays = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
  ];
  const ord = getEnglishOrdinal(date.getDate());
  return {
    monthYear: `${months[date.getMonth()]} ${date.getFullYear()}`,
    weekday: weekdays[date.getDay()],
    dayNum: ord.num,
    daySuffix: ord.suffix,
    sentence: `Today is ${weekdays[date.getDay()]}, the ${ord.num}${ord.suffix} of ${
      months[date.getMonth()][0] + months[date.getMonth()].slice(1).toLowerCase()
    }.`,
  };
}

export function daysUntilDate(targetIso: string, now: Date = new Date()): number {
  const parsed = new Date(`${targetIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 0;
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diff = parsed.getTime() - startToday;
  return Math.max(0, Math.round(diff / 86400000));
}

export interface WordHuntPlacement {
  word: string;
  cleanWord: string;
  cells: [number, number][];
}

export interface WordHuntPuzzle {
  size: number;
  grid: string[][];
  placements: WordHuntPlacement[];
}

export function generateWordHuntGrid(
  rawWords: string[],
  size = 10,
  seed = 1
): WordHuntPuzzle {
  const clampedSize = Math.max(8, Math.min(12, size));
  const cleaned = rawWords
    .map((w) => ({
      orig: w,
      clean: w.toUpperCase().replace(/[^A-ZÄÖÜ]/g, ''),
    }))
    .filter((w) => w.clean.length >= 3 && w.clean.length <= clampedSize)
    .slice(0, 8);

  const grid: string[][] = Array.from({ length: clampedSize }, () =>
    Array.from({ length: clampedSize }, () => '')
  );

  // Simple deterministic PRNG for stable tests and clean puzzle layouts
  let rngState = Math.abs(seed || 1) % 2147483647 || 1;
  const nextRand = () => {
    rngState = (rngState * 48271) % 2147483647;
    return (rngState - 1) / 2147483646;
  };

  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [0, -1],
  ];

  const placements: WordHuntPlacement[] = [];

  for (const entry of cleaned) {
    const letters = entry.clean.split('');
    let placed = false;
    for (let attempt = 0; attempt < 80 && !placed; attempt++) {
      const [dr, dc] = dirs[Math.floor(nextRand() * dirs.length)];
      const r0 = Math.floor(nextRand() * clampedSize);
      const c0 = Math.floor(nextRand() * clampedSize);
      const rEnd = r0 + dr * (letters.length - 1);
      const cEnd = c0 + dc * (letters.length - 1);

      if (rEnd < 0 || rEnd >= clampedSize || cEnd < 0 || cEnd >= clampedSize) continue;

      let fits = true;
      const cells: [number, number][] = [];
      for (let i = 0; i < letters.length; i++) {
        const rr = r0 + dr * i;
        const cc = c0 + dc * i;
        const existing = grid[rr][cc];
        if (existing !== '' && existing !== letters[i]) {
          fits = false;
          break;
        }
        cells.push([rr, cc]);
      }

      if (fits) {
        cells.forEach(([rr, cc], i) => {
          grid[rr][cc] = letters[i];
        });
        placements.push({ word: entry.orig, cleanWord: entry.clean, cells });
        placed = true;
      }
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < clampedSize; r++) {
    for (let c = 0; c < clampedSize; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = alphabet[Math.floor(nextRand() * alphabet.length)];
      }
    }
  }

  return { size: clampedSize, grid, placements };
}

export function normalizeVocabOcrResponse(rawText: string): VocabItem[] {
  if (!rawText || typeof rawText !== 'string') return [];
  const trimmed = rawText.trim();
  // Strip optional markdown code fences
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const startIdx = withoutFence.indexOf('[');
  const endIdx = withoutFence.lastIndexOf(']');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return [];

  try {
    const parsed = JSON.parse(withoutFence.slice(startIdx, endIdx + 1));
    if (!Array.isArray(parsed)) return [];
    const results: VocabItem[] = [];
    parsed.forEach((row, idx) => {
      if (!row || typeof row !== 'object') return;
      const r = row as Record<string, unknown>;
      const term =
        typeof r.term === 'string'
          ? r.term.trim()
          : typeof r.word === 'string'
            ? r.word.trim()
            : '';
      const translation =
        typeof r.translation === 'string'
          ? r.translation.trim()
          : typeof r.meaning === 'string'
            ? r.meaning.trim()
            : typeof r.de === 'string'
              ? r.de.trim()
              : '';
      if (!term || !translation) return;
      results.push({
        id: `ocr-${Date.now()}-${idx}`,
        term,
        translation,
        example: typeof r.example === 'string' ? r.example.trim() : '',
        emoji: typeof r.emoji === 'string' ? r.emoji.trim().slice(0, 6) : '📘',
        tricky: Boolean(r.tricky),
      });
    });
    return results;
  } catch {
    return [];
  }
}

export function buildEphemeralSessionMeta(now: number = Date.now(), ttlMs: number = SESSION_TTL_MS) {
  return {
    createdAt: now,
    updatedAt: now,
    expiresAt: now + ttlMs,
  };
}

export function isSessionExpired(
  session: Pick<EphemeralLiveSession, 'expiresAt'>,
  now: number = Date.now()
): boolean {
  return typeof session.expiresAt !== 'number' || session.expiresAt <= now;
}
