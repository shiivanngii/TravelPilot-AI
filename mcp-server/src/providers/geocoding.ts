import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DESTINATIONS_JSON_PATH = path.resolve(__dirname, '../../data/destinations.json');

export interface GeocodingCandidate {
  id: number;
  name: string;
  country: string;
  countryCode: string;
  region: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population?: number;
  sourceUrl: string;
}

export interface LocalDestinationRecord {
  id: number;
  name: string;
  aliases?: string[];
  country: string;
  countryCode: string;
  region: string;
  latitude: number;
  longitude: number;
  timezone: string;
  population?: number;
  nearbyPlaces: Array<{
    pageId: number;
    name: string;
    latitude: number;
    longitude: number;
    distanceMeters: number;
    sourceUrl: string;
  }>;
}

export interface GeocodingSearchResult {
  query: string;
  ambiguous: boolean;
  selected?: GeocodingCandidate;
  candidates: GeocodingCandidate[];
  sourceUrl: string;
  retrievedAt: string;
}

export async function loadLocalDestinations(): Promise<LocalDestinationRecord[]> {
  const raw = await fs.readFile(DESTINATIONS_JSON_PATH, 'utf8');
  return JSON.parse(raw) as LocalDestinationRecord[];
}

function normalizeDestinationQuery(
  destination: string,
  countryCode?: string
): { queryName: string; effectiveCountryCode?: string } {
  const trimmed = destination.trim();
  let queryName = trimmed;
  let effectiveCountryCode = countryCode?.trim().toUpperCase() || undefined;

  if (!effectiveCountryCode) {
    const commaMatch = trimmed.match(/^(.+?),\s*([A-Za-z]{2})$/);
    if (commaMatch) {
      queryName = commaMatch[1].trim();
      effectiveCountryCode = commaMatch[2].toUpperCase();
    }
  }

  return { queryName, effectiveCountryCode };
}

export async function searchGeocoding(
  destination: string,
  countryCode?: string
): Promise<GeocodingSearchResult> {
  const { queryName, effectiveCountryCode } = normalizeDestinationQuery(destination, countryCode);
  const needle = queryName.toLowerCase();
  const records = await loadLocalDestinations();

  const matches = records.filter((rec) => {
    if (effectiveCountryCode && rec.countryCode.toUpperCase() !== effectiveCountryCode) {
      return false;
    }
    const nameLower = rec.name.toLowerCase();
    const regionLower = rec.region.toLowerCase();
    const aliases = (rec.aliases ?? []).map((a) => a.toLowerCase());
    return (
      nameLower === needle ||
      regionLower === needle ||
      aliases.includes(needle) ||
      nameLower.includes(needle) ||
      regionLower.includes(needle) ||
      aliases.some((a) => a.includes(needle))
    );
  });

  // Sort exact/alias matches before partial substring matches
  matches.sort((a, b) => {
    const aExact =
      a.name.toLowerCase() === needle ||
      a.region.toLowerCase() === needle ||
      (a.aliases ?? []).some((x) => x.toLowerCase() === needle);
    const bExact =
      b.name.toLowerCase() === needle ||
      b.region.toLowerCase() === needle ||
      (b.aliases ?? []).some((x) => x.toLowerCase() === needle);
    if (aExact !== bExact) return aExact ? -1 : 1;
    return (b.population ?? 0) - (a.population ?? 0);
  });

  const candidates: GeocodingCandidate[] = matches.map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country,
    countryCode: r.countryCode,
    region: r.region,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
    population: r.population,
    sourceUrl: 'local://mcp-server/data/destinations.json',
  }));

  const retrievedAt = new Date().toISOString();

  if (candidates.length === 0) {
    return {
      query: destination,
      ambiguous: false,
      candidates: [],
      sourceUrl: 'local://mcp-server/data/destinations.json',
      retrievedAt,
    };
  }

  let ambiguous = false;
  if (!effectiveCountryCode && candidates.length > 1) {
    const top = candidates[0];
    const second = candidates[1];
    const topPop = top.population ?? 0;
    const secondPop = second.population ?? 0;
    const differentPlace =
      top.countryCode !== second.countryCode || top.region !== second.region;
    if (differentPlace && (topPop === 0 || secondPop > topPop * 0.15)) {
      ambiguous = true;
    }
  }

  return {
    query: destination,
    ambiguous,
    selected: ambiguous ? undefined : candidates[0],
    candidates,
    sourceUrl: 'local://mcp-server/data/destinations.json',
    retrievedAt,
  };
}
