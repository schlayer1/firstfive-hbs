export type ThemePackKey =
  | 'classroom-bold'
  | 'classroom-pastel'
  | 'studio-calm'
  | 'studio-neon'
  | 'comic-pop'
  | 'storybook-meadow';

export type FrameKey =
  | 'notepad'
  | 'card'
  | 'comic-panel'
  | 'comic-burst'
  | 'storybook-page'
  | 'storybook-wreath'
  | 'medallion';

export type FontSetKey = 'sketch' | 'editorial' | 'pop' | 'rounded';

export type SlideRole =
  | 'structure'
  | 'celebration'
  | 'date'
  | 'weather'
  | 'wellbeing'
  | 'vocab'
  | 'game'
  | 'quiz'
  | 'speaking'
  | 'grammar'
  | 'work'
  | 'neutral';

export type MechanicType =
  | 'material-stack'
  | 'pick-one'
  | 'reveal-grid'
  | 'swat-arena'
  | 'timer'
  | 'balloon-twister'
  | 'computed-text'
  | 'draw-guess'
  | 'talk-check'
  | 'sort-belt'
  | 'picture-prompt'
  | 'text-list'
  | 'call-out'
  | 'letter-guess'
  | 'birthday'
  | 'listen-point'
  | 'peek-quiz'
  | 'simon-says'
  | 'speed-read'
  | 'prompt-grid'
  | 'tricky-words'
  | 'tug-of-war'
  | 'video'
  | 'welcome'
  | 'hidden-picture'
  | 'word-hunt'
  | 'word-race'
  | 'split-choice';

export type LanguageMode = 'en' | 'de';

export interface RoleVisualStyle {
  key: string;
  backgroundValue: string;
  backgroundType: 'color' | 'pattern';
  accentColor: string;
  frameKey: FrameKey;
  paperColor: string;
  inkColor: string;
  dark?: boolean;
}

export interface ThemePack {
  key: ThemePackKey;
  name: string;
  familyLabel: string;
  variantLabel: string;
  description: string;
  fontSet: FontSetKey;
  dark?: boolean;
  defaultFrame: FrameKey;
  roles: Record<SlideRole, RoleVisualStyle>;
}

export interface VocabItem {
  id: string;
  term: string;
  translation: string;
  example?: string;
  emoji?: string;
  tricky?: boolean;
}

export interface VocabUnit {
  id: string;
  classId: string;
  title: string;
  subject: string;
  language: LanguageMode;
  items: VocabItem[];
  updatedAt: number;
}

export interface StudentRosterItem {
  id: string;
  name: string;
  day?: number;
  month?: number;
}

export interface EquipmentItem {
  id: string;
  kind: 'notebook' | 'book' | 'pencilcase' | 'scissors' | 'glue' | 'ruler' | 'tablet';
  labelEn: string;
  labelDe: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: number;
  subject: string;
  languageMode: LanguageMode;
  themePack: ThemePackKey;
  activeUnitId: string;
  equipment: EquipmentItem[];
  roster: StudentRosterItem[];
  teacherId: string;
  updatedAt: number;
}

export interface SlotDefinition {
  key: string;
  label: string;
  hint?: string;
  type:
    | 'text'
    | 'textarea'
    | 'number'
    | 'duration'
    | 'boolean'
    | 'choice'
    | 'date'
    | 'text_list'
    | 'quiz'
    | 'sort_words'
    | 'phases'
    | 'vocab_source'
    | 'picture_source'
    | 'video'
    | 'tug_of_war';
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
}

export interface TemplateGuide {
  purpose: string;
  steps: string[];
  variation: string;
}

export interface InteractiveTemplate {
  id: string;
  titleEn: string;
  titleDe: string;
  summary: string;
  mechanic: MechanicType;
  role: SlideRole;
  gradeMin: number;
  gradeMax: number;
  durationSeconds: number;
  socialForm: string;
  tags: string[];
  slots: SlotDefinition[];
  defaultSlotValues: Record<string, unknown>;
  guide: TemplateGuide;
}

export interface SlideInstance {
  id: string;
  templateId: string;
  customTitle?: string;
  roleOverride?: SlideRole;
  themeOverride?: ThemePackKey;
  slotValues: Record<string, unknown>;
}

export interface Deck {
  id: string;
  classId: string;
  title: string;
  slides: SlideInstance[];
  updatedAt: number;
}

export interface ScoreState {
  visible: boolean;
  teamAName: string;
  teamBName: string;
  teamA: number;
  teamB: number;
}

export interface RemoteCommand {
  id: number;
  action: string;
  payload?: Record<string, unknown>;
}

export interface RemoteMeta {
  secretLabel?: string;
  secretText?: string;
  secretSubtext?: string;
  roundLabel?: string;
  hintText?: string;
}

export interface EphemeralLiveSession {
  code: string;
  status: 'waiting' | 'active';
  teacherId: string;
  teacherName: string;
  className: string;
  themePack: ThemePackKey;
  languageMode: LanguageMode;
  deck: Deck | null;
  vocabItems: VocabItem[];
  roster: StudentRosterItem[];
  equipment: EquipmentItem[];
  activeSlideIndex: number;
  soundEnabled: boolean;
  scoreState: ScoreState;
  command: RemoteCommand | null;
  remoteMeta: RemoteMeta | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}
