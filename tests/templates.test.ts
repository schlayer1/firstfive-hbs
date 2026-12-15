import { describe, expect, it } from 'vitest';
import { INTERACTIVE_TEMPLATES, TEMPLATE_BY_ID } from '../src/data/templates';
import { THEME_PACKS, THEME_PACK_LIST, resolveRoleStyle } from '../src/data/themes';
import { MechanicType, SlideRole } from '../src/types/firstfive';

const EXPECTED_MECHANICS: MechanicType[] = [
  'material-stack',
  'pick-one',
  'reveal-grid',
  'swat-arena',
  'timer',
  'balloon-twister',
  'computed-text',
  'draw-guess',
  'talk-check',
  'sort-belt',
  'picture-prompt',
  'text-list',
  'call-out',
  'letter-guess',
  'birthday',
  'listen-point',
  'peek-quiz',
  'simon-says',
  'speed-read',
  'prompt-grid',
  'tricky-words',
  'tug-of-war',
  'video',
  'welcome',
  'hidden-picture',
  'word-hunt',
  'word-race',
  'split-choice',
];

const ALL_ROLES: SlideRole[] = [
  'structure',
  'celebration',
  'date',
  'weather',
  'wellbeing',
  'vocab',
  'game',
  'quiz',
  'speaking',
  'grammar',
  'work',
  'neutral',
];

describe('Interactive Templates & Theme Packs', () => {
  it('defines all 33 templates and covers all 28 mechanics', () => {
    expect(INTERACTIVE_TEMPLATES).toHaveLength(33);

    const uniqueIds = new Set(INTERACTIVE_TEMPLATES.map((t) => t.id));
    expect(uniqueIds.size).toBe(33);

    const coveredMechanics = new Set(INTERACTIVE_TEMPLATES.map((t) => t.mechanic));
    for (const mech of EXPECTED_MECHANICS) {
      expect(coveredMechanics.has(mech)).toBe(true);
    }
    expect(TEMPLATE_BY_ID['fly-swatter']).toBeDefined();
    expect(TEMPLATE_BY_ID['word-hunt']).toBeDefined();
    expect(TEMPLATE_BY_ID['welcome']).toBeDefined();
  });

  it('provides bilingual titles, guides, and valid grade bounds for every template', () => {
    for (const tpl of INTERACTIVE_TEMPLATES) {
      expect(tpl.titleEn.length).toBeGreaterThan(2);
      expect(tpl.titleDe.length).toBeGreaterThan(2);
      expect(tpl.guide.purpose.length).toBeGreaterThan(5);
      expect(tpl.guide.steps.length).toBeGreaterThan(0);
      expect(tpl.gradeMin).toBeGreaterThanOrEqual(1);
      expect(tpl.gradeMax).toBeLessThanOrEqual(13);
      expect(tpl.gradeMin).toBeLessThanOrEqual(tpl.gradeMax);
    }
  });

  it('defines all 6 theme packs with every slide role styled', () => {
    expect(THEME_PACK_LIST).toHaveLength(6);
    for (const pack of THEME_PACK_LIST) {
      expect(THEME_PACKS[pack.key]).toBeDefined();
      for (const role of ALL_ROLES) {
        const style = resolveRoleStyle(pack.key, role);
        expect(style.paperColor).toMatch(/^#/);
        expect(style.inkColor).toMatch(/^#/);
        expect(style.accentColor).toMatch(/^#/);
      }
    }
  });
});
