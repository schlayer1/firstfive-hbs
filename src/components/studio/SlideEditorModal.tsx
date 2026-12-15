import React, { useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  EquipmentItem,
  LanguageMode,
  SlideInstance,
  SlideRole,
  SlotDefinition,
  StudentRosterItem,
  ThemePackKey,
  VocabItem,
} from '../../types/firstfive';
import { TEMPLATE_BY_ID } from '../../data/templates';
import { ROLE_LABELS, THEME_PACK_LIST } from '../../data/themes';
import { SlideSurface } from '../slide/SlideSurface';

interface SlideEditorModalProps {
  slide: SlideInstance;
  themePackKey: ThemePackKey;
  langMode: LanguageMode;
  vocabItems: VocabItem[];
  roster: StudentRosterItem[];
  equipment: EquipmentItem[];
  onSave: (updated: SlideInstance) => void;
  onClose: () => void;
}

const VOCAB_MECHANICS = new Set([
  'swat-arena',
  'balloon-twister',
  'letter-guess',
  'word-hunt',
  'word-race',
  'reveal-grid',
  'draw-guess',
  'listen-point',
  'speed-read',
  'tricky-words',
]);

export const SlideEditorModal: React.FC<SlideEditorModalProps> = ({
  slide,
  themePackKey,
  langMode,
  vocabItems,
  roster,
  equipment,
  onSave,
  onClose,
}) => {
  const tpl = TEMPLATE_BY_ID[slide.templateId];
  const [draft, setDraft] = useState<SlideInstance>(() => ({
    ...slide,
    slotValues: { ...(tpl?.defaultSlotValues || {}), ...slide.slotValues },
  }));

  if (!tpl) return null;

  const updateSlot = (key: string, value: unknown) => {
    setDraft((prev) => ({
      ...prev,
      slotValues: {
        ...prev.slotValues,
        [key]: value,
      },
    }));
  };

  const renderSlotField = (slot: SlotDefinition) => {
    const val = draft.slotValues[slot.key];

    if (slot.type === 'boolean') {
      return (
        <label className="flex items-center justify-between rounded-xl border border-[#E2E2DA] bg-[#FAFAF8] px-3.5 py-2.5 text-sm font-medium cursor-pointer">
          <span>{slot.label}</span>
          <input
            type="checkbox"
            checked={Boolean(val)}
            onChange={(e) => updateSlot(slot.key, e.target.checked)}
            className="h-4 w-4 accent-[#1C6E75]"
          />
        </label>
      );
    }

    if (slot.type === 'choice' && slot.options) {
      return (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
            {slot.label}
          </label>
          <select
            value={String(val ?? '')}
            onChange={(e) => updateSlot(slot.key, e.target.value)}
            className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
          >
            {slot.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (slot.type === 'number' || slot.type === 'duration') {
      return (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
            {slot.label} {slot.type === 'duration' ? '(Sekunden)' : ''}
          </label>
          <input
            type="number"
            min={slot.min ?? 1}
            max={slot.max ?? 3600}
            value={Number(val ?? 60)}
            onChange={(e) => updateSlot(slot.key, Number(e.target.value) || 0)}
            className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
          />
        </div>
      );
    }

    if (slot.type === 'date') {
      return (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
            {slot.label}
          </label>
          <input
            type="date"
            value={String(val ?? '')}
            onChange={(e) => updateSlot(slot.key, e.target.value)}
            className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
          />
        </div>
      );
    }

    if (slot.type === 'textarea') {
      return (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
            {slot.label}
          </label>
          <textarea
            rows={3}
            value={String(val ?? '')}
            onChange={(e) => updateSlot(slot.key, e.target.value)}
            className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
          />
        </div>
      );
    }

    if (slot.type === 'text_list') {
      const list = Array.isArray(val) ? (val as string[]) : [];
      return (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
            {slot.label} (eine Zeile pro Punkt)
          </label>
          <textarea
            rows={4}
            value={list.join('\n')}
            onChange={(e) =>
              updateSlot(
                slot.key,
                e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
              )
            }
            className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
          />
        </div>
      );
    }

    if (slot.type === 'phases') {
      const phases = Array.isArray(val)
        ? (val as Array<{ label: string; minutes?: number; note?: string }>)
        : [];
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
              {slot.label}
            </label>
            <button
              type="button"
              onClick={() =>
                updateSlot(slot.key, [...phases, { label: 'Neue Phase', minutes: 10 }])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#1C6E75]/10 px-2 py-1 text-xs font-bold text-[#1C6E75]"
            >
              <Plus className="h-3.5 w-3.5" /> Phase
            </button>
          </div>
          {phases.map((p, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={p.label}
                onChange={(e) => {
                  const next = phases.map((it, i) =>
                    i === idx ? { ...it, label: e.target.value } : it
                  );
                  updateSlot(slot.key, next);
                }}
                className="flex-1 rounded-lg border border-[#D8D8D0] px-2.5 py-1.5 text-sm"
              />
              <input
                type="number"
                min={1}
                max={90}
                value={p.minutes ?? 10}
                onChange={(e) => {
                  const next = phases.map((it, i) =>
                    i === idx ? { ...it, minutes: Number(e.target.value) || 5 } : it
                  );
                  updateSlot(slot.key, next);
                }}
                className="w-16 rounded-lg border border-[#D8D8D0] px-2 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  updateSlot(
                    slot.key,
                    phases.filter((_, i) => i !== idx)
                  )
                }
                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      );
    }

    if (slot.type === 'quiz') {
      const items = Array.isArray(val)
        ? (val as Array<{ question: string; answer: string; options?: string[] }>)
        : [];
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
              {slot.label}
            </label>
            <button
              type="button"
              onClick={() =>
                updateSlot(slot.key, [
                  ...items,
                  { question: 'Neue Frage?', answer: 'Antwort' },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#1C6E75]/10 px-2 py-1 text-xs font-bold text-[#1C6E75]"
            >
              <Plus className="h-3.5 w-3.5" /> Frage
            </button>
          </div>
          {items.map((item, idx) => (
            <div key={idx} className="space-y-1.5 rounded-xl border border-[#E8E8E2] bg-[#FAFAF8] p-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={item.question}
                  placeholder="Frage"
                  onChange={(e) =>
                    updateSlot(
                      slot.key,
                      items.map((it, i) => (i === idx ? { ...it, question: e.target.value } : it))
                    )
                  }
                  className="flex-1 rounded-lg border border-[#D8D8D0] bg-white px-2.5 py-1 text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateSlot(
                      slot.key,
                      items.filter((_, i) => i !== idx)
                    )
                  }
                  className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={item.answer}
                placeholder="Lösung"
                onChange={(e) =>
                  updateSlot(
                    slot.key,
                    items.map((it, i) => (i === idx ? { ...it, answer: e.target.value } : it))
                  )
                }
                className="w-full rounded-lg border border-[#D8D8D0] bg-white px-2.5 py-1 text-xs"
              />
            </div>
          ))}
        </div>
      );
    }

    // Default text / json fallback
    if (typeof val === 'object' && val !== null) {
      return (
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
            {slot.label}
          </label>
          <textarea
            rows={4}
            value={JSON.stringify(val, null, 2)}
            onChange={(e) => {
              try {
                updateSlot(slot.key, JSON.parse(e.target.value));
              } catch {
                // ignore intermediate invalid JSON typing
              }
            }}
            className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#1C6E75]"
          />
        </div>
      );
    }

    return (
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
          {slot.label}
        </label>
        <input
          type="text"
          value={String(val ?? '')}
          onChange={(e) => updateSlot(slot.key, e.target.value)}
          className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
        />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-2 border-[#1A1A18] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8E8E2] bg-[#1C6E75] px-5 py-3.5 text-white">
          <div>
            <h3 className="text-lg font-extrabold">
              Folie bearbeiten: {langMode === 'de' ? tpl.titleDe : tpl.titleEn}
            </h3>
            <p className="text-xs opacity-85">{tpl.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 gap-6 overflow-y-auto p-5 lg:grid-cols-12">
          {/* Left: Live preview */}
          <div className="space-y-4 lg:col-span-6">
            <div className="aspect-video w-full overflow-hidden rounded-2xl border-2 border-[#1A1A18] shadow-md">
              <SlideSurface
                slide={draft}
                themePackKey={draft.themeOverride || themePackKey}
                langMode={langMode}
                vocabItems={vocabItems}
                roster={roster}
                equipment={equipment}
                interactive
              />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E8E8E2] bg-[#FAFAF8] p-3.5">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
                  Theme-Override
                </label>
                <select
                  value={draft.themeOverride || ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      themeOverride: (e.target.value || undefined) as ThemePackKey | undefined,
                    }))
                  }
                  className="w-full rounded-xl border border-[#D8D8D0] bg-white px-2.5 py-2 text-xs font-medium"
                >
                  <option value="">Klassen-Theme ({themePackKey})</option>
                  {THEME_PACK_LIST.map((tp) => (
                    <option key={tp.key} value={tp.key}>
                      {tp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
                  Farbrolle
                </label>
                <select
                  value={draft.roleOverride || ''}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      roleOverride: (e.target.value || undefined) as SlideRole | undefined,
                    }))
                  }
                  className="w-full rounded-xl border border-[#D8D8D0] bg-white px-2.5 py-2 text-xs font-medium"
                >
                  <option value="">Standard ({ROLE_LABELS[tpl.role]})</option>
                  {(Object.keys(ROLE_LABELS) as SlideRole[]).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Right: Slot form */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5B5B55]">
                Eigener Folientitel (optional)
              </label>
              <input
                type="text"
                value={draft.customTitle || ''}
                placeholder={langMode === 'de' ? tpl.titleDe : tpl.titleEn}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, customTitle: e.target.value || undefined }))
                }
                className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
              />
            </div>

            {VOCAB_MECHANICS.has(tpl.mechanic) && (
              <div className="space-y-2 rounded-2xl border border-[#1C6E75]/30 bg-[#1C6E75]/5 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold uppercase tracking-wide text-[#1C6E75]">
                    Eigene Wörter für diese Folie (optional)
                  </label>
                  {Boolean(draft.slotValues.customWordsText) && (
                    <button
                      type="button"
                      onClick={() => updateSlot('customWordsText', '')}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Zurück auf Klassen-Vokabelliste
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#555550]">
                  Leer lassen = nutzt automatisch die aktive Einheit aus „Vokabular &amp;
                  Begriffe“ ({vocabItems.length} Wörter). Oder eigene Wörter eintragen
                  (1 Zeile pro Wort, optional <code>Wort = Übersetzung</code>):
                </p>
                <textarea
                  rows={4}
                  value={String(draft.slotValues.customWordsText ?? '')}
                  onChange={(e) => updateSlot('customWordsText', e.target.value)}
                  placeholder={'volcano = der Vulkan\nearthquake = das Erdbeben\nisland = die Insel'}
                  className="w-full rounded-xl border border-[#D8D8D0] bg-white px-3 py-2 text-xs outline-none focus:border-[#1C6E75]"
                />
              </div>
            )}

            {tpl.slots.length === 0 && !VOCAB_MECHANICS.has(tpl.mechanic) ? (
              <p className="rounded-xl bg-[#F5F5F0] p-4 text-sm text-[#6B6B65]">
                Dieses Interactive bezieht seine Inhalte automatisch aus eurer aktiven
                Vokabel-Einheit bzw. Klassenliste.
              </p>
            ) : (
              tpl.slots.map((slot) => <div key={slot.key}>{renderSlotField(slot)}</div>)
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E8E8E2] bg-[#FAFAF8] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#D8D8D0] bg-white px-4 py-2 text-sm font-semibold text-[#4A4A45] hover:bg-[#F3F3EE]"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => onSave(draft)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C6E75] px-5 py-2 text-sm font-bold text-white shadow hover:bg-[#15575D]"
          >
            <Check className="h-4 w-4" /> Änderungen übernehmen
          </button>
        </div>
      </div>
    </div>
  );
};
