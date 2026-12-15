import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  FLEA_ITEMS,
  SIMON_COMMANDS,
  TALK_TOPICS,
  THIS_OR_THAT_SETS,
  WOULD_YOU_RATHER_ITEMS,
} from '../../data/starterContent';
import { playSfx, speakText } from '../../utils/speech';
import { SlideFrame } from '../slide/SlideFrame';
import type { MechanicProps } from './types';

/* =========================================================
 * 17. TALK-CHECK (Everything you know about ...)
 * ========================================================= */
export const TalkCheckMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const talkSec = Number(slide.slotValues.talk_seconds) || 60;
  const [topicIdx, setTopicIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(talkSec);
  const [running, setRunning] = useState(false);

  const customTopic = typeof slide.slotValues.topic === 'string' && slide.slotValues.topic;
  const current =
    topicIdx === 0 && customTopic
      ? { topic: customTopic, hints: (slide.slotValues.hints as string[]) || TALK_TOPICS[0].hints }
      : TALK_TOPICS[topicIdx % TALK_TOPICS.length];

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setSecLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          playSfx('gong', soundEnabled);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, soundEnabled]);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'go' || remoteCommand.action === 'timer_toggle') {
      setRunning((r) => !r);
    }
    if (remoteCommand.action === 'next') {
      setTopicIdx((i) => (i + 1) % TALK_TOPICS.length);
      setSecLeft(talkSec);
      setRunning(false);
    }
  }, [remoteCommand, talkSec]);

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topLeftSlot={
        <div className="px-4 py-1.5 rounded-full bg-red-100 text-red-900 font-bold text-xl tabular-nums">
          {secLeft}s
        </div>
      }
      topRightSlot={
        interactive && (
          <button
            type="button"
            onClick={() => setTopicIdx((i) => (i + 1) % TALK_TOPICS.length)}
            className="px-3.5 py-1.5 rounded-full bg-red-600 text-white font-bold text-sm cursor-pointer"
          >
            Neues Thema
          </button>
        )
      }
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-8">
        <div className="ff-highlighter">
          <span className="font-sketch text-5xl font-bold text-[#172326]">{current.topic}</span>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {current.hints.map((h) => (
            <span
              key={h}
              className="px-5 py-2.5 rounded-2xl bg-red-50 border-2 border-red-200 font-sketch text-2xl text-red-900"
            >
              • {h}
            </span>
          ))}
        </div>

        {interactive && (
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="px-8 py-3.5 rounded-2xl bg-[#ce0e0e] text-white font-bold text-xl shadow cursor-pointer"
          >
            {running ? 'Pause' : '60s Sprech-Timer starten'}
          </button>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 18. PICTURE-PROMPT (Look and talk & Flea market)
 * ========================================================= */
export const PicturePromptMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const isFlea = template.id === 'flea-market' || slide.slotValues.variant === 'flea';
  const [fleaIdx, setFleaIdx] = useState(0);
  const [showStarters, setShowStarters] = useState(true);
  const starters = Array.isArray(slide.slotValues.starters)
    ? (slide.slotValues.starters as string[])
    : [];

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'next' && isFlea) setFleaIdx((i) => (i + 1) % FLEA_ITEMS.length);
    if (remoteCommand.action === 'reveal') setShowStarters((s) => !s);
  }, [isFlea, remoteCommand]);

  const fleaItem = FLEA_ITEMS[fleaIdx % FLEA_ITEMS.length];
  const uploadedUrl =
    typeof slide.slotValues.picture === 'string' && slide.slotValues.picture.startsWith('data:')
      ? slide.slotValues.picture
      : null;

  return (
    <SlideFrame
      style={roleStyle}
      fontSet={themePack.fontSet}
      title={title}
      topRightSlot={
        interactive &&
        isFlea && (
          <button
            type="button"
            onClick={() => setFleaIdx((i) => (i + 1) % FLEA_ITEMS.length)}
            className="px-4 py-2 rounded-full bg-red-600 text-white font-bold text-sm cursor-pointer"
          >
            Nächstes Objekt →
          </button>
        )
      }
    >
      <div className="flex-1 grid grid-cols-12 gap-6 items-center py-2">
        <div className="col-span-7 h-full rounded-3xl border-3 border-slate-300 bg-amber-50 flex flex-col items-center justify-center p-6 overflow-hidden">
          {isFlea ? (
            <div className="text-center">
              <div className="text-[120px] leading-none mb-3">{fleaItem.emoji}</div>
              <div className="font-sketch text-4xl font-bold text-[#172326]">{fleaItem.name}</div>
              <div className="mt-3 inline-flex items-center gap-3">
                <span className="px-4 py-1.5 rounded-full bg-amber-300 font-bold text-2xl text-amber-950">
                  {fleaItem.price}
                </span>
                <span className="px-4 py-1.5 rounded-full bg-white border border-slate-300 text-lg text-slate-700">
                  {fleaItem.condition}
                </span>
              </div>
            </div>
          ) : uploadedUrl ? (
            <img src={uploadedUrl} alt="Bildimpuls" className="max-h-full max-w-full object-contain rounded-2xl" />
          ) : (
            <svg viewBox="0 0 640 360" className="w-full h-full rounded-2xl bg-sky-200">
              <rect width="640" height="360" fill="#bae6fd" />
              <circle cx="540" cy="70" r="36" fill="#facc15" />
              <path d="M0 240 L160 120 L310 230 L470 135 L640 245 L640 360 L0 360 Z" fill="#15803d" />
              <path d="M0 280 Q320 240 640 280 L640 360 L0 360 Z" fill="#4ade80" />
              <polygon points="150,295 220,210 290,295" fill="#f97316" stroke="#7c2d12" strokeWidth="4" />
              <circle cx="380" cy="295" r="18" fill="#ea580c" />
              <text x="415" y="302" fontSize="34">⛺🔥🎒</text>
            </svg>
          )}
        </div>

        <div className="col-span-5 flex flex-col gap-3">
          <div className="font-sketch text-2xl font-bold text-[#172326]">
            {String(slide.slotValues.task || 'Describe and discuss together.')}
          </div>
          {showStarters && starters.length > 0 && (
            <div className="space-y-2.5 mt-2">
              {starters.map((st, idx) => (
                <div
                  key={idx}
                  className="px-4 py-3 rounded-2xl bg-red-50 border-2 border-red-200 font-sketch text-xl text-red-950"
                >
                  💬 {st}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 19. TEXT-LIST (Give me 5!)
 * ========================================================= */
export const TextListMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const categories = Array.isArray(slide.slotValues.categories)
    ? (slide.slotValues.categories as string[])
    : ['5 things in a backpack'];
  const [catIdx, setCatIdx] = useState(0);
  const [slots, setSlots] = useState<string[]>(['', '', '', '', '']);
  const [checkedCount, setCheckedCount] = useState(0);

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'next') {
      setCatIdx((i) => (i + 1) % categories.length);
      setSlots(['', '', '', '', '']);
      setCheckedCount(0);
    }
    if (remoteCommand.action === 'reveal') {
      setCheckedCount((c) => Math.min(5, c + 1));
    }
  }, [categories.length, remoteCommand]);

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
              setCatIdx((i) => (i + 1) % categories.length);
              setSlots(['', '', '', '', '']);
              setCheckedCount(0);
            }}
            className="px-4 py-2 rounded-full bg-rose-600 text-white font-bold text-sm cursor-pointer"
          >
            Neue Kategorie
          </button>
        )
      }
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-5 px-12">
        <div className="ff-highlighter">
          <span className="font-sketch text-4xl font-bold text-[#172326]">
            {categories[catIdx % categories.length]}
          </span>
        </div>

        <div className="w-full max-w-[740px] space-y-2.5">
          {slots.map((val, i) => {
            const done = i < checkedCount || val.trim().length > 0;
            return (
              <div key={i} className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!interactive) return;
                    playSfx('hit', soundEnabled);
                    setCheckedCount((c) => (i + 1 === c ? i : i + 1));
                  }}
                  className={`w-11 h-11 rounded-full font-bold text-xl flex items-center justify-center border-2 cursor-pointer ${
                    done ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {i + 1}
                </button>
                <input
                  type="text"
                  value={val}
                  disabled={!interactive}
                  placeholder={`Antwort ${i + 1} …`}
                  onChange={(e) => {
                    const next = [...slots];
                    next[i] = e.target.value;
                    setSlots(next);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-2xl border-2 border-slate-200 bg-white font-sketch text-2xl focus:outline-none focus:border-rose-400"
                />
              </div>
            );
          })}
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 20. PROMPT-GRID (This or that?)
 * ========================================================= */
export const PromptGridMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const [idx, setIdx] = useState(0);
  const pair = THIS_OR_THAT_SETS[idx % THIS_OR_THAT_SETS.length];

  useEffect(() => {
    if (remoteCommand?.action === 'next') setIdx((i) => (i + 1) % THIS_OR_THAT_SETS.length);
  }, [remoteCommand]);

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
              playSfx('pop', soundEnabled);
              setIdx((i) => (i + 1) % THIS_OR_THAT_SETS.length);
            }}
            className="px-4 py-2 rounded-full bg-red-600 text-white font-bold text-sm cursor-pointer"
          >
            Nächstes Paar →
          </button>
        )
      }
    >
      <div className="flex-1 grid grid-cols-2 gap-8 items-center py-6 px-6">
        <div className="h-full rounded-3xl bg-sky-100 border-4 border-sky-500 flex flex-col items-center justify-center p-8 text-center shadow">
          <span className="text-[110px] leading-none mb-4">{pair.leftEmoji}</span>
          <span className="font-sketch text-5xl font-bold text-sky-950">{pair.left}</span>
        </div>
        <div className="h-full rounded-3xl bg-amber-100 border-4 border-amber-500 flex flex-col items-center justify-center p-8 text-center shadow">
          <span className="text-[110px] leading-none mb-4">{pair.rightEmoji}</span>
          <span className="font-sketch text-5xl font-bold text-amber-950">{pair.right}</span>
        </div>
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 21. SPLIT-CHOICE (Would you rather ...?)
 * ========================================================= */
export const SplitChoiceMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const [idx, setIdx] = useState(0);
  const [showFollowUp, setShowFollowUp] = useState(Boolean(slide.slotValues.nachfrage));
  const item = WOULD_YOU_RATHER_ITEMS[idx % WOULD_YOU_RATHER_ITEMS.length];

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'next') setIdx((i) => (i + 1) % WOULD_YOU_RATHER_ITEMS.length);
    if (remoteCommand.action === 'reveal') setShowFollowUp((s) => !s);
  }, [remoteCommand]);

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
              playSfx('pop', soundEnabled);
              setIdx((i) => (i + 1) % WOULD_YOU_RATHER_ITEMS.length);
            }}
            className="px-4 py-2 rounded-full bg-red-600 text-white font-bold text-sm cursor-pointer"
          >
            Nächste Frage →
          </button>
        )
      }
    >
      <div className="flex-1 flex flex-col justify-between py-4 px-6 gap-5">
        <div className="flex-1 grid grid-cols-2 gap-8">
          <div className="rounded-3xl bg-rose-50 border-4 border-rose-400 flex items-center justify-center p-8 text-center">
            <span className="font-sketch text-4xl font-bold text-rose-950 leading-snug">
              … {item.a}
            </span>
          </div>
          <div className="rounded-3xl bg-sky-50 border-4 border-sky-400 flex items-center justify-center p-8 text-center">
            <span className="font-sketch text-4xl font-bold text-[#172326] leading-snug">
              … {item.b}
            </span>
          </div>
        </div>
        {showFollowUp && (
          <div className="text-center">
            <div className="ff-highlighter">
              <span className="font-sketch text-2xl font-bold text-[#172326]">
                💬 {item.followUp}
              </span>
            </div>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 22. SIMON-SAYS (Simon says)
 * ========================================================= */
export const SimonSaysMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const cmds = Array.isArray(slide.slotValues.commands)
    ? (slide.slotValues.commands as string[])
    : SIMON_COMMANDS;
  const tricky = slide.slotValues.tricky !== false;
  const showText = slide.slotValues.show !== false;
  const [idx, setIdx] = useState(0);
  const [isSimon, setIsSimon] = useState(true);

  const rawCmd = cmds[idx % cmds.length];
  const fullPhrase = isSimon ? `Simon says: ${rawCmd}` : rawCmd;

  const nextCommand = () => {
    const nextIdx = (idx + 1) % cmds.length;
    const nextSimon = tricky ? Math.random() > 0.3 : true;
    setIdx(nextIdx);
    setIsSimon(nextSimon);
    const phrase = nextSimon ? `Simon says: ${cmds[nextIdx]}` : cmds[nextIdx];
    speakText(phrase, langMode, soundEnabled);
  };

  useEffect(() => {
    if (remoteCommand?.action === 'next' || remoteCommand?.action === 'go') nextCommand();
    if (remoteCommand?.action === 'speak') speakText(fullPhrase, langMode, soundEnabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remoteCommand?.id]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div
          className={`px-14 py-10 rounded-3xl border-4 text-center max-w-[820px] ${
            isSimon ? 'bg-sky-50 border-sky-500' : 'bg-amber-50 border-amber-500'
          }`}
        >
          <div className="text-6xl mb-3">{isSimon ? '🗣️' : '🤫'}</div>
          <div className="font-sketch text-5xl font-bold text-[#172326]">
            {showText ? fullPhrase : 'Listen carefully!'}
          </div>
        </div>
        {interactive && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => speakText(fullPhrase, langMode, soundEnabled)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-200 font-bold text-lg cursor-pointer"
            >
              <Volume2 className="w-5 h-5" />
              <span>Sprechen</span>
            </button>
            <button
              type="button"
              onClick={nextCommand}
              className="px-7 py-3 rounded-2xl bg-[#00739e] text-white font-bold text-xl shadow cursor-pointer"
            >
              Nächster Befehl →
            </button>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};
