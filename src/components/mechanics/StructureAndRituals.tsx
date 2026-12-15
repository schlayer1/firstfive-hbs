import React, { useEffect, useState } from 'react';
import { WELCOME_PUNS } from '../../data/starterContent';
import { daysUntilDate, formatLessonDate } from '../../utils/mechanicLogic';
import { playSfx } from '../../utils/speech';
import { SlideFrame } from '../slide/SlideFrame';
import type { MechanicProps } from './types';

function EquipmentSvg({ kind }: { kind: string }) {
  if (kind === 'notebook') {
    return (
      <svg viewBox="0 0 110 130" className="w-24 h-28">
        <rect x="18" y="10" width="80" height="110" rx="8" fill="#2c5fb8" stroke="#172326" strokeWidth="4" />
        <rect x="34" y="28" width="48" height="22" rx="4" fill="#ffffff" stroke="#172326" strokeWidth="2.5" />
        <line x1="26" y1="10" x2="26" y2="120" stroke="#172326" strokeWidth="3" />
      </svg>
    );
  }
  if (kind === 'book') {
    return (
      <svg viewBox="0 0 110 130" className="w-24 h-28">
        <rect x="16" y="12" width="82" height="108" rx="6" fill="#00a896" stroke="#172326" strokeWidth="4" />
        <rect x="26" y="26" width="60" height="30" rx="4" fill="#fef3c7" stroke="#172326" strokeWidth="2.5" />
        <text x="56" y="46" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#172326">ENGLISH</text>
      </svg>
    );
  }
  if (kind === 'pencilcase') {
    return (
      <svg viewBox="0 0 130 90" className="w-28 h-20">
        <rect x="12" y="24" width="106" height="46" rx="16" fill="#f39200" stroke="#172326" strokeWidth="4" />
        <line x1="18" y1="38" x2="112" y2="38" stroke="#172326" strokeWidth="3" strokeDasharray="6 4" />
        <circle cx="102" cy="38" r="6" fill="#e2e8f0" stroke="#172326" strokeWidth="2.5" />
      </svg>
    );
  }
  return <div className="text-6xl leading-none">{kind === 'tablet' ? '📱' : kind === 'scissors' ? '✂️' : kind === 'ruler' ? '📏' : '🖍️'}</div>;
}

/* =========================================================
 * 23. MATERIAL-STACK (Let's get ready!)
 * ========================================================= */
