import { fetchAllowlistedJson } from './http.js';

export interface NearbyDocumentedPlace {
  pageId: number;
  name: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  classification: 'nearby documented place';
  sourceUrl: string;
}

interface WikipediaGeoSearchResponse {
  query?: {
    geosearch?: Array<{
      pageid: number;
      title: string;
      lat: number;
      lon: number;
      dist: number;
    }>;
  };
}

export async function searchNearbyPlaces(
  latitude: number,
  longitude: number,
  limit = 8
): Promise<{
  places: NearbyDocumentedPlace[];
  sourceUrl: string;
  retrievedAt: string;
}> {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('list', 'geosearch');
  url.searchParams.set('gscoord', `${latitude}|${longitude}`);
  url.searchParams.set('gsradius', '10000');
  url.searchParams.set('gslimit', String(Math.min(Math.max(limit, 1), 15)));
  url.searchParams.set('format', 'json');

  const data = await fetchAllowlistedJson<WikipediaGeoSearchResponse>(url.toString(), {
    provider: 'Wikipedia GeoSearch API',
    timeoutMs: 8000,
    retries: 1,
  });

  const items = data.query?.geosearch ?? [];
  const places: NearbyDocumentedPlace[] = items.map((item) => ({
    pageId: item.pageid,
    name: item.title,
    latitude: item.lat,
    longitude: item.lon,
    distanceMeters: Math.round(item.dist),
    classification: 'nearby documented place',
    sourceUrl: `https://en.wikipedia.org/?curid=${item.pageid}`,
  }));

  return {
    places,
    sourceUrl: url.toString(),
    retrievedAt: new Date().toISOString(),
  };
}
