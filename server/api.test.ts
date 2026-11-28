import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createApp } from '../server.ts';

async function runTests() {
  process.env.LOKVISTA_NO_LISTEN = 'true';
  const app = createApp();
  const server = http.createServer(app);
  let uploadedFilePath: string | null = null;

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Failed to bind test server');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Health endpoint
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string; aiMode: string };
    assert.equal(health.status, 'ok');
    console.log('✓ GET /api/health');

    // 2. Destinations & Python recommendation scoring + Image completeness
    const destRes = await fetch(`${baseUrl}/api/destinations`);
    assert.equal(destRes.status, 200);
    const destData = (await destRes.json()) as {
      engine: string;
      destinations: Array<{ slug: string; final_score: number; image_url: string }>;
    };
    assert.ok(destData.destinations.length >= 10);
    assert.equal(destData.engine, 'python');
    assert.ok(
      destData.destinations.every((d) => typeof d.image_url === 'string' && d.image_url.trim().length > 0),
      'Every seeded destination must have a non-empty image_url'
    );
    console.log(`✓ GET /api/destinations (${destData.destinations.length} places via ${destData.engine}, all with images)`);

    // 3. Hybrid Recommendation Engine API
    const recRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        interests: ['culture', 'nature'],
        budget_inr: 16000,
        duration_days: 3,
        travel_style: 'solo',
        region: 'Northeast India',
      }),
    });
    assert.equal(recRes.status, 200);
    const recData = (await recRes.json()) as { recommendations: Array<{ region: string; final_score: number }> };
    assert.ok(recData.recommendations.length >= 1);
    assert.ok(recData.recommendations.every((r) => r.region === 'Northeast India'));
    console.log('✓ POST /api/recommendations (Python hybrid scoring + region filter)');

    // 4. Auth login with seeded Traveller & protected route check
    const unauthDash = await fetch(`${baseUrl}/api/user/dashboard`);
    assert.equal(unauthDash.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'aarav@lokvista.in', password: 'Traveler@2026' }),
    });
    assert.equal(loginRes.status, 200);
    const loginData = (await loginRes.json()) as { token: string; user: { role: string } };
    assert.equal(loginData.user.role, 'traveller');

    // 5. Role protection: Traveller cannot access Admin overview
    const adminDenied = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${loginData.token}` },
    });
    assert.equal(adminDenied.status, 403);
    console.log('✓ Auth & RBAC enforcement (401 unauthenticated, 403 non-admin)');

    // 6. FoodTrail endpoints & Image completeness
    const foodRes = await fetch(`${baseUrl}/api/foods`);
    assert.equal(foodRes.status, 200);
    const foodData = (await foodRes.json()) as { foods: Array<{ image_url: string }> };
    assert.ok(foodData.foods.length >= 8);
    assert.ok(
      foodData.foods.every((f) => typeof f.image_url === 'string' && f.image_url.trim().length > 0),
      'Every seeded food dish must have a non-empty image_url'
    );
    console.log(`✓ GET /api/foods (${foodData.foods.length} dishes, all with images)`);

    // 7. Image Upload API (auth, format validation, static serving)
    const unauthUpload = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mimeType: 'image/png', dataBase64: 'iVBORw0KGgo=' }),
    });
    assert.equal(unauthUpload.status, 401);

    const badMagicUpload = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`,
      },
      body: JSON.stringify({
        mimeType: 'image/png',
        dataBase64: Buffer.from('not-a-png-file').toString('base64'),
      }),
    });
    assert.equal(badMagicUpload.status, 400);

    // Valid 1x1 transparent PNG
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const goodUpload = await fetch(`${baseUrl}/api/uploads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginData.token}`,
      },
      body: JSON.stringify({
        mimeType: 'image/png',
        dataBase64: `data:image/png;base64,${tinyPngBase64}`,
      }),
    });
    assert.equal(goodUpload.status, 201);
    const uploadJson = (await goodUpload.json()) as { url: string };
    assert.ok(uploadJson.url.startsWith('/uploads/'));
    uploadedFilePath = path.resolve(process.cwd(), 'data', 'uploads', path.basename(uploadJson.url));
    assert.ok(fs.existsSync(uploadedFilePath), 'Uploaded file should exist in data/uploads');

    const servedRes = await fetch(`${baseUrl}${uploadJson.url}`);
    assert.equal(servedRes.status, 200);
    assert.equal(servedRes.headers.get('x-content-type-options'), 'nosniff');
    console.log('✓ POST /api/uploads (auth, magic-byte validation & static serving)');

    // 8. AI endpoints (Demo fallback or live depending on key)
    const aiStoryRes = await fetch(`${baseUrl}/api/ai/culture-story`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destinationId: 1, storyMode: 'short_story' }),
    });
    assert.equal(aiStoryRes.status, 200);
    const aiStoryData = (await aiStoryRes.json()) as { story: { title: string; narrative: string } };
    assert.ok(aiStoryData.story.title.length > 0);
    console.log('✓ POST /api/ai/culture-story');

    const aiPlanRes = await fetch(`${baseUrl}/api/ai/itinerary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        startLocation: 'New Delhi',
        destinationOrRegion: 'Orchha',
        days: 2,
        budgetInr: 10000,
        interests: ['heritage'],
        travellersCount: 2,
        travelType: 'couple',
      }),
    });
    assert.equal(aiPlanRes.status, 200);
    const aiPlanData = (await aiPlanRes.json()) as { itinerary: { days_plan: unknown[] } };
    assert.equal(aiPlanData.itinerary.days_plan.length, 2);
    console.log('✓ POST /api/ai/itinerary');

    console.log('All LokVista API integration tests passed!');
  } finally {
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      fs.unlinkSync(uploadedFilePath);
    }
    server.close();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
