import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Volume2 } from 'lucide-react';
import { playSfx, preloadSpeech, speakText } from '../../utils/speech';
import { SlideFrame } from '../slide/SlideFrame';
import type { MechanicProps } from './types';

/* =========================================================
 * 7. REVEAL-GRID (Words, words, words!)
 * ========================================================= */
export const RevealGridMechanic: React.FC<MechanicProps> = ({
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
  const count = Math.min(16, Math.max(4, Number(slide.slotValues.count) || 12));
  const mode = (slide.slotValues.darstellung as string) || 'translation';
  const speakOnFlip = slide.slotValues.vorlesen !== false;
  const items = useMemo(() => vocabItems.slice(0, count), [vocabItems, count]);
  const [revealed, setRevealed] = useState<string[]>([]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'reveal_all') setRevealed(items.map((i) => i.id));
    if (remoteCommand.action === 'hide_all') setRevealed([]);
  }, [items, remoteCommand]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() =>
              setRevealed((prev) =>
                prev.length === items.length ? [] : items.map((i) => i.id)
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-900 font-semibold text-sm cursor-pointer"
          >
            {revealed.length === items.length ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span>{revealed.length === items.length ? 'Verdecken' : 'Alle zeigen'}</span>
          </button>
        )
      }
    >
      <div className="flex-1 grid grid-cols-4 gap-3.5 py-2">
        {items.map((item) => {
          const open = revealed.includes(item.id);
          const front =
            mode === 'emoji'
              ? item.emoji || '📘'
              : mode === 'term'
              ? item.term
              : item.translation;
          const back = mode === 'term' ? item.translation : item.term;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!interactive) return;
                setRevealed((prev) =>
                  prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                );
                playSfx('pop', soundEnabled);
                if (speakOnFlip && !open) speakText(item.term, langMode, soundEnabled);
              }}
              className={`rounded-2xl border-2 p-4 flex flex-col items-center justify-center text-center transition cursor-pointer ${
                open
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-sm'
                  : 'bg-rose-50/70 border-rose-200 hover:border-rose-400 text-[#172326]'
              }`}
            >
              <span className={`${mode === 'emoji' && !open ? 'text-5xl' : 'font-sketch text-2xl font-bold'} leading-tight`}>
                {open ? back : front}
              </span>
              {open && (
                <span className="text-xs font-semibold text-emerald-700 mt-1">
                  {mode === 'term' ? item.term : item.translation}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 8. LISTEN-POINT (Listen and point!)
 * ========================================================= */
export const ListenPointMechanic: React.FC<MechanicProps> = ({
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
  const maxCards = Math.min(9, Math.max(4, Number(slide.slotValues.karten) || 6));
  const showWord = Boolean(slide.slotValues.wort);
  const cards = useMemo(() => vocabItems.slice(0, maxCards), [vocabItems, maxCards]);
  const [targetIdx, setTargetIdx] = useState(0);
  const [hitId, setHitId] = useState<string | null>(null);
  const target = cards[targetIdx % Math.max(1, cards.length)];

  useEffect(() => {
    if (interactive && soundEnabled && cards.length > 0) {
      preloadSpeech(cards.map((c) => c.term), langMode, soundEnabled);
    }
  }, [cards, interactive, langMode, soundEnabled]);

  useEffect(() => {
    if (target) {
      onRemoteMetaChange?.({
        secretLabel: 'Gesprochenes Wort',
        secretText: `${target.term} (${target.translation})`,
      });
    }
  }, [onRemoteMetaChange, target]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'speak' && target) speakText(target.term, langMode, soundEnabled);
    if (remoteCommand.action === 'next') {
      const next = (targetIdx + 1) % Math.max(1, cards.length);
      setTargetIdx(next);
      setHitId(null);
      if (cards[next]) speakText(cards[next].term, langMode, soundEnabled);
    }
  }, [cards, langMode, remoteCommand, soundEnabled, target, targetIdx]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topRightSlot={
        interactive &&
        target && (
          <button
            type="button"
            onClick={() => speakText(target.term, langMode, soundEnabled)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-600 text-white font-bold shadow cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            <span>Abspielen</span>
          </button>
        )
      }
    >
      <div className="flex-1 grid grid-cols-3 gap-5 py-3">
        {cards.map((card) => {
          const isHit = hitId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                if (!interactive || !target) return;
                if (card.id === target.id) {
                  playSfx('hit', soundEnabled);
                  setHitId(card.id);
                  window.setTimeout(() => {
                    const next = (targetIdx + 1) % cards.length;
                    setTargetIdx(next);
                    setHitId(null);
                    speakText(cards[next].term, langMode, soundEnabled);
                  }, 650);
                } else {
                  playSfx('miss', soundEnabled);
                }
              }}
              className={`rounded-3xl border-3 flex flex-col items-center justify-center gap-2 p-4 transition cursor-pointer ${
                isHit
                  ? 'bg-emerald-100 border-emerald-500 scale-105'
                  : 'bg-slate-50 border-slate-200 hover:border-rose-400'
              }`}
            >
              <span className="text-[76px] leading-none">{card.emoji || '📘'}</span>
              {(showWord || isHit) && (
                <span className="font-sketch text-2xl font-bold">{card.term}</span>
              )}
            </button>
          );
        })}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 9. HIDDEN-PICTURE (What is it?)
 * ========================================================= */
export const HiddenPictureMechanic: React.FC<MechanicProps> = ({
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
  const gridDim = slide.slotValues.kacheln === '4x4' ? 4 : 3;
  const totalTiles = gridDim * gridDim;
  const [itemIdx, setItemIdx] = useState(0);
  const [openTiles, setOpenTiles] = useState<number[]>([]);
  const current = vocabItems[itemIdx % Math.max(1, vocabItems.length)];

  useEffect(() => {
    if (current) {
      onRemoteMetaChange?.({
        secretLabel: 'Verstecktes Bild',
        secretText: `${current.emoji || ''} ${current.term} (${current.translation})`,
      });
    }
  }, [current, onRemoteMetaChange]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'reveal_all') {
      setOpenTiles(Array.from({ length: totalTiles }, (_, i) => i));
      if (slide.slotValues.sagen !== false && current) {
        speakText(current.term, langMode, soundEnabled);
      }
    }
    if (remoteCommand.action === 'next') {
      setItemIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
      setOpenTiles([]);
    }
    if (remoteCommand.action === 'hint') {
      const closed = Array.from({ length: totalTiles }, (_, i) => i).filter(
        (i) => !openTiles.includes(i)
      );
      if (closed.length) {
        setOpenTiles((prev) => [...prev, closed[Math.floor(Math.random() * closed.length)]]);
      }
    }
  }, [current, langMode, openTiles, remoteCommand, slide.slotValues.sagen, soundEnabled, totalTiles, vocabItems.length]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() => {
              setItemIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
              setOpenTiles([]);
            }}
            className="px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-900 font-semibold text-sm cursor-pointer"
          >
            Nächstes Bild
          </button>
        )
      }
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <div className="relative w-[380px] h-[380px] rounded-3xl bg-amber-50 border-4 border-slate-800 flex items-center justify-center overflow-hidden">
          <div className="flex flex-col items-center">
            <span className="text-[150px] leading-none">{current?.emoji || '🏕️'}</span>
            {openTiles.length === totalTiles && current && (
              <span className="font-sketch text-3xl font-bold mt-2">{current.term}</span>
            )}
          </div>

          <div
            className="absolute inset-0 grid"
            style={{ gridTemplateColumns: `repeat(${gridDim}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: totalTiles }).map((_, i) => {
              const isOpen = openTiles.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if (!interactive || isOpen) return;
                    playSfx('pop', soundEnabled);
                    setOpenTiles((prev) => [...prev, i]);
                  }}
                  className={`border border-white/40 font-sketch text-3xl font-bold text-white transition-all cursor-pointer ${
                    isOpen ? 'opacity-0 pointer-events-none' : 'bg-[#00739e] hover:bg-[#0284c7]'
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="ff-highlighter">
          <span className="font-sketch text-2xl font-bold text-[#172326]">
            {String(slide.slotValues.satz || 'I think it is a …')}
          </span>
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 10. SPEED-READ (Speed read!)
 * ========================================================= */
export const SpeedReadMechanic: React.FC<MechanicProps> = ({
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
  const takt = (slide.slotValues.takt as string) || 'normal';
  const intervalMs = takt === 'fast' ? 800 : takt === 'slow' ? 2200 : 1400;
  const [running, setRunning] = useState(false);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      playSfx('tick', soundEnabled);
      setIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
    }, intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs, running, soundEnabled, vocabItems.length]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'go' || remoteCommand.action === 'timer_toggle') {
      setRunning((r) => !r);
    }
    if (remoteCommand.action === 'next') {
      setIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
    }
  }, [remoteCommand, vocabItems.length]);

  const current = vocabItems[idx % Math.max(1, vocabItems.length)];

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="px-4 py-2 rounded-full bg-sky-600 text-white font-bold shadow cursor-pointer"
          >
            {running ? 'Pause' : 'Start'}
          </button>
        )
      }
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div
          className={`px-16 py-10 rounded-3xl border-4 border-sky-500 bg-sky-50 shadow-lg transition-transform ${
            slide.slotValues.bewegung && running ? 'translate-x-4' : ''
          }`}
        >
          <span className="font-sketch text-[72px] font-bold text-[#0c4a6e]">
            {current?.term || 'Ready!'}
          </span>
        </div>
        <div className="text-xl text-slate-500 font-semibold tabular-nums">
          {idx + 1} / {Math.max(1, vocabItems.length)}
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 11. CALL-OUT (Go to the wall!)
 * ========================================================= */
