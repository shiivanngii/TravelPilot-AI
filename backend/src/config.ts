import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

export const config = {
  appPort: Number(process.env.APP_PORT || 3001),
  frontendPort: Number(process.env.FRONTEND_PORT || 5173),
  appApiKey: process.env.APP_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  databasePath: path.resolve(ROOT_DIR, process.env.DATABASE_PATH || './data/travelpilot.db'),
  nodeEnv: process.env.NODE_ENV || 'development',
  mcpServerEntry: path.join(ROOT_DIR, 'mcp-server', 'dist', 'index.js'),
};

export function redactSecrets(input: string): string {
  let out = input;
  if (config.appApiKey) {
    out = out.split(config.appApiKey).join('[REDACTED_APP_KEY]');
  }
  if (config.geminiApiKey) {
    out = out.split(config.geminiApiKey).join('[REDACTED_GEMINI_KEY]');
  }
  out = out.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_GOOGLE_KEY]');
  return out;
}
