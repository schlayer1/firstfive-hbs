import React, { useRef, useState } from 'react';
import {
  Camera,
  FileUp,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Volume2,
} from 'lucide-react';
import { LanguageMode, VocabItem, VocabUnit } from '../../types/firstfive';
import { speakText } from '../../utils/speech';
import {
  extractVocabFromDocument,
  parseBulkVocabLines,
} from '../../services/vocabOcrService';

interface VocabViewProps {
  units: VocabUnit[];
  activeUnitId: string;
  onSelectUnit: (id: string) => void;
  onCreateUnit: (title: string) => void;
  onUpdateUnit: (unit: VocabUnit) => void;
  langMode: LanguageMode;
  subjectHint: string;
}

export const VocabView: React.FC<VocabViewProps> = ({
  units,
  activeUnitId,
  onSelectUnit,
  onCreateUnit,
  onUpdateUnit,
  langMode,
  subjectHint,
}) => {
  const activeUnit = units.find((u) => u.id === activeUnitId) || units[0] || null;
  const [term, setTerm] = useState('');
  const [translation, setTranslation] = useState('');
  const [emoji, setEmoji] = useState('');
  const [newUnitTitle, setNewUnitTitle] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [ocrSuccess, setOcrSuccess] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!activeUnit) return null;

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) return;
    const nextItem: VocabItem = {
      id: `v-${Date.now()}`,
      term: term.trim(),
      translation: translation.trim() || term.trim(),
      emoji: emoji.trim() || undefined,
    };
    onUpdateUnit({
      ...activeUnit,
      items: [nextItem, ...activeUnit.items],
      updatedAt: Date.now(),
    });
    setTerm('');
    setTranslation('');
    setEmoji('');
  };

  const toggleTricky = (id: string) => {
    onUpdateUnit({
      ...activeUnit,
      items: activeUnit.items.map((it) =>
        it.id === id ? { ...it, tricky: !it.tricky } : it
      ),
      updatedAt: Date.now(),
    });
  };

  const removeWord = (id: string) => {
    onUpdateUnit({
      ...activeUnit,
      items: activeUnit.items.filter((it) => it.id !== id),
      updatedAt: Date.now(),
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrError(null);
    setOcrSuccess(null);
    setOcrLoading(true);
    try {
      const extracted = await extractVocabFromDocument(file, subjectHint);
      onUpdateUnit({
        ...activeUnit,
        items: [...extracted, ...activeUnit.items],
        updatedAt: Date.now(),
      });
      setOcrSuccess(`${extracted.length} Wörter aus „${file.name}“ importiert!`);
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'OCR-Import fehlgeschlagen.');
    } finally {
      setOcrLoading(false);
      e.target.value = '';
    }
  };

  const handleBulkImport = () => {
    const parsed = parseBulkVocabLines(bulkText);
    if (parsed.length === 0) return;
    onUpdateUnit({
      ...activeUnit,
      items: [...parsed, ...activeUnit.items],
      updatedAt: Date.now(),
    });
    setBulkText('');
    setBulkOpen(false);
    setOcrSuccess(`${parsed.length} Begriffe aus Textliste übernommen.`);
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
      {/* Left: Units sidebar */}
      <aside className="space-y-3 lg:col-span-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B6B65]">
          Vokabel- &amp; Begriffseinheiten
        </h2>

        <div className="space-y-1.5">
          {units.map((u) => {
            const active = u.id === activeUnit.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onSelectUnit(u.id)}
                className={`flex w-full items-center justify-between rounded-2xl border-2 px-3.5 py-3 text-left transition ${
                  active
                    ? 'border-[#1C6E75] bg-white shadow-sm'
                    : 'border-transparent bg-white/70 hover:border-[#D8D8D0] hover:bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#1A1A18]">
                    {u.title}
                  </div>
                  <div className="text-xs text-[#6B6B65]">
                    {u.items.length} Begriffe · {u.items.filter((i) => i.tricky).length} ★
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-[#E8E8E2] bg-white p-3 space-y-2">
          <input
            type="text"
            value={newUnitTitle}
            onChange={(e) => setNewUnitTitle(e.target.value)}
            placeholder="Neue Unit (z. B. Unit 4)…"
            className="w-full rounded-xl border border-[#D8D8D0] px-2.5 py-1.5 text-sm outline-none focus:border-[#1C6E75]"
          />
          <button
            type="button"
            onClick={() => {
              if (!newUnitTitle.trim()) return;
              onCreateUnit(newUnitTitle.trim());
              setNewUnitTitle('');
            }}
            className="flex w-full items-center justify-center gap-1 rounded-xl bg-[#1C6E75] py-1.5 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Einheit anlegen
          </button>
        </div>
      </aside>

      {/* Main Vocab table + AI scanner */}
      <section className="space-y-4 lg:col-span-9">
        {/* Scanner & Import Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1C6E75]/25 bg-gradient-to-r from-[#1C6E75]/10 via-white to-[#FFE500]/15 p-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#1A1A18]">
              <Sparkles className="h-4 w-4 text-[#1C6E75]" />
              Schulbuch-Foto / PDF-Scanner (Gemini OCR)
            </div>
            <p className="text-xs text-[#5B5B55]">
              Vokabelseite abfotografieren oder PDF hochladen – automatisch für Fly Swatter,
              Word Hunt &amp; Tricky Words bereit.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={ocrLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C6E75] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#15575D] disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              {ocrLoading ? 'Analysiere Seite…' : 'Foto / PDF scannen'}
            </button>
            <button
              type="button"
              onClick={() => setBulkOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-white px-3.5 py-2 text-xs font-bold text-[#1A1A18] hover:bg-[#F3F3EE]"
            >
              <FileUp className="h-4 w-4 text-[#1C6E75]" /> Textliste einfügen
            </button>
          </div>
        </div>

        {ocrError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
            {ocrError}
          </div>
        )}
        {ocrSuccess && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            {ocrSuccess}
          </div>
        )}

        {bulkOpen && (
          <div className="space-y-2 rounded-2xl border border-[#D8D8D0] bg-white p-4 shadow-sm">
            <label className="block text-xs font-bold uppercase text-[#5B5B55]">
              Wortliste (pro Zeile: Wort = Übersetzung)
            </label>
            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'library = die Bibliothek\nscience lab = der Naturwissenschaftsraum'}
              className="w-full rounded-xl border border-[#D8D8D0] p-2.5 text-sm outline-none focus:border-[#1C6E75]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#6B6B65]"
              >
                Schließen
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                className="rounded-xl bg-[#1C6E75] px-4 py-1.5 text-xs font-bold text-white"
              >
                Importieren
              </button>
            </div>
          </div>
        )}

        {/* Quick add form */}
        <form
          onSubmit={handleAddWord}
          className="grid gap-2 rounded-2xl border border-[#E8E8E2] bg-white p-3.5 shadow-sm sm:grid-cols-12"
        >
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Wort / Begriff (z. B. playground)"
            className="rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75] sm:col-span-5"
          />
          <input
            type="text"
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
            placeholder="Übersetzung / Erklärung"
            className="rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75] sm:col-span-4"
          />
          <input
            type="text"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="Emoji"
            className="rounded-xl border border-[#D8D8D0] px-3 py-2 text-center text-sm outline-none focus:border-[#1C6E75] sm:col-span-1"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#1C6E75] px-3 py-2 text-xs font-bold text-white hover:bg-[#15575D] sm:col-span-2"
          >
            <Plus className="h-4 w-4" /> Hinzufügen
          </button>
        </form>

        {/* FirstFive-style 3-col Vocab Table */}
        <div className="overflow-hidden rounded-2xl border border-[#E8E8E2] bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8E8E2] bg-[#FAFAF8] text-xs font-extrabold uppercase tracking-wider text-[#6B6B65]">
              <tr>
                <th className="px-4 py-3">Wort / Term</th>
                <th className="px-4 py-3">Übersetzung / Hinweis</th>
                <th className="px-4 py-3 text-right">Tricky / Audio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EA]">
              {activeUnit.items.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAFAF8]">
                  <td className="px-4 py-3 font-bold text-[#1A1A18]">
                    {item.emoji && <span className="mr-2">{item.emoji}</span>}
                    {item.term}
                  </td>
                  <td className="px-4 py-3 text-[#555550]">{item.translation}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => speakText(item.term, langMode)}
                        aria-label={`${item.term} vorlesen`}
                        className="rounded-lg p-1.5 text-[#1C6E75] hover:bg-[#1C6E75]/10"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleTricky(item.id)}
                        aria-label="Als Tricky markieren"
                        className={`rounded-lg p-1.5 transition ${
                          item.tricky
                            ? 'bg-amber-100 text-amber-600'
                            : 'text-[#B0B0A8] hover:bg-[#F3F3EE]'
                        }`}
                      >
                        <Star
                          className="h-4 w-4"
                          fill={item.tricky ? 'currentColor' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWord(item.id)}
                        aria-label={`${item.term} löschen`}
                        className="rounded-lg p-1.5 text-[#A0A098] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
