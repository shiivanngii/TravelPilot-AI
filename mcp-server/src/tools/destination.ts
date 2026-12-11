import { SearchDestinationInputSchema, type SearchDestinationInput } from '../schemas/travel.js';
import { searchGeocoding } from '../providers/geocoding.js';
import { searchNearbyPlaces } from '../providers/wikipedia.js';

export async function runSearchDestination(rawInput: unknown) {
  const input: SearchDestinationInput = SearchDestinationInputSchema.parse(rawInput);
  const geo = await searchGeocoding(input.destination, input.countryCode);

  if (geo.candidates.length === 0) {
    return {
      status: 'not_found' as const,
      query: input.destination,
      countryCode: input.countryCode ?? null,
      message: `No matching destination found for "${input.destination}"${
        input.countryCode ? ` in country ${input.countryCode}` : ''
      }. Try a broader city or region name.`,
      candidates: [],
      nearbyPlaces: [],
      sources: [geo.sourceUrl],
      retrievedAt: geo.retrievedAt,
      limitations: ['Open-Meteo Geocoding returned zero results for this query.'],
    };
  }

  if (geo.ambiguous || !geo.selected) {
    return {
      status: 'ambiguous' as const,
      query: input.destination,
      message: `Multiple locations match "${input.destination}". Please clarify by specifying a 2-letter countryCode (e.g., ${geo.candidates
        .slice(0, 3)
        .map((c) => `${c.name}, ${c.country} (${c.countryCode})`)
        .join('; ')}).`,
      candidates: geo.candidates.map((c) => ({
        name: c.name,
        country: c.country,
        countryCode: c.countryCode,
        region: c.region,
        latitude: c.latitude,
        longitude: c.longitude,
        timezone: c.timezone,
        population: c.population ?? null,
      })),
      nearbyPlaces: [],
      sources: [geo.sourceUrl],
      retrievedAt: geo.retrievedAt,
      limitations: [
        'Destination name matched multiple distinct regions/countries; nearby places are withheld until clarified.',
      ],
    };
  }

  const selected = geo.selected;
  const nearby = await searchNearbyPlaces(selected.latitude, selected.longitude, input.limit);

  const limitations: string[] = [
    'Nearby places are sourced from Wikipedia GeoSearch (10 km radius) and labeled as nearby documented places rather than verified commercial tourist attractions or open-hours listings.',
  ];
  if (nearby.places.length === 0) {
    limitations.push('No Wikipedia-documented places were found within 10 km of the resolved coordinates.');
  }

  return {
    status: 'resolved' as const,
    destination: {
      name: selected.name,
      country: selected.country,
      countryCode: selected.countryCode,
      region: selected.region,
      latitude: selected.latitude,
      longitude: selected.longitude,
      timezone: selected.timezone,
    },
    interestsRequested: input.interests,
    nearbyPlaces: nearby.places,
    otherCandidates: geo.candidates.slice(1, 4).map((c) => ({
      name: c.name,
      country: c.country,
      countryCode: c.countryCode,
      region: c.region,
    })),
    sources: [geo.sourceUrl, nearby.sourceUrl],
    retrievedAt: nearby.retrievedAt,
    limitations,
  };
}
