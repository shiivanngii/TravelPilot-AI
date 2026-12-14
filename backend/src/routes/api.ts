import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z, ZodError } from 'zod';
import { config, redactSecrets } from '../config.js';
import {
  deleteTripForOwner,
  getMcpExecutionStats,
  getTripByIdForOwner,
  insertTrip,
  listRecentMcpLogs,
  listTripsByOwner,
  renameTripForOwner,
} from '../database/db.js';
import {
  type AuthenticatedRequest,
  createSession,
  deleteSession,
  requireAuth,
  SESSION_COOKIE_NAME,
  verifyApiKey,
  verifySessionToken,
} from '../middleware/auth.js';
import { mcpClientService } from '../mcp/mcp-client.js';
import { launchMcpInspector } from '../mcp/inspector-manager.js';
import { GeminiConfigError, runTravelAgent } from '../ai/gemini-agent.js';

export const apiRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'rate_limited', message: 'Too many login attempts. Please wait a minute.' },
});

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty.').max(2000, 'Message too long.'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

const PlanRequestSchema = z.object({
  destination: z.string().trim().min(2).max(120),
  countryCode: z.string().trim().regex(/^[A-Za-z]{2}$/).optional().or(z.literal('')),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(14),
  travelers: z.number().int().min(1).max(20),
  budget: z.number().finite().positive().max(100_000_000),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  travelStyle: z.enum(['budget', 'mid-range', 'luxury', 'adventure', 'family', 'relaxation', 'solo']),
  interests: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
});

const McpCallSchema = z.object({
  toolName: z.string().trim().min(1).max(80),
  arguments: z.record(z.unknown()).optional().default({}),
});

const SaveTripSchema = z.object({
  title: z.string().trim().min(1).max(140),
  destination: z.string().trim().min(1).max(120),
  country: z.string().trim().max(120).nullable().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(14),
  travelers: z.number().int().min(1).max(20),
  budget: z.number().finite().positive(),
  currency: z.string().trim().min(3).max(3),
  travelStyle: z.string().trim().min(1).max(40),
  itinerary: z.unknown(),
});

const RenameTripSchema = z.object({
  title: z.string().trim().min(1).max(140),
});

function handleError(res: Response, err: unknown) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'validation_error',
      message: err.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; '),
    });
  }
  if (err instanceof GeminiConfigError) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
  }
  const message = redactSecrets(err instanceof Error ? err.message : 'Internal server error');
  return res.status(500).json({
    error: 'internal_error',
    message,
  });
}

// Public health check (never returns secrets)
apiRouter.get('/health', (_req, res) => {
  const mcp = mcpClientService.getStatus();
  res.json({
    status: 'ok',
    mcp,
    geminiConfigured: Boolean(config.geminiApiKey),
    geminiModel: config.geminiModel,
    timestamp: new Date().toISOString(),
  });
});

// Authentication
apiRouter.post('/auth/login', loginLimiter, (req, res) => {
  const parsed = z.object({ apiKey: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'validation_error', message: 'Access key is required.' });
  }

  if (!verifyApiKey(parsed.data.apiKey)) {
    return res.status(401).json({
      error: 'invalid_credentials',
      message: 'Invalid application access key.',
    });
  }

  const { token, expiresAt } = createSession('local-owner');
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });

  return res.json({ authenticated: true, ownerId: 'local-owner', expiresAt });
});

apiRouter.post('/auth/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof token === 'string') {
    deleteSession(token);
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ authenticated: false });
});

apiRouter.get('/auth/me', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof token === 'string') {
    const session = verifySessionToken(token);
    if (session) {
      return res.json({ authenticated: true, ownerId: session.ownerId });
    }
  }
  return res.json({ authenticated: false });
});

// Protected routes
apiRouter.use(requireAuth);

apiRouter.post('/chat', async (req: AuthenticatedRequest, res) => {
  try {
    const input = ChatRequestSchema.parse(req.body);
    const result = await runTravelAgent({
      message: input.message,
      history: input.history,
      ownerId: req.ownerId,
    });
    return res.json(result);
  } catch (err) {
    return handleError(res, err);
  }
});

