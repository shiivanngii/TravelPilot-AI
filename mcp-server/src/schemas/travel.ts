import { z } from 'zod';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const SearchDestinationInputSchema = z.object({
  destination: z
    .string()
    .trim()
    .min(2, 'Destination must be at least 2 characters.')
    .max(120, 'Destination must be at most 120 characters.'),
  countryCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, 'countryCode must be a 2-letter ISO code (e.g., IN, US, FR).')
    .transform((v) => v.toUpperCase())
    .optional(),
  interests: z
    .array(z.string().trim().min(1).max(40))
    .max(10, 'Maximum 10 interests allowed.')
    .optional()
    .default([]),
  limit: z
    .number()
    .int('limit must be an integer.')
    .min(1, 'limit must be at least 1.')
    .max(15, 'limit must be at most 15.')
    .optional()
    .default(8),
});

export const GetTravelWeatherInputSchema = z
  .object({
    latitude: z.number().finite().min(-90, 'Latitude must be >= -90.').max(90, 'Latitude must be <= 90.'),
    longitude: z.number().finite().min(-180, 'Longitude must be >= -180.').max(180, 'Longitude must be <= 180.'),
    startDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, 'startDate must be a valid YYYY-MM-DD calendar date.'),
    endDate: z
      .string()
      .trim()
      .refine(isValidCalendarDate, 'endDate must be a valid YYYY-MM-DD calendar date.'),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'endDate must be on or after startDate.',
    path: ['endDate'],
  });

export const TRAVEL_STYLES = [
  'budget',
  'mid-range',
  'luxury',
  'adventure',
  'family',
  'relaxation',
  'solo',
] as const;

export const SUPPORTED_CURRENCIES = [
  'INR',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'AUD',
  'CAD',
  'SGD',
  'THB',
  'AED',
] as const;

export const CreateTravelItineraryInputSchema = z.object({
  destination: z
    .string()
    .trim()
    .min(2, 'Destination must be at least 2 characters.')
    .max(120, 'Destination must be at most 120 characters.'),
  countryCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, 'countryCode must be a 2-letter ISO code.')
    .transform((v) => v.toUpperCase())
    .optional(),
  startDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, 'startDate must be a valid YYYY-MM-DD calendar date.'),
  days: z
    .number()
    .int('days must be an integer.')
    .min(1, 'days must be between 1 and 14.')
    .max(14, 'days must be between 1 and 14.'),
  travelers: z
    .number()
    .int('travelers must be an integer.')
    .min(1, 'travelers must be between 1 and 20.')
    .max(20, 'travelers must be between 1 and 20.'),
  budget: z
    .number()
    .finite('budget must be a finite number.')
    .positive('budget must be greater than 0.')
    .max(100_000_000, 'budget exceeds maximum supported limit (100,000,000).'),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'currency must be a 3-letter ISO currency code (e.g., INR, USD, EUR).')
    .default('INR'),
  travelStyle: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.enum(TRAVEL_STYLES))
    .default('budget'),
  interests: z
    .array(z.string().trim().min(1).max(40))
    .max(10, 'Maximum 10 interests allowed.')
    .optional()
    .default([]),
});

export type SearchDestinationInput = z.infer<typeof SearchDestinationInputSchema>;
export type GetTravelWeatherInput = z.infer<typeof GetTravelWeatherInputSchema>;
export type CreateTravelItineraryInput = z.infer<typeof CreateTravelItineraryInputSchema>;
