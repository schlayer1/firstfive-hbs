import React, { useEffect, useMemo, useState } from 'react';
import { SORT_SETS, TUG_OF_WAR_SETS } from '../../data/starterContent';
import { playSfx } from '../../utils/speech';
import { SlideFrame } from '../slide/SlideFrame';
import type { MechanicProps } from './types';

const WEATHER_OPTIONS = [
  { key: 'sunny', label: 'sunny', emoji: '☀️', sky: '#60a5fa' },
  { key: 'partly-cloudy', label: 'partly cloudy', emoji: '⛅', sky: '#7dd3fc' },
  { key: 'cloudy', label: 'cloudy', emoji: '☁️', sky: '#94a3b8' },
  { key: 'windy', label: 'windy', emoji: '🌬️', sky: '#7dd3fc' },
  { key: 'rainy', label: 'rainy', emoji: '🌧️', sky: '#64748b' },
  { key: 'stormy', label: 'stormy', emoji: '⛈️', sky: '#334155' },
  { key: 'snowy', label: 'snowy', emoji: '❄️', sky: '#cbd5e1' },
  { key: 'foggy', label: 'foggy', emoji: '🌫️', sky: '#cbd5e1' },
];

const MOOD_OPTIONS = [
  { key: 'great', label: 'great!', emoji: '😄' },
  { key: 'good', label: 'good', emoji: '🙂' },
  { key: 'okay', label: 'okay', emoji: '😐' },
  { key: 'tired', label: 'tired', emoji: '😴' },
  { key: 'nervous', label: 'nervous', emoji: '😬' },
  { key: 'excited', label: 'excited', emoji: '🤩' },
];

/* =========================================================
 * 13. PICK-ONE (True/False, Quiz, Weather, Mood)
 * ========================================================= */