export const MaterialStackMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  equipment,
  interactive,
}) => {
  const title =
    String(slide.slotValues.heading || '') ||
    slide.customTitle ||
    (langMode === 'de' ? template.titleDe : template.titleEn);
  const [checked, setChecked] = useState<string[]>([]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <div className="flex flex-wrap justify-center items-center gap-8 px-6">
          {equipment.map((eq, idx) => {
            const rot = (idx - (equipment.length - 1) / 2) * 5;
            const done = checked.includes(eq.id);
            return (
              <button
                key={eq.id}
                type="button"
                onClick={() =>
                  interactive &&
                  setChecked((prev) =>
                    prev.includes(eq.id) ? prev.filter((x) => x !== eq.id) : [...prev, eq.id]
                  )
                }
                style={{ transform: `rotate(${rot}deg)` }}
                className={`rounded-3xl border-3 p-6 w-52 flex flex-col items-center gap-3 shadow-md transition cursor-pointer ${
                  done
                    ? 'bg-emerald-50 border-emerald-500 scale-105'
                    : 'bg-slate-50 border-slate-300 hover:border-blue-500'
                }`}
              >
                <EquipmentSvg kind={eq.kind} />
                <span className="font-sketch text-2xl font-bold text-[#172326]">
                  {langMode === 'de' ? eq.labelDe : eq.labelEn}
                </span>
                {done && <span className="text-emerald-600 font-bold">✓ Bereit</span>}
              </button>
            );
          })}
        </div>
        {Boolean(slide.slotValues.note) && (
          <div className="ff-highlighter">
            <span className="font-sketch text-2xl font-bold text-[#172326]">
              {String(slide.slotValues.note)}
            </span>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 24. TIMER (Let's get to work!)
 * ========================================================= */
export const TimerMechanic: React.FC<MechanicProps> = ({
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
  const phases = Array.isArray(slide.slotValues.phases)
    ? (slide.slotValues.phases as { title: string; seconds: number; hint?: string }[])
    : [{ title: 'Work phase', seconds: 180, hint: '' }];

  const [phaseIdx, setPhaseIdx] = useState(0);
  const activePhase = phases[phaseIdx % phases.length];
  const [secLeft, setSecLeft] = useState(activePhase.seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setSecLeft(activePhase.seconds);
    setRunning(false);
  }, [activePhase.seconds, phaseIdx]);

  useEffect(() => {
    onRemoteMetaChange?.({
      roundLabel: `${activePhase.title} · ${Math.floor(secLeft / 60)}:${String(secLeft % 60).padStart(2, '0')}`,
    });
  }, [activePhase.title, onRemoteMetaChange, secLeft]);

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
    if (remoteCommand.action === 'timer_toggle' || remoteCommand.action === 'go') {
      setRunning((r) => !r);
    }
    if (remoteCommand.action === 'timer_add') {
      setSecLeft((s) => s + 60);
    }
    if (remoteCommand.action === 'phase_next' || remoteCommand.action === 'next') {
      setPhaseIdx((i) => (i + 1) % phases.length);
    }
  }, [phases.length, remoteCommand]);

  const mins = Math.floor(secLeft / 60);
  const secs = String(secLeft % 60).padStart(2, '0');
  const pct = Math.max(0, Math.min(100, (secLeft / Math.max(1, activePhase.seconds)) * 100));

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-between py-4">
        {/* Phase Pills */}
        <div className="flex flex-wrap justify-center gap-3">
          {phases.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => interactive && setPhaseIdx(i)}
              className={`px-5 py-2 rounded-full font-sketch text-2xl border-2 transition cursor-pointer ${
                i === phaseIdx
                  ? 'bg-[#5d3e86] text-white border-[#4a3169] shadow'
                  : 'bg-slate-100 text-slate-600 border-slate-300'
              }`}
            >
              {i + 1}. {p.title}
            </button>
          ))}
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="font-outfit font-extralight text-[130px] leading-none tabular-nums text-[#172326]">
            {mins}:{secs}
          </div>
          {activePhase.hint && (
            <div className="font-sketch text-2xl text-slate-600">{activePhase.hint}</div>
          )}
          <div className="w-[620px] h-4 rounded-full bg-slate-200 overflow-hidden mt-2">
            <div
              className="h-full bg-[#5d3e86] transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {interactive && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-7 py-3 rounded-2xl bg-[#5d3e86] text-white font-bold text-xl shadow cursor-pointer"
            >
              {running ? 'Pause' : 'Timer starten'}
            </button>
            <button
              type="button"
              onClick={() => setSecLeft((s) => s + 60)}
              className="px-5 py-3 rounded-2xl bg-slate-200 font-bold text-lg cursor-pointer"
            >
              +1 Min
            </button>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 25. COMPUTED-TEXT (Today tear-off calendar & Countdown)
 * ========================================================= */
export const ComputedTextMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const isCountdown = template.id === 'countdown-to' || slide.slotValues.variant === 'countdown';

  if (isCountdown) {
    const targetDate = String(slide.slotValues.target_date || new Date(Date.now() + 16 * 86400000).toISOString().slice(0, 10));
    const days = daysUntilDate(targetDate);
    const label = String(slide.slotValues.target_label || 'days until the school trip');
    return (
      <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <span className="font-sketch text-3xl text-slate-500">Only</span>
          <span className="font-outfit font-light text-[170px] leading-none text-[#1f4890] tabular-nums">
            {days}
          </span>
          <span className="font-sketch text-4xl font-bold text-[#172326]">{label}</span>
        </div>
      </SlideFrame>
    );
  }

  const info = formatLessonDate(new Date(), langMode);
  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-center gap-5">
        <div className="w-[540px] rounded-2xl border-3 border-slate-800 bg-white shadow-lg overflow-hidden">
          <div className="bg-[#235d6e] text-white text-center py-2.5 font-bold tracking-[0.18em] text-xl">
            ★ {info.monthYear} ★
          </div>
          <div className="flex justify-center -mt-2 mb-2">
            <div className="ff-highlighter">
              <span className="font-sketch text-2xl font-bold text-[#172326]">{info.weekday}</span>
            </div>
          </div>
          <div className="py-5 text-center border-t-2 border-slate-200 flex items-baseline justify-center gap-1">
            <span className="font-outfit font-bold text-[124px] leading-none text-[#172326] tabular-nums">
              {info.dayNum}
            </span>
            <span className="font-sketch text-4xl font-bold text-[#172326]">{info.daySuffix}</span>
          </div>
        </div>

        {slide.slotValues.show_scaffolding !== false && (
          <div className="px-6 py-2 rounded-full border-2 border-slate-300 bg-slate-50 font-sketch text-2xl text-slate-700">
            {info.sentence}
          </div>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 26. BIRTHDAY (Happy birthday!)
 * ========================================================= */
export const BirthdayMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  roster,
  interactive,
  soundEnabled,
  remoteCommand,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const today = new Date();
  const matches = roster.filter(
    (s) => s.day === today.getDate() && s.month === today.getMonth() + 1
  );
  const [nameIdx, setNameIdx] = useState(0);
  const [burstCount, setBurstCount] = useState(0);

  const customName = typeof slide.slotValues.customName === 'string' && slide.slotValues.customName.trim();
  const displayName =
    customName ||
    (matches.length > 0
      ? matches[nameIdx % matches.length].name
      : roster[nameIdx % Math.max(1, roster.length)]?.name || 'Mila');

  useEffect(() => {
    if (!remoteCommand) return;
    if (remoteCommand.action === 'confetti') {
      playSfx('win', soundEnabled);
      setBurstCount((c) => c + 1);
    }
    if (remoteCommand.action === 'next') setNameIdx((i) => i + 1);
  }, [remoteCommand, soundEnabled]);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-center gap-5">
        <div className="text-[96px] leading-none transition-transform duration-500 ease-out">🎂</div>
        <div className="ff-highlighter">
          <span className="font-sketch text-6xl font-bold text-[#172326]">{displayName}</span>
        </div>
        <div className="font-sketch text-3xl text-rose-700 font-bold">
          {String(slide.slotValues.cheer || 'Happy birthday to you!')} 🎉
        </div>
        {interactive && (
          <div className="flex items-center gap-3 mt-2">
            <button
              type="button"
              onClick={() => {
                playSfx('win', soundEnabled);
                setBurstCount((c) => c + 1);
              }}
              className="px-6 py-3 rounded-2xl bg-pink-600 text-white font-bold text-lg shadow cursor-pointer"
            >
              🎉 Konfetti ({burstCount})
            </button>
            <button
              type="button"
              onClick={() => setNameIdx((i) => i + 1)}
              className="px-5 py-3 rounded-2xl bg-slate-100 font-bold text-lg cursor-pointer"
            >
              Name wechseln
            </button>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 27. VIDEO (YouTube nocookie embed)
 * ========================================================= */
function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

export const VideoMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
}) => {
  const title =
    String(slide.slotValues.heading || '') ||
    slide.customTitle ||
    (langMode === 'de' ? template.titleDe : template.titleEn);
  const ytId = extractYouTubeId(String(slide.slotValues.video || ''));

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 flex flex-col items-center justify-between py-2 gap-3">
        <div className="w-[88%] flex-1 rounded-2xl border-3 border-slate-800 bg-slate-900 overflow-hidden flex items-center justify-center">
          {ytId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title={title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="text-center text-white/80 p-8">
              <div className="text-6xl mb-3">🎬</div>
              <p className="font-sketch text-2xl">
                Im Folien-Editor eine YouTube-URL oder Video-ID einfügen.
              </p>
            </div>
          )}
        </div>
        {Boolean(slide.slotValues.task) && (
          <div className="ff-highlighter">
            <span className="font-sketch text-2xl font-bold text-[#172326]">
              👀 {String(slide.slotValues.task)}
            </span>
          </div>
        )}
      </div>
    </SlideFrame>
  );
};

/* =========================================================
 * 28. WELCOME (Multi-widget lesson starter)
 * ========================================================= */
export const WelcomeMechanic: React.FC<MechanicProps> = ({
  slide,
  template,
  themePack,
  roleStyle,
  langMode,
  equipment,
}) => {
  const title = slide.customTitle || (langMode === 'de' ? template.titleDe : template.titleEn);
  const greeting = String(slide.slotValues.greeting || 'Good morning! Ready to start?');
  const plan = Array.isArray(slide.slotValues.plan)
    ? (slide.slotValues.plan as string[])
    : ['1. Warm-up & Vocab', '2. Main task', '3. Wrap-up'];
  const showEquip = slide.slotValues.get_out !== false;
  const showPun = slide.slotValues.get_it !== false;
  const dateInfo = formatLessonDate(new Date(), langMode);

  return (
    <SlideFrame style={roleStyle} fontSet={themePack.fontSet} title={title}>
      <div className="flex-1 grid grid-cols-12 gap-5 py-2">
        <div className="col-span-7 flex flex-col gap-4">
          <div className="rounded-3xl bg-blue-50 border-2 border-blue-200 p-5">
            <div className="text-sm font-bold uppercase tracking-wider text-blue-700 mb-1">
              {dateInfo.sentence}
            </div>
            <div className="font-sketch text-4xl font-bold text-[#172326]">{greeting}</div>
          </div>

          <div className="flex-1 rounded-3xl bg-slate-50 border-2 border-slate-200 p-5">
            <div className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
              Today&apos;s Plan
            </div>
            <ul className="space-y-2">
              {plan.map((p, i) => (
                <li key={i} className="font-sketch text-2xl text-[#172326]">
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="col-span-5 flex flex-col gap-4">
          {showEquip && (
            <div className="rounded-3xl bg-amber-50 border-2 border-amber-200 p-5">
              <div className="text-sm font-bold uppercase tracking-wider text-amber-800 mb-2">
                Get ready
              </div>
              <div className="flex flex-wrap gap-2">
                {equipment.map((eq) => (
                  <span
                    key={eq.id}
                    className="px-3.5 py-1.5 rounded-full bg-white border border-amber-300 font-sketch text-xl"
                  >
                    {langMode === 'de' ? eq.labelDe : eq.labelEn}
                  </span>
                ))}
              </div>
            </div>
          )}

          {showPun && (
            <div className="flex-1 rounded-3xl bg-amber-50 border-2 border-amber-200 p-5 flex flex-col justify-center">
              <div className="text-sm font-bold uppercase tracking-wider text-amber-800 mb-1">
                😄 Smile of the day
              </div>
              <p className="font-sketch text-2xl text-[#172326] leading-snug">
                {WELCOME_PUNS[new Date().getDate() % WELCOME_PUNS.length]}
              </p>
            </div>
          )}
        </div>
      </div>
    </SlideFrame>
  );
};