apiRouter.post('/plan', async (req: AuthenticatedRequest, res) => {
  try {
    const input = PlanRequestSchema.parse(req.body);
    const prompt = [
      `Plan a ${input.days}-day trip to ${input.destination}${
        input.countryCode ? ` (${input.countryCode})` : ''
      } starting on ${input.startDate} for ${input.travelers} traveler(s).`,
      `Total budget: ${input.budget} ${input.currency}. Travel style: ${input.travelStyle}.`,
      input.interests.length > 0 ? `Interests: ${input.interests.join(', ')}.` : '',
      'Use create_travel_itinerary (and search_destination / get_travel_weather if helpful) to produce a grounded itinerary with weather advisories and planning budget estimates.',
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const result = await runTravelAgent({
        message: prompt,
        ownerId: req.ownerId,
      });
      return res.json(result);
    } catch (err) {
      if (
        err instanceof GeminiConfigError &&
        (err.code === 'QUOTA_EXCEEDED' || err.code === 'MISSING_KEY' || err.code === 'GEMINI_ERROR')
      ) {
        const trace = await mcpClientService.callTool(
          'create_travel_itinerary',
          {
            destination: input.destination,
            countryCode: input.countryCode,
            startDate: input.startDate,
            days: input.days,
            travelers: input.travelers,
            budget: input.budget,
            currency: input.currency,
            travelStyle: input.travelStyle,
            interests: input.interests,
          },
          req.ownerId
        );
        return res.json({
          reply: `Generated directly via TravelPilot MCP Server (create_travel_itinerary) because Gemini was unavailable (${err.message}).`,
          model: `${config.geminiModel} (MCP direct fallback)`,
          toolTraces: [trace],
          itinerary: trace.status === 'success' ? trace.result : null,
          destination: null,
          weather: null,
        });
      }
      throw err;
    }
  } catch (err) {
    return handleError(res, err);
  }
});

apiRouter.get('/mcp/status', async (_req, res) => {
  try {
    if (mcpClientService.getStatus().state !== 'connected') {
      await mcpClientService.ensureConnected().catch(() => {});
    }
    const stats = getMcpExecutionStats();
    const recentLogs = listRecentMcpLogs(25);
    res.json({
      connection: mcpClientService.getStatus(),
      tools: mcpClientService.getTools(),
      resources: mcpClientService.getResources(),
      stats,
      recentLogs,
      geminiConfigured: Boolean(config.geminiApiKey),
      geminiModel: config.geminiModel,
    });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.post('/mcp/inspector/launch', async (_req, res) => {
  try {
    const url = await launchMcpInspector();
    res.json({ running: true, url });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.post('/mcp/call', async (req: AuthenticatedRequest, res) => {
  try {
    const input = McpCallSchema.parse(req.body);
    const trace = await mcpClientService.callTool(input.toolName, input.arguments, req.ownerId);
    res.json(trace);
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.get('/mcp/resource', async (req, res) => {
  try {
    const uri = z.string().trim().min(1).max(200).parse(req.query.uri);
    const resource = await mcpClientService.readResource(uri);
    res.json(resource);
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.get('/trips', (req: AuthenticatedRequest, res) => {
  try {
    const rows = listTripsByOwner(req.ownerId!);
    res.json({
      trips: rows.map((r) => ({
        ...r,
        itinerary: JSON.parse(r.itinerary_json),
      })),
    });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.post('/trips', (req: AuthenticatedRequest, res) => {
  try {
    const input = SaveTripSchema.parse(req.body);
    const id = crypto.randomUUID();
    const saved = insertTrip({
      id,
      owner_id: req.ownerId!,
      title: input.title,
      destination: input.destination,
      country: input.country ?? null,
      start_date: input.startDate,
      days: input.days,
      travelers: input.travelers,
      budget: input.budget,
      currency: input.currency,
      travel_style: input.travelStyle,
      itinerary_json: JSON.stringify(input.itinerary),
    });
    res.status(201).json({
      trip: { ...saved, itinerary: JSON.parse(saved.itinerary_json) },
    });
  } catch (err) {
    handleError(res, err);
  }
});

apiRouter.get('/trips/:id', (req: AuthenticatedRequest, res) => {
  try {
    const row = getTripByIdForOwner(String(req.params.id), req.ownerId!);
    if (!row) {
      return res.status(404).json({ error: 'not_found', message: 'Trip not found or access denied.' });
    }
    return res.json({ trip: { ...row, itinerary: JSON.parse(row.itinerary_json) } });
  } catch (err) {
    return handleError(res, err);
  }
});

apiRouter.patch('/trips/:id', (req: AuthenticatedRequest, res) => {
  try {
    const input = RenameTripSchema.parse(req.body);
    const updated = renameTripForOwner(String(req.params.id), req.ownerId!, input.title);
    if (!updated) {
      return res.status(404).json({ error: 'not_found', message: 'Trip not found or access denied.' });
    }
    return res.json({ trip: { ...updated, itinerary: JSON.parse(updated.itinerary_json) } });
  } catch (err) {
    return handleError(res, err);
  }
});

apiRouter.delete('/trips/:id', (req: AuthenticatedRequest, res) => {
  try {
    const deleted = deleteTripForOwner(String(req.params.id), req.ownerId!);
    if (!deleted) {
      return res.status(404).json({ error: 'not_found', message: 'Trip not found or access denied.' });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    return handleError(res, err);
  }
});
