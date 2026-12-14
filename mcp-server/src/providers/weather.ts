import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEATHER_JSON_PATH = path.resolve(__dirname, '../../data/weather.json');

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

interface WeatherPatternDay {
  minTempC: number;
  maxTempC: number;
  rainProbabilityPercent: number | null;
  weatherCode: number;
  windSpeedMaxKmh: number;
}

interface WeatherJsonFile {
  profiles: Array<{
    destinationId: number;
    name: string;
    latitude: number;
    longitude: number;
    timezone: string;
    pattern: WeatherPatternDay[];
  }>;
  defaultPattern: WeatherPatternDay[];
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

function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  for (let d = new Date(start); d <= end && dates.length < 16; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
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
  const sourceUrl = 'local://mcp-server/data/weather.json';

  if (endDate < todayUtc || startDate > maxForecastDate) {
    return {
      forecastStatus: 'unavailable',
      latitude,
      longitude,
      timezone: 'UTC',
      startDate,
      endDate,
      daily: [],
      unavailableReason: `Requested dates (${startDate} to ${endDate}) fall outside the supported 16-day forecast window (${todayUtc} to ${maxForecastDate}).`,
      source: 'Local Weather JSON Dataset',
      sourceUrl,
      retrievedAt,
    };
  }

  const raw = await fs.readFile(WEATHER_JSON_PATH, 'utf8');
  const weatherData = JSON.parse(raw) as WeatherJsonFile;

  let matchedProfile = weatherData.profiles[0];
  let bestScore = Infinity;
  for (const profile of weatherData.profiles) {
    const score = Math.hypot(profile.latitude - latitude, profile.longitude - longitude);
    if (score < bestScore) {
      bestScore = score;
      matchedProfile = profile;
    }
  }

  const useProfile = bestScore < 1.5 && matchedProfile;
  const pattern = useProfile ? matchedProfile.pattern : weatherData.defaultPattern;
  const timezone = useProfile ? matchedProfile.timezone : 'UTC';

  const clampedStart = startDate < todayUtc ? todayUtc : startDate;
  const clampedEnd = endDate > maxForecastDate ? maxForecastDate : endDate;
  const dates = enumerateDates(clampedStart, clampedEnd);

  const daily: DailyWeatherForecast[] = dates.map((date, idx) => {
    const p = pattern[idx % pattern.length];
    const { type, advisory } = classifyActivity(
      p.weatherCode,
      p.rainProbabilityPercent,
      p.windSpeedMaxKmh,
      p.maxTempC
    );
    return {
      date,
      minTempC: p.minTempC,
      maxTempC: p.maxTempC,
      rainProbabilityPercent: p.rainProbabilityPercent,
      weatherCode: p.weatherCode,
      condition: describeWmoCode(p.weatherCode),
      windSpeedMaxKmh: p.windSpeedMaxKmh,
      recommendedActivityType: type,
      advisory,
    };
  });

  const isPartial = clampedStart !== startDate || clampedEnd !== endDate;

  return {
    forecastStatus: daily.length === 0 ? 'unavailable' : isPartial ? 'partial' : 'available',
    latitude,
    longitude,
    timezone,
    startDate,
    endDate,
    daily,
    unavailableReason: isPartial
      ? `Only dates between ${clampedStart} and ${clampedEnd} are within the 16-day forecast horizon.`
      : undefined,
    source: 'Local Weather JSON Dataset',
    sourceUrl,
    retrievedAt,
  };
}
