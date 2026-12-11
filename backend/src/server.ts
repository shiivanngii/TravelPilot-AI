import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config, ROOT_DIR } from './config.js';
import { getDb } from './database/db.js';
import { mcpClientService } from './mcp/mcp-client.js';
import { apiRouter } from './routes/api.js';

export function createApp() {
  getDb();

  const app = express();
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: [
        `http://localhost:${config.frontendPort}`,
        `http://127.0.0.1:${config.frontendPort}`,
      ],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use('/api', apiRouter);

  // Serve built frontend in production if available
  const frontendDist = path.join(ROOT_DIR, 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  return app;
}

async function startServer() {
  const app = createApp();

  try {
    await mcpClientService.connect();
    console.log('[backend] Connected to travelpilot-mcp-server via stdio.');
  } catch (err) {
    console.warn(
      '[backend] Initial MCP server connection failed (will retry on demand):',
      err instanceof Error ? err.message : String(err)
    );
  }

  app.listen(config.appPort, '127.0.0.1', () => {
    console.log(`[backend] TravelPilot AI API listening on http://localhost:${config.appPort}`);
  });
}

const isEntryPoint =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isEntryPoint) {
  startServer();
}
