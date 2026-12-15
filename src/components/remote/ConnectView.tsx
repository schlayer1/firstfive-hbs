import React, { useEffect, useState } from 'react';
import { ArrowRight, KeyRound, Play, Smartphone } from 'lucide-react';
import { Deck, SchoolClass, VocabUnit } from '../../types/firstfive';
import {
  HbsTeacherUser,
  getEphemeralSession,
  updateEphemeralSession,
} from '../../services/firebaseService';

interface ConnectViewProps {
  initialCode?: string;
  user: HbsTeacherUser;
  classes: SchoolClass[];
  units: VocabUnit[];
  decks: Deck[];
  onLoginPin: (pin: string) => Promise<boolean>;
  onConnected: (code: string) => void;
  onCancel: () => void;
}

export const ConnectView: React.FC<ConnectViewProps> = ({
  initialCode = '',
  user,
  classes,
  units,
  decks,
  onLoginPin,
  onConnected,
  onCancel,
}) => {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || '');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [sessionFound, setSessionFound] = useState(false);

  const selectedClass =
    classes.find((c) => c.id === selectedClassId) || classes[0] || null;
  const classDecks = decks.filter(
    (d) => !selectedClass || d.classId === selectedClass.id
  );
  const visibleDecks = classDecks.length > 0 ? classDecks : decks;

  useEffect(() => {
    if (!code || code.length < 4) {
      setSessionFound(false);
      return;
    }
    let cancelled = false;
    void getEphemeralSession(code).then((s) => {
      if (!cancelled) {
        setSessionFound(Boolean(s));
        if (!s && initialCode) {
          setStatusError('Session nicht gefunden oder bereits abgelaufen.');
        } else {
          setStatusError(null);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [code, initialCode]);

  const handlePinVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const ok = await onLoginPin(pin);
    if (!ok) setPinError('PIN ungültig.');
    else setPin('');
  };

  const handleLaunchDeck = async (deck: Deck) => {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      setStatusError('Bitte Board-Code eingeben.');
      return;
    }
    const existing = await getEphemeralSession(cleanCode);
    if (!existing) {
      setStatusError('Keine aktive Board-Session für diesen Code gefunden.');
      return;
    }

    const activeUnit =
      units.find((u) => u.id === selectedClass?.activeUnitId) || units[0];

    await updateEphemeralSession(cleanCode, {
      status: 'active',
      className: selectedClass?.name || 'Klasse',
      themePack: selectedClass?.themePack || 'classroom-bold',
      languageMode: selectedClass?.languageMode || 'en',
      deck,
      vocabItems: activeUnit?.items || [],
      roster: selectedClass?.roster || [],
      equipment: selectedClass?.equipment || [],
      activeSlideIndex: 0,
    });

    onConnected(cleanCode);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] px-4 py-6 text-[#1A1A18]">
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex items-center justify-between rounded-2xl bg-[#1C6E75] px-4 py-3.5 text-white shadow">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5" />
            <div>
              <h1 className="text-base font-black">HBS FirstFive Fernbedienung</h1>
              <p className="text-[11px] text-white/80">Mit dem Smartboard koppeln</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold"
          >
            Studio
          </button>
        </div>

        {/* Code Input */}
        <div className="rounded-2xl border border-[#E8E8E2] bg-white p-4 shadow-sm space-y-2">
          <label className="block text-xs font-bold uppercase text-[#5B5B55]">
            Board-Code
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="z. B. A7K9P2"
            maxLength={10}
            className="w-full rounded-xl border-2 border-[#D8D8D0] px-4 py-2.5 text-center font-mono text-2xl font-black tracking-[0.2em] outline-none focus:border-[#1C6E75]"
          />
          {statusError && (
            <p className="text-xs font-semibold text-rose-600">{statusError}</p>
          )}
          {sessionFound && (
            <p className="text-xs font-bold text-emerald-700">
              ✓ Board {code} bereit zur Steuerung
            </p>
          )}
        </div>

        {/* Optional PIN Login on Mobile */}
        {user.isGuest ? (
          <form
            onSubmit={handlePinVerify}
            className="rounded-2xl border border-[#E8E8E2] bg-white p-4 shadow-sm space-y-2"
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1C6E75]">
              <KeyRound className="h-3.5 w-3.5" /> Optional: Mit HBS-PIN eigene Decks laden
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="4-stellige PIN"
                className="flex-1 rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#1C6E75] px-4 py-2 text-xs font-bold text-white"
              >
                Laden
              </button>
            </div>
            {pinError && <p className="text-xs text-rose-600">{pinError}</p>}
          </form>
        ) : (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
            Angemeldet als {user.name}
          </div>
        )}

        {/* Class & Deck picker */}
        <div className="rounded-2xl border border-[#E8E8E2] bg-white p-4 shadow-sm space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
              Klasse auswählen
            </label>
            <select
              value={selectedClass?.id || ''}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm font-semibold"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.subject}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-[#5B5B55]">
              Deck auf Board starten
            </div>
            {visibleDecks.map((deck) => (
              <button
                key={deck.id}
                type="button"
                onClick={() => void handleLaunchDeck(deck)}
                className="flex w-full items-center justify-between rounded-2xl border-2 border-[#E2E2DA] bg-[#FAFAF8] px-4 py-3 text-left transition hover:border-[#1C6E75] hover:bg-white"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#1A1A18]">
                    {deck.title}
                  </div>
                  <div className="text-xs text-[#6B6B65]">
                    {deck.slides.length} Folien
                  </div>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE500] text-[#1A1A18]">
                  <Play className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => onConnected(code)}
            disabled={!sessionFound}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C6E75] disabled:opacity-40"
          >
            Direkt zur laufenden Fernbedienung <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
