import { describe, expect, it } from 'vitest';
import {
  SESSION_TTL_MS,
  buildEphemeralSessionMeta,
  daysUntilDate,
  formatLessonDate,
  generateWordHuntGrid,
  isSessionExpired,
  normalizeVocabOcrResponse,
} from '../src/utils/mechanicLogic';
import { parseBulkVocabLines } from '../src/services/vocabOcrService';

describe('Mechanic Logic & Ephemeral Sessions', () => {
  it('builds ephemeral session metadata with 6h TTL and detects expiry', () => {
    const now = 1_700_000_000_000;
    const meta = buildEphemeralSessionMeta(now, SESSION_TTL_MS);
    expect(meta.createdAt).toBe(now);
    expect(meta.updatedAt).toBe(now);
    expect(meta.expiresAt).toBe(now + 6 * 60 * 60 * 1000);

    expect(isSessionExpired(meta, now + 1000)).toBe(false);
    expect(isSessionExpired(meta, now + SESSION_TTL_MS)).toBe(true);
    expect(isSessionExpired({ expiresAt: 0 }, now)).toBe(true);
  });

  it('generates deterministic word-hunt grid containing placed words', () => {
    const puzzle = generateWordHuntGrid(['CAT', 'DOG', 'BOOK', 'SCHOOL'], 10, 42);
    expect(puzzle.size).toBe(10);
    expect(puzzle.grid).toHaveLength(10);
    for (const row of puzzle.grid) {
      expect(row).toHaveLength(10);
    }
    expect(puzzle.placements.length).toBe(4);
    for (const placement of puzzle.placements) {
      const letters = placement.cells.map(([r, c]) => puzzle.grid[r][c]).join('');
      expect(letters).toBe(placement.word);
    }
  });

  it('formats lesson dates cleanly in English and German', () => {
    const sample = new Date('2026-09-14T10:00:00Z');
    const en = formatLessonDate(sample, 'en');
    const de = formatLessonDate(sample, 'de');
    expect(en.monthYear).toContain('SEPTEMBER');
    expect(en.monthYear).toContain('2026');
    expect(en.sentence).toContain('September');
    expect(de.monthYear).toContain('SEPTEMBER');
    expect(de.sentence).toContain('September');
    expect(de.sentence).toContain('2026');
  });

  it('calculates days remaining until target date', () => {
    const now = new Date('2026-05-01T12:00:00');
    expect(daysUntilDate('2026-05-11', now)).toBe(10);
    expect(daysUntilDate('invalid-date', now)).toBe(0);
  });

  it('normalizes fenced Gemini JSON OCR output and bulk text lines', () => {
    const raw =
      '```json\n[{"term":"library","translation":"die Bibliothek","emoji":"📚"},{"word":"desk","meaning":"der Schreibtisch"}]\n```';
    const items = normalizeVocabOcrResponse(raw);
    expect(items).toHaveLength(2);
    expect(items[0].term).toBe('library');
    expect(items[0].translation).toBe('die Bibliothek');
    expect(items[1].term).toBe('desk');
    expect(items[1].translation).toBe('der Schreibtisch');

    const bulk = parseBulkVocabLines('apple = der Apfel\nbook - das Buch');
    expect(bulk).toHaveLength(2);
    expect(bulk[0].term).toBe('apple');
    expect(bulk[1].translation).toBe('das Buch');
  });
});
