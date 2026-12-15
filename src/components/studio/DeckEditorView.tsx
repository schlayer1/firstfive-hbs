import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Edit3,
  LayoutGrid,
  MonitorPlay,
  Plus,
  QrCode,
  Trash2,
} from 'lucide-react';
import {
  Deck,
  EquipmentItem,
  InteractiveTemplate,
  LanguageMode,
  SlideInstance,
  StudentRosterItem,
  ThemePackKey,
  VocabItem,
} from '../../types/firstfive';
import { TEMPLATE_BY_ID } from '../../data/templates';
import { ROLE_LABELS } from '../../data/themes';
import { SlideSurface } from '../slide/SlideSurface';
import { InteractivesGallery } from './InteractivesGallery';
import { SlideEditorModal } from './SlideEditorModal';

interface DeckEditorViewProps {
  decks: Deck[];
  activeDeckId: string;
  onSelectDeck: (id: string) => void;
  onCreateDeck: (title: string) => void;
  onUpdateDeck: (deck: Deck) => void;
  onDeleteDeck: (id: string) => void;
  themePackKey: ThemePackKey;
  langMode: LanguageMode;
  vocabItems: VocabItem[];
  roster: StudentRosterItem[];
  equipment: EquipmentItem[];
  onStartSolo: (deck: Deck) => void;
  onStartQrBoard: (deck: Deck) => void;
}

