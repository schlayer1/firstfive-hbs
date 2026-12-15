import React from 'react';
import {
  ArrowRight,
  BookOpen,
  KeyRound,
  LayoutGrid,
  MonitorPlay,
  QrCode,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';

interface WelcomeModalProps {
  isGuest: boolean;
  onClose: () => void;
  onOpenPinLogin: () => void;
  onOpenGallery: () => void;
}

export const WELCOME_STORAGE_KEY = 'hbs_firstfive_welcome_seen_v1';

export function hasSeenWelcome(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(WELCOME_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WELCOME_STORAGE_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isGuest,
  onClose,
  onOpenPinLogin,
  onOpenGallery,
}) => {
  const finishAndClose = () => {
    markWelcomeSeen();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6 backdrop-blur-sm"
      onClick={finishAndClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hbs-firstfive-welcome-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#1A1A18] bg-[#FAFAF8] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Banner */}
        <div className="relative bg-[#1C6E75] px-6 py-5 text-white">
          <button
            type="button"
            onClick={finishAndClose}
            aria-label="Willkommensfenster schließen"
            className="absolute right-4 top-4 rounded-xl p-1.5 text-white/85 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-4 pr-8">
            <img
              src="/Siegel_bunt.png"
              alt="HBS Siegel"
              className="h-12 w-12 shrink-0 rounded-full bg-white p-0.5 shadow-md"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE500] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide text-[#1A1A18]">
                <Sparkles className="h-3 w-3" /> So funktioniert&apos;s
              </span>
              <h2
                id="hbs-firstfive-welcome-title"
                className="mt-1 text-xl font-black tracking-tight sm:text-2xl"
              >
                Willkommen bei HBS FirstFive
              </h2>
              <p className="mt-0.5 text-xs text-white/85 sm:text-sm">
                Die ersten 5 Minuten deiner Stunde: Warm-ups, Rituale &amp; Wortspiele –
                sofort bereit fürs Smartboard.
              </p>
            </div>
          </div>
        </div>

        {/* Body: 4 Feature Cards */}
        <div className="grid flex-1 gap-3.5 overflow-y-auto p-5 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-[#E2E2DA] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <KeyRound className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-extrabold text-[#1A1A18]">
                1. HBS-PIN Login oder Demo testen
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#555550]">
              Im Demo-Modus (<strong>7 Demo</strong> / <strong>5 Demo</strong>) kannst du
              alles sofort lokal testen. Melde dich oben mit deiner 4-stelligen{' '}
              <strong>HBS-PIN</strong> an, um eigene Klassen, Vokabeln und Decks dauerhaft
              zu speichern.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#E2E2DA] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C6E75]/15 text-[#1C6E75]">
                <BookOpen className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-extrabold text-[#1A1A18]">
                2. Eigene Wörter &amp; Foto-Scanner
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#555550]">
              Pflege Listen unter <strong>„Vokabular &amp; Begriffe“</strong> (per
              Eingabe, Textliste oder <strong>Foto/PDF-Scanner</strong>) – oder trage in{' '}
              <em>„Folie bearbeiten“</em> gezielt eigene Wörter nur für ein einzelnes Spiel
              ein.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#E2E2DA] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                <LayoutGrid className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-extrabold text-[#1A1A18]">
                3. 33 Interactives &amp; Edge-Vorlesestimme
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#555550]">
              Kombiniere Datum, Wetter, Phasen-Timer &amp; Geburtstage mit{' '}
              <em>Fly swatter</em>, <em>Hangman</em>, <em>Word hunt</em> oder{' '}
              <em>Factory sorter</em> – in <strong>Englisch oder Deutsch</strong> inkl.
              natürlicher <Volume2 className="inline h-3.5 w-3.5 text-[#1C6E75]" />{' '}
              Vorlesestimme.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#E2E2DA] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <QrCode className="h-5 w-5" />
              </span>
              <h3 className="text-sm font-extrabold text-[#1A1A18]">
                4. Solo am Board oder Handy-QR
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#555550]">
              <MonitorPlay className="inline h-3.5 w-3.5 text-[#1A1A18]" />{' '}
              <strong>Solo am Board</strong> läuft komplett lokal.{' '}
              <strong>Board + Handy-QR</strong> macht dein Smartphone zur Fernbedienung
              inkl. geheimer Lösungskarte – Runden werden beim Beenden rückstandsfrei
              gelöscht.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E8E8E2] bg-white px-5 py-4">
          <button
            type="button"
            onClick={() => {
              markWelcomeSeen();
              onClose();
              onOpenGallery();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3.5 py-2 text-xs font-bold text-[#1A1A18] hover:bg-[#F0F0EA]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#1C6E75]" /> 33 Vorlagen ansehen
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isGuest && (
              <button
                type="button"
                onClick={() => {
                  markWelcomeSeen();
                  onClose();
                  onOpenPinLogin();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C6E75] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#15575D]"
              >
                <KeyRound className="h-3.5 w-3.5" /> Mit HBS-PIN einloggen
              </button>
            )}
            <button
              type="button"
              onClick={finishAndClose}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1A1A18] bg-[#FFE500] px-4 py-2 text-xs font-black text-[#1A1A18] shadow-sm hover:brightness-95"
            >
              <span>Los geht&apos;s ins Studio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
