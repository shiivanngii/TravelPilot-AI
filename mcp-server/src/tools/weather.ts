import { GetTravelWeatherInputSchema, type GetTravelWeatherInput } from '../schemas/travel.js';
import { getWeatherForecast } from '../providers/weather.js';

export async function runGetTravelWeather(rawInput: unknown) {
  const input: GetTravelWeatherInput = GetTravelWeatherInputSchema.parse(rawInput);

  const startMs = Date.parse(`${input.startDate}T00:00:00Z`);
  const endMs = Date.parse(`${input.endDate}T00:00:00Z`);
  const spanDays = Math.round((endMs - startMs) / 86_400_000) + 1;

  if (spanDays > 16) {
    return {
      forecastStatus: 'unavailable' as const,
      latitude: input.latitude,
      longitude: input.longitude,
      timezone: 'UTC',
      startDate: input.startDate,
      endDate: input.endDate,
      daily: [],
      unavailableReason: `Requested range spans ${spanDays} days, which exceeds the 16-day maximum forecast span.`,
      source: 'Open-Meteo Forecast API',
      sourceUrl: 'https://open-meteo.com/en/docs',
      retrievedAt: new Date().toISOString(),
    };
  }

  return getWeatherForecast(input.latitude, input.longitude, input.startDate, input.endDate);
}
