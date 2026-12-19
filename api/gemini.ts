/**
 * Vercel Serverless Function: /api/gemini
 * Bewusst eigenständig (ohne relative Imports) für maximale Vercel-ESM-Kompatibilität.
 * Exports `executeGeminiRequest` & `GeminiProxyRequestBody` werden zusätzlich von vite.config.ts genutzt.
 */

const DEFAULT_CANDIDATE_FLASH_MODELS = [
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-flash-latest',
];

const DEFAULT_THINKING_NATIVE_PREFIXES = ['gemini-helium', 'gemini-4-'];

const DEFAULT_EXCLUDED_MODELS = new Set([
  'gemini-1.0-pro',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-pro',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-3.5-flash',
  'gemini-3.7-flash',
  'gemini-3-flash-preview',
  'gemini-3-pro-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-pro-preview',
  'gemini-pro-latest',
  'gemini-4-argon',
  'gemini-4-carbon',
  'gemini-4-neon',
]);

const CENTRAL_CONFIG_URL = 'https://appportalhbs.vercel.app/gemini-config.json';
const CONFIG_CACHE_TTL_MS = 5 * 60 * 1000;
const CONFIG_RETRY_COOLDOWN_MS = 60 * 1000;
const CONFIG_FETCH_TIMEOUT_MS = 2000;
const VALID_MODEL_ID_RE = /^gemini-[a-z0-9._-]+$/i;

interface ServerModelConfig {
  cascade: string[];
  thinkingNativePrefixes: string[];
  excluded: Set<string>;
}

const DEFAULT_SERVER_CONFIG: ServerModelConfig = {
  cascade: DEFAULT_CANDIDATE_FLASH_MODELS,
  thinkingNativePrefixes: DEFAULT_THINKING_NATIVE_PREFIXES,
  excluded: DEFAULT_EXCLUDED_MODELS,
};

let cachedServerConfig: ServerModelConfig | null = null;
let cachedServerConfigFetchedAt = 0;
let lastConfigFetchFailedAt = 0;

function sanitizeServerModelConfig(raw: any): ServerModelConfig | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cascade)) return null;

  const excluded = new Set(DEFAULT_EXCLUDED_MODELS);
  if (Array.isArray(raw.excluded)) {
    for (const item of raw.excluded) {
      if (typeof item === 'string') {
        const clean = item.trim().toLowerCase();
        if (clean) excluded.add(clean);
      }
    }
  }

  const cascade: string[] = [];
  for (const item of raw.cascade) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!VALID_MODEL_ID_RE.test(clean) || excluded.has(clean.toLowerCase())) continue;
    if (!cascade.includes(clean)) cascade.push(clean);
  }
  if (cascade.length === 0) return null;

  const prefixes: string[] = [];
  if (Array.isArray(raw.thinkingNativePrefixes)) {
    for (const item of raw.thinkingNativePrefixes) {
      if (typeof item !== 'string') continue;
      const clean = item.trim();
      if (VALID_MODEL_ID_RE.test(clean) && !prefixes.includes(clean)) {
        prefixes.push(clean);
      }
    }
  }

  return {
    cascade,
    thinkingNativePrefixes:
      prefixes.length > 0 ? prefixes : DEFAULT_THINKING_NATIVE_PREFIXES,
    excluded,
  };
}

