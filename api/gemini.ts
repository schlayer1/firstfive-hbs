const CANDIDATE_FLASH_MODELS = [
  'gemini-4-hydrogen',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-flash-latest',
];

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

  const candidateModels: string[] = [];
  if (model && model !== 'auto') candidateModels.push(model);
  for (const m of CANDIDATE_FLASH_MODELS) {
    if (!candidateModels.includes(m)) candidateModels.push(m);
  }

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
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${activeKey}`;
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: { temperature, maxOutputTokens: 6000 },
          }),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return { status: 200, payload: { text, model: currentModel } };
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
