import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function parseEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    result[key] = val;
  }
  return result;
}

function checkPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function checkHttp(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TravelPilotAI/1.0 (doctor-check)' },
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log('=== TravelPilot AI Doctor ===\n');
  let hasError = false;

  // 1. Node.js compatibility
  const major = Number(process.versions.node.split('.')[0]);
  if (major >= 20) {
    console.log(`[PASS] Node.js v${process.versions.node} (>= 20 required)`);
  } else {
    console.log(`[FAIL] Node.js v${process.versions.node} (< 20 unsupported)`);
    hasError = true;
  }

  // 2. Installed dependencies
  const hasNodeModules = fs.existsSync(path.join(rootDir, 'node_modules'));
  console.log(hasNodeModules ? '[PASS] node_modules installed' : '[FAIL] node_modules missing (run npm install)');
  if (!hasNodeModules) hasError = true;

  // 3. Environment configuration
  const envPath = path.join(rootDir, '.env');
  const env = parseEnv(envPath);
  if (fs.existsSync(envPath)) {
    console.log('[PASS] .env file present');
    if (env.APP_API_KEY && env.APP_API_KEY.length >= 16) {
      console.log('[PASS] APP_API_KEY configured (redacted)');
    } else {
      console.log('[FAIL] APP_API_KEY missing or too short (run npm run setup)');
      hasError = true;
    }
    if (env.GEMINI_API_KEY) {
      console.log(`[PASS] GEMINI_API_KEY configured (redacted), model=${env.GEMINI_MODEL || 'gemini-2.5-flash'}`);
    } else {
      console.log('[WARN] GEMINI_API_KEY not set — MCP server & Inspector work, Gemini AI chat requires key');
    }
  } else {
    console.log('[FAIL] .env missing (run npm run setup)');
    hasError = true;
  }

  // 4. MCP server & MCP App build
  const mcpAppDist = path.join(rootDir, 'mcp-app', 'dist', 'index.html');
  const mcpServerDist = path.join(rootDir, 'mcp-server', 'dist', 'index.js');
  console.log(fs.existsSync(mcpAppDist) ? '[PASS] mcp-app bundle built' : '[WARN] mcp-app bundle not built yet (run npm run build:mcp)');
  console.log(fs.existsSync(mcpServerDist) ? '[PASS] mcp-server built' : '[WARN] mcp-server not built yet (run npm run build:mcp)');

  // 5. Port availability
  const appPort = Number(env.APP_PORT || 3001);
  const fePort = Number(env.FRONTEND_PORT || 5173);
  const appFree = await checkPortFree(appPort);
  const feFree = await checkPortFree(fePort);
  console.log(appFree ? `[PASS] Backend port ${appPort} is available` : `[WARN] Backend port ${appPort} is already in use`);
  console.log(feFree ? `[PASS] Frontend port ${fePort} is available` : `[WARN] Frontend port ${fePort} is already in use`);

  // 6. Database connectivity
  try {
    const Database = (await import('better-sqlite3')).default;
    const dbPath = path.resolve(rootDir, env.DATABASE_PATH || './data/travelpilot.db');
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new Database(dbPath);
    db.prepare('SELECT 1').get();
    db.close();
    console.log(`[PASS] SQLite database reachable at ${path.relative(rootDir, dbPath)}`);
  } catch (err) {
    console.log(`[FAIL] SQLite check failed: ${err instanceof Error ? err.message : String(err)}`);
    hasError = true;
  }

  // 7. External API connectivity
  const geo = await checkHttp('https://geocoding-api.open-meteo.com/v1/search?name=Goa&count=1');
  console.log(geo.ok ? '[PASS] Open-Meteo Geocoding API reachable' : `[WARN] Open-Meteo Geocoding API unreachable (${geo.error || geo.status})`);

  const weather = await checkHttp('https://api.open-meteo.com/v1/forecast?latitude=15.49&longitude=73.82&daily=temperature_2m_max&timezone=auto');
  console.log(weather.ok ? '[PASS] Open-Meteo Forecast API reachable' : `[WARN] Open-Meteo Forecast API unreachable (${weather.error || weather.status})`);

  const wiki = await checkHttp('https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=15.49|73.82&gsradius=10000&gslimit=3&format=json');
  console.log(wiki.ok ? '[PASS] Wikipedia GeoSearch API reachable' : `[WARN] Wikipedia GeoSearch API unreachable (${wiki.error || wiki.status})`);

  console.log('\nDoctor check finished.');
  if (hasError) process.exit(1);
}

main();
