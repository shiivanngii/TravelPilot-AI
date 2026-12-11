import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const serverEntry = path.join('mcp-server', 'dist', 'index.js');

function runInspectorCli(args) {
  const stdout = execFileSync(
    'npx',
    ['@modelcontextprotocol/inspector', '--cli', 'node', serverEntry, ...args],
    {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30000,
    }
  );
  return JSON.parse(stdout);
}

function getTodayPlus(days) {
  const dt = new Date(Date.now() + days * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

const results = [];

function record(id, name, passed, summary, sample) {
  results.push({ id, name, passed, summary, sample });
  console.log(`[${passed ? 'PASS' : 'FAIL'}] ${id}: ${name} — ${summary}`);
}

try {
  // 1. tools/list
  const toolsList = runInspectorCli(['--method', 'tools/list']);
  const toolNames = (toolsList.tools || []).map((t) => t.name);
  const itineraryTool = (toolsList.tools || []).find((t) => t.name === 'create_travel_itinerary');
  const hasUiMeta = itineraryTool?._meta?.ui?.resourceUri === 'ui://travel/itinerary.html';
  record(
    'INSP-01',
    'tools/list & UI metadata',
    toolNames.length === 3 &&
      toolNames.includes('search_destination') &&
      toolNames.includes('get_travel_weather') &&
      toolNames.includes('create_travel_itinerary') &&
      hasUiMeta,
    `Discovered ${toolNames.length} tools; _meta.ui.resourceUri=${itineraryTool?._meta?.ui?.resourceUri}`,
    { toolNames, uiMeta: itineraryTool?._meta }
  );

  // 2. resources/list
  const resList = runInspectorCli(['--method', 'resources/list']);
  const resUris = (resList.resources || []).map((r) => r.uri);
  record(
    'INSP-02',
    'resources/list',
    resUris.includes('travel://guide') &&
      resUris.includes('travel://budget-methodology') &&
      resUris.includes('ui://travel/itinerary.html'),
    `Discovered ${resUris.length} resources: ${resUris.join(', ')}`,
    { resUris }
  );

  // 3. resources/read ui://travel/itinerary.html
  const uiRead = runInspectorCli([
    '--method',
    'resources/read',
    '--uri',
    'ui://travel/itinerary.html',
  ]);
  const uiContent = uiRead.contents?.[0];
  const hasHtml = typeof uiContent?.text === 'string' && uiContent.text.includes('<!doctype html>');
  record(
    'INSP-03',
    'resources/read ui://travel/itinerary.html',
    hasHtml && uiContent?.mimeType === 'text/html;profile=mcp-app',
    `mimeType=${uiContent?.mimeType}, htmlBytes=${uiContent?.text?.length ?? 0}`,
    { uri: uiContent?.uri, mimeType: uiContent?.mimeType, bytes: uiContent?.text?.length ?? 0 }
  );

  // 4. search_destination (valid: Goa, IN)
  const searchGoa = runInspectorCli([
    '--method',
    'tools/call',
    '--tool-name',
    'search_destination',
    '--tool-arg',
    'destination=Goa',
    '--tool-arg',
    'countryCode=IN',
    '--tool-arg',
    'limit=4',
  ]);
  const goaData = searchGoa.structuredContent || JSON.parse(searchGoa.content?.[0]?.text || '{}');
  record(
    'INSP-04',
    'search_destination (Goa, IN)',
    goaData.status === 'resolved' && Array.isArray(goaData.nearbyPlaces) && goaData.nearbyPlaces.length > 0,
    `status=${goaData.status}, nearbyPlaces=${goaData.nearbyPlaces?.length ?? 0}`,
    {
      status: goaData.status,
      destination: goaData.destination,
      firstPlace: goaData.nearbyPlaces?.[0],
    }
  );

  // 5. search_destination (ambiguous: Springfield)
  const searchAmbig = runInspectorCli([
    '--method',
    'tools/call',
    '--tool-name',
    'search_destination',
    '--tool-arg',
    'destination=Springfield',
  ]);
  const ambigData = searchAmbig.structuredContent || JSON.parse(searchAmbig.content?.[0]?.text || '{}');
  record(
    'INSP-05',
    'search_destination (ambiguous Springfield)',
    ambigData.status === 'ambiguous' && Array.isArray(ambigData.candidates) && ambigData.candidates.length > 1,
    `status=${ambigData.status}, candidates=${ambigData.candidates?.length ?? 0}`,
    { status: ambigData.status, candidateCount: ambigData.candidates?.length ?? 0 }
  );

  // 6. get_travel_weather (valid Goa forecast)
  const start = getTodayPlus(1);
  const end = getTodayPlus(3);
  const weatherRes = runInspectorCli([
    '--method',
    'tools/call',
    '--tool-name',
    'get_travel_weather',
    '--tool-arg',
    'latitude=15.49',
    '--tool-arg',
    'longitude=73.82',
    '--tool-arg',
    `startDate=${start}`,
    '--tool-arg',
    `endDate=${end}`,
  ]);
  const weatherData = weatherRes.structuredContent || JSON.parse(weatherRes.content?.[0]?.text || '{}');
  record(
    'INSP-06',
    'get_travel_weather (Goa 3-day forecast)',
    weatherData.forecastStatus === 'available' && weatherData.daily?.length === 3,
    `forecastStatus=${weatherData.forecastStatus}, days=${weatherData.daily?.length ?? 0}`,
    { forecastStatus: weatherData.forecastStatus, firstDay: weatherData.daily?.[0] }
  );

  // 7. create_travel_itinerary (Goa, 3 days, 2 travelers, 20000 INR)
  const itinRes = runInspectorCli([
    '--method',
    'tools/call',
    '--tool-name',
    'create_travel_itinerary',
    '--tool-arg',
    'destination=Goa',
    '--tool-arg',
    'countryCode=IN',
    '--tool-arg',
    `startDate=${start}`,
    '--tool-arg',
    'days=3',
    '--tool-arg',
    'travelers=2',
    '--tool-arg',
    'budget=20000',
    '--tool-arg',
    'currency=INR',
    '--tool-arg',
    'travelStyle=budget',
  ]);
  const itinData = itinRes.structuredContent || JSON.parse(itinRes.content?.[0]?.text || '{}');
  const cats = itinData.budget?.categories;
  const sum = cats
    ? cats.accommodation + cats.transportation + cats.food + cats.activities + cats.emergencyReserve
    : -1;
  record(
    'INSP-07',
    'create_travel_itinerary (Goa 3d, 20000 INR)',
    itinData.status === 'generated' &&
      itinData.itinerary?.length === 3 &&
      sum === itinData.budget?.totalEstimatedExpenses,
    `status=${itinData.status}, days=${itinData.itinerary?.length}, sum=${sum}==${itinData.budget?.totalEstimatedExpenses}`,
    {
      tripSummary: itinData.tripSummary,
      budget: itinData.budget,
    }
  );

  // 8. Invalid input test (negative budget)
  let negBudgetRejected = false;
  try {
    const invalidRes = runInspectorCli([
      '--method',
      'tools/call',
      '--tool-name',
      'create_travel_itinerary',
      '--tool-arg',
      'destination=Goa',
      '--tool-arg',
      `startDate=${start}`,
      '--tool-arg',
      'days=3',
      '--tool-arg',
      'travelers=2',
      '--tool-arg',
      'budget=-500',
    ]);
    negBudgetRejected = Boolean(invalidRes.isError);
  } catch {
    negBudgetRejected = true;
  }
  record(
    'INSP-08',
    'Invalid input rejection (negative budget)',
    negBudgetRejected,
    negBudgetRejected ? 'Rejected negative budget cleanly' : 'Failed to reject negative budget',
    { rejected: negBudgetRejected }
  );
} catch (err) {
  console.error('Inspector smoke test suite error:', err);
  process.exitCode = 1;
}

// Write docs/inspector-test-results.md
const allPassed = results.every((r) => r.passed);
const reportLines = [
  '# MCP Inspector Smoke Test Results',
  '',
  `- **Execution Timestamp:** ${new Date().toISOString()}`,
  '- **Inspector Package:** `@modelcontextprotocol/inspector@2.19.0`',
  '- **Server Entrypoint:** `node mcp-server/dist/index.js` (STDIO transport)',
  `- **Overall Status:** ${allPassed ? 'ALL PASSED' : 'SOME FAILED'} (${results.filter((r) => r.passed).length}/${results.length})`,
  '',
  '## Summary Table',
  '',
  '| Test ID | Check | Status | Details |',
  '|---|---|---|---|',
  ...results.map(
    (r) => `| ${r.id} | ${r.name} | ${r.passed ? 'PASS' : 'FAIL'} | ${r.summary} |`
  ),
  '',
  '## Sanitized Sample Outputs',
  '',
  ...results.flatMap((r) => [
    `### ${r.id}: ${r.name}`,
    '```json',
    JSON.stringify(r.sample, null, 2),
    '```',
    '',
  ]),
];

fs.writeFileSync(path.join(rootDir, 'docs', 'inspector-test-results.md'), reportLines.join('\n'), 'utf8');
console.log('\nSaved sanitized results to docs/inspector-test-results.md');

if (!allPassed) {
  process.exit(1);
}
