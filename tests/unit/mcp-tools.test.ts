import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CreateTravelItineraryInputSchema,
  GetTravelWeatherInputSchema,
  SearchDestinationInputSchema,
} from '../../mcp-server/src/schemas/travel.js';
import { runSearchDestination } from '../../mcp-server/src/tools/destination.js';
import { runGetTravelWeather } from '../../mcp-server/src/tools/weather.js';
import { runCreateTravelItinerary } from '../../mcp-server/src/tools/itinerary.js';

function futureDate(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10);
}

describe('MCP Tool Schemas & Validation', () => {
  it('rejects empty or overly long destination names', () => {
    expect(() => SearchDestinationInputSchema.parse({ destination: '' })).toThrow();
    expect(() => SearchDestinationInputSchema.parse({ destination: 'A'.repeat(121) })).toThrow();
  });

  it('rejects invalid latitude/longitude and endDate before startDate', () => {
    expect(() =>
      GetTravelWeatherInputSchema.parse({
        latitude: 95,
        longitude: 73.8,
        startDate: futureDate(1),
        endDate: futureDate(2),
      })
    ).toThrow();

    expect(() =>
      GetTravelWeatherInputSchema.parse({
        latitude: 15.49,
        longitude: 73.82,
        startDate: futureDate(5),
        endDate: futureDate(2),
      })
    ).toThrow();
  });

  it('rejects negative budget and invalid traveler count', () => {
    expect(() =>
      CreateTravelItineraryInputSchema.parse({
        destination: 'Goa',
        startDate: futureDate(1),
        days: 3,
        travelers: 2,
        budget: -100,
      })
    ).toThrow();

    expect(() =>
      CreateTravelItineraryInputSchema.parse({
        destination: 'Goa',
        startDate: futureDate(1),
        days: 3,
        travelers: 25,
        budget: 15000,
      })
    ).toThrow();
  });
});

describe('MCP Tools with Mocked External APIs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves destination and nearby documented places', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('geocoding-api.open-meteo.com')) {
        return new Response(
          JSON.stringify({
            results: [
              {
                id: 1,
                name: 'Panaji',
                latitude: 15.49,
                longitude: 73.82,
                country: 'India',
                country_code: 'IN',
                admin1: 'Goa',
                timezone: 'Asia/Kolkata',
                population: 114000,
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          query: {
            geosearch: [
              { pageid: 101, title: 'Basilica of Bom Jesus', lat: 15.5, lon: 73.91, dist: 9200 },
            ],
          },
        }),
        { status: 200 }
      );
    });

    const res = await runSearchDestination({ destination: 'Goa', countryCode: 'IN', limit: 5 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.status).toBe('resolved');
    expect(res.nearbyPlaces[0].classification).toBe('nearby documented place');
  });

  it('returns ambiguous status when multiple cities match without countryCode', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            { id: 1, name: 'Springfield', latitude: 39.8, longitude: -89.6, country: 'United States', country_code: 'US', admin1: 'Illinois', population: 114000 },
            { id: 2, name: 'Springfield', latitude: 37.2, longitude: -93.2, country: 'United States', country_code: 'US', admin1: 'Missouri', population: 169000 },
          ],
        }),
        { status: 200 }
      )
    );

    const res = await runSearchDestination({ destination: 'Springfield' });
    expect(res.status).toBe('ambiguous');
    expect(res.candidates.length).toBe(2);
  });

  it('returns forecastStatus unavailable for dates outside 16-day horizon', async () => {
    const res = await runGetTravelWeather({
      latitude: 15.49,
      longitude: 73.82,
      startDate: futureDate(40),
      endDate: futureDate(42),
    });
    expect(res.forecastStatus).toBe('unavailable');
    expect(res.daily).toEqual([]);
  });

  it('maintains exact budget arithmetic and emits warning for tight budgets', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('geocoding-api.open-meteo.com')) {
        return new Response(
          JSON.stringify({
            results: [
              {
                id: 1,
                name: 'Goa',
                latitude: 15.49,
                longitude: 73.82,
                country: 'India',
                country_code: 'IN',
                admin1: 'Goa',
                timezone: 'Asia/Kolkata',
                population: 500000,
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (s.includes('en.wikipedia.org')) {
        return new Response(
          JSON.stringify({
            query: {
              geosearch: [
                { pageid: 101, title: 'Fort Aguada', lat: 15.49, lon: 73.77, dist: 5100 },
                { pageid: 102, title: 'Miramar Beach', lat: 15.48, lon: 73.81, dist: 1500 },
              ],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          timezone: 'Asia/Kolkata',
          daily: {
            time: [futureDate(1), futureDate(2)],
            weather_code: [0, 65],
            temperature_2m_min: [24, 23],
            temperature_2m_max: [32, 29],
            precipitation_probability_max: [10, 85],
            wind_speed_10m_max: [12, 25],
          },
        }),
        { status: 200 }
      );
    });

    const tight = await runCreateTravelItinerary({
      destination: 'Goa',
      countryCode: 'IN',
      startDate: futureDate(1),
      days: 2,
      travelers: 2,
      budget: 1500,
      currency: 'INR',
      travelStyle: 'budget',
      interests: ['beaches'],
    });

    expect(tight.status).toBe('generated');
    if (tight.status === 'generated') {
      const c = tight.budget.categories;
      const sum = c.accommodation + c.transportation + c.food + c.activities + c.emergencyReserve;
      expect(sum).toBe(tight.budget.totalEstimatedExpenses);
      expect(tight.budget.totalEstimatedExpenses + tight.budget.remainingBudget).toBe(1500);
      expect(tight.budget.budgetWarning).toBeTruthy();
      expect(tight.itinerary[1].weather.recommendedActivityType).toBe('indoor');
    }
  });

  it('handles external API timeout gracefully', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    });

    await expect(runSearchDestination({ destination: 'Goa' })).rejects.toThrow(/timed out/i);
  });
});
