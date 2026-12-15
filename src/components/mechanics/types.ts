import type {
  EquipmentItem,
  InteractiveTemplate,
  LanguageMode,
  RemoteCommand,
  RemoteMeta,
  RoleVisualStyle,
  SlideInstance,
  StudentRosterItem,
  ThemePack,
  VocabItem,
} from '../../types/firstfive';

export interface MechanicProps {
  slide: SlideInstance;
  template: InteractiveTemplate;
  themePack: ThemePack;
  roleStyle: RoleVisualStyle;
  langMode: LanguageMode;
  vocabItems: VocabItem[];
  roster: StudentRosterItem[];
  equipment: EquipmentItem[];
  interactive: boolean;
  soundEnabled: boolean;
  remoteCommand: RemoteCommand | null;
  onRemoteMetaChange?: (meta: RemoteMeta) => void;
}
