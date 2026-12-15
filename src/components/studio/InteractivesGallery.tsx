import React, { useMemo, useState } from 'react';
import {
  Clock,
  Play,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  EquipmentItem,
  InteractiveTemplate,
  LanguageMode,
  SlideInstance,
  SlideRole,
  StudentRosterItem,
  ThemePackKey,
  VocabItem,
} from '../../types/firstfive';
import { INTERACTIVE_TEMPLATES } from '../../data/templates';
import { ROLE_LABELS } from '../../data/themes';
import { SlideSurface } from '../slide/SlideSurface';

interface InteractivesGalleryProps {
  themePackKey: ThemePackKey;
  langMode: LanguageMode;
  vocabItems: VocabItem[];
  roster: StudentRosterItem[];
  equipment: EquipmentItem[];
  onAddTemplate?: (template: InteractiveTemplate) => void;
  onPreviewTemplate?: (template: InteractiveTemplate) => void;
  onClose?: () => void;
  standalone?: boolean;
}

const ROLE_FILTER_ORDER: Array<SlideRole | 'all'> = [
  'all',
  'vocab',
  'game',
  'quiz',
  'speaking',
  'grammar',
  'date',
  'weather',
  'wellbeing',
  'structure',
  'work',
  'celebration',
];

export const InteractivesGallery: React.FC<InteractivesGalleryProps> = ({
  themePackKey,
  langMode,
  vocabItems,
  roster,
  equipment,
  onAddTemplate,
  onPreviewTemplate,
  onClose,
  standalone = false,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<SlideRole | 'all'>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | '5-6' | '7-8' | '9-10'>('all');
  const [inspecting, setInspecting] = useState<InteractiveTemplate | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INTERACTIVE_TEMPLATES.filter((t) => {
      if (roleFilter !== 'all' && t.role !== roleFilter) return false;
      if (gradeFilter === '5-6' && t.gradeMin > 6) return false;
      if (gradeFilter === '7-8' && (t.gradeMax < 7 || t.gradeMin > 8)) return false;
      if (gradeFilter === '9-10' && t.gradeMax < 9) return false;
      if (!q) return true;
      return (
        t.titleEn.toLowerCase().includes(q) ||
        t.titleDe.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [search, roleFilter, gradeFilter]);

  const toPreviewSlide = (tpl: InteractiveTemplate): SlideInstance => ({
    id: `preview-${tpl.id}`,
    templateId: tpl.id,
    slotValues: { ...tpl.defaultSlotValues },
  });

  return (
    <div
      className={
        standalone
          ? 'min-h-screen bg-[#FAFAF8] text-[#1A1A18]'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6 backdrop-blur-sm'
      }
    >
      <div
        className={
          standalone
            ? 'mx-auto max-w-7xl px-4 py-6 sm:px-6'
            : 'flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border-2 border-[#1A1A18] bg-[#FAFAF8] shadow-2xl'
        }
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E8E2] bg-white px-5 py-4 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1C6E75] text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#1A1A18] sm:text-xl">
                Alle {INTERACTIVE_TEMPLATES.length} Interactives &amp; Warm-ups
              </h2>
              <p className="text-xs text-[#6B6B65]">
                Sofort einsetzbare Unterrichtseinstiege (28 Spiel- &amp; Ritualmechaniken)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B65]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Suchen (z. B. Fly swatter, Quiz)…"
                className="w-56 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1C6E75] sm:w-64"
              />
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Galerie schließen"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8D8D0] bg-white text-[#1A1A18] hover:bg-[#F3F3EE]"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E8E2] bg-[#F5F5F0] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {ROLE_FILTER_ORDER.map((r) => {
              const active = roleFilter === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? 'bg-[#1C6E75] text-white shadow-sm'
                      : 'bg-white text-[#4A4A45] border border-[#E0E0D8] hover:bg-[#ECECE5]'
                  }`}
                >
                  {r === 'all' ? 'Alle Rollen' : ROLE_LABELS[r] || r}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {(['all', '5-6', '7-8', '9-10'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  gradeFilter === g
                    ? 'bg-[#1A1A18] text-white'
                    : 'bg-white text-[#6B6B65] border border-[#E0E0D8]'
                }`}
              >
                {g === 'all' ? 'Kl. 5–10' : `Kl. ${g}`}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className={standalone ? 'pt-5' : 'flex-1 overflow-y-auto p-5'}>
          {filtered.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-[#D8D8D0] bg-white p-10 text-center text-[#6B6B65]">
              Keine passenden Interactives für diesen Filter gefunden.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((tpl) => (
                <article
                  key={tpl.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border-2 border-[#E2E2DA] bg-white shadow-sm transition hover:border-[#1C6E75] hover:shadow-md"
                >
                  {/* 16:9 Mini Preview */}
                  <div
                    onClick={() => setInspecting(tpl)}
                    className="relative aspect-video w-full cursor-pointer overflow-hidden border-b border-[#E8E8E2] bg-[#F3F3EE]"
                  >
                    <div className="pointer-events-none h-full w-full">
                      <SlideSurface
                        slide={toPreviewSlide(tpl)}
                        themePackKey={themePackKey}
                        langMode={langMode}
                        vocabItems={vocabItems}
                        roster={roster}
                        equipment={equipment}
                        interactive={false}
                        className="h-full w-full"
                      />
                    </div>
                    <span className="absolute right-2 top-2 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {ROLE_LABELS[tpl.role] || tpl.role}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-extrabold text-[#1A1A18]">
                          {langMode === 'de' ? tpl.titleDe : tpl.titleEn}
                        </h3>
                        <span className="shrink-0 rounded-md bg-[#F2F2EC] px-1.5 py-0.5 text-[11px] font-semibold text-[#555]">
                          Kl. {tpl.gradeMin}–{tpl.gradeMax}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[#6B6B65]">
                        {tpl.summary}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#5B5B55]">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F7F2] px-2 py-0.5">
                          <Clock className="h-3 w-3" /> {Math.round(tpl.durationSeconds / 60)} Min
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F7F2] px-2 py-0.5">
                          <Users className="h-3 w-3" /> {tpl.socialForm}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      {onAddTemplate && (
                        <button
                          type="button"
                          onClick={() => onAddTemplate(tpl)}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1C6E75] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#15575D]"
                        >
                          <Plus className="h-4 w-4" /> Zum Deck
                        </button>
                      )}
                      {onPreviewTemplate && (
                        <button
                          type="button"
                          onClick={() => onPreviewTemplate(tpl)}
                          className="flex items-center justify-center gap-1 rounded-xl border border-[#1A1A18] bg-[#FFE500] px-3 py-2 text-xs font-extrabold text-[#1A1A18] transition hover:brightness-95"
                        >
                          <Play className="h-3.5 w-3.5" /> Testen
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setInspecting(tpl)}
                        className="rounded-xl border border-[#D8D8D0] px-2.5 py-2 text-xs font-semibold text-[#444] hover:bg-[#F3F3EE]"
                      >
                        Info
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Guide Inspector Modal */}
      {inspecting && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setInspecting(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-[#1A1A18] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E8E8E2] bg-[#1C6E75] px-5 py-3.5 text-white">
              <div>
                <h3 className="text-lg font-extrabold">
                  {inspecting.titleEn} · {inspecting.titleDe}
                </h3>
                <p className="text-xs opacity-90">
                  Mechanik: {inspecting.mechanic} · Kl. {inspecting.gradeMin}–{inspecting.gradeMax}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="rounded-lg p-1.5 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[#E2E2DA]">
                <SlideSurface
                  slide={toPreviewSlide(inspecting)}
                  themePackKey={themePackKey}
                  langMode={langMode}
                  vocabItems={vocabItems}
                  roster={roster}
                  equipment={equipment}
                  interactive
                />
              </div>
              <div className="grid gap-3 rounded-2xl bg-[#FAFAF8] p-4 text-sm">
                <div>
                  <span className="font-bold text-[#1C6E75]">Didaktischer Zweck: </span>
                  {inspecting.guide.purpose}
                </div>
                <div>
                  <span className="font-bold text-[#1C6E75]">Ablauf:</span>
                  <ol className="mt-1 list-inside list-decimal space-y-0.5 text-xs text-[#3D3D38]">
                    {inspecting.guide.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </div>
                <div className="text-xs text-[#555]">
                  <span className="font-bold text-[#1A1A18]">Variation: </span>
                  {inspecting.guide.variation}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                {onAddTemplate && (
                  <button
                    type="button"
                    onClick={() => {
                      onAddTemplate(inspecting);
                      setInspecting(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C6E75] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4" /> Zum aktuellen Deck hinzufügen
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
