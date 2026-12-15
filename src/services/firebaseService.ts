import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  limit,
  onSnapshot,
  Timestamp,
  Firestore,
} from 'firebase/firestore';
import {
  Deck,
  EphemeralLiveSession,
  EquipmentItem,
  LanguageMode,
  RemoteMeta,
  SchoolClass,
  ScoreState,
  StudentRosterItem,
  ThemePackKey,
  VocabItem,
  VocabUnit,
} from '../types/firstfive';
import {
  STARTER_CLASSES,
  STARTER_DECKS,
  STARTER_UNITS,
} from '../data/starterContent';
import {
  SESSION_TTL_MS,
  buildEphemeralSessionMeta,
  isSessionExpired,
} from '../utils/mechanicLogic';

// Offizielle HBS-Schulportal Firebase-Konfiguration (terminkalender-7f269)
// Web API Key wird ausschließlich über Vercel Environment Variable VITE_FIREBASE_API_KEY bezogen
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'terminkalender-7f269.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'terminkalender-7f269',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'terminkalender-7f269.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '919163141331',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:919163141331:web:12c659f5c2946e7c7e2826',
};

// Offizielle HBS Kollegiums-PIN-Quelle (statistik-91f25)
const STATISTIK_FIREBASE_CONFIG = {
  apiKey: (import.meta.env.VITE_STATISTIK_FIREBASE_API_KEY || '').trim(),
  authDomain: import.meta.env.VITE_STATISTIK_FIREBASE_AUTH_DOMAIN || 'statistik-91f25.firebaseapp.com',
  projectId: import.meta.env.VITE_STATISTIK_FIREBASE_PROJECT_ID || 'statistik-91f25',
  storageBucket: import.meta.env.VITE_STATISTIK_FIREBASE_STORAGE_BUCKET || 'statistik-91f25.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_STATISTIK_FIREBASE_MESSAGING_SENDER_ID || '277742289737',
  appId: import.meta.env.VITE_STATISTIK_FIREBASE_APP_ID || '1:277742289737:web:b87043732524cc283d5098',
};

const MASTER_ADMIN_PIN = (import.meta.env.VITE_MASTER_ADMIN_PIN || '').trim();

export interface HbsTeacherUser {
  id: string;
  name: string;
  isGuest: boolean;
}

interface SeedTeacher {
  id: string;
  name: string;
  pin: string;
  active?: boolean;
}

const INITIAL_SEED_TEACHERS: SeedTeacher[] = [
  { id: 't-allerdt', name: 'Allerdt', pin: '6300' },
  { id: 't-dengler', name: 'Dengler', pin: '8991' },
  { id: 't-funk', name: 'Funk', pin: '1091' },
  { id: 't-graefe', name: 'Gräfe', pin: '6169' },
  { id: 't-gruchmann', name: 'Gruchmann', pin: '4444' },
  { id: 't-haase', name: 'Haase', pin: '8511' },
  { id: 't-halm', name: 'Halm', pin: '1350' },
  { id: 't-herold', name: 'Herold', pin: '2116' },
  { id: 't-illessy', name: 'Illessy', pin: '2479' },
  { id: 't-keim', name: 'Keim', pin: '9672' },
  { id: 't-keller', name: 'Keller', pin: '6079' },
  { id: 't-kleinfeld', name: 'Kleinfeld', pin: '5901' },
  { id: 't-koenig', name: 'König', pin: '2699' },
  { id: 't-koenitzern', name: 'Könitzer N', pin: '2535' },
  { id: 't-koentizert', name: 'Könitzer T', pin: '7909' },
  { id: 't-mange', name: 'Mange', pin: '3518' },
  { id: 't-meier', name: 'Meier', pin: '8652' },
  { id: 't-nn', name: 'nn', pin: '1266' },
  { id: 't-nowak', name: 'Nowak', pin: '6652' },
  { id: 't-ottma', name: 'Ottma', pin: '7710' },
  { id: 't-petzold', name: 'Petzold', pin: '6244' },
  { id: 't-piel', name: 'Piel', pin: '8814' },
  { id: 't-schirmer', name: 'Schirmer', pin: '8386' },
  { id: 't-schmidt', name: 'Schmidt', pin: '6403' },
  { id: 't-schwappach', name: 'Schwappach', pin: '7673' },
  { id: 't-seifert', name: 'Seifert', pin: '3314' },
  { id: 't-surowy', name: 'Surowy', pin: '9330' },
  { id: 't-teubert', name: 'Teubert', pin: '5812' },
  { id: 't-thum', name: 'Thum', pin: '2012' },
  { id: 't-vogel', name: 'Vogel', pin: '1027' },
  { id: 't-voigt', name: 'Voigt', pin: '5067' },
  { id: 't-wagner', name: 'Wagner', pin: '7734' },
  { id: 't-weber', name: 'Weber', pin: '2540' },
  { id: 't-wesely', name: 'Wesely', pin: '7484' },
];

