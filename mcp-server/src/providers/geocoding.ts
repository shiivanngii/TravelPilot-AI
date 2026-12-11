import { fetchAllowlistedJson } from './http.js';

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

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
    population?: number;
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

export async function searchGeocoding(
  destination: string,
  countryCode?: string
): Promise<GeocodingSearchResult> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', destination);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  if (countryCode) {
    url.searchParams.set('countryCode', countryCode.toUpperCase());
  }

  const data = await fetchAllowlistedJson<OpenMeteoGeocodingResponse>(url.toString(), {
    provider: 'Open-Meteo Geocoding API',
    timeoutMs: 8000,
    retries: 1,
  });

  const rawResults = data.results ?? [];
  const filtered = countryCode
    ? rawResults.filter(
        (r) => (r.country_code ?? '').toUpperCase() === countryCode.toUpperCase()
      )
    : rawResults;

  const candidates: GeocodingCandidate[] = filtered.map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country ?? 'Unknown',
    countryCode: r.country_code ?? '',
    region: r.admin1 ?? r.country ?? 'Unknown',
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone ?? 'UTC',
    population: r.population,
    sourceUrl: `https://open-meteo.com/en/docs/geocoding-api`,
  }));

  const retrievedAt = new Date().toISOString();

  if (candidates.length === 0) {
    return {
      query: destination,
      ambiguous: false,
      candidates: [],
      sourceUrl: url.toString(),
      retrievedAt,
    };
  }

  // Detect ambiguity: if multiple distinct places exist across different countries/regions
  // without countryCode disambiguation and top candidate is not overwhelmingly dominant.
  let ambiguous = false;
  if (!countryCode && candidates.length > 1) {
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
    sourceUrl: url.toString(),
    retrievedAt,
  };
}
