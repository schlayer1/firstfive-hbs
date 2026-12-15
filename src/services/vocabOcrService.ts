import { VocabItem } from '../types/firstfive';
import { normalizeVocabOcrResponse } from '../utils/mechanicLogic';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Verkleinert hochgeladene Buch-/Arbeitsblattfotos im Browser auf max. 1600px Kantenlänge,
 * sodass der Upload zum /api/gemini Proxy schnell bleibt und unter 4 MB bleibt.
 */
export async function prepareFileForGeminiOcr(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const dataUrl = await readFileAsDataUrl(file);

  if (isPdf) {
    const comma = dataUrl.indexOf(',');
    const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
    if (file.size > 4 * 1024 * 1024) {
      throw new Error('PDF ist größer als 4 MB. Bitte Einzelseite oder Foto hochladen.');
    }
    return { base64, mimeType: 'application/pdf' };
  }

  // Image: resize on offscreen canvas if available
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    const comma = dataUrl.indexOf(',');
    return {
      base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
      mimeType: file.type || 'image/jpeg',
    };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Bild konnte nicht dekodiert werden.'));
    el.src = dataUrl;
  });

  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const comma = dataUrl.indexOf(',');
    return {
      base64: comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl,
      mimeType: file.type || 'image/jpeg',
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
  const comma = compressedUrl.indexOf(',');
  return {
    base64: compressedUrl.slice(comma + 1),
    mimeType: 'image/jpeg',
  };
}

/**
 * Extrahiert Vokabel- oder Fachbegriff-Paare aus einem Schulbuch-Foto oder PDF
 * über den serverseitigen `/api/gemini` Proxy.
 */
export async function extractVocabFromDocument(
  file: File,
  subjectHint = 'Englisch'
): Promise<VocabItem[]> {
  const { base64, mimeType } = await prepareFileForGeminiOcr(file);

  const systemPrompt =
    'Du bist ein präziser Schulbuch-Vokabel-Scanner. Antworte ausschließlich mit einem gültigen JSON-Array ohne Markdown-Wrapper.';
  const userPrompt = `Extrahiere alle Vokabelpaare oder Fachbegriff-Paare (Fach: ${subjectHint}) aus diesem Arbeitsblatt/Buchfoto als JSON-Array.
Jedes Element MUSS exakt diese Struktur haben:
{ "term": "Zielwort / Fremdwort", "translation": "Deutsche Übersetzung / kurze Erklärung", "example": "Optionaler Beispielsatz oder leer", "emoji": "1 passendes Emoji" }
Gib maximal 40 Einträge zurück.`;

  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemPrompt,
      userPrompt,
      imageBase64: base64,
      imageMimeType: mimeType,
      temperature: 0.1,
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody?.error ||
        `Gemini OCR nicht erreichbar (HTTP ${res.status}). Prüfe GEMINI_API_KEY in den Vercel Environment Variables oder füge Wörter per Text-Import ein.`
    );
  }

  const data = (await res.json()) as { text?: string };
  const items = normalizeVocabOcrResponse(data.text || '');
  if (items.length === 0) {
    throw new Error('Es konnten keine Vokabelpaare im Bild erkannt werden.');
  }
  return items;
}

/**
 * Parst manuell eingefügte Wortlisten (z. B. "library = die Bibliothek", "apple - Apfel", CSV/Tab).
 */
export function parseBulkVocabLines(raw: string): VocabItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: VocabItem[] = [];
  lines.forEach((line, idx) => {
    const parts = line.split(/\s*(?:=|\t|;|—|–| - )\s*/);
    const term = (parts[0] || '').trim();
    if (!term) return;
    const translation = (parts[1] || '').trim();
    const example = (parts[2] || '').trim();
    items.push({
      id: `bulk-${Date.now()}-${idx}`,
      term,
      translation: translation || term,
      ...(example ? { example } : {}),
    });
  });

  return items;
}