export const GUEST_TEACHER: HbsTeacherUser = {
  id: 'demo-guest',
  name: 'Gast-Lehrkraft (Demo)',
  isGuest: true,
};

const COL_CLASSES = 'hbs_firstfive_classes';
const COL_VOCAB = 'hbs_firstfive_vocab';
const COL_DECKS = 'hbs_firstfive_decks';
const COL_SESSIONS = 'hbs_firstfive_sessions';

const LS_USER_KEY = 'hbs_firstfive_user_v1';
const LS_DATA_PREFIX = 'hbs_firstfive_workspace_v1_';
const LS_SESSION_PREFIX = 'hbs_firstfive_session_v1_';

function createPersistentFirestore(firebaseApp: FirebaseApp): Firestore {
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

let db: Firestore | null = null;
let statistikDb: Firestore | null = null;

if (typeof window !== 'undefined') {
  if (DEFAULT_FIREBASE_CONFIG.apiKey) {
    try {
      const app = getApps().length === 0 ? initializeApp(DEFAULT_FIREBASE_CONFIG) : getApp();
      db = createPersistentFirestore(app);
    } catch (err) {
      console.warn('Firebase Init-Warnung (Offline-Fallback aktiv):', err);
    }
  }
  if (STATISTIK_FIREBASE_CONFIG.apiKey) {
    try {
      const existing = getApps().find((a) => a.name === 'hbs-statistik-source');
      const statApp = existing || initializeApp(STATISTIK_FIREBASE_CONFIG, 'hbs-statistik-source');
      statistikDb = createPersistentFirestore(statApp);
    } catch (err) {
      console.warn('Statistik-Firebase Init-Warnung:', err);
    }
  }
}

export interface TeacherWorkspaceData {
  classes: SchoolClass[];
  units: VocabUnit[];
  decks: Deck[];
}

function buildSeededWorkspace(teacherId: string): TeacherWorkspaceData {
  const suffix = teacherId === 'demo-guest' ? 'demo' : teacherId;
  const classIdMap = new Map<string, string>();
  const unitIdMap = new Map<string, string>();

  const classes: SchoolClass[] = STARTER_CLASSES.map((c) => {
    const nextId = `${c.id}_${suffix}`;
    classIdMap.set(c.id, nextId);
    return {
      ...c,
      id: nextId,
      teacherId,
    };
  });

  const units: VocabUnit[] = STARTER_UNITS.map((u) => {
    const nextId = `${u.id}_${suffix}`;
    unitIdMap.set(u.id, nextId);
    return {
      ...u,
      id: nextId,
      classId: classIdMap.get(u.classId) ?? classes[0]?.id ?? u.classId,
    };
  });

  const classesWithUnits = classes.map((c, idx) => {
    const mappedUnit = unitIdMap.get(STARTER_CLASSES[idx]?.activeUnitId || '');
    return {
      ...c,
      activeUnitId: mappedUnit ?? units[0]?.id ?? '',
    };
  });

  const decks: Deck[] = STARTER_DECKS.map((d) => ({
    ...d,
    id: `${d.id}_${suffix}`,
    classId: classIdMap.get(d.classId) ?? classes[0]?.id ?? d.classId,
  }));

  return { classes: classesWithUnits, units, decks };
}

function readLocalWorkspace(teacherId: string): TeacherWorkspaceData {
  try {
    const raw = localStorage.getItem(`${LS_DATA_PREFIX}${teacherId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as TeacherWorkspaceData;
      if (Array.isArray(parsed.classes) && parsed.classes.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failure
  }
  const seeded = buildSeededWorkspace(teacherId);
  writeLocalWorkspace(teacherId, seeded);
  return seeded;
}

function writeLocalWorkspace(teacherId: string, data: TeacherWorkspaceData): void {
  try {
    localStorage.setItem(`${LS_DATA_PREFIX}${teacherId}`, JSON.stringify(data));
  } catch {
    // ignore quota issues
  }
}

export function getSavedUser(): HbsTeacherUser {
  try {
    const raw = localStorage.getItem(LS_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as HbsTeacherUser;
      if (parsed?.id && parsed?.name) return parsed;
    }
  } catch {
    // fallback to guest
  }
  return GUEST_TEACHER;
}

export function saveUser(user: HbsTeacherUser): void {
  try {
    localStorage.setItem(LS_USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

/**
 * Prüft eine 4-stellige HBS-Lehrkraft-PIN oder Admin-PIN gegen `statistik-91f25`
 * bzw. die lokale HBS-Seed-Kollegiumsliste.
 */
export async function verifyTeacherPin(pin: string): Promise<HbsTeacherUser | null> {
  const clean = pin.trim();
  if (!clean) return null;

  if (MASTER_ADMIN_PIN && clean === MASTER_ADMIN_PIN) {
    const admin: HbsTeacherUser = { id: 't-admin', name: 'Schulleitung / Admin', isGuest: false };
    saveUser(admin);
    return admin;
  }

  let liveList: SeedTeacher[] = [];
  if (statistikDb) {
    try {
      const snap = await getDoc(doc(statistikDb, 'schools', 'HBS'));
      if (snap.exists()) {
        const data = snap.data();
        if (Array.isArray(data?.teachers)) {
          liveList = data.teachers
            .filter((t: Record<string, unknown>) => t && t.active !== false && typeof t.pin === 'string')
            .map((t: Record<string, unknown>, idx: number) => ({
              id: typeof t.id === 'string' && t.id ? t.id : `t-stat-${idx}`,
              name: String(t.name || t.shortName || 'Lehrkraft'),
              pin: String(t.pin),
            }));
        }
      }
    } catch {
      // Fallback auf Seed-Liste
    }
  }

  const combined = [...liveList, ...INITIAL_SEED_TEACHERS];
  const match = combined.find((t) => t.pin === clean);
  if (!match) return null;

  const user: HbsTeacherUser = {
    id: match.id,
    name: match.name,
    isGuest: false,
  };
  saveUser(user);
  return user;
}

export async function loadTeacherWorkspace(user: HbsTeacherUser): Promise<TeacherWorkspaceData> {
  const local = readLocalWorkspace(user.id);
  if (user.isGuest || !db) return local;

  try {
    const [classSnap, vocabSnap, deckSnap] = await Promise.all([
      getDocs(query(collection(db, COL_CLASSES), where('teacherId', '==', user.id))),
      getDocs(query(collection(db, COL_VOCAB), where('teacherId', '==', user.id))),
      getDocs(query(collection(db, COL_DECKS), where('teacherId', '==', user.id))),
    ]);

    if (classSnap.empty && deckSnap.empty && vocabSnap.empty) {
      // Seed initial classes/units/decks once for this teacher in Firestore
      await Promise.all([
        ...local.classes.map((c) => saveClass(user, c)),
        ...local.units.map((u) => saveVocabUnit(user, u)),
        ...local.decks.map((d) => saveDeck(user, d)),
      ]);
      return local;
    }

    const classes = classSnap.empty
      ? local.classes
      : classSnap.docs.map((d) => d.data() as SchoolClass);
    const units = vocabSnap.empty
      ? local.units
      : vocabSnap.docs.map((d) => {
          const data = d.data() as VocabUnit & { teacherId?: string };
          return {
            id: data.id,
            classId: data.classId,
            title: data.title,
            subject: data.subject,
            language: data.language,
            items: Array.isArray(data.items) ? data.items : [],
            updatedAt: data.updatedAt,
          };
        });
    const decks = deckSnap.empty
      ? local.decks
      : deckSnap.docs.map((d) => {
          const data = d.data() as Deck & { teacherId?: string };
          return {
            id: data.id,
            classId: data.classId,
            title: data.title,
            slides: Array.isArray(data.slides) ? data.slides : [],
            updatedAt: data.updatedAt,
          };
        });

    const merged: TeacherWorkspaceData = { classes, units, decks };
    writeLocalWorkspace(user.id, merged);
    return merged;
  } catch (err) {
    console.warn('Firestore Load-Fallback auf LocalStorage:', err);
    return local;
  }
}

export async function saveClass(user: HbsTeacherUser, cls: SchoolClass): Promise<void> {
  const local = readLocalWorkspace(user.id);
  const nextClasses = local.classes.some((c) => c.id === cls.id)
    ? local.classes.map((c) => (c.id === cls.id ? cls : c))
    : [...local.classes, cls];
  writeLocalWorkspace(user.id, { ...local, classes: nextClasses });

  if (user.isGuest || !db) return;
  try {
    await setDoc(doc(db, COL_CLASSES, cls.id), {
      ...cls,
      teacherId: user.id,
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.warn('saveClass Firestore Fehler:', err);
  }
}

export async function deleteClassRemote(user: HbsTeacherUser, classId: string): Promise<void> {
  const local = readLocalWorkspace(user.id);
  writeLocalWorkspace(user.id, {
    classes: local.classes.filter((c) => c.id !== classId),
    units: local.units.filter((u) => u.classId !== classId),
    decks: local.decks.filter((d) => d.classId !== classId),
  });

  if (user.isGuest || !db) return;
  try {
    await deleteDoc(doc(db, COL_CLASSES, classId));
  } catch (err) {
    console.warn('deleteClass Fehler:', err);
  }
}

export async function saveVocabUnit(user: HbsTeacherUser, unit: VocabUnit): Promise<void> {
  const local = readLocalWorkspace(user.id);
  const nextUnits = local.units.some((u) => u.id === unit.id)
    ? local.units.map((u) => (u.id === unit.id ? unit : u))
    : [...local.units, unit];
  writeLocalWorkspace(user.id, { ...local, units: nextUnits });

  if (user.isGuest || !db) return;
  try {
    await setDoc(doc(db, COL_VOCAB, unit.id), {
      ...unit,
      teacherId: user.id,
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.warn('saveVocabUnit Firestore Fehler:', err);
  }
}

export async function saveDeck(user: HbsTeacherUser, deck: Deck): Promise<void> {
  const local = readLocalWorkspace(user.id);
  const nextDecks = local.decks.some((d) => d.id === deck.id)
    ? local.decks.map((d) => (d.id === deck.id ? deck : d))
    : [...local.decks, deck];
  writeLocalWorkspace(user.id, { ...local, decks: nextDecks });

  if (user.isGuest || !db) return;
  try {
    await setDoc(doc(db, COL_DECKS, deck.id), {
      ...deck,
      teacherId: user.id,
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.warn('saveDeck Firestore Fehler:', err);
  }
}

export async function deleteDeckRemote(user: HbsTeacherUser, deckId: string): Promise<void> {
  const local = readLocalWorkspace(user.id);
  writeLocalWorkspace(user.id, {
    ...local,
    decks: local.decks.filter((d) => d.id !== deckId),
  });

  if (user.isGuest || !db) return;
  try {
    await deleteDoc(doc(db, COL_DECKS, deckId));
  } catch (err) {
    console.warn('deleteDeck Fehler:', err);
  }
}

// ---------------------------------------------------------------------------
// Flüchtige Live-Sessions (hbs_firstfive_sessions) – 6h TTL + Auto-Sweep + Delete
// ---------------------------------------------------------------------------

const SESSION_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateSessionCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += SESSION_ALPHABET[Math.floor(Math.random() * SESSION_ALPHABET.length)];
  }
  return code;
}

/**
 * Bereinigt bis zu 10 abgelaufene flüchtige Live-Sessions in Firestore,
 * sodass die Datenbank sich niemals mit alten Spielrunden füllt.
 */
export async function sweepExpiredSessions(): Promise<number> {
  let removed = 0;
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(LS_SESSION_PREFIX)) {
        const raw = localStorage.getItem(k);
        if (raw) {
          const parsed = JSON.parse(raw) as EphemeralLiveSession;
          if (isSessionExpired(parsed)) {
            localStorage.removeItem(k);
            removed += 1;
          }
        }
      }
    }
  } catch {
    // ignore
  }

  if (!db) return removed;
  try {
    const expiredQuery = query(
      collection(db, COL_SESSIONS),
      where('expiresAt', '<', Date.now()),
      limit(10)
    );
    const snap = await getDocs(expiredQuery);
    await Promise.all(
      snap.docs.map(async (d) => {
        await deleteDoc(d.ref);
        removed += 1;
      })
    );
  } catch (err) {
    console.warn('sweepExpiredSessions Hinweis:', err);
  }
  return removed;
}

function writeLocalSession(session: EphemeralLiveSession): void {
  try {
    localStorage.setItem(`${LS_SESSION_PREFIX}${session.code}`, JSON.stringify(session));
  } catch {
    // ignore
  }
}

function readLocalSession(code: string): EphemeralLiveSession | null {
  try {
    const raw = localStorage.getItem(`${LS_SESSION_PREFIX}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EphemeralLiveSession;
    if (isSessionExpired(parsed)) {
      localStorage.removeItem(`${LS_SESSION_PREFIX}${code}`);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface CreateSessionInput {
  user: HbsTeacherUser;
  classInfo?: SchoolClass | null;
  deck?: Deck | null;
  vocabItems?: VocabItem[];
  roster?: StudentRosterItem[];
  equipment?: EquipmentItem[];
  preferredCode?: string;
}

export async function createEphemeralSession(
  input: CreateSessionInput
): Promise<EphemeralLiveSession> {
  void sweepExpiredSessions();

  const code = (input.preferredCode || generateSessionCode(6)).toUpperCase();
  const meta = buildEphemeralSessionMeta(Date.now(), SESSION_TTL_MS);

  const session: EphemeralLiveSession = {
    code,
    status: input.deck ? 'active' : 'waiting',
    teacherId: input.user.id,
    teacherName: input.user.name,
    className: input.classInfo?.name || 'Demo Klasse',
    themePack: input.classInfo?.themePack || 'classroom-bold',
    languageMode: input.classInfo?.languageMode || 'en',
    deck: input.deck || null,
    vocabItems: input.vocabItems || [],
    roster: input.roster || input.classInfo?.roster || [],
    equipment: input.equipment || input.classInfo?.equipment || [],
    activeSlideIndex: 0,
    soundEnabled: true,
    scoreState: {
      visible: false,
      teamAName: 'Team A',
      teamBName: 'Team B',
      teamA: 0,
      teamB: 0,
    },
    command: null,
    remoteMeta: null,
    ...meta,
  };

  writeLocalSession(session);

  if (db) {
    try {
      await setDoc(doc(db, COL_SESSIONS, code), {
        ...session,
        expireAtTs: Timestamp.fromMillis(session.expiresAt),
      });
    } catch (err) {
      console.warn('createEphemeralSession Firestore Hinweis (Local fallback aktiv):', err);
    }
  }

  return session;
}

export async function getEphemeralSession(code: string): Promise<EphemeralLiveSession | null> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return null;

  if (db) {
    try {
      const snap = await getDoc(doc(db, COL_SESSIONS, cleanCode));
      if (snap.exists()) {
        const data = snap.data() as EphemeralLiveSession;
        if (isSessionExpired(data)) {
          await endAndDeleteSession(cleanCode);
          return null;
        }
        writeLocalSession(data);
        return data;
      }
    } catch {
      // fall through to local
    }
  }

  return readLocalSession(cleanCode);
}

export function subscribeEphemeralSession(
  code: string,
  onUpdate: (session: EphemeralLiveSession) => void,
  onEnded: () => void
): () => void {
  const cleanCode = code.trim().toUpperCase();
  let stopped = false;

  const handleStorage = (e: StorageEvent) => {
    if (stopped) return;
    if (e.key === `${LS_SESSION_PREFIX}${cleanCode}`) {
      if (!e.newValue) {
        onEnded();
      } else {
        try {
          const parsed = JSON.parse(e.newValue) as EphemeralLiveSession;
          if (isSessionExpired(parsed)) onEnded();
          else onUpdate(parsed);
        } catch {
          // ignore
        }
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }

  let unsubFirestore: (() => void) | null = null;
  if (db) {
    unsubFirestore = onSnapshot(
      doc(db, COL_SESSIONS, cleanCode),
      (snap) => {
        if (stopped) return;
        if (!snap.exists()) {
          const local = readLocalSession(cleanCode);
          if (local) {
            onUpdate(local);
            return;
          }
          onEnded();
          return;
        }
        const data = snap.data() as EphemeralLiveSession;
        if (isSessionExpired(data)) {
          void endAndDeleteSession(cleanCode);
          onEnded();
          return;
        }
        writeLocalSession(data);
        onUpdate(data);
      },
      () => {
        const local = readLocalSession(cleanCode);
        if (local) onUpdate(local);
      }
    );
  } else {
    const local = readLocalSession(cleanCode);
    if (local) onUpdate(local);
    else onEnded();
  }

  return () => {
    stopped = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
    if (unsubFirestore) unsubFirestore();
  };
}

export async function updateEphemeralSession(
  code: string,
  patch: Partial<
    Pick<
      EphemeralLiveSession,
      | 'status'
      | 'deck'
      | 'className'
      | 'themePack'
      | 'languageMode'
      | 'vocabItems'
      | 'roster'
      | 'equipment'
      | 'activeSlideIndex'
      | 'soundEnabled'
      | 'scoreState'
      | 'command'
      | 'remoteMeta'
    >
  >
): Promise<void> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return;

  const updatedAt = Date.now();
  const local = readLocalSession(cleanCode);
  if (local) {
    writeLocalSession({ ...local, ...patch, updatedAt });
  }

  if (!db) return;
  try {
    await updateDoc(doc(db, COL_SESSIONS, cleanCode), {
      ...patch,
      updatedAt,
    });
  } catch (err) {
    console.warn('updateEphemeralSession Hinweis:', err);
  }
}

export async function sendRemoteCommand(
  code: string,
  action: string,
  payload?: Record<string, unknown>
): Promise<void> {
  await updateEphemeralSession(code, {
    command: {
      id: Date.now() + Math.floor(Math.random() * 1000),
      action,
      ...(payload ? { payload } : {}),
    },
  });
}

export async function updateSessionRemoteMeta(
  code: string,
  remoteMeta: RemoteMeta
): Promise<void> {
  await updateEphemeralSession(code, { remoteMeta });
}

export async function updateSessionScore(
  code: string,
  scoreState: ScoreState
): Promise<void> {
  await updateEphemeralSession(code, { scoreState });
}

/**
 * Löscht die flüchtige Session beim Beenden sofort rückstandsfrei aus Firestore & LocalStorage.
 */
export async function endAndDeleteSession(code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return;

  try {
    localStorage.removeItem(`${LS_SESSION_PREFIX}${cleanCode}`);
  } catch {
    // ignore
  }

  if (!db) return;
  try {
    await deleteDoc(doc(db, COL_SESSIONS, cleanCode));
  } catch (err) {
    console.warn('endAndDeleteSession Hinweis:', err);
  }
}

export const DEFAULT_THEME_KEY: ThemePackKey = 'classroom-bold';
export const DEFAULT_LANGUAGE_MODE: LanguageMode = 'en';
