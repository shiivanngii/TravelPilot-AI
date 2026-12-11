import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

describe('MCP Protocol Integration (Stdio Client <-> Server)', () => {
  let client: Client;

  beforeAll(async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [path.join(rootDir, 'mcp-server', 'dist', 'index.js')],
      cwd: rootDir,
      stderr: 'pipe',
    });
    client = new Client({ name: 'vitest-mcp-client', version: '1.0.0' }, { capabilities: {} });
    await client.connect(transport);
  });

  afterAll(async () => {
    await client.close();
  });

  it('discovers all three tools and UI metadata on create_travel_itinerary', async () => {
    const res = await client.listTools();
    const names = res.tools.map((t) => t.name);
    expect(names).toEqual(
      expect.arrayContaining(['search_destination', 'get_travel_weather', 'create_travel_itinerary'])
    );
    const itin = res.tools.find((t) => t.name === 'create_travel_itinerary');
    expect((itin?._meta as { ui?: { resourceUri?: string } })?.ui?.resourceUri).toBe(
      'ui://travel/itinerary.html'
    );
  });

  it('discovers all three resources and reads ui://travel/itinerary.html', async () => {
    const list = await client.listResources();
    const uris = list.resources.map((r) => r.uri);
    expect(uris).toEqual(
      expect.arrayContaining([
        'travel://guide',
        'travel://budget-methodology',
        'ui://travel/itinerary.html',
      ])
    );

    const uiRes = await client.readResource({ uri: 'ui://travel/itinerary.html' });
    expect(uiRes.contents[0].mimeType).toBe('text/html;profile=mcp-app');
    expect(uiRes.contents[0].text).toContain('<!doctype html>');
  });

  it('rejects invalid tool arguments cleanly', async () => {
    const res = await client.callTool({
      name: 'create_travel_itinerary',
      arguments: {
        destination: 'Goa',
        startDate: '2026-12-20',
        days: 3,
        travelers: 2,
        budget: -500,
      },
    });
    expect(res.isError).toBe(true);
  });
});
