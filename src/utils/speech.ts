import type { LanguageMode } from '../types/firstfive';

let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSfx(
  kind: 'hit' | 'miss' | 'tick' | 'gong' | 'pop' | 'win',
  enabled = true
): void {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (kind === 'hit') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.17);
  } else if (kind === 'miss') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.start(now);
    osc.stop(now + 0.21);
  } else if (kind === 'pop') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.start(now);
    osc.stop(now + 0.11);
  } else if (kind === 'tick') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.06);
  } else if (kind === 'gong') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(432, now + 0.9);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.start(now);
    osc.stop(now + 1.0);
  } else if (kind === 'win') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.09);
    osc.frequency.setValueAtTime(783.99, now + 0.18);
    osc.frequency.setValueAtTime(1046.5, now + 0.27);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.start(now);
    osc.stop(now + 0.56);
  }
}

export type SpeechEngineMode = 'edge' | 'browser';

const LS_TTS_MODE_KEY = 'hbs_firstfive_tts_mode_v1';
const EDGE_FETCH_TIMEOUT_MS = 1800;
const MAX_AUDIO_CACHE_ENTRIES = 160;

const audioUrlCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<string | null>>();
let activeAudioEl: HTMLAudioElement | null = null;
let speechRequestNonce = 0;

export function getSpeechEngineMode(): SpeechEngineMode {
  if (typeof window === 'undefined') return 'edge';
  try {
    const val = localStorage.getItem(LS_TTS_MODE_KEY);
    return val === 'browser' ? 'browser' : 'edge';
  } catch {
    return 'edge';
  }
}

export function setSpeechEngineMode(mode: SpeechEngineMode): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LS_TTS_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

function stopActiveSpeech(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function speakWithBrowserSpeech(text: string, langMode: LanguageMode = 'en'): void {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang = langMode === 'de' ? 'de-DE' : 'en-GB';
    utter.lang = targetLang;
    utter.rate = 0.94;
    const voices = window.speechSynthesis.getVoices();
    const match =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langMode === 'de' ? 'de' : 'en'));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech failures in headless browsers
  }
}

function setCachedAudioUrl(key: string, objectUrl: string): void {
  if (audioUrlCache.has(key)) return;
  if (audioUrlCache.size >= MAX_AUDIO_CACHE_ENTRIES) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = audioUrlCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      audioUrlCache.delete(oldestKey);
    }
  }
  audioUrlCache.set(key, objectUrl);
}

async function fetchEdgeAudioUrl(text: string, langMode: LanguageMode): Promise<string | null> {
  if (typeof window === 'undefined' || typeof fetch !== 'function' || typeof URL === 'undefined') {
    return null;
  }
  const clean = text.trim();
  if (!clean) return null;

  const cacheKey = `${langMode}:${clean}`;
  const existing = audioUrlCache.get(cacheKey);
  if (existing) return existing;

  const pending = inFlightFetches.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), EDGE_FETCH_TIMEOUT_MS);
    try {
      const url = `/api/tts?lang=${encodeURIComponent(langMode)}&text=${encodeURIComponent(clean)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('audio')) return null;
      const blob = await res.blob();
      if (blob.size < 128) return null;
      const objectUrl = URL.createObjectURL(blob);
      setCachedAudioUrl(cacheKey, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
      inFlightFetches.delete(cacheKey);
    }
  })();

  inFlightFetches.set(cacheKey, task);
  return task;
}

/**
 * Lädt häufige Wörter einer Folie still in den Audio-Cache, damit Klicks am Board
 * ohne spürbare Latenz abspielen.
 */
export function preloadSpeech(
  texts: string[],
  langMode: LanguageMode = 'en',
  enabled = true
): void {
  if (!enabled || getSpeechEngineMode() !== 'edge' || typeof window === 'undefined') {
    return;
  }
  const unique = Array.from(
    new Set(texts.map((t) => t.trim()).filter((t) => t.length > 0 && t.length <= 160))
  ).slice(0, 12);

  if (unique.length === 0) return;

  void (async () => {
    for (let i = 0; i < unique.length; i += 3) {
      const batch = unique.slice(i, i + 3);
      await Promise.all(batch.map((t) => fetchEdgeAudioUrl(t, langMode)));
    }
  })();
}

export function speakText(
  text: string,
  langMode: LanguageMode = 'en',
  enabled = true
): void {
  const clean = text.trim();
  if (!enabled || !clean || typeof window === 'undefined') {
    return;
  }

  speechRequestNonce += 1;
  const nonce = speechRequestNonce;
  stopActiveSpeech();

  if (getSpeechEngineMode() === 'browser' || typeof Audio === 'undefined') {
    speakWithBrowserSpeech(clean, langMode);
    return;
  }

  const cacheKey = `${langMode}:${clean}`;
  const cachedUrl = audioUrlCache.get(cacheKey);
  if (cachedUrl) {
    const audio = new Audio(cachedUrl);
    activeAudioEl = audio;
    void audio.play().catch(() => {
      if (speechRequestNonce === nonce) speakWithBrowserSpeech(clean, langMode);
    });
    return;
  }

  void fetchEdgeAudioUrl(clean, langMode).then((objectUrl) => {
    if (speechRequestNonce !== nonce) return;
    if (!objectUrl) {
      speakWithBrowserSpeech(clean, langMode);
      return;
    }
    const audio = new Audio(objectUrl);
    activeAudioEl = audio;
    void audio.play().catch(() => {
      if (speechRequestNonce === nonce) speakWithBrowserSpeech(clean, langMode);
    });
  });
}
