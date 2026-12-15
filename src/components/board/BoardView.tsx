import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  MonitorPlay,
  QrCode,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Deck,
  EphemeralLiveSession,
  EquipmentItem,
  LanguageMode,
  RemoteCommand,
  RemoteMeta,
  SchoolClass,
  ScoreState,
  StudentRosterItem,
  ThemePackKey,
  VocabItem,
} from '../../types/firstfive';
import { TEMPLATE_BY_ID } from '../../data/templates';
import { SlideSurface } from '../slide/SlideSurface';
import {
  HbsTeacherUser,
  createEphemeralSession,
  endAndDeleteSession,
  subscribeEphemeralSession,
  updateEphemeralSession,
  updateSessionRemoteMeta,
} from '../../services/firebaseService';

interface BoardViewProps {
  user: HbsTeacherUser;
  activeClass: SchoolClass;
  decks: Deck[];
  vocabItems: VocabItem[];
  initialDeck?: Deck | null;
  soloMode?: boolean;
  onExit: () => void;
}

export const BoardView: React.FC<BoardViewProps> = ({
  user,
  activeClass,
  decks,
  vocabItems,
  initialDeck = null,
  soloMode = false,
  onExit,
}) => {
  // Solo mode state (zero Firestore writes)
  const [soloDeck, setSoloDeck] = useState<Deck | null>(initialDeck);
  const [soloIndex, setSoloIndex] = useState(0);
  const [soloSound, setSoloSound] = useState(true);
  const [soloScore, setSoloScore] = useState<ScoreState>({
    visible: false,
    teamAName: 'Team A',
    teamBName: 'Team B',
    teamA: 0,
    teamB: 0,
  });

  // QR Ephemeral session state
  const [session, setSession] = useState<EphemeralLiveSession | null>(null);
  const [localCmd, setLocalCmd] = useState<RemoteCommand | null>(null);
  const [sessionEndedNotice, setSessionEndedNotice] = useState(false);
  const [controlsPinned, setControlsPinned] = useState(true);

  // Initialize ephemeral QR session if not solo
  useEffect(() => {
    if (soloMode) return;
    let activeCode = '';
    let unsub: (() => void) | null = null;
    let cancelled = false;

    const boot = async () => {
      const created = await createEphemeralSession({
        user,
        classInfo: activeClass,
        deck: initialDeck || null,
        vocabItems,
        roster: activeClass.roster,
        equipment: activeClass.equipment,
      });
      if (cancelled) {
        void endAndDeleteSession(created.code);
        return;
      }
      activeCode = created.code;
      setSession(created);

      unsub = subscribeEphemeralSession(
        created.code,
        (next) => {
          if (!cancelled) setSession(next);
        },
        () => {
          if (!cancelled) setSessionEndedNotice(true);
        }
      );
    };

    void boot();

    const handleBeforeUnload = () => {
      if (activeCode) {
        void endAndDeleteSession(activeCode);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      cancelled = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (unsub) unsub();
      if (activeCode) {
        void endAndDeleteSession(activeCode);
      }
    };
  }, [soloMode]);

  const currentDeck: Deck | null = soloMode ? soloDeck : session?.deck || null;
  const currentIndex = soloMode ? soloIndex : session?.activeSlideIndex || 0;
  const currentSlide = currentDeck?.slides[currentIndex] || null;
  const themePack: ThemePackKey = soloMode
    ? activeClass.themePack
    : session?.themePack || activeClass.themePack;
  const langMode: LanguageMode = soloMode
    ? activeClass.languageMode
    : session?.languageMode || activeClass.languageMode;
  const activeVocab: VocabItem[] = soloMode ? vocabItems : session?.vocabItems || vocabItems;
  const activeRoster: StudentRosterItem[] = soloMode
    ? activeClass.roster
    : session?.roster || activeClass.roster;
  const activeEquipment: EquipmentItem[] = soloMode
    ? activeClass.equipment
    : session?.equipment || activeClass.equipment;
  const soundEnabled = soloMode ? soloSound : session?.soundEnabled ?? true;
  const scoreState = soloMode ? soloScore : session?.scoreState || soloScore;

  const handlePrev = () => {
    if (!currentDeck) return;
    const next = Math.max(0, currentIndex - 1);
    if (soloMode) setSoloIndex(next);
    else if (session) void updateEphemeralSession(session.code, { activeSlideIndex: next });
  };

  const handleNext = () => {
    if (!currentDeck) return;
    const next = Math.min(currentDeck.slides.length - 1, currentIndex + 1);
    if (soloMode) setSoloIndex(next);
    else if (session) void updateEphemeralSession(session.code, { activeSlideIndex: next });
  };

  const handleToggleSound = () => {
    if (soloMode) setSoloSound((s) => !s);
    else if (session) void updateEphemeralSession(session.code, { soundEnabled: !soundEnabled });
  };

  const handleToggleScore = () => {
    const nextScore = { ...scoreState, visible: !scoreState.visible };
    if (soloMode) setSoloScore(nextScore);
    else if (session) void updateEphemeralSession(session.code, { scoreState: nextScore });
  };

  const handleEndBoard = async () => {
    if (!soloMode && session) {
      await endAndDeleteSession(session.code);
    }
    onExit();
  };

  const handleRemoteMeta = (meta: RemoteMeta) => {
    if (!soloMode && session) {
      void updateSessionRemoteMeta(session.code, meta);
    }
  };

  const handleSelectFallbackDeck = async (deck: Deck) => {
    if (soloMode) {
      setSoloDeck(deck);
      setSoloIndex(0);
      return;
    }
    if (session) {
      await updateEphemeralSession(session.code, {
        status: 'active',
        deck,
        activeSlideIndex: 0,
      });
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') void handleEndBoard();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (sessionEndedNotice) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#1C6E75] p-6 text-center text-white">
        <h2 className="text-3xl font-black">Stunde beendet</h2>
        <p className="mt-2 max-w-md text-sm text-white/85">
          Die flüchtige Live-Session wurde automatisch geschlossen und rückstandsfrei aus der
          Datenbank gelöscht.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-6 rounded-2xl border-2 border-[#1A1A18] bg-[#FFE500] px-6 py-3 text-sm font-black text-[#1A1A18]"
        >
          Zurück zum Studio
        </button>
      </div>
    );
  }

  // Pairing Wait Screen matching FirstFive `koppeln`
  if (!currentSlide) {
    const code = session?.code || '------';
    const connectUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/connect/${code}`;
    return (
      <div className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-[#1C6E75] via-[#175D63] to-[#11454A] p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/Siegel_bunt.png" alt="HBS" className="h-10 w-10 rounded-full bg-white p-0.5" />
            <div>
              <div className="text-lg font-black">HBS FirstFive Board</div>
              <div className="text-xs text-white/80">
                Flüchtige Live-Verbindung (Auto-Löschung beim Beenden)
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleEndBoard}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-bold hover:bg-white/25"
          >
            <LogOut className="h-4 w-4" /> Zurück zum Studio
          </button>
        </div>

        <div className="mx-auto grid w-full max-w-4xl items-center gap-8 rounded-3xl border-2 border-white/20 bg-white/10 p-6 backdrop-blur-md md:grid-cols-2 md:p-10">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-white p-6 text-[#1A1A18] shadow-xl">
            {session?.code ? (
              <QRCodeSVG
                value={connectUrl}
                size={224}
                bgColor="#FFFFFF"
                fgColor="#1A1A18"
                level="M"
              />
            ) : (
              <div className="flex h-56 w-56 items-center justify-center rounded-xl bg-[#FAFAF8]">
                <QrCode className="h-20 w-20 text-[#1C6E75]" />
              </div>
            )}
            <div className="mt-3 text-center">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B65]">
                Board-Code
              </div>
              <div className="mt-0.5 font-mono text-3xl font-black tracking-[0.22em] text-[#1C6E75]">
                {code}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE500] px-3 py-1 text-xs font-black text-[#1A1A18]">
              1. Handy koppeln · 2. Deck wählen · 3. Loslegen
            </span>
            <h1 className="text-2xl font-black leading-tight sm:text-3xl">
              Scanne den QR-Code mit deinem Handy als Fernbedienung
            </h1>
            <p className="text-sm text-white/85">
              Dein Smartphone wird zur Lehrkraft-Fernbedienung inklusive geheimer Lösungskarte,
              Punktestand und Handreichung. Direkter Link:
            </p>
            <a
              href={connectUrl}
              target="_blank"
              rel="noreferrer"
              className="block break-all rounded-xl bg-black/25 px-3 py-2 font-mono text-xs text-[#FFE500] underline"
            >
              {connectUrl}
            </a>

            {decks.length > 0 && (
              <div className="pt-2">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-white/75">
                  Oder Deck direkt hier am Board öffnen:
                </div>
                <div className="flex flex-wrap gap-2">
                  {decks.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => void handleSelectFallbackDeck(d)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#1A1A18] shadow hover:bg-[#FFE500]"
                    >
                      <MonitorPlay className="h-3.5 w-3.5 text-[#1C6E75]" />
                      {d.title} ({d.slides.length})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="text-center text-xs text-white/70">
          Klasse: {activeClass.name} · Speichert keine Spieldaten dauerhaft
        </div>
      </div>
    );
  }

  const tpl = TEMPLATE_BY_ID[currentSlide.templateId];

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#1A1A18] select-none"
      onMouseMove={() => setControlsPinned(true)}
    >
      {/* Fullscreen Live Interactive Slide */}
      <SlideSurface
        key={`${currentSlide.id}-${currentIndex}`}
        slide={currentSlide}
        themePackKey={currentSlide.themeOverride || themePack}
        langMode={langMode}
        vocabItems={activeVocab}
        roster={activeRoster}
        equipment={activeEquipment}
        interactive
        soundEnabled={soundEnabled}
        remoteCommand={soloMode ? localCmd : session?.command || null}
        onRemoteMetaChange={handleRemoteMeta}
        className="h-full w-full"
      />

      {/* Team Score HUD Overlay */}
      {scoreState.visible && (
        <div className="fixed right-5 top-4 z-30 flex items-center gap-3 rounded-2xl border-2 border-[#1A1A18] bg-white/95 px-4 py-2 shadow-xl backdrop-blur">
          <div className="text-center">
            <div className="text-[10px] font-extrabold uppercase text-[#1C6E75]">
              {scoreState.teamAName}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = { ...scoreState, teamA: scoreState.teamA + 1 };
                  if (soloMode) setSoloScore(next);
                  else if (session) void updateEphemeralSession(session.code, { scoreState: next });
                }}
                className="text-2xl font-black text-[#1A1A18] hover:text-[#1C6E75]"
              >
                {scoreState.teamA}
              </button>
            </div>
          </div>
          <span className="text-lg font-black text-[#A0A098]">:</span>
          <div className="text-center">
            <div className="text-[10px] font-extrabold uppercase text-rose-600">
              {scoreState.teamBName}
            </div>
            <button
              type="button"
              onClick={() => {
                const next = { ...scoreState, teamB: scoreState.teamB + 1 };
                if (soloMode) setSoloScore(next);
                else if (session) void updateEphemeralSession(session.code, { scoreState: next });
              }}
              className="text-2xl font-black text-[#1A1A18] hover:text-rose-600"
            >
              {scoreState.teamB}
            </button>
          </div>
        </div>
      )}

      {/* Session Badge top-left if QR paired */}
      {!soloMode && session && (
        <div className="fixed left-4 top-4 z-30 flex items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Code: {session.code}</span>
        </div>
      )}

      {/* Bottom Smartboard Control Bar */}
      <div
        className={`fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 transition-opacity ${
          controlsPinned ? 'opacity-100' : 'opacity-25 hover:opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#1A1A18] bg-white/95 px-3 py-2 text-[#1A1A18] shadow-2xl backdrop-blur">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0}
            aria-label="Vorherige Folie"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E2DA] hover:bg-[#F3F3EE] disabled:opacity-35"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="px-2 text-center">
            <div className="text-xs font-extrabold">
              {currentSlide.customTitle ||
                (langMode === 'de' ? tpl?.titleDe : tpl?.titleEn) ||
                'Folie'}
            </div>
            <div className="text-[10px] font-semibold text-[#6B6B65]">
              Folie {currentIndex + 1} / {currentDeck?.slides.length}
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={!currentDeck || currentIndex >= currentDeck.slides.length - 1}
            aria-label="Nächste Folie"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E2DA] hover:bg-[#F3F3EE] disabled:opacity-35"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <span className="mx-1 h-5 w-px bg-[#E2E2DA]" />

          <button
            type="button"
            onClick={handleToggleScore}
            title="Team-Punkte ein/aus"
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold ${
              scoreState.visible
                ? 'bg-[#FFE500] text-[#1A1A18]'
                : 'bg-[#F5F5F0] text-[#5B5B55]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span className="hidden sm:inline">Punkte</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            title="Ton an/aus"
            className="rounded-xl bg-[#F5F5F0] p-2 text-[#1A1A18] hover:bg-[#EAEAE2]"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#1C6E75]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#888]" />
            )}
          </button>

          {soloMode && (
            <button
              type="button"
              onClick={() =>
                setLocalCmd({ id: Date.now(), action: 'reset' })
              }
              className="rounded-xl bg-[#F5F5F0] px-2.5 py-1.5 text-xs font-bold text-[#1A1A18] hover:bg-[#EAEAE2]"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={handleEndBoard}
            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" /> Beenden
          </button>
        </div>
      </div>
    </div>
  );
};
