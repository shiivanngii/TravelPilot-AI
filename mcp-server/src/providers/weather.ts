import { fetchAllowlistedJson } from './http.js';

export interface DailyWeatherForecast {
  date: string;
  minTempC: number;
  maxTempC: number;
  rainProbabilityPercent: number | null;
  weatherCode: number;
  condition: string;
  windSpeedMaxKmh: number;
  recommendedActivityType: 'outdoor' | 'mixed' | 'indoor';
  advisory: string;
}

export interface WeatherResult {
  forecastStatus: 'available' | 'partial' | 'unavailable';
  latitude: number;
  longitude: number;
  timezone: string;
  startDate: string;
  endDate: string;
  daily: DailyWeatherForecast[];
  unavailableReason?: string;
  source: string;
  sourceUrl: string;
  retrievedAt: string;
}

interface OpenMeteoForecastResponse {
  timezone?: string;
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: Array<number | null>;
    wind_speed_10m_max: number[];
  };
}

function describeWmoCode(code: number): string {
  const map: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Severe thunderstorm with hail',
  };
  return map[code] ?? `Weather code ${code}`;
}

function classifyActivity(
  code: number,
  rainProb: number | null,
  windKmh: number,
  maxTempC: number
): { type: 'outdoor' | 'mixed' | 'indoor'; advisory: string } {
  if (code >= 63 || (rainProb !== null && rainProb >= 70) || windKmh >= 45) {
    return {
      type: 'indoor',
      advisory: 'High rain or wind risk; prioritize museums, markets, cafes, or covered heritage sites.',
    };
  }
  if (code >= 51 || (rainProb !== null && rainProb >= 40) || maxTempC >= 37) {
    return {
      type: 'mixed',
      advisory:
        maxTempC >= 37
          ? 'High daytime heat; schedule outdoor sightseeing early morning or evening and indoor stops midday.'
          : 'Moderate rain chance; keep a flexible indoor backup for afternoon hours.',
    };
  }
  return {
    type: 'outdoor',
    advisory: 'Favorable conditions for outdoor sightseeing, walking tours, and viewpoints.',
  };
}

export async function getWeatherForecast(
  latitude: number,
  longitude: number,
  startDate: string,
  endDate: string
): Promise<WeatherResult> {
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const maxDateObj = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 15));
  const maxForecastDate = maxDateObj.toISOString().slice(0, 10);

  const retrievedAt = now.toISOString();
  const baseUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=auto`;

  if (endDate < todayUtc || startDate > maxForecastDate) {
    return {
      forecastStatus: 'unavailable',
      latitude,
      longitude,
      timezone: 'UTC',
      startDate,
      endDate,
      daily: [],
      unavailableReason: `Requested dates (${startDate} to ${endDate}) fall outside Open-Meteo's supported 16-day forecast window (${todayUtc} to ${maxForecastDate}).`,
      source: 'Open-Meteo Forecast API',
      sourceUrl: baseUrl,
      retrievedAt,
    };
  }

  const clampedStart = startDate < todayUtc ? todayUtc : startDate;
  const clampedEnd = endDate > maxForecastDate ? maxForecastDate : endDate;

  const url = `${baseUrl}&start_date=${clampedStart}&end_date=${clampedEnd}`;
  const data = await fetchAllowlistedJson<OpenMeteoForecastResponse>(url, {
    provider: 'Open-Meteo Forecast API',
    timeoutMs: 8000,
    retries: 1,
  });

  const times = data.daily?.time ?? [];
  const daily: DailyWeatherForecast[] = times.map((date, idx) => {
    const code = data.daily!.weather_code[idx] ?? 0;
    const minTempC = data.daily!.temperature_2m_min[idx] ?? 0;
    const maxTempC = data.daily!.temperature_2m_max[idx] ?? 0;
    const rainProb = data.daily!.precipitation_probability_max?.[idx] ?? null;
    const windSpeedMaxKmh = data.daily!.wind_speed_10m_max[idx] ?? 0;
    const { type, advisory } = classifyActivity(code, rainProb, windSpeedMaxKmh, maxTempC);

    return {
      date,
      minTempC,
      maxTempC,
      rainProbabilityPercent: rainProb,
      weatherCode: code,
      condition: describeWmoCode(code),
      windSpeedMaxKmh,
      recommendedActivityType: type,
      advisory,
    };
  });

  const isPartial = clampedStart !== startDate || clampedEnd !== endDate;

  return {
    forecastStatus: daily.length === 0 ? 'unavailable' : isPartial ? 'partial' : 'available',
    latitude,
    longitude,
    timezone: data.timezone ?? 'UTC',
    startDate,
    endDate,
    daily,
    unavailableReason: isPartial
      ? `Only dates between ${clampedStart} and ${clampedEnd} are within Open-Meteo's 16-day forecast horizon.`
      : undefined,
    source: 'Open-Meteo Forecast API',
    sourceUrl: url,
    retrievedAt,
  };
}