export const DeckEditorView: React.FC<DeckEditorViewProps> = ({
  decks,
  activeDeckId,
  onSelectDeck,
  onCreateDeck,
  onUpdateDeck,
  onDeleteDeck,
  themePackKey,
  langMode,
  vocabItems,
  roster,
  equipment,
  onStartSolo,
  onStartQrBoard,
}) => {
  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0] || null;
  const [showGallery, setShowGallery] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [creatingDeck, setCreatingDeck] = useState(false);

  const editingSlide =
    activeDeck?.slides.find((s) => s.id === editingSlideId) || null;

  const handleAddTemplate = (tpl: InteractiveTemplate) => {
    if (!activeDeck) return;
    const nextSlide: SlideInstance = {
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: tpl.id,
      slotValues: { ...tpl.defaultSlotValues },
    };
    onUpdateDeck({
      ...activeDeck,
      slides: [...activeDeck.slides, nextSlide],
      updatedAt: Date.now(),
    });
    setShowGallery(false);
  };

  const handleMoveSlide = (index: number, dir: -1 | 1) => {
    if (!activeDeck) return;
    const target = index + dir;
    if (target < 0 || target >= activeDeck.slides.length) return;
    const copy = [...activeDeck.slides];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    onUpdateDeck({ ...activeDeck, slides: copy, updatedAt: Date.now() });
  };

  const handleDuplicateSlide = (index: number) => {
    if (!activeDeck) return;
    const src = activeDeck.slides[index];
    const clone: SlideInstance = {
      ...src,
      id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slotValues: { ...src.slotValues },
    };
    const copy = [...activeDeck.slides];
    copy.splice(index + 1, 0, clone);
    onUpdateDeck({ ...activeDeck, slides: copy, updatedAt: Date.now() });
  };

  const handleDeleteSlide = (index: number) => {
    if (!activeDeck) return;
    onUpdateDeck({
      ...activeDeck,
      slides: activeDeck.slides.filter((_, i) => i !== index),
      updatedAt: Date.now(),
    });
  };

  const handleCreateDeckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newDeckTitle.trim();
    if (!title) return;
    onCreateDeck(title);
    setNewDeckTitle('');
    setCreatingDeck(false);
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
      {/* Left Sidebar: Decks list */}
      <aside className="space-y-3 lg:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B6B65]">
            Meine Decks ({decks.length})
          </h2>
          <button
            type="button"
            onClick={() => setCreatingDeck((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#1C6E75] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#15575D]"
          >
            <Plus className="h-3.5 w-3.5" /> Neu
          </button>
        </div>

        {creatingDeck && (
          <form
            onSubmit={handleCreateDeckSubmit}
            className="space-y-2 rounded-2xl border border-[#D8D8D0] bg-white p-3 shadow-sm"
          >
            <input
              type="text"
              value={newDeckTitle}
              onChange={(e) => setNewDeckTitle(e.target.value)}
              placeholder="z. B. Montag 1. Stunde"
              className="w-full rounded-lg border border-[#D8D8D0] px-2.5 py-1.5 text-sm outline-none focus:border-[#1C6E75]"
              autoFocus
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setCreatingDeck(false)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[#6B6B65]"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1C6E75] px-3 py-1 text-xs font-bold text-white"
              >
                Anlegen
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {decks.map((deck) => {
            const active = activeDeck?.id === deck.id;
            return (
              <div
                key={deck.id}
                onClick={() => onSelectDeck(deck.id)}
                className={`group flex cursor-pointer items-center justify-between rounded-2xl border-2 px-3.5 py-3 transition ${
                  active
                    ? 'border-[#1C6E75] bg-white shadow-sm'
                    : 'border-transparent bg-white/70 hover:border-[#D8D8D0] hover:bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#1A1A18]">
                    {deck.title}
                  </div>
                  <div className="text-xs text-[#6B6B65]">
                    {deck.slides.length} Folien
                  </div>
                </div>
                {decks.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDeck(deck.id);
                    }}
                    aria-label={`Deck ${deck.title} löschen`}
                    className="rounded-lg p-1.5 text-[#888] opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowGallery(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1C6E75]/50 bg-[#1C6E75]/5 px-4 py-3 text-sm font-bold text-[#1C6E75] transition hover:border-[#1C6E75] hover:bg-[#1C6E75]/10"
        >
          <LayoutGrid className="h-4 w-4" /> Alle 33 Interactives entdecken
        </button>
      </aside>

      {/* Main area: Selected deck grid */}
      <section className="space-y-4 lg:col-span-9">
        {activeDeck ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E8E2] bg-white px-4 py-3.5 shadow-sm">
              <div>
                <h1 className="text-xl font-extrabold text-[#1A1A18]">
                  {activeDeck.title}
                </h1>
                <p className="text-xs text-[#6B6B65]">
                  Klicke auf eine Folie zum Anpassen oder starte direkt für das Smartboard.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGallery(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3.5 py-2 text-xs font-bold text-[#1A1A18] hover:bg-[#F1F1EC]"
                >
                  <Plus className="h-4 w-4 text-[#1C6E75]" /> Folie hinzufügen
                </button>
                <button
                  type="button"
                  onClick={() => onStartSolo(activeDeck)}
                  disabled={activeDeck.slides.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1A1A18] bg-[#FFE500] px-3.5 py-2 text-xs font-extrabold text-[#1A1A18] shadow-sm hover:brightness-95 disabled:opacity-50"
                >
                  <MonitorPlay className="h-4 w-4" /> Solo am Board
                </button>
                <button
                  type="button"
                  onClick={() => onStartQrBoard(activeDeck)}
                  disabled={activeDeck.slides.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C6E75] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#15575D] disabled:opacity-50"
                >
                  <QrCode className="h-4 w-4" /> Board + Handy-QR
                </button>
              </div>
            </div>

            {activeDeck.slides.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D8D8D0] bg-white p-12 text-center">
                <p className="text-base font-bold text-[#1A1A18]">
                  Dieses Deck enthält noch keine Folien.
                </p>
                <p className="mt-1 text-sm text-[#6B6B65]">
                  Wähle eines der 33 Interactives als Warm-up oder Einstieg aus.
                </p>
                <button
                  type="button"
                  onClick={() => setShowGallery(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1C6E75] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <Plus className="h-4 w-4" /> Erste Folie wählen
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {activeDeck.slides.map((slide, idx) => {
                  const tpl = TEMPLATE_BY_ID[slide.templateId];
                  const effectiveRole = slide.roleOverride || tpl?.role || 'neutral';
                  return (
                    <div
                      key={slide.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border-2 border-[#E2E2DA] bg-white shadow-sm transition hover:border-[#1C6E75]"
                    >
                      <div
                        onClick={() => setEditingSlideId(slide.id)}
                        className="relative aspect-video w-full cursor-pointer overflow-hidden border-b border-[#E8E8E2]"
                      >
                        <div className="pointer-events-none h-full w-full">
                          <SlideSurface
                            slide={slide}
                            themePackKey={slide.themeOverride || themePackKey}
                            langMode={langMode}
                            vocabItems={vocabItems}
                            roster={roster}
                            equipment={equipment}
                            interactive={false}
                            className="h-full w-full"
                          />
                        </div>
                        <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#1A1A18]">
                          {ROLE_LABELS[effectiveRole]}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[#1A1A18]">
                            {slide.customTitle ||
                              (langMode === 'de' ? tpl?.titleDe : tpl?.titleEn) ||
                              slide.templateId}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveSlide(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Nach links"
                            className="rounded-lg p-1.5 text-[#5B5B55] hover:bg-[#F3F3EE] disabled:opacity-30"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSlide(idx, 1)}
                            disabled={idx === activeDeck.slides.length - 1}
                            aria-label="Nach rechts"
                            className="rounded-lg p-1.5 text-[#5B5B55] hover:bg-[#F3F3EE] disabled:opacity-30"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSlideId(slide.id)}
                            aria-label="Bearbeiten"
                            className="rounded-lg p-1.5 text-[#1C6E75] hover:bg-[#1C6E75]/10"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateSlide(idx)}
                            aria-label="Duplizieren"
                            className="rounded-lg p-1.5 text-[#5B5B55] hover:bg-[#F3F3EE]"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSlide(idx)}
                            aria-label="Entfernen"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowGallery(true)}
                  className="flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D0D0C6] bg-[#FAFAF8] p-6 text-[#5B5B55] transition hover:border-[#1C6E75] hover:bg-[#1C6E75]/5 hover:text-[#1C6E75]"
                >
                  <Plus className="h-7 w-7" />
                  <span className="text-sm font-bold">Folie aus 33 Vorlagen wählen</span>
                </button>
              </div>
            )}
          </>
        ) : null}
      </section>

      {showGallery && (
        <InteractivesGallery
          themePackKey={themePackKey}
          langMode={langMode}
          vocabItems={vocabItems}
          roster={roster}
          equipment={equipment}
          onAddTemplate={handleAddTemplate}
          onClose={() => setShowGallery(false)}
        />
      )}

      {editingSlide && activeDeck && (
        <SlideEditorModal
          slide={editingSlide}
          themePackKey={themePackKey}
          langMode={langMode}
          vocabItems={vocabItems}
          roster={roster}
          equipment={equipment}
          onSave={(updated) => {
            onUpdateDeck({
              ...activeDeck,
              slides: activeDeck.slides.map((s) =>
                s.id === updated.id ? updated : s
              ),
              updatedAt: Date.now(),
            });
            setEditingSlideId(null);
          }}
          onClose={() => setEditingSlideId(null)}
        />
      )}
    </div>
  );
};
