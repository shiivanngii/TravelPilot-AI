import { CreateTravelItineraryInputSchema, type CreateTravelItineraryInput } from '../schemas/travel.js';
import { searchGeocoding } from '../providers/geocoding.js';
import { searchNearbyPlaces, type NearbyDocumentedPlace } from '../providers/wikipedia.js';
import { getWeatherForecast, type DailyWeatherForecast } from '../providers/weather.js';

const STYLE_WEIGHTS: Record<
  CreateTravelItineraryInput['travelStyle'],
  { accommodation: number; transportation: number; food: number; activities: number; emergencyReserve: number }
> = {
  budget: { accommodation: 0.34, transportation: 0.20, food: 0.23, activities: 0.13, emergencyReserve: 0.10 },
  'mid-range': { accommodation: 0.38, transportation: 0.18, food: 0.22, activities: 0.14, emergencyReserve: 0.08 },
  luxury: { accommodation: 0.45, transportation: 0.15, food: 0.20, activities: 0.12, emergencyReserve: 0.08 },
  adventure: { accommodation: 0.28, transportation: 0.22, food: 0.20, activities: 0.20, emergencyReserve: 0.10 },
  family: { accommodation: 0.36, transportation: 0.18, food: 0.24, activities: 0.14, emergencyReserve: 0.08 },
  relaxation: { accommodation: 0.42, transportation: 0.14, food: 0.22, activities: 0.14, emergencyReserve: 0.08 },
  solo: { accommodation: 0.32, transportation: 0.20, food: 0.23, activities: 0.15, emergencyReserve: 0.10 },
};

// Approximate minimum daily per-person planning threshold in INR, plus rough FX units per INR
const INR_PER_UNIT: Record<string, number> = {
  INR: 1,
  USD: 85,
  EUR: 92,
  GBP: 108,
  JPY: 0.56,
  AUD: 55,
  CAD: 61,
  SGD: 63,
  THB: 2.5,
  AED: 23,
};

