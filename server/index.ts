import 'dotenv/config';
import express from 'express';
// @ts-ignore
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Ensure DB is initialized on startup
import './db/connection.js';

import authRouter from './routes/auth.js';
import publicRouter from './routes/public.js';
import communitiesRouter from './routes/communities.js';
import polygonsRouter from './routes/polygons.js';
import notesRouter from './routes/notes.js';
import poiRouter from './routes/poi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// API routes
app.use('/api/auth', authRouter);
app.use('/api/public', publicRouter);
app.use('/api/communities', communitiesRouter);
app.use('/api/polygons', polygonsRouter);
app.use('/api/polygons', notesRouter);
app.use('/api/poi', poiRouter);

// Production: serve frontend static files
const distPath = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Error handler (must have 4 params for Express to recognize it)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server Error]', err);
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  if (!res.headersSent) {
    res.status(status).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
});
