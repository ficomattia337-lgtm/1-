import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const ROOMS_FILE = path.resolve(process.cwd(), '.sync-rooms.json');

interface SyncRoomRecord {
  state: unknown;
  updatedAt: string;
}

const rooms = new Map<string, SyncRoomRecord>();

function loadRoomsFromDisk(): void {
  try {
    if (fs.existsSync(ROOMS_FILE)) {
      const raw = fs.readFileSync(ROOMS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, SyncRoomRecord>;
      for (const [key, val] of Object.entries(parsed)) {
        if (val && typeof val === 'object' && 'state' in val) {
          rooms.set(key, val);
        }
      }
    }
  } catch (err) {
    console.warn('Impossibile leggere .sync-rooms.json, avvio pulito:', err);
  }
}

function persistRoomsToDisk(): void {
  try {
    const obj: Record<string, SyncRoomRecord> = {};
    for (const [k, v] of rooms.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(ROOMS_FILE, JSON.stringify(obj), 'utf-8');
  } catch (err) {
    console.warn('Salvataggio su disco sync-rooms non riuscito:', err);
  }
}

function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9-]{4,28}$/.test(code);
}

async function startServer() {
  loadRoomsFromDisk();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Endpoint di sincronizzazione PC <-> Smartphone senza API Key
  app.get('/api/sync/:roomId', (req, res) => {
    const roomId = String(req.params.roomId || '').toUpperCase().trim();
    if (!isValidRoomCode(roomId)) {
      res.status(400).json({ error: 'Codice stanza non valido.' });
      return;
    }
    const record = rooms.get(roomId);
    if (!record) {
      res.status(404).json({ exists: false });
      return;
    }
    res.json({ exists: true, state: record.state, updatedAt: record.updatedAt });
  });

  app.post('/api/sync/:roomId', (req, res) => {
    const roomId = String(req.params.roomId || '').toUpperCase().trim();
    if (!isValidRoomCode(roomId)) {
      res.status(400).json({ error: 'Codice stanza non valido.' });
      return;
    }
    const payload = req.body as { state?: unknown; updatedAt?: string } | null;
    if (!payload || !payload.state || typeof payload.state !== 'object') {
      res.status(400).json({ error: 'Payload di stato mancante.' });
      return;
    }

    const incomingTs = new Date(payload.updatedAt || Date.now()).getTime();
    const existing = rooms.get(roomId);
    if (existing) {
      const existingTs = new Date(existing.updatedAt).getTime();
      if (existingTs > incomingTs) {
        res.json({
          status: 'remote_newer',
          state: existing.state,
          updatedAt: existing.updatedAt,
        });
        return;
      }
    }

    const updatedAt = payload.updatedAt || new Date().toISOString();
    rooms.set(roomId, { state: payload.state, updatedAt });
    persistRoomsToDisk();

    res.json({ status: 'saved', updatedAt });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UnoPercento OS server in ascolto su http://0.0.0.0:${PORT}`);
  });
}

startServer();