async function resolveActiveModelConfig(): Promise<{
  config: ServerModelConfig;
  source: 'central' | 'cache' | 'stale-cache' | 'default';
}> {
  const now = Date.now();
  if (cachedServerConfig && now - cachedServerConfigFetchedAt < CONFIG_CACHE_TTL_MS) {
    return { config: cachedServerConfig, source: 'cache' };
  }
  if (now - lastConfigFetchFailedAt < CONFIG_RETRY_COOLDOWN_MS) {
    return cachedServerConfig
      ? { config: cachedServerConfig, source: 'stale-cache' }
      : { config: DEFAULT_SERVER_CONFIG, source: 'default' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONFIG_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(CENTRAL_CONFIG_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeoutId);
    if (response.ok) {
      const json = await response.json().catch(() => null);
      const sanitized = sanitizeServerModelConfig(json);
      if (sanitized) {
        cachedServerConfig = sanitized;
        cachedServerConfigFetchedAt = Date.now();
        lastConfigFetchFailedAt = 0;
        return { config: sanitized, source: 'central' };
      }
    }
  } catch {
    clearTimeout(timeoutId);
  }

  lastConfigFetchFailedAt = Date.now();
  return cachedServerConfig
    ? { config: cachedServerConfig, source: 'stale-cache' }
    : { config: DEFAULT_SERVER_CONFIG, source: 'default' };
}

function isThinkingNativeModel(modelName: string, prefixes: string[]): boolean {
  return prefixes.some((p) =>
    p.endsWith('-') ? modelName.startsWith(p) : modelName === p || modelName.startsWith(`${p}-`)
  );
}

export interface GeminiProxyRequestBody {
  systemPrompt?: string;
  userPrompt?: string;
  model?: string;
  temperature?: number;
  apiKey?: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function executeGeminiRequest(body: GeminiProxyRequestBody) {
  const {
    systemPrompt,
    userPrompt = '',
    model,
    temperature = 0.2,
    imageBase64,
    imageMimeType,
  } = body || {};

  const clientKey =
    typeof body?.apiKey === 'string' && body.apiKey.trim() !== 'serverless-proxy'
      ? body.apiKey.trim()
      : '';
  const serverKeys = [
    process.env.GEMINI_API_KEY || '',
    ...(process.env.GEMINI_API_KEYS || '').split(/[\s,;]+/),
    process.env.VITE_GEMINI_API_KEY || '',
  ]
    .map((k) => k.trim())
    .filter(Boolean);
  const candidateKeys = Array.from(new Set(clientKey ? [clientKey, ...serverKeys] : serverKeys));

  if (candidateKeys.length === 0) {
    return {
      status: 401,
      payload: {
        error:
          'Kein Gemini API-Schlüssel konfiguriert. Bitte hinterlege GEMINI_API_KEY in Vercel als Secret.',
      },
    };
  }

  const { config: activeConfig, source: configSource } = await resolveActiveModelConfig();
  const candidateModels: string[] = [];
  if (typeof model === 'string' && model.trim() && model !== 'auto') {
    const requestedModel = model.trim();
    if (
      VALID_MODEL_ID_RE.test(requestedModel) &&
      !activeConfig.excluded.has(requestedModel.toLowerCase())
    ) {
      candidateModels.push(requestedModel);
    }
  }
  for (const m of activeConfig.cascade) {
    if (!candidateModels.includes(m)) candidateModels.push(m);
  }

  const clampedTemperature =
    typeof temperature === 'number' && Number.isFinite(temperature)
      ? Math.max(0, Math.min(2, temperature))
      : 0.2;

  const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${userPrompt}` : userPrompt;
  const parts: Array<Record<string, unknown>> = [{ text: fullPrompt }];
  if (imageBase64 && imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType,
        data: imageBase64,
      },
    });
  }

  let lastErrorMessage = '';

  for (const activeKey of candidateKeys) {
    for (const currentModel of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(currentModel)}:generateContent?key=${encodeURIComponent(activeKey)}`;
      const generationConfig: Record<string, unknown> = isThinkingNativeModel(
        currentModel,
        activeConfig.thinkingNativePrefixes
      )
        ? { maxOutputTokens: 6000 }
        : { temperature: clampedTemperature, maxOutputTokens: 6000 };
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig,
          }),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string; thought?: boolean }> };
            }>;
          };
          const responseParts = Array.isArray(data.candidates?.[0]?.content?.parts)
            ? data.candidates[0].content.parts
            : [];
          const nonThoughtParts = responseParts.filter(
            (p) => !p?.thought && typeof p?.text === 'string' && p.text.trim().length > 0
          );
          const text =
            nonThoughtParts.length > 0
              ? nonThoughtParts.map((p) => p.text).join('\n')
              : typeof responseParts[0]?.text === 'string'
                ? responseParts[0].text
                : undefined;
          if (text) {
            return { status: 200, payload: { text, model: currentModel, configSource } };
          }
        }

        const errJson = (await response.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        lastErrorMessage = errJson.error?.message || `HTTP ${response.status}`;
      } catch (err: unknown) {
        lastErrorMessage = err instanceof Error ? err.message : String(err);
      }
    }
  }

  return {
    status: 502,
    payload: { error: `Kein Modell erreichbar: ${lastErrorMessage}` },
  };
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Nur POST-Anfragen zulässig.' });
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Ungültiges JSON' });
      }
    }
    const result = await executeGeminiRequest((body || {}) as GeminiProxyRequestBody);
    return res.status(result.status).json(result.payload);
  } catch (err: unknown) {
    return res
      .status(500)
      .json({ error: err instanceof Error ? err.message : 'Serverfehler im Gemini-Proxy' });
  }
}
