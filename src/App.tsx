import React, { useEffect, useState } from 'react';
import {
  Deck,
  InteractiveTemplate,
  SchoolClass,
  SlideInstance,
  VocabUnit,
} from './types/firstfive';
import {
  DEFAULT_EQUIPMENT,
  STARTER_DECKS,
  STARTER_ROSTER,
} from './data/starterContent';
import {
  HbsTeacherUser,
  GUEST_TEACHER,
  deleteClassRemote,
  deleteDeckRemote,
  getSavedUser,
  loadTeacherWorkspace,
  saveClass,
  saveDeck,
  saveUser,
  saveVocabUnit,
  verifyTeacherPin,
} from './services/firebaseService';
import { StudioLayout, StudioTab } from './components/studio/StudioLayout';
import { DeckEditorView } from './components/studio/DeckEditorView';
import { VocabView } from './components/studio/VocabView';
import { ClassSettingsView } from './components/studio/ClassSettingsView';
import { InteractivesGallery } from './components/studio/InteractivesGallery';
import { BoardView } from './components/board/BoardView';
import { ConnectView } from './components/remote/ConnectView';
import { RemoteView } from './components/remote/RemoteView';

type AppRoute =
  | { view: 'studio' }
  | { view: 'interactives' }
  | { view: 'board'; solo?: boolean; deckId?: string }
  | { view: 'connect'; code?: string }
  | { view: 'present'; code: string };

