import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { config, ROOT_DIR } from '../config.js';

let inspectorProcess: ChildProcess | null = null;
let inspectorUrl: string | null = null;
let launchPromise: Promise<string> | null = null;

function cleanupInspector() {
  if (inspectorProcess && !inspectorProcess.killed) {
    inspectorProcess.kill('SIGTERM');
  }
  inspectorProcess = null;
  inspectorUrl = null;
  launchPromise = null;
}

process.once('exit', cleanupInspector);
process.once('SIGINT', cleanupInspector);
process.once('SIGTERM', cleanupInspector);

/**
 * Starts (or reuses) the official MCP Inspector connected to travelpilot-mcp-server
 * and returns its authenticated local web URL.
 */
export async function launchMcpInspector(): Promise<string> {
  if (inspectorProcess && !inspectorProcess.killed && inspectorUrl) {
    return inspectorUrl;
  }

  if (launchPromise) {
    return launchPromise;
  }

  launchPromise = new Promise<string>((resolve, reject) => {
    const binPath = path.join(ROOT_DIR, 'node_modules', '.bin', 'mcp-inspector');
    const child = spawn(binPath, ['node', config.mcpServerEntry], {
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        MCP_AUTO_OPEN_ENABLED: 'false',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    inspectorProcess = child;
    let settled = false;
    let outputBuffer = '';

    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanupInspector();
        reject(new Error('Timed out waiting for MCP Inspector to start.'));
      }
    }, 15_000);

    const handleChunk = (chunk: Buffer) => {
      const text = chunk.toString('utf8');
      outputBuffer += text;
      const match = outputBuffer.match(/https?:\/\/(?:127\.0\.0\.1|localhost):\d+\?MCP_INSPECTOR_API_TOKEN=[A-Za-z0-9_-]+/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timeout);
        inspectorUrl = match[0];
        resolve(inspectorUrl);
      }
    };

    child.stdout.on('data', handleChunk);
    child.stderr.on('data', handleChunk);

    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        cleanupInspector();
        reject(err);
      }
    });

    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        cleanupInspector();
        reject(new Error(`MCP Inspector exited early with code ${code ?? 'unknown'}.`));
      } else {
        inspectorProcess = null;
        inspectorUrl = null;
        launchPromise = null;
      }
    });
  });

  try {
    return await launchPromise;
  } finally {
    launchPromise = null;
  }
}
