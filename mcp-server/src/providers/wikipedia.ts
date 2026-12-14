import { loadLocalDestinations } from './geocoding.js';

export interface NearbyDocumentedPlace {
  pageId: number;
  name: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  classification: 'nearby documented place';
  sourceUrl: string;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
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
  const records = await loadLocalDestinations();
  const maxItems = Math.min(Math.max(limit, 1), 15);

  let closest = records[0];
  let bestDist = Infinity;
  for (const rec of records) {
    const d = haversineMeters(latitude, longitude, rec.latitude, rec.longitude);
    if (d < bestDist) {
      bestDist = d;
      closest = rec;
    }
  }

  const places: NearbyDocumentedPlace[] =
    bestDist <= 50_000 && closest
      ? closest.nearbyPlaces.slice(0, maxItems).map((p) => ({
          pageId: p.pageId,
          name: p.name,
          latitude: p.latitude,
          longitude: p.longitude,
          distanceMeters: p.distanceMeters,
          classification: 'nearby documented place',
          sourceUrl: p.sourceUrl,
        }))
      : [];

  return {
    places,
    sourceUrl: 'local://mcp-server/data/destinations.json',
    retrievedAt: new Date().toISOString(),
  };
}
