import React, { useState } from 'react';
import { Check, Plus, Trash2, Users, Volume2 } from 'lucide-react';
import {
  SpeechEngineMode,
  getSpeechEngineMode,
  setSpeechEngineMode,
  speakText,
} from '../../utils/speech';
import {
  EquipmentItem,
  LanguageMode,
  SchoolClass,
  ThemePackKey,
} from '../../types/firstfive';
import { THEME_PACK_LIST } from '../../data/themes';
import { ALL_EQUIPMENT_PRESETS } from '../../data/starterContent';

interface ClassSettingsViewProps {
  mode: 'roster' | 'settings';
  schoolClass: SchoolClass;
  onUpdateClass: (updated: SchoolClass) => void;
  onDeleteClass?: () => void;
  canDeleteClass?: boolean;
}

export const ClassSettingsView: React.FC<ClassSettingsViewProps> = ({
  mode,
  schoolClass,
  onUpdateClass,
  onDeleteClass,
  canDeleteClass = false,
}) => {
  const [studentName, setStudentName] = useState('');
  const [bdayDay, setBdayDay] = useState<string>('');
  const [bdayMonth, setBdayMonth] = useState<string>('');
  const [ttsMode, setTtsMode] = useState<SpeechEngineMode>(() => getSpeechEngineMode());

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) return;
    const d = Number(bdayDay);
    const m = Number(bdayMonth);
    onUpdateClass({
      ...schoolClass,
      roster: [
        ...schoolClass.roster,
        {
          id: `stu-${Date.now()}`,
          name: studentName.trim(),
          ...(d >= 1 && d <= 31 ? { day: d } : {}),
          ...(m >= 1 && m <= 12 ? { month: m } : {}),
        },
      ],
      updatedAt: Date.now(),
    });
    setStudentName('');
    setBdayDay('');
    setBdayMonth('');
  };

  const toggleEquipment = (preset: EquipmentItem) => {
    const exists = schoolClass.equipment.some((e) => e.id === preset.id);
    const next = exists
      ? schoolClass.equipment.filter((e) => e.id !== preset.id)
      : [...schoolClass.equipment, preset];
    onUpdateClass({ ...schoolClass, equipment: next, updatedAt: Date.now() });
  };

  if (mode === 'roster') {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E8E2] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1C6E75] text-white">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#1A1A18]">
                Klassenliste · {schoolClass.name}
              </h2>
              <p className="text-xs text-[#6B6B65]">
                Namen werden automatisch für „Spin the wheel“ (Balloon Twister) und
                „Happy birthday!“ genutzt.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#F5F5F0] px-3 py-1 text-xs font-bold text-[#1A1A18]">
            {schoolClass.roster.length} Schüler:innen
          </span>
        </div>

        <form
          onSubmit={handleAddStudent}
          className="grid gap-2 rounded-2xl border border-[#E8E8E2] bg-white p-3.5 shadow-sm sm:grid-cols-12"
        >
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Vorname (z. B. Leonie)"
            className="rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75] sm:col-span-6"
          />
          <input
            type="number"
            min={1}
            max={31}
            value={bdayDay}
            onChange={(e) => setBdayDay(e.target.value)}
            placeholder="Tag (1–31)"
            className="rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75] sm:col-span-2"
          />
          <input
            type="number"
            min={1}
            max={12}
            value={bdayMonth}
            onChange={(e) => setBdayMonth(e.target.value)}
            placeholder="Monat (1–12)"
            className="rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm outline-none focus:border-[#1C6E75] sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#1C6E75] px-3 py-2 text-xs font-bold text-white hover:bg-[#15575D] sm:col-span-2"
          >
            <Plus className="h-4 w-4" /> Ergänzen
          </button>
        </form>

        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
          {schoolClass.roster.map((student) => (
            <div
              key={student.id}
              className="flex items-center justify-between rounded-2xl border border-[#E8E8E2] bg-white px-4 py-3 shadow-sm"
            >
              <div>
                <div className="font-bold text-[#1A1A18]">{student.name}</div>
                {student.day && student.month ? (
                  <div className="text-xs text-[#6B6B65]">
                    🎂 {String(student.day).padStart(2, '0')}.
                    {String(student.month).padStart(2, '0')}.
                  </div>
                ) : (
                  <div className="text-xs text-[#A0A098]">Kein Geburtstag eingetragen</div>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateClass({
                    ...schoolClass,
                    roster: schoolClass.roster.filter((s) => s.id !== student.id),
                    updatedAt: Date.now(),
                  })
                }
                className="rounded-lg p-1.5 text-[#999] hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      {/* Basics + Language Toggle */}
      <div className="grid gap-4 rounded-2xl border border-[#E8E8E2] bg-white p-5 shadow-sm sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-[#6B6B65]">
            Klassenname
          </label>
          <input
            type="text"
            value={schoolClass.name}
            onChange={(e) =>
              onUpdateClass({ ...schoolClass, name: e.target.value, updatedAt: Date.now() })
            }
            className="w-full rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1C6E75]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-[#6B6B65]">
            Fach
          </label>
          <input
            type="text"
            value={schoolClass.subject}
            onChange={(e) =>
              onUpdateClass({ ...schoolClass, subject: e.target.value, updatedAt: Date.now() })
            }
            className="w-full rounded-xl border border-[#D8D8D0] px-3 py-2 text-sm font-semibold outline-none focus:border-[#1C6E75]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase text-[#6B6B65]">
            Unterrichtssprache
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: 'en', label: '🇬🇧 English (1:1)' },
                { key: 'de', label: '🇩🇪 Deutsch / Alle' },
              ] as { key: LanguageMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  onUpdateClass({
                    ...schoolClass,
                    languageMode: opt.key,
                    updatedAt: Date.now(),
                  })
                }
                className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                  schoolClass.languageMode === opt.key
                    ? 'border-[#1C6E75] bg-[#1C6E75] text-white'
                    : 'border-[#E2E2DA] bg-[#FAFAF8] text-[#1A1A18]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Voice / Edge TTS Setting */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8E8E2] bg-white p-5 shadow-sm">
        <div>
          <h3 className="text-base font-extrabold text-[#1A1A18]">
            Sprachausgabe &amp; Vorlesestimme
          </h3>
          <p className="mt-0.5 text-xs text-[#6B6B65]">
            Edge Neural-Stimmen (en-GB Sonia / de-DE Katja) mit Zwischenspeicher und
            sofortigem System-Fallback bei langsamer Verbindung.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSpeechEngineMode('edge');
              setTtsMode('edge');
            }}
            className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
              ttsMode === 'edge'
                ? 'border-[#1C6E75] bg-[#1C6E75] text-white'
                : 'border-[#E2E2DA] bg-[#FAFAF8] text-[#1A1A18]'
            }`}
          >
            Edge Neural (Standard)
          </button>
          <button
            type="button"
            onClick={() => {
              setSpeechEngineMode('browser');
              setTtsMode('browser');
            }}
            className={`rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
              ttsMode === 'browser'
                ? 'border-[#1C6E75] bg-[#1C6E75] text-white'
                : 'border-[#E2E2DA] bg-[#FAFAF8] text-[#1A1A18]'
            }`}
          >
            Geräte-Stimme
          </button>
          <button
            type="button"
            onClick={() =>
              speakText(
                schoolClass.languageMode === 'de'
                  ? 'Guten Morgen, wir starten mit den ersten fünf Minuten!'
                  : 'Good morning everyone, let us start our first five minutes!',
                schoolClass.languageMode,
                true
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D8D0] bg-[#FAFAF8] px-3 py-2 text-xs font-bold text-[#1C6E75] hover:bg-[#F0F0EA]"
          >
            <Volume2 className="h-4 w-4" /> Testen
          </button>
        </div>
      </div>

      {/* 6 Theme Packs */}
      <div className="rounded-2xl border border-[#E8E8E2] bg-white p-5 shadow-sm">
        <h3 className="text-base font-extrabold text-[#1A1A18]">
          Design-Paket (Theme Pack)
        </h3>
        <p className="mt-0.5 text-xs text-[#6B6B65]">
          6 abgestimmte Tafel-Designs mit Notizblock-, Comic- oder Story-Rahmen und
          rollenabhängiger Farbcodierung.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_PACK_LIST.map((pack) => {
            const active = schoolClass.themePack === pack.key;
            return (
              <button
                key={pack.key}
                type="button"
                onClick={() =>
                  onUpdateClass({
                    ...schoolClass,
                    themePack: pack.key as ThemePackKey,
                    updatedAt: Date.now(),
                  })
                }
                className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition ${
                  active
                    ? 'border-[#1C6E75] bg-[#1C6E75]/5 shadow-sm'
                    : 'border-[#E8E8E2] bg-[#FAFAF8] hover:border-[#C8C8BE]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#1A1A18]">
                      {pack.name}
                    </span>
                    {active && <Check className="h-4 w-4 text-[#1C6E75]" />}
                  </div>
                  <p className="mt-1 text-xs text-[#6B6B65]">{pack.description}</p>
                </div>
                <div className="mt-3 flex items-center gap-1.5">
                  {(
                    ['vocab', 'game', 'quiz', 'speaking', 'celebration'] as const
                  ).map((role) => (
                    <span
                      key={role}
                      style={{ backgroundColor: pack.roles[role].accentColor }}
                      className="h-4 w-6 rounded-md border border-black/15"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Standard Equipment */}
      <div className="rounded-2xl border border-[#E8E8E2] bg-white p-5 shadow-sm">
        <h3 className="text-base font-extrabold text-[#1A1A18]">
          Standard-Arbeitsmaterial (für „What do you need today?“)
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {ALL_EQUIPMENT_PRESETS.map((preset) => {
            const selected = schoolClass.equipment.some((e) => e.id === preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => toggleEquipment(preset)}
                className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                  selected
                    ? 'border-[#1C6E75] bg-[#1C6E75] text-white'
                    : 'border-[#E2E2DA] bg-[#FAFAF8] text-[#1A1A18]'
                }`}
              >
                {schoolClass.languageMode === 'de' ? preset.labelDe : preset.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {canDeleteClass && onDeleteClass && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDeleteClass}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" /> Klasse löschen
          </button>
        </div>
      )}
    </div>
  );
};