export const PickOneMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const mode = (slide.slotValues.mode as string) || (template.id === 'weather-today' ? 'weather' : template.id === 'mood-today' ? 'mood' : template.id === 'true-or-false' ? 'true-false' : 'multi');

  // --- Weather Mode ---
  const [selectedWeather, setSelectedWeather] = useState('sunny');
  // --- Mood Mode ---
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [moodCounts, setMoodCounts] = useState<Record<string, number>>({});
  // --- Quiz / True-False Mode ---
  const rawQuestions = useMemo(() => {
    const src = slide.slotValues.statements || slide.slotValues.questions;
    if (Array.isArray(src) && src.length > 0) {
      return src as { prompt: string; options?: string[]; answer: string }[];
    }
    return [{ prompt: 'London is the capital of England.', answer: 'true' }];
  }, [slide.slotValues.questions, slide.slotValues.statements]);

  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const currentQ = rawQuestions[qIdx % rawQuestions.length];

  useEffect(() => {
    if (mode === 'weather') {
      onRemoteMetaChange?.({ roundLabel: `Wetter: ${selectedWeather}` });
    } else if (mode === 'mood') {
      onRemoteMetaChange?.({ roundLabel: 'Stimmungs-Check' });
    } else if (currentQ) {
      onRemoteMetaChange?.({
        secretLabel: 'Richtige Antwort',
        secretText: currentQ.answer,
        roundLabel: `Frage ${(qIdx % rawQuestions.length) + 1}/${rawQuestions.length}`,
      });
    }
  }, [currentQ, mode, onRemoteMetaChange, qIdx, rawQuestions.length, selectedWeather]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'set_weather' && typeof remoteCommand.payload?.value === 'string') {
      setSelectedWeather(remoteCommand.payload.value);
      playSfx('pop', soundEnabled);
    }
    if (remoteCommand.action === 'reveal') {
      if (currentQ) setPicked(currentQ.answer);
    }
    if (remoteCommand.action === 'next') {
      setQIdx((i) => (i + 1) % rawQuestions.length);
      setPicked(null);
    }
    if (remoteCommand.action === 'reset') {
      setMoodCounts({});
      setSelectedMood(null);
      setPicked(null);
    }
  }, [currentQ, rawQuestions.length, remoteCommand, soundEnabled]);

  if (mode === 'weather') {
    const w = WEATHER_OPTIONS.find((x) => x.key === selectedWeather) || WEATHER_OPTIONS[0];
    const loc = String(slide.slotValues.location || 'Kahla');
    return (
      <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
        <div className="flex-1 flex flex-col items-center justify-between py-2 gap-4">
          {slide.slotValues.show_scaffolding !== false && (
            <div className="px-5 py-1.5 rounded-full border-2 border-slate-300 bg-white font-sketch text-2xl">
              • Today it’s …
            </div>
          )}

          {/* Illustrated Weather Window */}
          <div
            className="relative w-[92%] h-[290px] rounded-2xl border-4 border-slate-700 overflow-hidden shadow-inner transition-colors duration-500"
            style={{ backgroundColor: w.sky }}
          >
            <div className="absolute top-3 left-4 px-3 py-1 rounded-full bg-white/85 text-slate-800 text-sm font-bold">
              📍 {loc}
            </div>
            <div className="absolute top-6 right-12 text-[88px] leading-none">{w.emoji}</div>
            {/* Rolling green hills & little house */}
            <svg viewBox="0 0 1000 220" className="absolute bottom-0 left-0 right-0 w-full h-[150px]" preserveAspectRatio="none">
              <path d="M0 140 Q240 60 520 130 T1000 110 L1000 220 L0 220 Z" fill="#65a30d" />
              <path d="M0 165 Q300 110 660 155 T1000 150 L1000 220 L0 220 Z" fill="#84cc16" />
              <rect x="440" y="98" width="64" height="44" fill="#fef3c7" stroke="#451a03" strokeWidth="3" />
              <polygon points="432,100 472,72 512,100" fill="#dc2626" stroke="#451a03" strokeWidth="3" />
              <rect x="464" y="116" width="16" height="26" fill="#78350f" />
            </svg>
          </div>

          {/* Clickable Weather Chips */}
          <div className="flex flex-wrap justify-center gap-2.5 max-w-[900px]">
            {WEATHER_OPTIONS.map((opt) => {
              const active = opt.key === selectedWeather;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    if (!interactive) return;
                    setSelectedWeather(opt.key);
                    playSfx('pop', soundEnabled);
                  }}
                  className={`px-4 py-2 rounded-full border-2 font-sketch text-xl flex items-center gap-2 transition cursor-pointer ${
                    active
                      ? 'bg-[#e08b36] text-white border-[#9a5514] scale-105 shadow'
                      : 'bg-white text-slate-800 border-slate-300 hover:border-amber-400'
                  }`}
                >
                  <span>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </SlideFrame>
    );
  }

  if (mode === 'mood') {
    return (
      <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
        <div className="flex-1 grid grid-cols-3 gap-5 items-center py-4 px-6">
          {MOOD_OPTIONS.map((m) => {
            const count = moodCounts[m.key] || 0;
            const active = selectedMood === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  if (!interactive) return;
                  playSfx('pop', soundEnabled);
                  setSelectedMood(m.key);
                  setMoodCounts((prev) => ({ ...prev, [m.key]: (prev[m.key] || 0) + 1 }));
                }}
                className={`rounded-3xl border-3 p-6 flex flex-col items-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-purple-100 border-purple-500 scale-105 shadow'
                    : 'bg-slate-50 border-slate-200 hover:border-purple-300'
                }`}
              >
                <span className="text-7xl leading-none">{m.emoji}</span>
                <span className="font-sketch text-3xl font-bold text-[#172326]">{m.label}</span>
                {count > 0 && (
                  <span className="px-3 py-0.5 rounded-full bg-purple-600 text-white text-sm font-bold tabular-nums">
                    {count}×
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </SlideFrame>
    );
  }

  const options =
    mode === 'true-false'
      ? ['true', 'false']
      : currentQ.options || ['true', 'false'];

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-lg tabular-nums">
          {(qIdx % rawQuestions.length) + 1} / {rawQuestions.length}
        </div>
      }
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() => {
              setQIdx((i) => (i + 1) % rawQuestions.length);
              setPicked(null);
            }}
            className="px-4 py-2 rounded-full bg-emerald-600 text-white font-bold text-sm cursor-pointer"
          >
            Nächste →
          </button>
        )
      }
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-8 px-6">
        <div className="font-sketch text-[42px] font-bold text-center leading-tight max-w-[920px]">
          {currentQ.prompt}
        </div>

        <div className={`grid gap-6 w-full max-w-[860px] ${options.length === 2 ? 'grid-cols-2' : 'grid-cols-2'}`}>
          {options.map((opt) => {
            const isPicked = picked === opt;
            const isCorrect = opt === currentQ.answer;
            const revealed = picked !== null;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (!interactive) return;
                  setPicked(opt);
                  playSfx(isCorrect ? 'hit' : 'miss', soundEnabled);
                }}
                className={`rounded-3xl border-3 p-7 font-sketch text-4xl font-bold flex items-center justify-center gap-3 transition cursor-pointer ${
                  revealed && isCorrect
                    ? 'bg-emerald-500 text-white border-emerald-700 scale-[1.03]'
                    : revealed && isPicked && !isCorrect
                    ? 'bg-red-500 text-white border-red-700'
                    : opt === 'true'
                    ? 'bg-[#d9eed7] border-[#4fa522]/40 hover:border-[#4fa522]'
                    : opt === 'false'
                    ? 'bg-[#f8d7d7] border-[#ce0e0e]/30 hover:border-[#ce0e0e]'
                    : 'bg-slate-50 border-slate-300 hover:border-emerald-500'
                }`}
              >
                {opt === 'true' && <span>👍</span>}
                {opt === 'false' && <span>👎</span>}
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 14. PEEK-QUIZ (Look and remember!)
 * ========================================================= */
export const PeekQuizMechanic: React.FC<MechanicProps> = ({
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
  const count = Math.min(10, Math.max(4, Number(slide.slotValues.anzahl) || 6));
  const peekSec = Number(slide.slotValues.sekunden) || 10;
  const items = useMemo(() => vocabItems.slice(0, count), [vocabItems, count]);
  const [phase, setPhase] = useState<'peek' | 'hidden' | 'reveal'>('peek');
  const [secLeft, setSecLeft] = useState(peekSec);

  useEffect(() => {
    if (phase !== 'peek') return;
    const t = window.setInterval(() => {
      setSecLeft((s) => {
        if (s <= 1) {
          setPhase('hidden');
          playSfx('gong', soundEnabled);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, soundEnabled]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'go' || remoteCommand.action === 'reset') {
      setPhase('peek');
      setSecLeft(peekSec);
    }
    if (remoteCommand.action === 'reveal_all') setPhase('reveal');
  }, [peekSec, remoteCommand]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-xl tabular-nums">
          {phase === 'peek' ? `${secLeft}s` : phase === 'hidden' ? '❓' : '✓'}
        </div>
      }
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() => setPhase((p) => (p === 'hidden' ? 'reveal' : 'peek'))}
            className="px-4 py-2 rounded-full bg-emerald-600 text-white font-bold text-sm cursor-pointer"
          >
            {phase === 'hidden' ? 'Auflösen' : 'Neu merken'}
          </button>
        )
      }
    >
      <div className="flex-1 grid grid-cols-3 gap-5 py-4">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className={`rounded-3xl border-3 p-5 flex flex-col items-center justify-center text-center transition ${
              phase === 'hidden'
                ? 'bg-slate-200 border-slate-400 text-slate-500'
                : 'bg-emerald-50 border-emerald-400 text-[#172326]'
            }`}
          >
            {phase === 'hidden' ? (
              <span className="font-sketch text-5xl font-bold">? #{idx + 1}</span>
            ) : (
              <>
                <span className="text-5xl mb-2">{item.emoji || '📘'}</span>
                <span className="font-sketch text-3xl font-bold">{item.term}</span>
              </>
            )}
          </div>
        ))}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 15. SORT-BELT (Factory sorter)
 * ========================================================= */
