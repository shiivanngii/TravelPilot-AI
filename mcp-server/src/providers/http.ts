const ALLOWED_HOSTS = new Set([
  'geocoding-api.open-meteo.com',
  'api.open-meteo.com',
  'en.wikipedia.org',
]);

export class ExternalApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly provider?: string
  ) {
    super(message);
    this.name = 'ExternalApiError';
  }
}

export interface FetchOptions {
  timeoutMs?: number;
  retries?: number;
  provider?: string;
}

export async function fetchAllowlistedJson<T>(
  rawUrl: string,
  options: FetchOptions = {}
): Promise<T> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new ExternalApiError(
      `Blocked request to non-allowlisted host: ${parsed.hostname}`,
      403,
      options.provider
    );
  }

  const timeoutMs = options.timeoutMs ?? 8000;
  const maxRetries = options.retries ?? 1;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(parsed.toString(), {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'TravelPilotAI/1.0 (Academic MCP Capstone Project)',
        },
      });

      if (response.status === 429) {
        throw new ExternalApiError(
          `${options.provider ?? parsed.hostname} rate limit exceeded (HTTP 429). Please retry shortly.`,
          429,
          options.provider
        );
      }

      if (!response.ok) {
        const isServerErr = response.status >= 500;
        const err = new ExternalApiError(
          `${options.provider ?? parsed.hostname} returned HTTP ${response.status}`,
          response.status,
          options.provider
        );
        if (isServerErr && attempt < maxRetries) {
          lastError = err;
          continue;
        }
        throw err;
      }

      return (await response.json()) as T;
    } catch (err) {
      if (err instanceof ExternalApiError) {
        if (err.statusCode && err.statusCode < 500) {
          throw err;
        }
        lastError = err;
      } else if (err instanceof Error && err.name === 'AbortError') {
        lastError = new ExternalApiError(
          `Request to ${options.provider ?? parsed.hostname} timed out after ${timeoutMs}ms.`,
          504,
          options.provider
        );
      } else {
        lastError = new ExternalApiError(
          `Network error contacting ${options.provider ?? parsed.hostname}: ${
            err instanceof Error ? err.message : String(err)
          }`,
          502,
          options.provider
        );
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new ExternalApiError('Unknown external API error', 502, options.provider);
}
