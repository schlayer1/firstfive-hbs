import React, { useEffect, useRef, useState } from 'react';
import { TEMPLATE_BY_ID } from '../../data/templates';
import { resolveRoleStyle, THEME_PACKS } from '../../data/themes';
import type {
  EquipmentItem,
  LanguageMode,
  RemoteCommand,
  RemoteMeta,
  SlideInstance,
  StudentRosterItem,
  ThemePackKey,
  VocabItem,
} from '../../types/firstfive';
import {
  BalloonTwisterMechanic,
  LetterGuessMechanic,
  SwatArenaMechanic,
  TrickyWordsMechanic,
  WordHuntMechanic,
  WordRaceMechanic,
} from '../mechanics/VocabGames';
import {
  CallOutMechanic,
  DrawGuessMechanic,
  HiddenPictureMechanic,
  ListenPointMechanic,
  RevealGridMechanic,
  SpeedReadMechanic,
} from '../mechanics/VocabPractice';
import {
  PeekQuizMechanic,
  PickOneMechanic,
  SortBeltMechanic,
  TugOfWarMechanic,
} from '../mechanics/QuizAndSorting';
import {
  PicturePromptMechanic,
  PromptGridMechanic,
  SimonSaysMechanic,
  SplitChoiceMechanic,
  TalkCheckMechanic,
  TextListMechanic,
} from '../mechanics/SpeakingAndPrompts';
import {
  BirthdayMechanic,
  ComputedTextMechanic,
  MaterialStackMechanic,
  TimerMechanic,
  VideoMechanic,
  WelcomeMechanic,
} from '../mechanics/StructureAndRituals';

interface SlideSurfaceProps {
  slide: SlideInstance;
  themePackKey: ThemePackKey;
  langMode: LanguageMode;
  vocabItems: VocabItem[];
  roster: StudentRosterItem[];
  equipment: EquipmentItem[];
  interactive?: boolean;
  soundEnabled?: boolean;
  remoteCommand?: RemoteCommand | null;
  onRemoteMetaChange?: (meta: RemoteMeta) => void;
  className?: string;
}

export const SlideSurface: React.FC<SlideSurfaceProps> = ({
  slide,
  themePackKey,
  langMode,
  vocabItems,
  roster,
  equipment,
  interactive = true,
  soundEnabled = true,
  remoteCommand = null,
  onRemoteMetaChange,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const recalc = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setScale(Math.min(w / 1280, h / 720));
      }
    };

    recalc();
    const ro = new ResizeObserver(recalc);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const template = TEMPLATE_BY_ID[slide.templateId];
  if (!template) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-white text-sm">
        Unbekannte Vorlage: {slide.templateId}
      </div>
    );
  }

  const effectivePackKey = slide.themeOverride || themePackKey;
  const themePack = THEME_PACKS[effectivePackKey] || THEME_PACKS['classroom-bold'];
  const roleStyle = resolveRoleStyle(effectivePackKey, slide.roleOverride || template.role);

  const customWordsRaw =
    typeof slide.slotValues.customWordsText === 'string'
      ? slide.slotValues.customWordsText.trim()
      : '';
  const effectiveVocabItems: VocabItem[] = customWordsRaw
    ? customWordsRaw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, idx) => {
          const parts = line.split(/\s*(?:=|\t|;|—|–| - )\s*/);
          const term = (parts[0] || '').trim();
          const translation = (parts[1] || '').trim() || term;
          return {
            id: `slide-custom-${slide.id}-${idx}`,
            term,
            translation,
          };
        })
        .filter((item) => item.term.length > 0)
    : vocabItems;

  const sharedProps = {
    slide,
    template,
    themePack,
    roleStyle,
    langMode,
    vocabItems: effectiveVocabItems,
    roster,
    equipment,
    interactive,
    soundEnabled,
    remoteCommand,
    onRemoteMetaChange,
  };

  const renderMechanic = () => {
    switch (template.mechanic) {
      case 'swat-arena':
        return <SwatArenaMechanic {...sharedProps} />;
      case 'balloon-twister':
        return <BalloonTwisterMechanic {...sharedProps} />;
      case 'letter-guess':
        return <LetterGuessMechanic {...sharedProps} />;
      case 'word-hunt':
        return <WordHuntMechanic {...sharedProps} />;
      case 'word-race':
        return <WordRaceMechanic {...sharedProps} />;
      case 'tricky-words':
        return <TrickyWordsMechanic {...sharedProps} />;
      case 'reveal-grid':
        return <RevealGridMechanic {...sharedProps} />;
      case 'listen-point':
        return <ListenPointMechanic {...sharedProps} />;
      case 'hidden-picture':
        return <HiddenPictureMechanic {...sharedProps} />;
      case 'speed-read':
        return <SpeedReadMechanic {...sharedProps} />;
      case 'call-out':
        return <CallOutMechanic {...sharedProps} />;
      case 'draw-guess':
        return <DrawGuessMechanic {...sharedProps} />;
      case 'pick-one':
        return <PickOneMechanic {...sharedProps} />;
      case 'peek-quiz':
        return <PeekQuizMechanic {...sharedProps} />;
      case 'sort-belt':
        return <SortBeltMechanic {...sharedProps} />;
      case 'tug-of-war':
        return <TugOfWarMechanic {...sharedProps} />;
      case 'talk-check':
        return <TalkCheckMechanic {...sharedProps} />;
      case 'picture-prompt':
        return <PicturePromptMechanic {...sharedProps} />;
      case 'text-list':
        return <TextListMechanic {...sharedProps} />;
      case 'prompt-grid':
        return <PromptGridMechanic {...sharedProps} />;
      case 'split-choice':
        return <SplitChoiceMechanic {...sharedProps} />;
      case 'simon-says':
        return <SimonSaysMechanic {...sharedProps} />;
      case 'material-stack':
        return <MaterialStackMechanic {...sharedProps} />;
      case 'timer':
        return <TimerMechanic {...sharedProps} />;
      case 'computed-text':
        return <ComputedTextMechanic {...sharedProps} />;
      case 'birthday':
        return <BirthdayMechanic {...sharedProps} />;
      case 'video':
        return <VideoMechanic {...sharedProps} />;
      case 'welcome':
        return <WelcomeMechanic {...sharedProps} />;
      default:
        return <WelcomeMechanic {...sharedProps} />;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden flex items-center justify-center ${
        !interactive ? 'pointer-events-none' : ''
      } ${className}`}
      style={{
        backgroundColor: roleStyle.backgroundValue,
      }}
    >
      <div
        className="shrink-0 origin-center"
        style={{
          width: 1280,
          height: 720,
          transform: `scale(${scale})`,
        }}
      >
        {renderMechanic()}
      </div>
    </div>
  );
};
