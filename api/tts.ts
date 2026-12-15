import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const VOICE_BY_LANG: Record<string, string> = {
  en: 'en-GB-SoniaNeural',
  de: 'de-DE-KatjaNeural',
};

function sanitizeSpeechText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[<>&"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 320);
}

export async function synthesizeEdgeSpeech(
  rawText: string,
  lang: 'en' | 'de' = 'en'
): Promise<Buffer> {
  const text = sanitizeSpeechText(rawText);
  if (!text) {
    throw new Error('Text darf nicht leer sein.');
  }

  const voice = VOICE_BY_LANG[lang] || VOICE_BY_LANG.en;
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 2500,
    synthesisTimeoutMs: 4500,
  });

  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: 0.95 });
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buf = Buffer.concat(chunks);
    if (buf.length === 0) {
      throw new Error('Leere Audio-Antwort von Edge TTS.');
    }
    return buf;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Nur GET oder POST zulässig.' });
  }

  try {
    let text = '';
    let lang: 'en' | 'de' = 'en';

    if (req.method === 'GET') {
      text = typeof req.query?.text === 'string' ? req.query.text : '';
      lang = req.query?.lang === 'de' ? 'de' : 'en';
    } else {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: 'Ungültiges JSON' });
        }
      }
      text = typeof body?.text === 'string' ? body.text : '';
      lang = body?.lang === 'de' ? 'de' : 'en';
    }

    const clean = sanitizeSpeechText(text);
    if (!clean) {
      return res.status(400).json({ error: 'Parameter "text" fehlt.' });
    }

    const audioBuffer = await synthesizeEdgeSpeech(clean, lang);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    return res.status(200).send(audioBuffer);
  } catch (err: unknown) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Edge TTS nicht erreichbar',
    });
  }
}
