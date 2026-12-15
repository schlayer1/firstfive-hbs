import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Lightbulb,
  LogOut,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
} from 'lucide-react';
import { EphemeralLiveSession } from '../../types/firstfive';
import { TEMPLATE_BY_ID } from '../../data/templates';
import { SlideSurface } from '../slide/SlideSurface';
import {
  endAndDeleteSession,
  sendRemoteCommand,
  subscribeEphemeralSession,
  updateEphemeralSession,
  updateSessionScore,
} from '../../services/firebaseService';

interface RemoteViewProps {
  code: string;
  onExit: () => void;
}

export const RemoteView: React.FC<RemoteViewProps> = ({ code, onExit }) => {
  const [session, setSession] = useState<EphemeralLiveSession | null>(null);
  const [ended, setEnded] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);

  useEffect(() => {
    const unsub = subscribeEphemeralSession(
      code,
      (next) => setSession(next),
      () => setEnded(true)
    );
    return () => unsub();
  }, [code]);

  if (ended) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF8] p-6 text-center text-[#1A1A18]">
        <h2 className="text-xl font-black">Board-Session beendet</h2>
        <p className="mt-1 text-sm text-[#6B6B65]">
          Die flüchtige Sitzung ({code}) wurde geschlossen und gelöscht.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-5 rounded-xl bg-[#1C6E75] px-5 py-2.5 text-xs font-bold text-white"
        >
          Zurück zum Studio
        </button>
      </div>
    );
  }

  if (!session || !session.deck) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF8] p-6 text-center text-[#1A1A18]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#1C6E75] border-t-transparent" />
        <p className="mt-3 text-sm font-semibold text-[#5B5B55]">
          Verbinde mit Board {code}…
        </p>
      </div>
    );
  }

  const slides = session.deck.slides || [];
  const activeIdx = Math.min(session.activeSlideIndex || 0, Math.max(0, slides.length - 1));
  const slide = slides[activeIdx];
  const tpl = slide ? TEMPLATE_BY_ID[slide.templateId] : undefined;
  const mechanic = tpl?.mechanic;

  const cmd = (action: string, payload?: Record<string, unknown>) =>
    void sendRemoteCommand(session.code, action, payload);

  const setSlideIndex = (idx: number) => {
    const bounded = Math.max(0, Math.min(slides.length - 1, idx));
    void updateEphemeralSession(session.code, { activeSlideIndex: bounded });
  };

  const adjustTeamScore = (team: 'A' | 'B', delta: number) => {
    const cur = session.scoreState;
    void updateSessionScore(session.code, {
      ...cur,
      visible: true,
      teamA: team === 'A' ? Math.max(0, cur.teamA + delta) : cur.teamA,
      teamB: team === 'B' ? Math.max(0, cur.teamB + delta) : cur.teamB,
    });
  };

  const handleEndSession = async () => {
    await endAndDeleteSession(session.code);
    onExit();
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-24 text-[#1A1A18]">
      {/* Compact Top Bar matching FirstFive Fernbedienung */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#1C6E75] px-4 py-3 text-white shadow">
        <div className="min-w-0">
          <div className="truncate text-sm font-black">
            {session.className} · {session.deck.title}
          </div>
          <div className="text-[11px] text-white/80">
            Code {session.code} · Folie {activeIdx + 1}/{slides.length}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleEndSession()}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Beenden
        </button>
      </header>

      <div className="mx-auto max-w-md space-y-3 p-4">
        {/* Live Mini Board Preview */}
        {slide && (
          <div className="overflow-hidden rounded-2xl border-2 border-[#1A1A18] bg-white shadow">
            <div className="pointer-events-none aspect-video w-full overflow-hidden">
              <SlideSurface
                slide={slide}
                themePackKey={slide.themeOverride || session.themePack}
                langMode={session.languageMode}
                vocabItems={session.vocabItems}
                roster={session.roster}
                equipment={session.equipment}
                interactive={false}
                className="h-full w-full"
              />
            </div>
            <div className="flex items-center justify-between border-t border-[#E8E8E2] bg-white px-3.5 py-2">
              <span className="text-xs font-extrabold">
                {slide.customTitle ||
                  (session.languageMode === 'de' ? tpl?.titleDe : tpl?.titleEn)}
              </span>
              {session.remoteMeta?.roundLabel && (
                <span className="rounded-full bg-[#F5F5F0] px-2 py-0.5 text-[11px] font-bold text-[#1C6E75]">
                  {session.remoteMeta.roundLabel}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Secret Teacher Card */}
        {session.remoteMeta?.secretText && (
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-3.5 shadow-sm">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
              🔒 Nur für deine Ansicht · {session.remoteMeta.secretLabel || 'Lösung'}
            </div>
            <div className="mt-1 text-lg font-black text-[#1A1A18]">
              {session.remoteMeta.secretText}
            </div>
            {session.remoteMeta.secretSubtext && (
              <div className="mt-0.5 text-xs text-amber-900">
                {session.remoteMeta.secretSubtext}
              </div>
            )}
          </div>
        )}

        {/* Mechanic-Specific Quick Action Grid */}
        <div className="rounded-2xl border border-[#E2E2DA] bg-white p-3.5 shadow-sm space-y-2.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B6B65]">
            Live-Steuerung
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(mechanic === 'swat-arena' ||
              mechanic === 'balloon-twister' ||
              mechanic === 'listen-point' ||
              mechanic === 'word-race') && (
              <button
                type="button"
                onClick={() => cmd('go')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFE500] px-3 py-3 text-xs font-black text-[#1A1A18] border border-[#1A1A18]"
              >
                <Play className="h-4 w-4" /> Start / Drehen
              </button>
            )}

            {(mechanic === 'swat-arena' ||
              mechanic === 'pick-one' ||
              mechanic === 'listen-point' ||
              mechanic === 'tricky-words' ||
              mechanic === 'speed-read') && (
              <button
                type="button"
                onClick={() => cmd('speak')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1C6E75] px-3 py-3 text-xs font-bold text-white"
              >
                <Volume2 className="h-4 w-4" /> Vorlesen
              </button>
            )}

            {(mechanic === 'reveal-grid' ||
              mechanic === 'peek-quiz' ||
              mechanic === 'hidden-picture' ||
              mechanic === 'letter-guess' ||
              mechanic === 'draw-guess' ||
              mechanic === 'tricky-words' ||
              mechanic === 'word-hunt') && (
              <button
                type="button"
                onClick={() => cmd('reveal')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1C6E75] px-3 py-3 text-xs font-bold text-white"
              >
                <Eye className="h-4 w-4" /> Aufdecken
              </button>
            )}

            {(mechanic === 'letter-guess' ||
              mechanic === 'hidden-picture' ||
              mechanic === 'peek-quiz' ||
              mechanic === 'word-hunt') && (
              <button
                type="button"
                onClick={() => cmd('hint')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3 py-3 text-xs font-bold text-[#1A1A18]"
              >
                <Lightbulb className="h-4 w-4 text-amber-500" /> Tipp / Teil aufdecken
              </button>
            )}

            {(mechanic === 'timer' ||
              mechanic === 'speed-read' ||
              mechanic === 'word-race') && (
              <>
                <button
                  type="button"
                  onClick={() => cmd('timer_toggle')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1C6E75] px-3 py-3 text-xs font-bold text-white"
                >
                  <Timer className="h-4 w-4" /> Start / Pause
                </button>
                <button
                  type="button"
                  onClick={() => cmd('timer_add')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3 py-3 text-xs font-bold"
                >
                  +30 Sek
                </button>
              </>
            )}

            {mechanic === 'sort-belt' && (
              <>
                <button
                  type="button"
                  onClick={() => cmd('sort_left')}
                  className="rounded-xl bg-[#1C6E75] px-3 py-3 text-xs font-bold text-white"
                >
                  ← Links
                </button>
                <button
                  type="button"
                  onClick={() => cmd('sort_right')}
                  className="rounded-xl bg-[#1A1A18] px-3 py-3 text-xs font-bold text-white"
                >
                  Rechts →
                </button>
              </>
            )}

            {mechanic === 'tug-of-war' && (
              <>
                <button
                  type="button"
                  onClick={() => cmd('team_a')}
                  className="rounded-xl bg-[#1C6E75] px-3 py-3 text-xs font-bold text-white"
                >
                  Team Links zieht!
                </button>
                <button
                  type="button"
                  onClick={() => cmd('team_b')}
                  className="rounded-xl bg-rose-600 px-3 py-3 text-xs font-bold text-white"
                >
                  Team Rechts zieht!
                </button>
              </>
            )}

            {mechanic === 'birthday' && (
              <button
                type="button"
                onClick={() => cmd('confetti')}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#FFE500] px-3 py-3 text-xs font-black text-[#1A1A18] border border-[#1A1A18]"
              >
                <Sparkles className="h-4 w-4" /> Konfetti!
              </button>
            )}

            <button
              type="button"
              onClick={() => cmd('next')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3 py-3 text-xs font-bold text-[#1A1A18]"
            >
              Nächstes Element →
            </button>

            <button
              type="button"
              onClick={() => cmd('reset')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3 py-3 text-xs font-bold text-[#1A1A18]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Collapsible Team Scoreboard */}
        <div className="overflow-hidden rounded-2xl border border-[#E2E2DA] bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setScoreOpen((o) => !o)}
            className="flex w-full items-center justify-between px-4 py-3 text-xs font-extrabold"
          >
            <span className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              Punktestand ({session.scoreState.teamA} : {session.scoreState.teamB})
            </span>
            {scoreOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {scoreOpen && (
            <div className="grid grid-cols-2 gap-3 border-t border-[#F0F0EA] p-3.5">
              <div className="rounded-xl bg-[#FAFAF8] p-2.5 text-center">
                <div className="text-xs font-bold text-[#1C6E75]">
                  {session.scoreState.teamAName}
                </div>
                <div className="my-1 text-2xl font-black">{session.scoreState.teamA}</div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustTeamScore('A', -1)}
                    className="h-8 w-8 rounded-lg border bg-white font-bold"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustTeamScore('A', 1)}
                    className="h-8 w-8 rounded-lg bg-[#1C6E75] font-bold text-white"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#FAFAF8] p-2.5 text-center">
                <div className="text-xs font-bold text-rose-600">
                  {session.scoreState.teamBName}
                </div>
                <div className="my-1 text-2xl font-black">{session.scoreState.teamB}</div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustTeamScore('B', -1)}
                    className="h-8 w-8 rounded-lg border bg-white font-bold"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustTeamScore('B', 1)}
                    className="h-8 w-8 rounded-lg bg-rose-600 font-bold text-white"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Teacher Guide */}
        {tpl && (
          <div className="overflow-hidden rounded-2xl border border-[#E2E2DA] bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setGuideOpen((o) => !o)}
              className="flex w-full items-center justify-between px-4 py-3 text-xs font-extrabold"
            >
              <span className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#1C6E75]" /> Handreichung
              </span>
              {guideOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {guideOpen && (
              <div className="space-y-2 border-t border-[#F0F0EA] px-4 py-3 text-xs text-[#444]">
                <p>
                  <strong>Zweck:</strong> {tpl.guide.purpose}
                </p>
                <ol className="list-inside list-decimal space-y-0.5">
                  {tpl.guide.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
                <p>
                  <strong>Variation:</strong> {tpl.guide.variation}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Horizontal Slide Filmstrip */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {slides.map((s, idx) => {
            const t = TEMPLATE_BY_ID[s.templateId];
            const active = idx === activeIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIndex(idx)}
                className={`shrink-0 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                  active
                    ? 'border-[#1C6E75] bg-[#1C6E75] text-white'
                    : 'border-[#E2E2DA] bg-white text-[#1A1A18]'
                }`}
              >
                {idx + 1}. {s.customTitle || (session.languageMode === 'de' ? t?.titleDe : t?.titleEn)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fixed Bottom Transport Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E2E2DA] bg-white px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-md items-center gap-2">
          <button
            type="button"
            onClick={() => setSlideIndex(activeIdx - 1)}
            disabled={activeIdx === 0}
            className="flex h-11 w-12 items-center justify-center rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] disabled:opacity-35"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIndex(activeIdx + 1)}
            disabled={activeIdx >= slides.length - 1}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1C6E75] px-4 text-sm font-black text-white disabled:opacity-35"
          >
            <span>Nächste Folie</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
