import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const envExamplePath = path.join(rootDir, '.env.example');
const envPath = path.join(rootDir, '.env');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('Created data/ directory.');
}

if (!fs.existsSync(envPath)) {
  let envContent = fs.readFileSync(envExamplePath, 'utf8');
  const generatedKey = crypto.randomBytes(32).toString('hex');
  envContent = envContent.replace(/^APP_API_KEY=.*$/m, `APP_API_KEY=${generatedKey}`);
  fs.writeFileSync(envPath, envContent, { encoding: 'utf8', mode: 0o600 });
  console.log('Created .env from .env.example with a newly generated APP_API_KEY.');
} else {
  const existing = fs.readFileSync(envPath, 'utf8');
  if (/^APP_API_KEY=\s*$/m.test(existing)) {
    const generatedKey = crypto.randomBytes(32).toString('hex');
    const updated = existing.replace(/^APP_API_KEY=\s*$/m, `APP_API_KEY=${generatedKey}`);
    fs.writeFileSync(envPath, updated, { encoding: 'utf8', mode: 0o600 });
    console.log('Populated missing APP_API_KEY in existing .env without overwriting other values.');
  } else {
    console.log('.env already exists with APP_API_KEY configured. Leaving secrets untouched.');
  }
}

console.log('Setup complete. Run `npm run doctor` to verify environment health.');
