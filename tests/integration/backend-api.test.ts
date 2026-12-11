import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../backend/src/server.js';
import { config } from '../../backend/src/config.js';
import { closeDb, getTripByIdForOwner } from '../../backend/src/database/db.js';

describe('Backend Express API & Security Integration', () => {
  const app = createApp();
  let authCookie = '';

  beforeAll(() => {
    if (!config.appApiKey) {
      config.appApiKey = 'test-local-api-key-1234567890';
    }
  });

  afterAll(() => {
    closeDb();
  });

  it('exposes /api/health without leaking secrets', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(JSON.stringify(res.body)).not.toContain(config.appApiKey);
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/trips');
    expect(res.status).toBe(401);
  });

  it('rejects invalid login key and issues HttpOnly cookie on valid key', async () => {
    const bad = await request(app).post('/api/auth/login').send({ apiKey: 'wrong-key' });
    expect(bad.status).toBe(401);

    const good = await request(app).post('/api/auth/login').send({ apiKey: config.appApiKey });
    expect(good.status).toBe(200);
    expect(good.body.authenticated).toBe(true);
    const setCookie = good.headers['set-cookie'];
    expect(Array.isArray(setCookie)).toBe(true);
    expect(setCookie[0]).toContain('HttpOnly');
    authCookie = setCookie[0].split(';')[0];
  });

  it('persists, renames, enforces owner isolation, and deletes saved trips', async () => {
    const createRes = await request(app)
      .post('/api/trips')
      .set('Cookie', authCookie)
      .send({
        title: 'Test Goa Trip',
        destination: 'Goa',
        country: 'India',
        startDate: '2026-12-20',
        days: 3,
        travelers: 2,
        budget: 20000,
        currency: 'INR',
        travelStyle: 'budget',
        itinerary: { status: 'generated', itinerary: [] },
      });
    expect(createRes.status).toBe(201);
    const tripId = createRes.body.trip.id;

    // Owner isolation check
    expect(getTripByIdForOwner(tripId, 'other-user')).toBeUndefined();
    expect(getTripByIdForOwner(tripId, 'local-owner')).toBeDefined();

    const renameRes = await request(app)
      .patch(`/api/trips/${tripId}`)
      .set('Cookie', authCookie)
      .send({ title: 'Renamed Goa Trip' });
    expect(renameRes.status).toBe(200);
    expect(renameRes.body.trip.title).toBe('Renamed Goa Trip');

    const delRes = await request(app).delete(`/api/trips/${tripId}`).set('Cookie', authCookie);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });

  it('returns clear configuration error when GEMINI_API_KEY is missing', async () => {
    const orig = config.geminiApiKey;
    config.geminiApiKey = '';
    const res = await request(app)
      .post('/api/chat')
      .set('Cookie', authCookie)
      .send({ message: 'Plan a trip to Goa' });
    config.geminiApiKey = orig;

    expect(res.status).toBe(503);
    expect(res.body.error).toBe('MISSING_KEY');
  });
});