export const CallOutMechanic: React.FC<MechanicProps> = ({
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
  const showTrans = slide.slotValues.anzeige === 'translation';
  const [idx, setIdx] = useState(0);
  const current = vocabItems[idx % Math.max(1, vocabItems.length)];

  const nextWord = () => {
    playSfx('pop', soundEnabled);
    const next = (idx + 1) % Math.max(1, vocabItems.length);
    setIdx(next);
    if (!showTrans && vocabItems[next]) speakText(vocabItems[next].term, langMode, soundEnabled);
  };

  useEffect(() => {
    if (remoteCommand?.action === 'next' || remoteCommand?.action === 'skip') nextWord();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <div className="ff-highlighter">
          <span className="font-sketch text-[64px] font-bold text-[#172326]">
            {current ? (showTrans ? current.translation : current.term) : '—'}
          </span>
        </div>
        {current && (
          <div className="text-2xl text-slate-600 font-semibold">
            {showTrans ? current.term : current.translation}
          </div>
        )}
        {interactive && (
          <button
            type="button"
            onClick={nextWord}
            className="px-8 py-4 rounded-2xl bg-[#00739e] text-white font-bold text-2xl shadow-lg hover:brightness-110 cursor-pointer"
          >
            Nächstes Wort →
          </button>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 12. DRAW-GUESS (Don't say it!)
 * ========================================================= */
export const DrawGuessMechanic: React.FC<MechanicProps> = ({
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
  const roundSec = Number(slide.slotValues.zeit) || 60;
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(roundSec);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [boardReveal, setBoardReveal] = useState(false);
  const current = vocabItems[idx % Math.max(1, vocabItems.length)];

  useEffect(() => {
    if (current) {
      onRemoteMetaChange?.({
        secretLabel: 'Geheimwort (nur am Lehrer-Handy!)',
        secretText: current.term,
        secretSubtext: `Bedeutung: ${current.translation}`,
        roundLabel: `${secondsLeft}s · ${score} Pkt`,
      });
    }
  }, [current, onRemoteMetaChange, score, secondsLeft]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          playSfx('gong', soundEnabled);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'go') {
      setRunning(true);
      setSecondsLeft(roundSec);
      setBoardReveal(false);
    }
    if (remoteCommand.action === 'hit') {
      playSfx('hit', soundEnabled);
      setScore((s) => s + 1);
      setIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
      setBoardReveal(false);
    }
    if (remoteCommand.action === 'skip') {
      setIdx((i) => (i + 1) % Math.max(1, vocabItems.length));
      setBoardReveal(false);
    }
    if (remoteCommand.action === 'reveal') setBoardReveal(true);
  }, [remoteCommand, roundSec, soundEnabled, vocabItems.length]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="px-4 py-1.5 rounded-full bg-slate-100 font-bold text-2xl tabular-nums">
          {secondsLeft}s
        </div>
      }
      topRightSlot={
        <div className="text-[40px] font-bold tabular-nums">{score}</div>
      }
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div className="w-[620px] rounded-3xl border-4 border-dashed border-sky-400 bg-sky-50/60 p-10 text-center">
          <div className="text-6xl mb-3">🤫</div>
          <div className="font-sketch text-4xl font-bold text-[#172326]">
            {boardReveal && current ? current.term : 'Word hidden — check the phone card!'}
          </div>
          <p className="text-lg text-slate-600 mt-2">
            Describe or draw without saying the word itself!
          </p>
        </div>
        {interactive && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-5 py-2.5 rounded-xl bg-sky-600 text-white font-bold cursor-pointer"
            >
              {running ? 'Pause' : 'Timer starten'}
            </button>
            <button
              type="button"
              onClick={() => setBoardReveal((r) => !r)}
              className="px-5 py-2.5 rounded-xl bg-slate-200 font-bold cursor-pointer"
            >
              {boardReveal ? 'Verbergen' : 'Auf Tafel zeigen'}
            </button>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};
