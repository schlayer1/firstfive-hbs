import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  HelpCircle,
  KeyRound,
  LayoutGrid,
  LogOut,
  MonitorPlay,
  Plus,
  QrCode,
  Settings,
  Sliders,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { SchoolClass } from '../../types/firstfive';
import { HbsTeacherUser } from '../../services/firebaseService';
import { WelcomeModal, hasSeenWelcome } from './WelcomeModal';

export type StudioTab = 'vocab' | 'interactives' | 'roster' | 'settings';

interface StudioLayoutProps {
  user: HbsTeacherUser;
  classes: SchoolClass[];
  activeClass: SchoolClass;
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  onSelectClass: (id: string) => void;
  onCreateClass: (name: string, grade: number, subject: string) => void;
  onLoginPin: (pin: string) => Promise<boolean>;
  onLogoutToGuest: () => void;
  onOpenPublicGallery: () => void;
  onOpenBoardPairing: () => void;
  onQuickStartSolo: () => void;
  children: React.ReactNode;
}

export const StudioLayout: React.FC<StudioLayoutProps> = ({
  user,
  classes,
  activeClass,
  activeTab,
  onSelectTab,
  onSelectClass,
  onCreateClass,
  onLoginPin,
  onLogoutToGuest,
  onOpenPublicGallery,
  onOpenBoardPairing,
  onQuickStartSolo,
  children,
}) => {
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const [newClassModalOpen, setNewClassModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState(6);
  const [newClassSubject, setNewClassSubject] = useState('Englisch');
  const [guestNoticeDismissed, setGuestNoticeDismissed] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => !hasSeenWelcome());

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinBusy(true);
    try {
      const ok = await onLoginPin(pinInput);
      if (ok) {
        setPinInput('');
        setPinModalOpen(false);
      } else {
        setPinError('PIN nicht erkannt. Bitte 4-stellige HBS-Kollegiums-PIN eingeben.');
      }
    } finally {
      setPinBusy(false);
    }
  };

  const handleNewClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    onCreateClass(newClassName.trim(), newClassGrade, newClassSubject.trim() || 'Allgemein');
    setNewClassName('');
    setNewClassModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1A1A18]">
      {/* FirstFive Petrol-Teal Top Header */}
      <header className="sticky top-0 z-30 border-b border-black/15 bg-[#1C6E75] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand + Back to Portal */}
          <div className="flex items-center gap-3">
            <a
              href="https://appportalhbs.vercel.app/"
              title="Zurück zum HBS App-Portal"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">App-Portal</span>
            </a>
            <img
              src="/Siegel_bunt.png"
              alt="HBS Siegel"
              className="h-9 w-9 rounded-full bg-white p-0.5 shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight">HBS FirstFive</span>
                <span className="hidden rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider sm:inline-block">
                  Warm-ups &amp; Interactives
                </span>
              </div>
              <p className="hidden text-[11px] text-white/80 md:block">
                Die ersten 5 Minuten deiner Stunde – sofort fürs Smartboard
              </p>
            </div>
          </div>

          {/* Class switcher + Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Class selector */}
            <div className="relative flex items-center rounded-xl bg-white/15 pr-1">
              <select
                value={activeClass.id}
                onChange={(e) => onSelectClass(e.target.value)}
                aria-label="Aktive Klasse wählen"
                className="appearance-none bg-transparent py-1.5 pl-3 pr-7 text-xs font-bold text-white outline-none cursor-pointer"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id} className="text-[#1A1A18]">
                    {c.name} · {c.subject}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-7 h-3.5 w-3.5 text-white/80" />
              <button
                type="button"
                onClick={() => setNewClassModalOpen(true)}
                aria-label="Neue Klasse anlegen"
                title="Neue Klasse anlegen"
                className="ml-1 rounded-lg bg-white/20 p-1 hover:bg-white/30"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenPublicGallery}
              className="hidden items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" /> 33 Vorlagen
            </button>

            <button
              type="button"
              onClick={() => setWelcomeOpen(true)}
              aria-label="Kurzanleitung öffnen"
              title="So funktioniert HBS FirstFive"
              className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Anleitung</span>
            </button>

            {/* Auth pill */}
            {user.isGuest ? (
              <button
                type="button"
                onClick={() => setPinModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25"
              >
                <KeyRound className="h-3.5 w-3.5" /> Demo (HBS-PIN)
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400/20 px-3 py-1.5 text-xs font-bold text-white">
                <span>👤 {user.name}</span>
                <button
                  type="button"
                  onClick={onLogoutToGuest}
                  aria-label="Abmelden"
                  title="Zurück zum Demo-Modus"
                  className="rounded p-0.5 hover:bg-white/20"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenBoardPairing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-black/25 px-3 py-1.5 text-xs font-bold text-white hover:bg-black/35"
            >
              <QrCode className="h-3.5 w-3.5" /> Board koppeln
            </button>

            <button
              type="button"
              onClick={onQuickStartSolo}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1A1A18] bg-[#FFE500] px-3.5 py-1.5 text-xs font-black text-[#1A1A18] shadow-sm transition hover:brightness-95"
            >
              <MonitorPlay className="h-4 w-4" /> Stunde starten
            </button>
          </div>
        </div>

        {/* Sub-nav bar */}
        <div className="border-t border-white/10 bg-white text-[#1A1A18]">
          <nav className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6">
            {(
              [
                { key: 'interactives', label: 'Interactives & Decks', icon: LayoutGrid },
                { key: 'vocab', label: 'Vokabular & Begriffe', icon: BookOpen },
                { key: 'roster', label: 'Klassenliste', icon: Users },
                { key: 'settings', label: 'Theme & Sprache', icon: Sliders },
              ] as { key: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectTab(item.key)}
                  className={`relative inline-flex shrink-0 items-center gap-2 px-3.5 py-3 text-xs font-extrabold transition sm:text-sm ${
                    active ? 'text-[#1C6E75]' : 'text-[#6B6B65] hover:text-[#1A1A18]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                  {active && (
                    <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[#1C6E75]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {user.isGuest && !guestNoticeDismissed && (
        <div className="border-b border-amber-200 bg-amber-50/95 px-4 py-2.5 text-xs text-amber-950 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>Hinweis fürs Kollegium:</strong> Im Demo-Modus werden Änderungen nur
                lokal im Browser gespeichert. Melde dich mit deiner 4-stelligen{' '}
                <strong>HBS-PIN</strong> an, damit deine Klassen, Vokabeln und Decks dauerhaft
                gesichert bleiben.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPinModalOpen(true)}
                className="rounded-lg bg-[#1C6E75] px-3 py-1 text-xs font-bold text-white hover:bg-[#15575D]"
              >
                Jetzt einloggen
              </button>
              <button
                type="button"
                onClick={() => setGuestNoticeDismissed(true)}
                aria-label="Hinweis ausblenden"
                className="rounded-lg p-1 text-amber-800 hover:bg-amber-200/60"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main>{children}</main>

      {/* PIN Login Modal */}
      {pinModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setPinModalOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#1A1A18] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#1C6E75] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5" />
                <h3 className="text-base font-extrabold">HBS Lehrkraft-Anmeldung</h3>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="rounded-lg p-1 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handlePinSubmit} className="space-y-4 p-5">
              <p className="text-xs leading-relaxed text-[#555550]">
                Mit deiner 4-stelligen HBS-Kollegiums-PIN werden deine Klassen, Vokabeln und
                Decks dauerhaft gespeichert. Live-Spielrunden am Board bleiben flüchtig (max.
                6 Std.).
              </p>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
                  HBS-PIN eingeben
                </label>
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="••••"
                  autoFocus
                  className="w-full rounded-xl border-2 border-[#D8D8D0] px-4 py-2.5 text-center text-lg font-bold tracking-widest outline-none focus:border-[#1C6E75]"
                />
              </div>
              {pinError && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {pinError}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="rounded-xl border border-[#D8D8D0] px-3.5 py-2 text-xs font-bold text-[#4A4A45]"
                >
                  Als Gast fortfahren
                </button>
                <button
                  type="submit"
                  disabled={pinBusy || !pinInput.trim()}
                  className="rounded-xl bg-[#1C6E75] px-5 py-2 text-xs font-extrabold text-white shadow disabled:opacity-50"
                >
                  {pinBusy ? 'Prüfe…' : 'Anmelden'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Class Modal */}
      {newClassModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setNewClassModalOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#1A1A18] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#1C6E75] px-5 py-4 text-white">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                <h3 className="text-base font-extrabold">Neue Klasse anlegen</h3>
              </div>
              <button
                type="button"
                onClick={() => setNewClassModalOpen(false)}
                className="rounded-lg p-1 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleNewClassSubmit} className="space-y-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
                  Klassenname
                </label>
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="z. B. Klasse 7b"
                  autoFocus
                  className="w-full rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
                    Klassenstufe
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={10}
                    value={newClassGrade}
                    onChange={(e) => setNewClassGrade(Number(e.target.value) || 6)}
                    className="w-full rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-[#5B5B55]">
                    Fach
                  </label>
                  <input
                    type="text"
                    value={newClassSubject}
                    onChange={(e) => setNewClassSubject(e.target.value)}
                    placeholder="Englisch / Deutsch / Nawi"
                    className="w-full rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewClassModalOpen(false)}
                  className="rounded-xl border border-[#D8D8D0] px-3.5 py-2 text-xs font-bold text-[#4A4A45]"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1C6E75] px-4 py-2 text-xs font-extrabold text-white"
                >
                  Klasse erstellen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {welcomeOpen && (
        <WelcomeModal
          isGuest={user.isGuest}
          onClose={() => setWelcomeOpen(false)}
          onOpenPinLogin={() => setPinModalOpen(true)}
          onOpenGallery={onOpenPublicGallery}
        />
      )}
    </div>
  );
};
