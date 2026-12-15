import React from 'react';
import type { FontSetKey, RoleVisualStyle } from '../../types/firstfive';

interface SlideFrameProps {
  style: RoleVisualStyle;
  fontSet: FontSetKey;
  title?: string;
  topLeftSlot?: React.ReactNode;
  topRightSlot?: React.ReactNode;
  children: React.ReactNode;
}

const RING_COUNT = 13;

export const SlideFrame: React.FC<SlideFrameProps> = ({
  style,
  fontSet,
  title,
  topLeftSlot,
  topRightSlot,
  children,
}) => {
  const isSketch = fontSet === 'sketch' || fontSet === 'rounded';
  const isPop = fontSet === 'pop';
  const titleFontCls = isSketch
    ? 'font-sketch tracking-wide'
    : isPop
    ? 'font-sketch uppercase tracking-wider'
    : 'font-outfit tracking-tight';

  const bgStyle: React.CSSProperties | undefined =
    style.backgroundType === 'pattern'
      ? undefined
      : { backgroundColor: style.backgroundValue };

  const sheetBorderCls =
    style.frameKey === 'notepad'
      ? 'ff-notepad-sheet'
      : style.frameKey === 'comic-panel' || style.frameKey === 'comic-burst'
      ? 'border-[4px] border-[#172326] rounded-2xl shadow-[10px_10px_0_#172326]'
      : style.frameKey === 'storybook-page' || style.frameKey === 'storybook-wreath'
      ? 'border-[3px] border-[#8b6f47]/40 rounded-[28px] shadow-[0_22px_48px_-14px_rgba(42,34,28,0.35)]'
      : style.frameKey === 'medallion'
      ? 'border-[4px] border-white/90 rounded-[36px] shadow-[0_28px_60px_-14px_rgba(0,0,0,0.45)]'
      : style.dark
      ? 'border border-white/15 rounded-[26px] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.65)]'
      : 'border border-black/10 rounded-[26px] shadow-[0_20px_50px_-16px_rgba(9,29,46,0.28)]';

  return (
    <div
      className={`relative w-[1280px] h-[720px] flex items-center justify-center p-10 select-none overflow-hidden ${
        style.backgroundType === 'pattern' ? 'ff-party-bg' : ''
      }`}
      style={bgStyle}
    >
      {/* Subtle decorative radial highlight */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          background:
            'radial-gradient(circle at 20% 18%, rgba(255,255,255,0.45), transparent 55%)',
        }}
      />

      {/* Inner sheet / card */}
      <div
        className={`relative w-full h-full flex flex-col px-12 pt-11 pb-8 ${sheetBorderCls}`}
        style={{ backgroundColor: style.paperColor, color: style.inkColor }}
      >
        {/* Spiral notepad rings & punched holes */}
        {style.frameKey === 'notepad' && (
          <div
            className="absolute -top-7 left-10 right-10 flex items-center justify-between pointer-events-none"
            aria-hidden="true"
          >
            {Array.from({ length: RING_COUNT }).map((_, i) => (
              <div key={i} className="relative flex flex-col items-center w-9 h-14">
                <svg viewBox="0 0 36 56" className="w-9 h-14 overflow-visible">
                  {/* Punched hole in paper */}
                  <circle cx="18" cy="43" r="6" fill="#475569" stroke="#172326" strokeWidth="2" />
                  {/* Metal spiral ring */}
                  <path
                    d="M 16 42 C 5 30, 8 4, 21 5 C 33 6, 33 34, 20 43"
                    fill="none"
                    stroke="#111827"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 18 11 C 24 10, 27 17, 26 24"
                    fill="none"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            ))}
          </div>
        )}

        {/* Header row inside slide */}
        <div className="relative flex items-start justify-between gap-4 min-h-[76px] mb-2">
          <div className="w-44 flex items-center justify-start">{topLeftSlot}</div>

          {title && (
            <div className="flex-1 flex flex-col items-center text-center">
              <h2
                className={`${titleFontCls} text-[48px] font-bold leading-none`}
                style={{ color: style.inkColor }}
              >
                {title}
              </h2>
              {isSketch ? (
                <svg
                  viewBox="0 0 440 16"
                  className="w-[380px] h-4 mt-1.5"
                  aria-hidden="true"
                >
                  <path
                    d="M 8 9 Q 120 3, 220 9 T 432 8"
                    fill="none"
                    stroke={style.inkColor}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <div
                  className="w-44 h-1 rounded-full mt-3 opacity-80"
                  style={{ backgroundColor: style.accentColor }}
                />
              )}
            </div>
          )}

          <div className="w-44 flex items-center justify-end">{topRightSlot}</div>
        </div>

        {/* Main interactive play area */}
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      </div>
    </div>
  );
};