function addDays(dateStr: string, offset: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

function buildBudgetBreakdown(
  totalBudget: number,
  currency: string,
  days: number,
  travelers: number,
  travelStyle: CreateTravelItineraryInput['travelStyle']
) {
  const weights = STYLE_WEIGHTS[travelStyle];
  // Reserve 5% unallocated buffer if budget is comfortable, or allocate 100% if tight
  const plannedTarget = Math.round(totalBudget * 0.95);

  const accommodation = Math.floor(plannedTarget * weights.accommodation);
  const transportation = Math.floor(plannedTarget * weights.transportation);
  const food = Math.floor(plannedTarget * weights.food);
  const activities = Math.floor(plannedTarget * weights.activities);
  const emergencyReserve = Math.max(
    0,
    plannedTarget - (accommodation + transportation + food + activities)
  );

  const totalEstimatedExpenses =
    accommodation + transportation + food + activities + emergencyReserve;
  const remainingBudget = totalBudget - totalEstimatedExpenses;

  const rate = INR_PER_UNIT[currency] ?? 85;
  const minPerPersonDayInr = travelStyle === 'luxury' ? 6000 : travelStyle === 'mid-range' ? 2500 : 1000;
  const recommendedMinInCurrency = Math.ceil((minPerPersonDayInr * days * travelers) / rate);

  const isTight = totalBudget < recommendedMinInCurrency;
  const warning = isTight
    ? `Budget (${currency} ${totalBudget.toLocaleString()}) is below the typical planning baseline (~${currency} ${recommendedMinInCurrency.toLocaleString()} for ${travelers} traveler(s) × ${days} day(s) in ${travelStyle} style). Consider reducing trip duration, choosing shared/hostel stays, using public transit, or increasing the budget.`
    : null;

  return {
    currency,
    totalBudget,
    isPlanningEstimate: true,
    estimateDisclaimer:
      'All expense figures are planning estimates for budgeting only — not verified live hotel, flight, or market prices.',
    categories: {
      accommodation,
      transportation,
      food,
      activities,
      emergencyReserve,
    },
    totalEstimatedExpenses,
    remainingBudget,
    budgetWarning: warning,
    recommendedMinimumBudget: isTight ? recommendedMinInCurrency : null,
  };
}

function buildActivitySlot(
  slot: 'morning' | 'afternoon' | 'evening',
  place: NearbyDocumentedPlace | undefined,
  interests: string[],
  weather: DailyWeatherForecast | undefined,
  destinationName: string,
  travelStyle: string
) {
  const interestText = interests.length > 0 ? interests.join(', ') : 'local sightseeing';
  const isIndoor = weather?.recommendedActivityType === 'indoor';
  const isMixed = weather?.recommendedActivityType === 'mixed';

  if (slot === 'morning') {
    if (place) {
      return {
        title: `Explore ${place.name}`,
        description: `Visit ${place.name} (${(place.distanceMeters / 1000).toFixed(1)} km from ${destinationName} center). Focus on ${interestText} in ${travelStyle} style.`,
        locationName: place.name,
        distanceMeters: place.distanceMeters,
        sourceUrl: place.sourceUrl,
        setting: isIndoor ? 'indoor-preferred' : 'outdoor',
      };
    }
    return {
      title: `${destinationName} Morning Orientation Walk`,
      description: `Start with a local neighborhood walk and breakfast aligned with ${interestText}.`,
      locationName: destinationName,
      distanceMeters: null,
      sourceUrl: null,
      setting: isIndoor ? 'indoor-preferred' : 'outdoor',
    };
  }

  if (slot === 'afternoon') {
    if (isIndoor) {
      return {
        title: `Indoor Cultural & Culinary Stop in ${destinationName}`,
        description: `Weather indicates possible rain/wind (${weather?.condition}). Prioritize covered markets, museums, or local dining.`,
        locationName: place ? place.name : destinationName,
        distanceMeters: place ? place.distanceMeters : null,
        sourceUrl: place ? place.sourceUrl : null,
        setting: 'indoor',
      };
    }
    if (place) {
      return {
        title: `Afternoon Visit: ${place.name}`,
        description: `${
          isMixed ? 'Keep a covered cafe backup nearby due to changeable weather. ' : ''
        }Explore ${place.name} (~${(place.distanceMeters / 1000).toFixed(1)} km away) and nearby local eateries.`,
        locationName: place.name,
        distanceMeters: place.distanceMeters,
        sourceUrl: place.sourceUrl,
        setting: isMixed ? 'mixed' : 'outdoor',
      };
    }
    return {
      title: `${destinationName} Local Heritage & Food Exploration`,
      description: `Afternoon culinary sampling and local market visit tailored to ${travelStyle} pacing.`,
      locationName: destinationName,
      distanceMeters: null,
      sourceUrl: null,
      setting: 'mixed',
    };
  }

  return {
    title: `Evening Leisure & Dinner in ${destinationName}`,
    description: `Unwind with regional cuisine and an evening stroll${
      place ? ` near ${place.name}` : ''
    }, keeping within daily food and transport estimates.`,
    locationName: place ? place.name : destinationName,
    distanceMeters: place ? place.distanceMeters : null,
    sourceUrl: place ? place.sourceUrl : null,
    setting: isIndoor ? 'indoor' : 'mixed',
  };
}

export async function runCreateTravelItinerary(rawInput: unknown) {
  const input: CreateTravelItineraryInput = CreateTravelItineraryInputSchema.parse(rawInput);

  const geo = await searchGeocoding(input.destination, input.countryCode);
  if (geo.candidates.length === 0) {
    return {
      status: 'destination_not_found' as const,
      message: `Could not resolve destination "${input.destination}". Please check the spelling or provide a major nearby city.`,
      sources: [geo.sourceUrl],
      retrievedAt: geo.retrievedAt,
    };
  }

  if (geo.ambiguous || !geo.selected) {
    return {
      status: 'ambiguous_destination' as const,
      message: `Destination "${input.destination}" matched multiple locations. Please specify countryCode to generate an itinerary.`,
      candidates: geo.candidates.slice(0, 5),
      sources: [geo.sourceUrl],
      retrievedAt: geo.retrievedAt,
    };
  }

  const dest = geo.selected;
  const endDate = addDays(input.startDate, input.days - 1);

  const [nearby, weather] = await Promise.all([
    searchNearbyPlaces(dest.latitude, dest.longitude, Math.min(15, Math.max(8, input.days * 2))),
    getWeatherForecast(dest.latitude, dest.longitude, input.startDate, endDate),
  ]);

  const weatherByDate = new Map(weather.daily.map((d) => [d.date, d]));
  const budgetBreakdown = buildBudgetBreakdown(
    input.budget,
    input.currency,
    input.days,
    input.travelers,
    input.travelStyle
  );

  const places = nearby.places;
  const dayPlans = Array.from({ length: input.days }, (_, idx) => {
    const date = addDays(input.startDate, idx);
    const dayWeather = weatherByDate.get(date);
    const morningPlace = places.length > 0 ? places[(idx * 2) % places.length] : undefined;
    const afternoonPlace = places.length > 1 ? places[(idx * 2 + 1) % places.length] : places[0];
    const eveningPlace = places.length > 2 ? places[(idx * 2 + 2) % places.length] : undefined;

    return {
      dayNumber: idx + 1,
      date,
      theme:
        idx === 0
          ? `Arrival & ${dest.name} Orientation`
          : idx === input.days - 1
          ? `Local Highlights & Departure Prep`
          : `Day ${idx + 1}: ${input.interests[idx % Math.max(1, input.interests.length)] ?? dest.name} Discovery`,
      weather: dayWeather
        ? {
            available: true,
            condition: dayWeather.condition,
            minTempC: dayWeather.minTempC,
            maxTempC: dayWeather.maxTempC,
            rainProbabilityPercent: dayWeather.rainProbabilityPercent,
            windSpeedMaxKmh: dayWeather.windSpeedMaxKmh,
            recommendedActivityType: dayWeather.recommendedActivityType,
            advisory: dayWeather.advisory,
          }
        : {
            available: false,
            note: weather.unavailableReason ?? 'Forecast unavailable for this date.',
          },
      morning: buildActivitySlot('morning', morningPlace, input.interests, dayWeather, dest.name, input.travelStyle),
      afternoon: buildActivitySlot('afternoon', afternoonPlace, input.interests, dayWeather, dest.name, input.travelStyle),
      evening: buildActivitySlot('evening', eveningPlace, input.interests, dayWeather, dest.name, input.travelStyle),
      weatherAlternative:
        dayWeather?.recommendedActivityType === 'indoor'
          ? 'Already prioritized indoor activities due to weather forecast.'
          : 'If unexpected rain occurs, swap outdoor sightseeing for local museums, covered bazaars, or a regional food tour.',
    };
  });

  const limitations = [
    'Expense categories are planning estimates, not live hotel, flight, or ticket prices.',
    'Nearby places are sourced from Wikipedia GeoSearch (10 km radius) and do not include live opening hours or ticket availability.',
  ];
  if (weather.forecastStatus !== 'available') {
    limitations.push(
      weather.unavailableReason ??
        'Weather forecast was partially or completely unavailable for the selected dates.'
    );
  }

  return {
    status: 'generated' as const,
    tripSummary: {
      destination: dest.name,
      country: dest.country,
      countryCode: dest.countryCode,
      region: dest.region,
      latitude: dest.latitude,
      longitude: dest.longitude,
      timezone: dest.timezone,
      startDate: input.startDate,
      endDate,
      days: input.days,
      travelers: input.travelers,
      travelStyle: input.travelStyle,
      interests: input.interests,
    },
    budget: budgetBreakdown,
    weatherSummary: {
      forecastStatus: weather.forecastStatus,
      unavailableReason: weather.unavailableReason ?? null,
      daysCovered: weather.daily.length,
    },
    recommendedPlaces: places,
    itinerary: dayPlans,
    sources: [geo.sourceUrl, nearby.sourceUrl, weather.sourceUrl],
    limitations,
    generatedAt: new Date().toISOString(),
  };
}
