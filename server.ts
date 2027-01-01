import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateAffiliateHooks, validateGenerateInput } from './server/services/geminiService.ts';
import {
  createUserSavedHook,
  deleteUserSavedHook,
  listUserSavedHooks,
} from './server/services/savedStoreService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Server-side Gemini Interactions API endpoint
  app.post('/api/gemini/generate', async (req, res) => {
    try {
      const input = validateGenerateInput(req.body);
      const result = await generateAffiliateHooks(input);
      res.json(result);
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      const status = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
      res.status(status).json({
        error: err.message || 'Ralat tidak dijangka semasa menjana hook.',
      });
    }
  });

  // Per-user Firestore-style collection API: users/{uid}/savedHooks
  app.get('/api/firestore/users/:uid/saved', (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const items = listUserSavedHooks(req.params.uid, category);
      res.json({ items });
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      res.status(err.statusCode || 500).json({ error: err.message || 'Gagal memuatkan simpanan.' });
    }
  });

  app.post('/api/firestore/users/:uid/saved', (req, res) => {
    try {
      const item = createUserSavedHook(req.params.uid, req.body);
      res.status(201).json({ item });
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      res.status(err.statusCode || 500).json({ error: err.message || 'Gagal menyimpan item.' });
    }
  });

  app.delete('/api/firestore/users/:uid/saved/:id', (req, res) => {
    try {
      const deleted = deleteUserSavedHook(req.params.uid, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Item simpanan tidak ditemui.' });
        return;
      }
      res.json({ ok: true, id: req.params.id });
    } catch (error) {
      const err = error as Error & { statusCode?: number };
      res.status(err.statusCode || 500).json({ error: err.message || 'Gagal memadam item.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    const pwaFiles: Record<string, string> = {
      'manifest.webmanifest': 'application/manifest+json; charset=utf-8',
      'sw.js': 'application/javascript; charset=utf-8',
      'favicon.ico': 'image/x-icon',
      'favicon-32x32.png': 'image/png',
      'apple-touch-icon.png': 'image/png',
      'icons/icon-192.png': 'image/png',
      'icons/icon-512.png': 'image/png',
      'icons/icon-512-maskable.png': 'image/png',
    };
    for (const [file, contentType] of Object.entries(pwaFiles)) {
      app.get('/' + file, (_req, res) => {
        res.sendFile(path.join(distPath, file), {
          headers: {
            'Content-Type': contentType,
            'Cache-Control': 'no-cache',
          },
        });
      });
    }
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hook Affiliate BM server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
