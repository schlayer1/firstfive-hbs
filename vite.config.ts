import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { executeGeminiRequest, type GeminiProxyRequestBody } from './api/gemini';

function geminiLocalProxyPlugin(): Plugin {
  const handleReq = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url?.split('?')[0] !== '/api/gemini') {
      next();
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

    if (req.method === 'OPTIONS') {
      res.statusCode = 200;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Nur POST-Anfragen zulässig.' }));
      return;
    }

    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', async () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const body = raw ? (JSON.parse(raw) as GeminiProxyRequestBody) : {};
        const result = await executeGeminiRequest(body);
        res.statusCode = result.status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(result.payload));
      } catch (err: unknown) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: err instanceof Error ? err.message : 'Lokaler Proxy-Fehler',
          })
        );
      }
    });
  };

  return {
    name: 'gemini-local-proxy',
    configureServer(server) {
      server.middlewares.use(handleReq);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleReq);
    },
  };
}

export default defineConfig({
  plugins: [react(), geminiLocalProxyPlugin()],
});
