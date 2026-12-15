import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { generateWordHuntGrid } from '../../utils/mechanicLogic';
import { playSfx, preloadSpeech, speakText } from '../../utils/speech';
import { SlideFrame } from '../slide/SlideFrame';
import type { MechanicProps } from './types';

function FlySvg({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 36" className={className} aria-hidden="true">
      <ellipse cx="14" cy="11" rx="7" ry="4.5" fill="rgba(203,213,225,0.85)" stroke="#334155" strokeWidth="1.2" transform="rotate(-25 14 11)" />
      <ellipse cx="26" cy="11" rx="7" ry="4.5" fill="rgba(203,213,225,0.85)" stroke="#334155" strokeWidth="1.2" transform="rotate(25 26 11)" />
      <ellipse cx="20" cy="21" rx="6" ry="8" fill="#1e293b" />
      <circle cx="17.5" cy="14" r="2.2" fill="#dc2626" />
      <circle cx="22.5" cy="14" r="2.2" fill="#dc2626" />
      <path d="M14 18 L8 16 M14 22 L7 23 M15 26 L10 30 M26 18 L32 16 M26 22 L33 23 M25 26 L30 30" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/* =========================================================
 * 1. SWAT-ARENA (Fly swatter)
 * ========================================================= */
export const SwatArenaMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  vocabItems,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const roundSeconds = Number(slide.slotValues.round_seconds) || 60;
  const maxCards = Math.min(24, Math.max(8, Number(slide.slotValues.cards) || 18));
  const useEmoji = slide.slotValues.darstellung === 'emoji';
  const isDuel = slide.slotValues.mode === 'duel';

  const pool = useMemo(() => vocabItems.slice(0, maxCards), [vocabItems, maxCards]);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(roundSeconds);
  const [score, setScore] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [activeTurn, setActiveTurn] = useState<'A' | 'B'>('A');
  const [targetIdx, setTargetIdx] = useState(0);
  const [swattedId, setSwattedId] = useState<string | null>(null);
  const [wrongId, setWrongId] = useState<string | null>(null);

  const currentTarget = pool[targetIdx % Math.max(1, pool.length)];

  useEffect(() => {
    if (interactive && soundEnabled && useEmoji && pool.length > 0) {
      preloadSpeech(pool.map((w) => w.term), langMode, soundEnabled);
    }
  }, [interactive, langMode, pool, soundEnabled, useEmoji]);

  useEffect(() => {
    if (!currentTarget) return;
    onRemoteMetaChange?.({
      secretLabel: langMode === 'de' ? 'Gesucht' : 'Target',
      secretText: `${currentTarget.translation} → ${currentTarget.term}`,
      roundLabel: running ? `${secondsLeft}s · ${score} Pkt` : 'Bereit',
    });
  }, [currentTarget, langMode, onRemoteMetaChange, running, score, secondsLeft]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playSfx('gong', soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  const startRound = () => {
    setScore(0);
    setScoreB(0);
    setSecondsLeft(roundSeconds);
    setTargetIdx(Math.floor(Math.random() * Math.max(1, pool.length)));
    setRunning(true);
    playSfx('pop', soundEnabled);
    if (useEmoji && currentTarget) speakText(currentTarget.term, langMode, soundEnabled);
  };

  const skipWord = () => {
    if (!pool.length) return;
    const next = (targetIdx + 1 + Math.floor(Math.random() * Math.max(1, pool.length - 1))) % pool.length;
    setTargetIdx(next);
    if (useEmoji && pool[next]) speakText(pool[next].term, langMode, soundEnabled);
  };

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'go' || remoteCommand.action === 'reset') startRound();
    if (remoteCommand.action === 'skip') skipWord();
    if (remoteCommand.action === 'speak' && currentTarget) speakText(currentTarget.term, langMode, soundEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  const handleTileClick = (itemId: string) => {
    if (!interactive || !currentTarget) return;
    if (!running) setRunning(true);
    if (itemId === currentTarget.id) {
      playSfx('hit', soundEnabled);
      setSwattedId(itemId);
      if (isDuel && activeTurn === 'B') setScoreB((s) => s + 1);
      else setScore((s) => s + 1);
      if (isDuel) setActiveTurn((t) => (t === 'A' ? 'B' : 'A'));
      window.setTimeout(() => {
        setSwattedId(null);
        skipWord();
      }, 220);
    } else {
      playSfx('miss', soundEnabled);
      setWrongId(itemId);
      window.setTimeout(() => setWrongId(null), 320);
    }
  };

  const progressPct = Math.max(0, Math.min(100, (secondsLeft / roundSeconds) * 100));

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="flex flex-col gap-1.5 w-36">
          <div className="inline-flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 font-bold text-xl tabular-nums">
              {secondsLeft}s
            </span>
            {!running && interactive && (
              <button
                type="button"
                onClick={startRound}
                className="px-3 py-1 rounded-full bg-hbs-blue text-white font-bold text-sm shadow hover:brightness-110 cursor-pointer"
              >
                Go!
              </button>
            )}
          </div>
          <div className="w-32 h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-[#00739e] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      }
      topRightSlot={
        <div className="flex items-center gap-3">
          {isDuel ? (
            <div className="flex items-center gap-2 text-2xl font-bold tabular-nums">
              <span className={`px-3 py-1 rounded-xl ${activeTurn === 'A' ? 'bg-red-100 text-red-700 ring-2 ring-red-400' : 'text-slate-600'}`}>
                A: {score}
              </span>
              <span className={`px-3 py-1 rounded-xl ${activeTurn === 'B' ? 'bg-sky-100 text-sky-700 ring-2 ring-sky-400' : 'text-slate-600'}`}>
                B: {scoreB}
              </span>
            </div>
          ) : (
            <div className="text-[40px] font-bold tabular-nums leading-none">{score}</div>
          )}
        </div>
      }
    >
      {/* Yellow Highlighter Target Prompt */}
      <div className="flex items-center justify-center gap-3 my-2">
        <div className="ff-highlighter">
          <span className="font-sketch text-[38px] font-bold text-[#172326]">
            {currentTarget
              ? useEmoji
                ? `Listen & swat!`
                : currentTarget.translation
              : 'No words loaded'}
          </span>
        </div>
        {useEmoji && currentTarget && interactive && (
          <button
            type="button"
            onClick={() => speakText(currentTarget.term, langMode, soundEnabled)}
            className="w-11 h-11 rounded-full bg-[#00739e] text-white flex items-center justify-center shadow hover:scale-105 cursor-pointer"
            aria-label="Wort vorlesen"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Tilted Blue Word Tiles Grid + Animated Flies */}
      <div className="relative flex-1 grid grid-cols-6 gap-x-4 gap-y-3 items-center px-3 py-2">
        {pool.map((item, idx) => {
          const rot = ((idx % 5) - 2) * 1.4;
          const isSwatted = swattedId === item.id;
          const isWrong = wrongId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTileClick(item.id)}
              style={{ transform: `rotate(${rot}deg)` }}
              className={`ff-word-tile relative px-3 py-3 min-h-[68px] flex flex-col items-center justify-center text-center cursor-pointer ${
                isSwatted ? '!bg-emerald-500 scale-105' : ''
              } ${isWrong ? '!bg-red-500 animate-pulse' : ''}`}
            >
              {useEmoji ? (
                <span className="text-4xl leading-none">{item.emoji || '📘'}</span>
              ) : (
                <span className="font-sketch text-[22px] font-semibold leading-tight underline decoration-white/60 underline-offset-4">
                  {item.term}
                </span>
              )}
              {idx % 4 === 1 && (
                <FlySvg className="w-7 h-7 absolute -top-3 -right-2 pointer-events-none ff-fly-buzz" />
              )}
            </button>
          );
        })}

        {/* Ambient hovering flies */}
        <FlySvg className="w-8 h-8 absolute top-2 left-4 pointer-events-none ff-fly-buzz opacity-85" />
        <FlySvg className="w-8 h-8 absolute bottom-3 right-5 pointer-events-none ff-fly-buzz opacity-85" />
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 2. BALLOON-TWISTER (Balloon Twister)
 * ========================================================= */
const BALLOON_COLORS = ['#ef4444', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export const BalloonTwisterMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  vocabItems,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const items = useMemo(() => vocabItems.slice(0, 8), [vocabItems]);
  const [targetIdx, setTargetIdx] = useState(0);
  const [poppedIds, setPoppedIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const target = items[targetIdx % Math.max(1, items.length)];

  useEffect(() => {
    if (target) {
      onRemoteMetaChange?.({
        secretLabel: 'Gesucht',
        secretText: `${target.translation} → ${target.term}`,
        roundLabel: `${score} Punkte`,
      });
    }
  }, [onRemoteMetaChange, score, target]);

  const resetRound = () => {
    setPoppedIds([]);
    setScore(0);
    setTargetIdx(0);
  };

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'reset') resetRound();
    if (remoteCommand.action === 'skip') setTargetIdx((i) => (i + 1) % Math.max(1, items.length));
  }, [items.length, remoteCommand]);

  const handlePop = (id: string) => {
    if (!interactive || !target || poppedIds.includes(id)) return;
    if (id === target.id) {
      playSfx('pop', soundEnabled);
      setPoppedIds((prev) => [...prev, id]);
      setScore((s) => s + 1);
      const remaining = items.filter((it) => it.id !== id && !poppedIds.includes(it.id));
      if (remaining.length > 0) {
        const nextIdx = items.findIndex((it) => it.id === remaining[0].id);
        setTargetIdx(nextIdx >= 0 ? nextIdx : 0);
      } else {
        playSfx('win', soundEnabled);
      }
    } else {
      playSfx('miss', soundEnabled);
    }
  };

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="px-4 py-1.5 rounded-full bg-sky-100 text-sky-900 font-bold text-xl tabular-nums">
          {score} / {items.length}
        </div>
      }
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={resetRound}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Neu</span>
          </button>
        )
      }
    >
      <div className="flex justify-center mb-4">
        <div className="ff-highlighter">
          <span className="font-sketch text-[34px] font-bold text-[#172326]">
            {poppedIds.length >= items.length ? 'Well done! 🎉' : target?.translation || '—'}
          </span>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-4 gap-6 items-center px-6">
        {items.map((item, idx) => {
          const popped = poppedIds.includes(item.id);
          const color = BALLOON_COLORS[idx % BALLOON_COLORS.length];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePop(item.id)}
              disabled={popped}
              style={{ animationDelay: `${idx * 0.35}s` }}
              className={`ff-balloon-bob relative flex flex-col items-center justify-center transition-all cursor-pointer ${
                popped ? 'opacity-15 scale-75 cursor-default' : 'hover:scale-105'
              }`}
            >
              <div
                className="w-44 h-44 rounded-[50%_50%_46%_46%] flex items-center justify-center px-4 text-center text-white font-sketch text-2xl font-bold shadow-[inset_-10px_-14px_0_rgba(0,0,0,0.12),0_14px_24px_rgba(0,0,0,0.18)] border-2 border-black/15"
                style={{ backgroundColor: color }}
              >
                <span>{popped ? '💥' : item.term}</span>
              </div>
              <div className="w-0.5 h-10 bg-slate-400" />
            </button>
          );
        })}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 3. LETTER-GUESS (Hangman)
 * ========================================================= */
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const LetterGuessMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  vocabItems,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const maxMistakes = Number(slide.slotValues.versuche) || 8;
  const styleKind = (slide.slotValues.bild as string) || 'classic';
  const showHintMode = (slide.slotValues.tipp as string) || 'translation';
  const speakOnWin = slide.slotValues.sagen !== false;

  const words = useMemo(
    () => vocabItems.filter((w) => /^[a-zA-ZäöüÄÖÜ ]{3,16}$/.test(w.term)),
    [vocabItems]
  );
  const [wordIdx, setWordIdx] = useState(0);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [showTip, setShowTip] = useState(false);

  const active = words[wordIdx % Math.max(1, words.length)] || {
    id: 'fallback',
    term: 'blanket',
    translation: 'die Decke',
    emoji: '🛏️',
  };
  const upperTarget = active.term.toUpperCase();
  const lettersNeeded = Array.from(new Set(upperTarget.replace(/[^A-ZÄÖÜ]/g, '').split('')));
  const mistakes = guessed.filter((ch) => !lettersNeeded.includes(ch)).length;
  const won = lettersNeeded.every((ch) => guessed.includes(ch));
  const lost = mistakes >= maxMistakes;

  useEffect(() => {
    onRemoteMetaChange?.({
      secretLabel: 'Lösungswort',
      secretText: `${active.term} (${active.translation})`,
      roundLabel: `Fehler ${mistakes}/${maxMistakes}`,
    });
  }, [active.term, active.translation, maxMistakes, mistakes, onRemoteMetaChange]);

  const nextWord = () => {
    setWordIdx((i) => (i + 1) % Math.max(1, words.length));
    setGuessed([]);
    setShowTip(false);
  };

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'next' || remoteCommand.action === 'reset') nextWord();
    if (remoteCommand.action === 'reveal') {
      setGuessed(lettersNeeded);
      if (speakOnWin) speakText(active.term, langMode, soundEnabled);
    }
    if (remoteCommand.action === 'hint') setShowTip(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  const handleGuess = (letter: string) => {
    if (!interactive || won || lost || guessed.includes(letter)) return;
    const next = [...guessed, letter];
    setGuessed(next);
    if (lettersNeeded.includes(letter)) {
      playSfx('hit', soundEnabled);
      if (lettersNeeded.every((ch) => next.includes(ch))) {
        playSfx('win', soundEnabled);
        if (speakOnWin) speakText(active.term, langMode, soundEnabled);
      }
    } else {
      playSfx('miss', soundEnabled);
    }
  };

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="px-4 py-1.5 rounded-full bg-rose-100 text-rose-900 font-bold text-lg tabular-nums">
          {mistakes} / {maxMistakes}
        </div>
      }
      topRightSlot={
        interactive && (
          <div className="flex items-center gap-2">
            {showHintMode !== 'none' && (
              <button
                type="button"
                onClick={() => setShowTip((s) => !s)}
                className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 font-semibold text-sm cursor-pointer"
              >
                Tipp
              </button>
            )}
            <button
              type="button"
              onClick={nextWord}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 font-semibold text-sm cursor-pointer"
            >
              Nächstes
            </button>
          </div>
        )
      }
    >
      <div className="flex-1 grid grid-cols-12 gap-6 items-center">
        {/* Left: Progress Illustration */}
        <div className="col-span-4 flex flex-col items-center justify-center bg-slate-50 rounded-3xl border-2 border-slate-200 h-full p-6">
          {styleKind === 'rocket' ? (
            <div className="text-center">
              <div className="text-[110px] leading-none transition-transform" style={{ transform: `translateY(-${mistakes * 6}px)` }}>
                {lost ? '💥' : '🚀'}
              </div>
              <p className="mt-4 font-sketch text-xl text-slate-600">
                Countdown: {Math.max(0, maxMistakes - mistakes)}
              </p>
            </div>
          ) : styleKind === 'snowman' ? (
            <div className="text-center">
              <div className="text-[110px] leading-none">{lost ? '💧' : mistakes > maxMistakes / 2 ? '☃️' : '⛄'}</div>
              <p className="mt-4 font-sketch text-xl text-slate-600">
                Schnee-Punkte: {Math.max(0, maxMistakes - mistakes)}
              </p>
            </div>
          ) : (
            <svg viewBox="0 0 180 180" className="w-52 h-52">
              <path d="M25 165 H115 M50 165 V25 H125 V45" fill="none" stroke="#172326" strokeWidth="5" strokeLinecap="round" />
              {mistakes >= 1 && <circle cx="125" cy="60" r="14" fill="none" stroke="#172326" strokeWidth="4" />}
              {mistakes >= 2 && <line x1="125" y1="74" x2="125" y2="115" stroke="#172326" strokeWidth="4" />}
              {mistakes >= 3 && <line x1="125" y1="86" x2="105" y2="102" stroke="#172326" strokeWidth="4" />}
              {mistakes >= 4 && <line x1="125" y1="86" x2="145" y2="102" stroke="#172326" strokeWidth="4" />}
              {mistakes >= 5 && <line x1="125" y1="115" x2="108" y2="142" stroke="#172326" strokeWidth="4" />}
              {mistakes >= 6 && <line x1="125" y1="115" x2="142" y2="142" stroke="#172326" strokeWidth="4" />}
              {mistakes >= 7 && <circle cx="120" cy="57" r="2" fill="#dc2626" />}
              {mistakes >= 8 && <circle cx="130" cy="57" r="2" fill="#dc2626" />}
            </svg>
          )}
        </div>

        {/* Right: Word Slots + Keyboard */}
        <div className="col-span-8 flex flex-col items-center justify-between h-full py-2">
          {(showTip || won || lost) && (
            <div className="ff-highlighter mb-2">
              <span className="font-sketch text-2xl font-bold text-[#172326]">
                {showHintMode === 'emoji' ? active.emoji : active.translation}
              </span>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 my-4">
            {upperTarget.split('').map((ch, idx) => {
              if (ch === ' ') return <span key={idx} className="w-6" />;
              const visible = guessed.includes(ch) || lost || won;
              return (
                <div
                  key={idx}
                  className={`w-12 h-14 border-b-4 flex items-center justify-center font-sketch text-4xl font-bold ${
                    lost && !guessed.includes(ch)
                      ? 'border-red-500 text-red-600'
                      : 'border-[#172326] text-[#172326]'
                  }`}
                >
                  {visible ? ch : ''}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-2 max-w-[660px]">
            {ALPHABET.map((letter) => {
              const used = guessed.includes(letter);
              const hit = used && lettersNeeded.includes(letter);
              const miss = used && !lettersNeeded.includes(letter);
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={used || won || lost}
                  onClick={() => handleGuess(letter)}
                  className={`w-11 h-11 rounded-xl font-bold text-lg border-2 transition cursor-pointer ${
                    hit
                      ? 'bg-emerald-500 text-white border-emerald-600'
                      : miss
                      ? 'bg-slate-200 text-slate-400 border-slate-300'
                      : 'bg-white hover:bg-rose-50 text-[#172326] border-slate-300 shadow-sm'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 4. WORD-HUNT (Suchsel)
 * ========================================================= */
export const WordHuntMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  vocabItems,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const gridSize = Number(slide.slotValues.gridSize) || 10;
  const wordCount = Number(slide.slotValues.wordCount) || 6;
  const [seed, setSeed] = useState(1);

  const puzzle = useMemo(
    () =>
      generateWordHuntGrid(
        vocabItems.map((v) => v.term).slice(0, wordCount),
        gridSize,
        seed
      ),
    [vocabItems, wordCount, gridSize, seed]
  );

  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [selectedCells, setSelectedCells] = useState<string[]>([]);

  useEffect(() => {
    onRemoteMetaChange?.({
      secretLabel: 'Versteckte Wörter',
      secretText: puzzle.placements.map((p) => p.word).join(', '),
      roundLabel: `${foundWords.length}/${puzzle.placements.length} gefunden`,
    });
  }, [foundWords.length, onRemoteMetaChange, puzzle.placements]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'reveal_all') {
      setFoundWords(puzzle.placements.map((p) => p.cleanWord));
    }
    if (remoteCommand.action === 'hint') {
      const next = puzzle.placements.find((p) => !foundWords.includes(p.cleanWord));
      if (next) setFoundWords((prev) => [...prev, next.cleanWord]);
    }
    if (remoteCommand.action === 'reset') {
      setSeed((s) => s + 1);
      setFoundWords([]);
      setSelectedCells([]);
    }
  }, [foundWords, puzzle.placements, remoteCommand]);

  const foundCellSet = useMemo(() => {
    const map = new Map<string, number>();
    puzzle.placements.forEach((p, idx) => {
      if (foundWords.includes(p.cleanWord)) {
        p.cells.forEach(([r, c]) => map.set(`${r}-${c}`, idx));
      }
    });
    return map;
  }, [foundWords, puzzle.placements]);

  const toggleCell = (r: number, c: number) => {
    if (!interactive) return;
    const key = `${r}-${c}`;
    const next = selectedCells.includes(key)
      ? selectedCells.filter((k) => k !== key)
      : [...selectedCells, key];

    // Check if selected cells match all cells of an unfound placement
    const match = puzzle.placements.find(
      (p) =>
        !foundWords.includes(p.cleanWord) &&
        p.cells.every(([pr, pc]) => next.includes(`${pr}-${pc}`))
    );

    if (match) {
      playSfx('hit', soundEnabled);
      setFoundWords((prev) => [...prev, match.cleanWord]);
      setSelectedCells([]);
    } else {
      setSelectedCells(next);
    }
  };

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() => setFoundWords(puzzle.placements.map((p) => p.cleanWord))}
            className="px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-900 font-semibold text-sm cursor-pointer"
          >
            Auflösen
          </button>
        )
      }
    >
      <div className="flex-1 grid grid-cols-12 gap-6 items-center">
        <div className="col-span-8 flex items-center justify-center">
          <div
            className="grid gap-1.5 bg-slate-100 p-3 rounded-2xl border-2 border-slate-300"
            style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
          >
            {puzzle.grid.map((row, r) =>
              row.map((letter, c) => {
                const key = `${r}-${c}`;
                const isFound = foundCellSet.has(key);
                const isSel = selectedCells.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleCell(r, c)}
                    className={`w-10 h-10 rounded-lg font-mono font-bold text-xl flex items-center justify-center transition cursor-pointer ${
                      isFound
                        ? 'bg-emerald-500 text-white shadow'
                        : isSel
                        ? 'bg-amber-300 text-slate-900 ring-2 ring-amber-500'
                        : 'bg-white text-slate-800 hover:bg-sky-50'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="col-span-4 flex flex-col gap-2.5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Find these words ({foundWords.length}/{puzzle.placements.length})
          </div>
          {puzzle.placements.map((p) => {
            const done = foundWords.includes(p.cleanWord);
            return (
              <button
                key={p.cleanWord}
                type="button"
                onClick={() =>
                  interactive &&
                  setFoundWords((prev) =>
                    prev.includes(p.cleanWord) ? prev : [...prev, p.cleanWord]
                  )
                }
                className={`px-4 py-2.5 rounded-xl border-2 text-left font-sketch text-xl transition cursor-pointer ${
                  done
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800 line-through'
                    : 'bg-white border-slate-200 text-slate-800 hover:border-rose-300'
                }`}
              >
                {p.word}
              </button>
            );
          })}
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 5. WORD-RACE (Wörter-Rennen)
 * ========================================================= */
export const WordRaceMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  vocabItems,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const goal = Math.max(4, Math.min(10, Number(slide.slotValues.goal) || 6));
  const scene = (slide.slotValues.scene as string) || 'rockets';
  const icon = scene === 'boats' ? '⛵' : scene === 'cars' ? '🏎️' : '🚀';

  const [posA, setPosA] = useState(0);
  const [posB, setPosB] = useState(0);
  const [wordIdx, setWordIdx] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  const current = vocabItems[wordIdx % Math.max(1, vocabItems.length)];

  useEffect(() => {
    if (current) {
      onRemoteMetaChange?.({
        secretLabel: 'Aktuelles Wort',
        secretText: `${current.translation} → ${current.term}`,
        roundLabel: `Rot ${posA}/${goal} · Blau ${posB}/${goal}`,
      });
    }
  }, [current, goal, onRemoteMetaChange, posA, posB]);

  const advance = (team: 'A' | 'B') => {
    playSfx('hit', soundEnabled);
    if (team === 'A') {
      setPosA((p) => {
        const n = Math.min(goal, p + 1);
        if (n === goal) playSfx('win', soundEnabled);
        return n;
      });
    } else {
      setPosB((p) => {
        const n = Math.min(goal, p + 1);
        if (n === goal) playSfx('win', soundEnabled);
        return n;
      });
    }
    setShowSolution(false);
    setWordIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
  };

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'team_a') advance('A');
    if (remoteCommand.action === 'team_b') advance('B');
    if (remoteCommand.action === 'reveal') setShowSolution(true);
    if (remoteCommand.action === 'reset') {
      setPosA(0);
      setPosB(0);
      setWordIdx(0);
      setShowSolution(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex flex-col items-center gap-4 my-2">
        <div className="ff-highlighter">
          <span className="font-sketch text-4xl font-bold text-[#172326]">
            {current?.translation || '—'}
          </span>
        </div>
        {showSolution && current && (
          <div className="text-2xl font-bold text-emerald-700 bg-emerald-50 px-5 py-1.5 rounded-full border border-emerald-300">
            {current.term}
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-center gap-6 px-6">
        {[
          { label: 'Team Red', pos: posA, color: '#ef4444', team: 'A' as const },
          { label: 'Team Blue', pos: posB, color: '#0ea5e9', team: 'B' as const },
        ].map((lane) => (
          <div key={lane.label} className="bg-slate-100 rounded-2xl p-4 border-2 border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-lg" style={{ color: lane.color }}>
                {lane.label} ({lane.pos}/{goal})
              </span>
              {interactive && (
                <button
                  type="button"
                  onClick={() => advance(lane.team)}
                  className="px-4 py-1.5 rounded-xl text-white font-bold shadow cursor-pointer hover:brightness-110"
                  style={{ backgroundColor: lane.color }}
                >
                  +1 Punkt
                </button>
              )}
            </div>
            <div className="relative h-14 bg-white rounded-xl border border-slate-300 flex items-center px-4">
              <div
                className="transition-all duration-500 text-4xl"
                style={{ transform: `translateX(${(lane.pos / goal) * 820}px)` }}
              >
                {icon}
              </div>
              <span className="ml-auto text-3xl">🏁</span>
            </div>
          </div>
        ))}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 6. TRICKY-WORDS (Stolperwörter)
 * ========================================================= */
export const TrickyWordsMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  vocabItems,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const tricky = useMemo(() => {
    const flagged = vocabItems.filter((v) => v.tricky);
    return (flagged.length ? flagged : vocabItems).slice(0, 8);
  }, [vocabItems]);
  const [revealed, setRevealed] = useState<string[]>([]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'reveal_all') setRevealed(tricky.map((t) => t.id));
    if (remoteCommand.action === 'hide_all') setRevealed([]);
  }, [remoteCommand, tricky]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 grid grid-cols-2 gap-4 py-2">
        {tricky.map((item) => {
          const open = revealed.includes(item.id) || Boolean(slide.slotValues.showTranslation);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!interactive) return;
                setRevealed((prev) =>
                  prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                );
                speakText(item.term, langMode, soundEnabled);
              }}
              className="rounded-2xl border-2 border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 px-6 py-4 flex items-center justify-between text-left transition cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  <span className="font-sketch text-3xl font-bold text-[#172326]">{item.term}</span>
                </div>
                {open && (
                  <div className="text-lg text-rose-800 font-semibold mt-1">{item.translation}</div>
                )}
              </div>
              <Volume2 className="w-6 h-6 text-rose-600 shrink-0" />
            </button>
          );
        })}
      </div>
    </SlideFrame>
  );
};