function parseLocation(): AppRoute {
  const path = window.location.pathname || '/';
  if (path.startsWith('/interactives')) return { view: 'interactives' };
  if (path.startsWith('/board')) return { view: 'board', solo: false };
  if (path.startsWith('/connect/')) {
    return { view: 'connect', code: path.slice('/connect/'.length).split('/')[0] };
  }
  if (path === '/connect') return { view: 'connect' };
  if (path.startsWith('/present/')) {
    return { view: 'present', code: path.slice('/present/'.length).split('/')[0] };
  }
  return { view: 'studio' };
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>(() => parseLocation());
  const [user, setUser] = useState<HbsTeacherUser>(() => getSavedUser());
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [units, setUnits] = useState<VocabUnit[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeClassId, setActiveClassId] = useState<string>('');
  const [activeDeckId, setActiveDeckId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<StudioTab>('interactives');
  const [boardInitialDeck, setBoardInitialDeck] = useState<Deck | null>(null);
  const [publicGalleryOpen, setPublicGalleryOpen] = useState(false);

  const navigate = (path: string, nextRoute?: AppRoute) => {
    window.history.pushState({}, '', path);
    setRoute(nextRoute || parseLocation());
  };

  useEffect(() => {
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void loadTeacherWorkspace(user).then((ws) => {
      if (cancelled) return;
      setClasses(ws.classes);
      setUnits(ws.units);
      setDecks(ws.decks);
      setActiveClassId((prev) =>
        ws.classes.some((c) => c.id === prev) ? prev : ws.classes[0]?.id || ''
      );
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const activeClass =
    classes.find((c) => c.id === activeClassId) || classes[0] || null;
  const classUnits = units.filter(
    (u) => !activeClass || u.classId === activeClass.id
  );
  const activeUnit =
    units.find((u) => u.id === activeClass?.activeUnitId) ||
    classUnits[0] ||
    units[0];
  const classDecks = decks.filter(
    (d) => !activeClass || d.classId === activeClass.id
  );
  const visibleDecks = classDecks.length > 0 ? classDecks : decks;
  const activeDeck =
    visibleDecks.find((d) => d.id === activeDeckId) || visibleDecks[0] || null;

  const handleLoginPin = async (pin: string): Promise<boolean> => {
    const verified = await verifyTeacherPin(pin);
    if (!verified) return false;
    setUser(verified);
    return true;
  };

  const handleLogoutToGuest = () => {
    saveUser(GUEST_TEACHER);
    setUser(GUEST_TEACHER);
  };

  const handleUpdateClass = (updated: SchoolClass) => {
    setClasses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    void saveClass(user, updated);
  };

  const handleCreateClass = (name: string, grade: number, subject: string) => {
    const now = Date.now();
    const classId = `cls-${now}`;
    const unitId = `unit-${now}`;
    const deckId = `deck-${now}`;
    const newClass: SchoolClass = {
      id: classId,
      name,
      grade,
      subject,
      languageMode: subject.toLowerCase().includes('engl') ? 'en' : 'de',
      themePack: 'classroom-bold',
      activeUnitId: unitId,
      equipment: DEFAULT_EQUIPMENT,
      roster: STARTER_ROSTER.slice(0, 8),
      teacherId: user.id,
      updatedAt: now,
    };
    const newUnit: VocabUnit = {
      id: unitId,
      classId,
      title: 'Unit 1 · Starter',
      subject,
      language: newClass.languageMode,
      items: units[0]?.items.slice(0, 8) || [],
      updatedAt: now,
    };
    const seedSlides = (STARTER_DECKS[newClass.languageMode === 'de' ? 1 : 0]?.slides || STARTER_DECKS[0]?.slides || []).map((s, idx) => ({
      ...s,
      id: `s-${now}-${idx}`,
      slotValues: { ...s.slotValues },
    }));
    const newDeck: Deck = {
      id: deckId,
      classId,
      title: `${name} · Warm-up`,
      slides: seedSlides,
      updatedAt: now,
    };

    setClasses((prev) => [...prev, newClass]);
    setUnits((prev) => [...prev, newUnit]);
    setDecks((prev) => [...prev, newDeck]);
    setActiveClassId(classId);
    setActiveDeckId(deckId);
    void Promise.all([
      saveClass(user, newClass),
      saveVocabUnit(user, newUnit),
      saveDeck(user, newDeck),
    ]);
  };

  const handleDeleteActiveClass = () => {
    if (!activeClass || classes.length <= 1) return;
    const removedId = activeClass.id;
    const remaining = classes.filter((c) => c.id !== removedId);
    setClasses(remaining);
    setUnits((prev) => prev.filter((u) => u.classId !== removedId));
    setDecks((prev) => prev.filter((d) => d.classId !== removedId));
    setActiveClassId(remaining[0]?.id || '');
    void deleteClassRemote(user, removedId);
  };

  const handleUpdateUnit = (updated: VocabUnit) => {
    setUnits((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    void saveVocabUnit(user, updated);
  };

  const handleCreateUnit = (title: string) => {
    if (!activeClass) return;
    const unit: VocabUnit = {
      id: `unit-${Date.now()}`,
      classId: activeClass.id,
      title,
      subject: activeClass.subject,
      language: activeClass.languageMode,
      items: [],
      updatedAt: Date.now(),
    };
    setUnits((prev) => [...prev, unit]);
    handleUpdateClass({ ...activeClass, activeUnitId: unit.id });
    void saveVocabUnit(user, unit);
  };

  const handleUpdateDeck = (updated: Deck) => {
    setDecks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    void saveDeck(user, updated);
  };

  const handleCreateDeck = (title: string) => {
    if (!activeClass) return;
    const seedSlides = (STARTER_DECKS[activeClass.languageMode === 'de' ? 1 : 0]?.slides || STARTER_DECKS[0]?.slides || [])
      .slice(0, 4)
      .map((s, idx) => ({
        ...s,
        id: `s-${Date.now()}-${idx}`,
        slotValues: { ...s.slotValues },
      }));
    const nextDeck: Deck = {
      id: `deck-${Date.now()}`,
      classId: activeClass.id,
      title,
      slides: seedSlides,
      updatedAt: Date.now(),
    };
    setDecks((prev) => [...prev, nextDeck]);
    setActiveDeckId(nextDeck.id);
    void saveDeck(user, nextDeck);
  };

  const handleDeleteDeck = (deckId: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
    void deleteDeckRemote(user, deckId);
  };

  const handleStartSolo = (deck: Deck) => {
    setBoardInitialDeck(deck);
    navigate('/board', { view: 'board', solo: true, deckId: deck.id });
  };

  const handleStartQrBoard = (deck?: Deck | null) => {
    setBoardInitialDeck(deck || null);
    navigate('/board', { view: 'board', solo: false, deckId: deck?.id });
  };

  const handlePreviewTemplate = (tpl: InteractiveTemplate) => {
    const tempSlide: SlideInstance = {
      id: `solo-tpl-${tpl.id}`,
      templateId: tpl.id,
      slotValues: { ...tpl.defaultSlotValues },
    };
    const tempDeck: Deck = {
      id: `solo-preview-${tpl.id}`,
      classId: activeClass?.id || 'demo',
      title: tpl.titleEn,
      slides: [tempSlide],
      updatedAt: Date.now(),
    };
    setPublicGalleryOpen(false);
    handleStartSolo(tempDeck);
  };

  if (loading || !activeClass) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF8] text-[#1A1A18]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#1C6E75] border-t-transparent" />
        <p className="mt-3 text-sm font-bold text-[#5B5B55]">
          Lade HBS FirstFive Studio…
        </p>
      </div>
    );
  }

  if (route.view === 'board') {
    return (
      <BoardView
        user={user}
        activeClass={activeClass}
        decks={visibleDecks}
        vocabItems={activeUnit?.items || []}
        initialDeck={boardInitialDeck}
        soloMode={Boolean(route.solo)}
        onExit={() => navigate('/', { view: 'studio' })}
      />
    );
  }

  if (route.view === 'connect') {
    return (
      <ConnectView
        initialCode={route.code}
        user={user}
        classes={classes}
        units={units}
        decks={decks}
        onLoginPin={handleLoginPin}
        onConnected={(code) => navigate(`/present/${code}`, { view: 'present', code })}
        onCancel={() => navigate('/', { view: 'studio' })}
      />
    );
  }

  if (route.view === 'present') {
    return (
      <RemoteView
        code={route.code}
        onExit={() => navigate('/', { view: 'studio' })}
      />
    );
  }

  if (route.view === 'interactives') {
    return (
      <div className="min-h-screen bg-[#FAFAF8]">
        <div className="flex items-center justify-between bg-[#1C6E75] px-5 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <a
              href="https://appportalhbs.vercel.app/"
              className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-white/25"
            >
              ← App-Portal
            </a>
            <img src="/Siegel_bunt.png" alt="HBS" className="h-8 w-8 rounded-full bg-white p-0.5" />
            <span className="font-black">HBS FirstFive · 33 Interactives</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/', { view: 'studio' })}
            className="rounded-xl bg-[#FFE500] px-4 py-1.5 text-xs font-black text-[#1A1A18]"
          >
            Studio öffnen →
          </button>
        </div>
        <InteractivesGallery
          standalone
          themePackKey={activeClass.themePack}
          langMode={activeClass.languageMode}
          vocabItems={activeUnit?.items || []}
          roster={activeClass.roster}
          equipment={activeClass.equipment}
          onPreviewTemplate={handlePreviewTemplate}
          onAddTemplate={(tpl) => {
            if (!activeDeck) return;
            handleUpdateDeck({
              ...activeDeck,
              slides: [
                ...activeDeck.slides,
                {
                  id: `s-${Date.now()}`,
                  templateId: tpl.id,
                  slotValues: { ...tpl.defaultSlotValues },
                },
              ],
              updatedAt: Date.now(),
            });
            navigate('/', { view: 'studio' });
          }}
        />
      </div>
    );
  }

  return (
    <StudioLayout
      user={user}
      classes={classes}
      activeClass={activeClass}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSelectClass={setActiveClassId}
      onCreateClass={handleCreateClass}
      onLoginPin={handleLoginPin}
      onLogoutToGuest={handleLogoutToGuest}
      onOpenPublicGallery={() => setPublicGalleryOpen(true)}
      onOpenBoardPairing={() => handleStartQrBoard(null)}
      onQuickStartSolo={() => activeDeck && handleStartSolo(activeDeck)}
    >
      {activeTab === 'interactives' && (
        <DeckEditorView
          decks={visibleDecks}
          activeDeckId={activeDeck?.id || ''}
          onSelectDeck={setActiveDeckId}
          onCreateDeck={handleCreateDeck}
          onUpdateDeck={handleUpdateDeck}
          onDeleteDeck={handleDeleteDeck}
          themePackKey={activeClass.themePack}
          langMode={activeClass.languageMode}
          vocabItems={activeUnit?.items || []}
          roster={activeClass.roster}
          equipment={activeClass.equipment}
          onStartSolo={handleStartSolo}
          onStartQrBoard={handleStartQrBoard}
        />
      )}

      {activeTab === 'vocab' && (
        <VocabView
          units={units}
          activeUnitId={activeUnit?.id || ''}
          onSelectUnit={(unitId) =>
            handleUpdateClass({ ...activeClass, activeUnitId: unitId })
          }
          onCreateUnit={handleCreateUnit}
          onUpdateUnit={handleUpdateUnit}
          langMode={activeClass.languageMode}
          subjectHint={activeClass.subject}
        />
      )}

      {(activeTab === 'roster' || activeTab === 'settings') && (
        <ClassSettingsView
          mode={activeTab}
          schoolClass={activeClass}
          onUpdateClass={handleUpdateClass}
          onDeleteClass={handleDeleteActiveClass}
          canDeleteClass={classes.length > 1}
        />
      )}

      {publicGalleryOpen && (
        <InteractivesGallery
          themePackKey={activeClass.themePack}
          langMode={activeClass.languageMode}
          vocabItems={activeUnit?.items || []}
          roster={activeClass.roster}
          equipment={activeClass.equipment}
          onPreviewTemplate={handlePreviewTemplate}
          onAddTemplate={(tpl) => {
            if (!activeDeck) return;
            handleUpdateDeck({
              ...activeDeck,
              slides: [
                ...activeDeck.slides,
                {
                  id: `s-${Date.now()}`,
                  templateId: tpl.id,
                  slotValues: { ...tpl.defaultSlotValues },
                },
              ],
              updatedAt: Date.now(),
            });
            setPublicGalleryOpen(false);
          }}
          onClose={() => setPublicGalleryOpen(false)}
        />
      )}
    </StudioLayout>
  );
};

export default App;