export const SortBeltMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const topicKey = (slide.slotValues.topic as string) || 'a-an';
  const set = SORT_SETS[topicKey] || SORT_SETS['a-an'];
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<'ok' | 'bad' | null>(null);
  const current = set.items[idx % set.items.length];

  useEffect(() => {
    onRemoteMetaChange?.({
      secretLabel: 'Richtige Kiste',
      secretText: `${current.text} → ${current.side === 'left' ? set.leftLabel : set.rightLabel}`,
      roundLabel: `${score} Punkte`,
    });
  }, [current, onRemoteMetaChange, score, set.leftLabel, set.rightLabel]);

  const sortChoice = (side: 'left' | 'right') => {
    const ok = current.side === side;
    playSfx(ok ? 'hit' : 'miss', soundEnabled);
    setFeedback(ok ? 'ok' : 'bad');
    if (ok) setScore((s) => s + 1);
    window.setTimeout(() => {
      setFeedback(null);
      setIdx((i) => (i + 1) % set.items.length);
    }, 350);
  };

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'sort_left') sortChoice('left');
    if (remoteCommand.action === 'sort_right') sortChoice('right');
    if (remoteCommand.action === 'reset') {
      setIdx(0);
      setScore(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={`${title} · ${set.title}`}
      topRightSlot={<div className="text-[38px] font-bold tabular-nums">{score}</div>}
    >
      <div className="flex-1 flex flex-col justify-between py-4">
        {/* Moving Conveyor Belt + Crate */}
        <div className="flex flex-col items-center">
          <div
            className={`px-14 py-6 rounded-2xl border-4 font-sketch text-5xl font-bold shadow-xl transition-all ${
              feedback === 'ok'
                ? 'bg-emerald-500 text-white border-emerald-700 scale-105'
                : feedback === 'bad'
                ? 'bg-red-500 text-white border-red-700'
                : 'bg-amber-100 text-[#172326] border-amber-500'
            }`}
          >
            📦 {current.text}
          </div>
          <div className="w-[85%] h-6 rounded-full ff-conveyor-track border-2 border-slate-800 mt-1 shadow-md" />
        </div>

        {/* Left & Right Sorting Bins */}
        <div className="grid grid-cols-2 gap-8 px-8">
          <button
            type="button"
            onClick={() => interactive && sortChoice('left')}
            className="rounded-3xl border-4 border-[#00739e] bg-sky-50 hover:bg-sky-100 py-10 font-sketch text-5xl font-bold text-[#0c4a6e] shadow-md transition cursor-pointer"
          >
            ⬅️ {set.leftLabel}
          </button>
          <button
            type="button"
            onClick={() => interactive && sortChoice('right')}
            className="rounded-3xl border-4 border-[#e08b36] bg-amber-50 hover:bg-amber-100 py-10 font-sketch text-5xl font-bold text-[#9a5514] shadow-md transition cursor-pointer"
          >
            {set.rightLabel} ➡️
          </button>
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 16. TUG-OF-WAR (Tauziehen)
 * ========================================================= */
export const TugOfWarMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
  onRemoteMetaChange,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const setKey = (slide.slotValues.setKey as string) || 'grammar-basics';
  const set = TUG_OF_WAR_SETS[setKey] || TUG_OF_WAR_SETS['grammar-basics'];
  const [qIdx, setQIdx] = useState(0);
  const [balance, setBalance] = useState(0); // -5 Team Red wins, +5 Team Blue wins
  const [showAnswer, setShowAnswer] = useState(false);

  const q = set.questions[qIdx % set.questions.length];

  useEffect(() => {
    onRemoteMetaChange?.({
      secretLabel: 'Antwort',
      secretText: q.answer,
      roundLabel: `Seil: ${balance}`,
    });
  }, [balance, onRemoteMetaChange, q.answer]);

  const pull = (dir: -1 | 1) => {
    playSfx('hit', soundEnabled);
    setBalance((b) => {
      const n = Math.max(-5, Math.min(5, b + dir));
      if (Math.abs(n) === 5) playSfx('win', soundEnabled);
      return n;
    });
    setShowAnswer(false);
    setQIdx((i) => (i + 1) % set.questions.length);
  };

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'team_a') pull(-1);
    if (remoteCommand.action === 'team_b') pull(1);
    if (remoteCommand.action === 'reveal') setShowAnswer(true);
    if (remoteCommand.action === 'reset') {
      setBalance(0);
      setQIdx(0);
      setShowAnswer(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col justify-between py-4 px-6">
        <div className="text-center">
          <div className="ff-highlighter mb-2">
            <span className="font-sketch text-4xl font-bold text-[#172326]">{q.prompt}</span>
          </div>
          {showAnswer && (
            <div className="text-2xl font-bold text-emerald-700 mt-2">✓ {q.answer}</div>
          )}
        </div>

        {/* Rope & Flag Visualization */}
        <div className="relative h-32 bg-slate-100 rounded-3xl border-2 border-slate-300 flex items-center justify-center px-10 overflow-hidden">
          <div className="absolute inset-y-0 left-1/2 w-1 bg-dashed border-l-4 border-dashed border-slate-400" />
          <div
            className="relative w-full h-3 bg-amber-700 rounded-full flex items-center justify-center transition-transform duration-500"
            style={{ transform: `translateX(${balance * 58}px)` }}
          >
            <div className="w-10 h-10 rounded-full bg-amber-400 border-4 border-slate-800 flex items-center justify-center text-xl shadow">
              🚩
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => interactive && pull(-1)}
            className="py-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-sketch text-3xl font-bold shadow cursor-pointer"
          >
            ⬅️ Team Rot zieht!
          </button>
          <button
            type="button"
            onClick={() => interactive && pull(1)}
            className="py-5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-sketch text-3xl font-bold shadow cursor-pointer"
          >
            Team Blau zieht! ➡️
          </button>
        </div>
      </div>
    </SlideFrame>
  );
};
