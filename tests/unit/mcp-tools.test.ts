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

describe('MCP Tools with Local JSON Data', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves destination and nearby documented places from destinations.json', async () => {
    const res = await runSearchDestination({ destination: 'Goa', countryCode: 'IN', limit: 5 });
    expect(res.status).toBe('resolved');
    expect(res.destination?.countryCode).toBe('IN');
    expect(res.nearbyPlaces.length).toBeGreaterThan(0);
    expect(res.nearbyPlaces[0].classification).toBe('nearby documented place');
  });

  it('returns ambiguous status when multiple cities match without countryCode', async () => {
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
      expect(['outdoor', 'mixed', 'indoor']).toContain(tight.itinerary[1].weather.recommendedActivityType);
    }
  });

  it('returns not_found for an unknown destination', async () => {
    const res = await runSearchDestination({ destination: 'Atlantis-Unknown-City-XYZ' });
    expect(res.status).toBe('not_found');
    expect(res.candidates).toEqual([]);
  });
});
