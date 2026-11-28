import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { db, safeJsonParse } from './server/db.ts';
import { seedDatabase } from './server/seed.ts';
import {
  hashPassword,
  verifyPassword,
  signJwt,
  optionalAuth,
  requireAuth,
  requireRole,
  sanitizeImageUrl,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { runRecommendationEngine } from './server/recommendationBridge.ts';
import {
  interpretDiscoveryQuery,
  generateCultureStory,
  generateYatraItinerary,
} from './server/geminiService.ts';
import type { DestinationRecord, FoodRecord, BusinessRecord, CommunityPostRecord } from './server/types.ts';

seedDatabase();

function mapDestinationRow(row: Record<string, unknown>): DestinationRecord {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    state: String(row.state),
    region: String(row.region),
    category: String(row.category),
    themes: safeJsonParse<string[]>(String(row.themes_json), []),
    short_tagline: String(row.short_tagline),
    description: String(row.description),
    best_season: String(row.best_season),
    estimated_budget_inr: Number(row.estimated_budget_inr),
    distance_band: String(row.distance_band) as DestinationRecord['distance_band'],
    travel_duration_days: Number(row.travel_duration_days),
    travel_styles: safeJsonParse<string[]>(String(row.travel_styles_json), []),
    lat: Number(row.lat),
    lng: Number(row.lng),
    image_url: String(row.image_url || ''),
    cultural_relevance: Number(row.cultural_relevance),
    accessibility_score: Number(row.accessibility_score),
    content_quality: Number(row.content_quality),
    underexposure_score: Number(row.underexposure_score),
    cultural_highlights: safeJsonParse<string[]>(String(row.cultural_highlights_json), []),
    food_highlights: safeJsonParse<string[]>(String(row.food_highlights_json), []),
    history_summary: String(row.history_summary || ''),
    traditions: safeJsonParse<string[]>(String(row.traditions_json), []),
    festivals: safeJsonParse<string[]>(String(row.festivals_json), []),
    folk_art: String(row.folk_art || ''),
    handicrafts: String(row.handicrafts || ''),
    regional_languages: String(row.regional_languages || ''),
    source_attribution: String(row.source_attribution || ''),
    verification_status: String(row.verification_status) as DestinationRecord['verification_status'],
    created_at: String(row.created_at),
  };
}

function mapFoodRow(row: Record<string, unknown>): FoodRecord {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    region: String(row.region),
    state: String(row.state),
    category: String(row.category),
    destination_id: row.destination_id ? Number(row.destination_id) : null,
    destination_name: String(row.destination_name || ''),
    description: String(row.description),
    ingredients: safeJsonParse<string[]>(String(row.ingredients_json), []),
    cooking_practice: String(row.cooking_practice),
    cultural_story: String(row.cultural_story),
    vendor_info: String(row.vendor_info || ''),
    image_url: String(row.image_url || ''),
    is_verified: Boolean(row.is_verified),
    created_at: String(row.created_at),
  };
}

function mapBusinessRow(row: Record<string, unknown>): BusinessRecord {
  return {
    id: Number(row.id),
    owner_id: Number(row.owner_id),
    name: String(row.name),
    category: String(row.category) as BusinessRecord['category'],
    state: String(row.state),
    city_village: String(row.city_village),
    destination_id: row.destination_id ? Number(row.destination_id) : null,
    destination_name: String(row.destination_name || ''),
    description: String(row.description),
    services: safeJsonParse<string[]>(String(row.services_json), []),
    contact_email: String(row.contact_email),
    image_url: String(row.image_url || ''),
    tier: String(row.tier) as BusinessRecord['tier'],
    verification_status: String(row.verification_status) as BusinessRecord['verification_status'],
    views_count: Number(row.views_count || 0),
    created_at: String(row.created_at),
  };
}

function mapPostRow(row: Record<string, unknown>): CommunityPostRecord {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    author_name: String(row.author_name),
    post_type: String(row.post_type) as CommunityPostRecord['post_type'],
    title: String(row.title),
    state: String(row.state),
    destination_name: String(row.destination_name),
    content: String(row.content),
    image_url: String(row.image_url || ''),
    verification_status: String(row.verification_status) as CommunityPostRecord['verification_status'],
    created_at: String(row.created_at),
  };
}

function getAllVerifiedDestinations(): DestinationRecord[] {
  const rows = db
    .prepare("SELECT * FROM destinations WHERE verification_status = 'verified' ORDER BY id ASC")
    .all() as Record<string, unknown>[];
  return rows.map(mapDestinationRow);
}

const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // --- Image Upload (Authenticated, Magic-Byte Validated) ---
  app.post('/api/uploads', requireAuth, (req: AuthenticatedRequest, res) => {
    const { mimeType, dataBase64 } = req.body ?? {};
    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    if (typeof mimeType !== 'string' || !extMap[mimeType]) {
      res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are supported.' });
      return;
    }
    if (typeof dataBase64 !== 'string' || !dataBase64.trim()) {
      res.status(400).json({ error: 'Image data is required.' });
      return;
    }

    const cleaned = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    const buf = Buffer.from(cleaned, 'base64');
    if (buf.length === 0 || buf.length > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be non-empty and under 3 MB.' });
      return;
    }

    const isJpeg = buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf.length > 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47;
    const isWebp =
      buf.length > 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';

    if (
      (mimeType === 'image/jpeg' && !isJpeg) ||
      (mimeType === 'image/png' && !isPng) ||
      (mimeType === 'image/webp' && !isWebp)
    ) {
      res.status(400).json({ error: 'Uploaded file does not match its declared image format.' });
      return;
    }

    const filename = `${crypto.randomUUID()}${extMap[mimeType]}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buf);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // --- Health & Environment Status ---
  app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    const aiLive = Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
    const adminExists = (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'admin'").get() as { c: number }).c > 0;
    const envAdminConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 8);
    res.json({
      status: 'ok',
      aiMode: aiLive ? 'live' : 'demo',
      adminConfigured: adminExists || envAdminConfigured,
      adminExists,
    });
  });

  // --- Authentication ---
  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, home_city, bio } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please provide your full name (at least 2 characters).' });
      return;
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    const safeRole = role === 'business' ? 'business' : 'traveller';
    const cleanEmail = email.trim().toLowerCase();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const result = db
      .prepare('INSERT INTO users (name, email, password_hash, role, home_city, bio) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        name.trim().slice(0, 80),
        cleanEmail,
        hashPassword(password),
        safeRole,
        typeof home_city === 'string' ? home_city.trim().slice(0, 80) : '',
        typeof bio === 'string' ? bio.trim().slice(0, 300) : ''
      );

    const userId = Number(result.lastInsertRowid);
    const user = db
      .prepare('SELECT id, name, email, role, bio, home_city, created_at FROM users WHERE id = ?')
      .get(userId) as Record<string, unknown>;

    const token = signJwt({
      userId,
      email: String(user.email),
      name: String(user.name),
      role: safeRole,
    });

    res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as
      | Record<string, unknown>
      | undefined;

    if (!userRow || !verifyPassword(password, String(userRow.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signJwt({
      userId: Number(userRow.id),
      email: String(userRow.email),
      name: String(userRow.name),
      role: String(userRow.role) as 'traveller' | 'business' | 'admin',
    });

    res.json({
      token,
      user: {
        id: Number(userRow.id),
        name: String(userRow.name),
        email: String(userRow.email),
        role: String(userRow.role),
        bio: String(userRow.bio || ''),
        home_city: String(userRow.home_city || ''),
        created_at: String(userRow.created_at),
      },
    });
  });

  // One-time Admin Setup / Claim (or ADMIN_PASSCODE verification)
  app.post('/api/auth/claim-admin', (req, res) => {
    const { name, email, password } = req.body ?? {};
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const existingAdmin = db.prepare("SELECT * FROM users WHERE role = 'admin' LIMIT 1").get() as
      | Record<string, unknown>
      | undefined;

    if (envPasscode) {
      if (password !== envPasscode) {
        res.status(403).json({ error: 'Invalid server admin passcode.' });
        return;
      }
      if (existingAdmin) {
        const token = signJwt({
          userId: Number(existingAdmin.id),
          email: String(existingAdmin.email),
          name: String(existingAdmin.name),
          role: 'admin',
        });
        res.json({
          token,
          user: {
            id: Number(existingAdmin.id),
            name: String(existingAdmin.name),
            email: String(existingAdmin.email),
            role: 'admin',
            bio: String(existingAdmin.bio || ''),
            home_city: String(existingAdmin.home_city || ''),
            created_at: String(existingAdmin.created_at),
          },
        });
        return;
      }
    } else if (existingAdmin) {
      res.status(409).json({ error: 'Admin account has already been claimed. Please sign in with your admin credentials.' });
      return;
    }

    const cleanName = typeof name === 'string' && name.trim().length >= 2 ? name.trim() : 'LokVista Admin';
    const cleanEmail =
      typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? email.trim().toLowerCase()
        : 'admin@lokvista.in';
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const dup = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (dup) {
      res.status(409).json({ error: 'That email is already registered. Choose another admin email.' });
      return;
    }

    const result = db
      .prepare("INSERT INTO users (name, email, password_hash, role, bio, home_city) VALUES (?, ?, ?, 'admin', ?, ?)")
      .run(cleanName, cleanEmail, hashPassword(password), 'Platform verification & cultural curation lead.', 'New Delhi');

    const userId = Number(result.lastInsertRowid);
    const token = signJwt({ userId, email: cleanEmail, name: cleanName, role: 'admin' });
    res.status(201).json({
      token,
      user: {
        id: userId,
        name: cleanName,
        email: cleanEmail,
        role: 'admin',
        bio: 'Platform verification & cultural curation lead.',
        home_city: 'New Delhi',
        created_at: new Date().toISOString(),
      },
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = db
      .prepare('SELECT id, name, email, role, bio, home_city, created_at FROM users WHERE id = ?')
      .get(req.user!.userId) as Record<string, unknown> | undefined;
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const { name, home_city, bio } = req.body ?? {};
    const cleanName = typeof name === 'string' && name.trim().length >= 2 ? name.trim().slice(0, 80) : req.user!.name;
    const cleanCity = typeof home_city === 'string' ? home_city.trim().slice(0, 80) : '';
    const cleanBio = typeof bio === 'string' ? bio.trim().slice(0, 300) : '';

    db.prepare('UPDATE users SET name = ?, home_city = ?, bio = ? WHERE id = ?').run(
      cleanName,
      cleanCity,
      cleanBio,
      req.user!.userId
    );
    const updated = db
      .prepare('SELECT id, name, email, role, bio, home_city, created_at FROM users WHERE id = ?')
      .get(req.user!.userId);
    res.json({ user: updated });
  });

  // --- Destinations & Hybrid Recommendations ---
  app.get('/api/destinations', (req, res) => {
    const state = typeof req.query.state === 'string' ? req.query.state : 'all';
    const region = typeof req.query.region === 'string' ? req.query.region : 'all';
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const budget = req.query.budget ? Number(req.query.budget) : null;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    let items = getAllVerifiedDestinations();

    if (category && category !== 'all') {
      items = items.filter(
        (d) =>
          d.category.toLowerCase() === category.toLowerCase() ||
          d.themes.some((t) => t.toLowerCase() === category.toLowerCase())
      );
    }

    if (budget && budget > 0) {
      items = items.filter((d) => d.estimated_budget_inr <= budget);
    }

    const { engine, results } = runRecommendationEngine(items, {
      state,
      region,
      query: search,
      budget_inr: budget,
      interests: category !== 'all' ? [category.toLowerCase()] : [],
    });

    // If explicit text search, prioritize direct name/state/highlight matches
    let finalResults = results;
    if (search) {
      const q = search.toLowerCase();
      const filtered = results.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.state.toLowerCase().includes(q) ||
          d.region.toLowerCase().includes(q) ||
          d.short_tagline.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.cultural_highlights.some((h) => h.toLowerCase().includes(q)) ||
          d.food_highlights.some((f) => f.toLowerCase().includes(q))
      );
      finalResults = filtered;
    }

    res.json({ engine, destinations: finalResults });
  });

  app.get('/api/destinations/:slug', (req, res) => {
    const row = db
      .prepare("SELECT * FROM destinations WHERE slug = ? AND verification_status = 'verified'")
      .get(req.params.slug) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }

    const destination = mapDestinationRow(row);
    const foods = (
      db.prepare('SELECT * FROM foods WHERE destination_id = ?').all(destination.id) as Record<string, unknown>[]
    ).map(mapFoodRow);
    const cultureRecords = db
      .prepare("SELECT * FROM culture_records WHERE destination_id = ? AND verification_status = 'verified'")
      .all(destination.id);
    const businesses = (
      db
        .prepare("SELECT * FROM businesses WHERE destination_id = ? AND verification_status = 'verified'")
        .all(destination.id) as Record<string, unknown>[]
    ).map(mapBusinessRow);
    const reviews = db
      .prepare(
        "SELECT * FROM reviews WHERE destination_id = ? AND verification_status = 'verified' ORDER BY created_at DESC"
      )
      .all(destination.id);
    const communityStories = (
      db
        .prepare(
          "SELECT * FROM community_posts WHERE LOWER(destination_name) LIKE ? AND verification_status = 'verified' ORDER BY created_at DESC"
        )
        .all(`%${destination.name.toLowerCase()}%`) as Record<string, unknown>[]
    ).map(mapPostRow);

    res.json({
      destination,
      foods,
      cultureRecords,
      businesses,
      reviews,
      communityStories,
    });
  });

  app.post('/api/recommendations', (req, res) => {
    const {
      interests = [],
      budget_inr = null,
      distance_band = 'any',
      duration_days = null,
      travel_style = '',
      state = 'all',
      region = 'all',
      query = '',
      limit = 14,
    } = req.body ?? {};

    const destinations = getAllVerifiedDestinations();
    const { engine, results } = runRecommendationEngine(destinations, {
      interests: Array.isArray(interests) ? interests : [],
      budget_inr: typeof budget_inr === 'number' && budget_inr > 0 ? budget_inr : null,
      distance_band: typeof distance_band === 'string' ? distance_band : 'any',
      duration_days: typeof duration_days === 'number' && duration_days > 0 ? duration_days : null,
      travel_style: typeof travel_style === 'string' ? travel_style : '',
      state: typeof state === 'string' ? state : 'all',
      region: typeof region === 'string' ? region : 'all',
      query: typeof query === 'string' ? query : '',
      limit: typeof limit === 'number' ? Math.min(20, Math.max(1, limit)) : 14,
    });

    res.json({ engine, recommendations: results });
  });

  // --- FoodTrail Explorer ---
  app.get('/api/foods', (req, res) => {
    const region = typeof req.query.region === 'string' ? req.query.region : 'all';
    const state = typeof req.query.state === 'string' ? req.query.state : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    let foods = (db.prepare('SELECT * FROM foods ORDER BY id ASC').all() as Record<string, unknown>[]).map(mapFoodRow);

    if (region !== 'all') {
      foods = foods.filter((f) => f.region.toLowerCase() === region.toLowerCase());
    }
    if (state !== 'all') {
      foods = foods.filter((f) => f.state.toLowerCase() === state.toLowerCase());
    }
    if (search) {
      foods = foods.filter(
        (f) =>
          f.name.toLowerCase().includes(search) ||
          f.state.toLowerCase().includes(search) ||
          f.description.toLowerCase().includes(search) ||
          f.ingredients.some((i) => i.toLowerCase().includes(search))
      );
    }

    res.json({ foods });
  });

  // --- CultureLens Archive ---
  app.get('/api/culture', (req, res) => {
    const state = typeof req.query.state === 'string' ? req.query.state : 'all';
    const rows = db
      .prepare(
        `SELECT c.*, d.slug as destination_slug, d.name as destination_name, d.image_url as destination_image
         FROM culture_records c
         JOIN destinations d ON d.id = c.destination_id
         WHERE c.verification_status = 'verified'
         ORDER BY c.id ASC`
      )
      .all() as Record<string, unknown>[];

    const filtered =
      state === 'all'
        ? rows
        : rows.filter((r) => String(r.state).toLowerCase() === state.toLowerCase());

    res.json({ records: filtered });
  });

  // --- AI Service Endpoints (Server-Side Only) ---
  app.post('/api/ai/discover', async (req, res) => {
    const { query } = req.body ?? {};
    if (typeof query !== 'string' || query.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a travel interest, mood, or region to discover.' });
      return;
    }
    try {
      const interpretation = await interpretDiscoveryQuery(query);
      const destinations = getAllVerifiedDestinations();
      const { engine, results } = runRecommendationEngine(destinations, {
        interests: interpretation.extracted_interests,
        region: interpretation.extracted_region,
        budget_inr: interpretation.budget_inr,
        query: query.trim(),
        limit: 6,
      });
      res.json({
        ...interpretation,
        engine,
        recommendations: results,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to process AI discovery query.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/culture-story', async (req, res) => {
    const { destinationId, storyMode = 'short_story' } = req.body ?? {};
    const destRow = db
      .prepare("SELECT * FROM destinations WHERE id = ? AND verification_status = 'verified'")
      .get(Number(destinationId)) as Record<string, unknown> | undefined;

    if (!destRow) {
      res.status(404).json({ error: 'Destination not found for cultural storytelling.' });
      return;
    }

    const dest = mapDestinationRow(destRow);
    const mode = storyMode === 'detailed_guide' ? 'detailed_guide' : 'short_story';
    const communityPosts = (
      db
        .prepare(
          "SELECT * FROM community_posts WHERE LOWER(destination_name) LIKE ? AND verification_status = 'verified'"
        )
        .all(`%${dest.name.toLowerCase()}%`) as Record<string, unknown>[]
    ).map((p) => String(p.content));

    try {
      const story = await generateCultureStory(dest, mode, communityPosts);
      res.json({ story, destination: dest });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate CultureLens story.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/itinerary', async (req, res) => {
    const {
      startLocation,
      destinationOrRegion,
      days = 3,
      budgetInr = 15000,
      interests = ['culture', 'heritage'],
      travellersCount = 2,
      travelType = 'couple',
    } = req.body ?? {};

    if (typeof startLocation !== 'string' || !startLocation.trim()) {
      res.status(400).json({ error: 'Starting location is required.' });
      return;
    }
    if (typeof destinationOrRegion !== 'string' || !destinationOrRegion.trim()) {
      res.status(400).json({ error: 'Please specify a destination or preferred region.' });
      return;
    }

    const allDests = getAllVerifiedDestinations();
    const needle = destinationOrRegion.trim().toLowerCase();
    const matched = allDests.find(
      (d) =>
        d.name.toLowerCase().includes(needle) ||
        needle.includes(d.name.toLowerCase()) ||
        d.state.toLowerCase().includes(needle) ||
        d.region.toLowerCase().includes(needle)
    );

    try {
      const itinerary = await generateYatraItinerary({
        startLocation: startLocation.trim().slice(0, 100),
        destinationOrRegion: destinationOrRegion.trim().slice(0, 120),
        days: Number(days) || 3,
        budgetInr: Number(budgetInr) || 15000,
        interests: Array.isArray(interests) ? interests.map(String) : ['culture'],
        travellersCount: Number(travellersCount) || 2,
        travelType: typeof travelType === 'string' ? travelType : 'couple',
        matchedDestination: matched,
      });
      res.json({ itinerary });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate itinerary right now.';
      res.status(502).json({ error: message });
    }
  });

  // --- User Dashboard, Saved Items & Saved Itineraries ---
  app.get('/api/user/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.userId;

    const savedDestRows = db
      .prepare(
        `SELECT d.* FROM saved_items s
         JOIN destinations d ON d.id = s.item_id
         WHERE s.user_id = ? AND s.item_type = 'destination'
         ORDER BY s.created_at DESC`
      )
      .all(userId) as Record<string, unknown>[];

    const savedFoodRows = db
      .prepare(
        `SELECT f.* FROM saved_items s
         JOIN foods f ON f.id = s.item_id
         WHERE s.user_id = ? AND s.item_type = 'food'
         ORDER BY s.created_at DESC`
      )
      .all(userId) as Record<string, unknown>[];

    const itineraries = db
      .prepare('SELECT * FROM itineraries WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId)
      .map((row) => {
        const r = row as Record<string, unknown>;
        return {
          ...r,
          interests: safeJsonParse<string[]>(String(r.interests_json), []),
          plan: safeJsonParse(String(r.plan_json), {}),
        };
      });

    const posts = (
      db.prepare('SELECT * FROM community_posts WHERE user_id = ? ORDER BY created_at DESC').all(userId) as Record<
        string,
        unknown
      >[]
    ).map(mapPostRow);

    const businesses = (
      db.prepare('SELECT * FROM businesses WHERE owner_id = ? ORDER BY created_at DESC').all(userId) as Record<
        string,
        unknown
      >[]
    ).map(mapBusinessRow);

    res.json({
      savedDestinations: savedDestRows.map(mapDestinationRow),
      savedFoods: savedFoodRows.map(mapFoodRow),
      itineraries,
      posts,
      businesses,
    });
  });

  app.post('/api/user/saved', requireAuth, (req: AuthenticatedRequest, res) => {
    const { itemType, itemId } = req.body ?? {};
    if (itemType !== 'destination' && itemType !== 'food') {
      res.status(400).json({ error: 'Invalid item type.' });
      return;
    }
    const id = Number(itemId);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid item ID.' });
      return;
    }

    const existing = db
      .prepare('SELECT id FROM saved_items WHERE user_id = ? AND item_type = ? AND item_id = ?')
      .get(req.user!.userId, itemType, id);

    if (existing) {
      db.prepare('DELETE FROM saved_items WHERE user_id = ? AND item_type = ? AND item_id = ?').run(
        req.user!.userId,
        itemType,
        id
      );
      res.json({ saved: false });
    } else {
      db.prepare('INSERT INTO saved_items (user_id, item_type, item_id) VALUES (?, ?, ?)').run(
        req.user!.userId,
        itemType,
        id
      );
      res.json({ saved: true });
    }
  });

  app.post('/api/itineraries', requireAuth, (req: AuthenticatedRequest, res) => {
    const {
      title,
      startLocation,
      destinationOrRegion,
      days,
      budgetInr,
      interests = [],
      travellersCount = 2,
      travelType = 'couple',
      plan,
      aiMode = 'live',
    } = req.body ?? {};

    if (typeof title !== 'string' || !title.trim() || !plan) {
      res.status(400).json({ error: 'Itinerary title and plan data are required.' });
      return;
    }

    const result = db
      .prepare(
        `INSERT INTO itineraries (
          user_id, title, start_location, destination_or_region, days, budget_inr,
          interests_json, travellers_count, travel_type, plan_json, ai_mode
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.user!.userId,
        title.trim().slice(0, 150),
        String(startLocation || '').slice(0, 100),
        String(destinationOrRegion || '').slice(0, 120),
        Number(days) || 3,
        Number(budgetInr) || 15000,
        JSON.stringify(Array.isArray(interests) ? interests : []),
        Number(travellersCount) || 2,
        String(travelType || 'couple'),
        JSON.stringify(plan),
        aiMode === 'demo' ? 'demo' : 'live'
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), message: 'Itinerary saved to your dashboard.' });
  });

  app.patch('/api/itineraries/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT user_id FROM itineraries WHERE id = ?').get(id) as
      | { user_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Itinerary not found.' });
      return;
    }
    if (existing.user_id !== req.user!.userId && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only edit your own itineraries.' });
      return;
    }
    const { title, plan } = req.body ?? {};
    db.prepare('UPDATE itineraries SET title = COALESCE(?, title), plan_json = COALESCE(?, plan_json) WHERE id = ?').run(
      typeof title === 'string' && title.trim() ? title.trim().slice(0, 150) : null,
      plan ? JSON.stringify(plan) : null,
      id
    );
    res.json({ updated: true });
  });

  app.delete('/api/itineraries/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT user_id FROM itineraries WHERE id = ?').get(id) as
      | { user_id: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Itinerary not found.' });
      return;
    }
    if (existing.user_id !== req.user!.userId && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only delete your own itineraries.' });
      return;
    }
    db.prepare('DELETE FROM itineraries WHERE id = ?').run(id);
    res.json({ deleted: true });
  });

  // --- Community Connect, Reviews & Content Reporting ---
  app.get('/api/community', optionalAuth, (req: AuthenticatedRequest, res) => {
    const postType = typeof req.query.type === 'string' ? req.query.type : 'all';
    const userId = req.user?.userId;

    const rows = userId
      ? (db
          .prepare(
            "SELECT * FROM community_posts WHERE verification_status = 'verified' OR user_id = ? ORDER BY created_at DESC"
          )
          .all(userId) as Record<string, unknown>[])
      : (db
          .prepare("SELECT * FROM community_posts WHERE verification_status = 'verified' ORDER BY created_at DESC")
          .all() as Record<string, unknown>[]);

    let posts = rows.map(mapPostRow);
    if (postType !== 'all') {
      posts = posts.filter((p) => p.post_type === postType);
    }

    res.json({ posts });
  });

  app.post('/api/community', requireAuth, (req: AuthenticatedRequest, res) => {
    const { post_type, title, state, destination_name, content, image_url } = req.body ?? {};
    const validTypes = ['hidden_gem', 'cultural_story', 'food_tip', 'travel_journal'];
    if (!validTypes.includes(post_type)) {
      res.status(400).json({ error: 'Invalid contribution category.' });
      return;
    }
    if (typeof title !== 'string' || title.trim().length < 4) {
      res.status(400).json({ error: 'Please provide a descriptive title (at least 4 characters).' });
      return;
    }
    if (typeof state !== 'string' || !state.trim() || typeof destination_name !== 'string' || !destination_name.trim()) {
      res.status(400).json({ error: 'State and place name are required.' });
      return;
    }
    if (typeof content !== 'string' || content.trim().length < 20) {
      res.status(400).json({ error: 'Please share at least 20 characters of genuine context or story.' });
      return;
    }

    const cleanImg = sanitizeImageUrl(image_url);
    const result = db
      .prepare(
        `INSERT INTO community_posts (
          user_id, author_name, post_type, title, state, destination_name, content, image_url, verification_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
      .run(
        req.user!.userId,
        req.user!.name,
        post_type,
        title.trim().slice(0, 140),
        state.trim().slice(0, 60),
        destination_name.trim().slice(0, 100),
        content.trim().slice(0, 2000),
        cleanImg
      );

    const created = db
      .prepare('SELECT * FROM community_posts WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({
      post: mapPostRow(created),
      message: 'Submission received and marked as Pending Review for moderator verification.',
    });
  });

  app.post('/api/destinations/:id/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
    const destinationId = Number(req.params.id);
    const dest = db.prepare('SELECT id FROM destinations WHERE id = ?').get(destinationId);
    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }
    const { rating, comment } = req.body ?? {};
    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    if (typeof comment !== 'string' || comment.trim().length < 10) {
      res.status(400).json({ error: 'Please write at least 10 characters in your review.' });
      return;
    }

    const result = db
      .prepare(
        "INSERT INTO reviews (destination_id, user_id, author_name, rating, comment, verification_status) VALUES (?, ?, ?, ?, ?, 'verified')"
      )
      .run(destinationId, req.user!.userId, req.user!.name, numRating, comment.trim().slice(0, 800));

    const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ review: created });
  });

  app.post('/api/reports', optionalAuth, (req: AuthenticatedRequest, res) => {
    const { target_type, target_id, target_title, reason } = req.body ?? {};
    if (typeof target_type !== 'string' || typeof reason !== 'string' || reason.trim().length < 5) {
      res.status(400).json({ error: 'Please specify a reason (at least 5 characters) for reporting.' });
      return;
    }

    db.prepare(
      "INSERT INTO reports (user_id, reporter_name, target_type, target_id, target_title, reason, status) VALUES (?, ?, ?, ?, ?, ?, 'open')"
    ).run(
      req.user?.userId ?? null,
      req.user?.name || 'Guest Visitor',
      target_type.slice(0, 40),
      Number(target_id) || 0,
      String(target_title || '').slice(0, 140),
      reason.trim().slice(0, 600)
    );

    res.status(201).json({ message: 'Report submitted to the moderation team.' });
  });

  // --- Local Business Directory & Owner Dashboard ---
  app.get('/api/businesses', optionalAuth, (req: AuthenticatedRequest, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const mine = req.query.mine === 'true';

    let rows: Record<string, unknown>[];
    if (mine && req.user) {
      rows = db
        .prepare('SELECT * FROM businesses WHERE owner_id = ? ORDER BY created_at DESC')
        .all(req.user.userId) as Record<string, unknown>[];
    } else {
      rows = db
        .prepare("SELECT * FROM businesses WHERE verification_status = 'verified' ORDER BY tier DESC, views_count DESC")
        .all() as Record<string, unknown>[];
    }

    let businesses = rows.map(mapBusinessRow);
    if (category !== 'all') {
      businesses = businesses.filter((b) => b.category === category);
    }

    res.json({ businesses });
  });

  app.post('/api/businesses', requireAuth, (req: AuthenticatedRequest, res) => {
    const {
      name,
      category,
      state,
      city_village,
      destination_id,
      destination_name,
      description,
      services = [],
      contact_email,
      image_url,
      tier = 'free',
    } = req.body ?? {};

    const validCats = ['food_vendor', 'homestay', 'guide', 'artisan', 'cultural_provider'];
    if (!validCats.includes(category)) {
      res.status(400).json({ error: 'Please choose a valid business category.' });
      return;
    }
    if (typeof name !== 'string' || name.trim().length < 3) {
      res.status(400).json({ error: 'Business name must be at least 3 characters.' });
      return;
    }
    if (typeof state !== 'string' || !state.trim() || typeof city_village !== 'string' || !city_village.trim()) {
      res.status(400).json({ error: 'State and village/town location are required.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 20) {
      res.status(400).json({ error: 'Description must be at least 20 characters.' });
      return;
    }

    const cleanImg = sanitizeImageUrl(image_url);
    const cleanServices = Array.isArray(services)
      ? services.map((s) => String(s).trim()).filter(Boolean).slice(0, 8)
      : [];

    const result = db
      .prepare(
        `INSERT INTO businesses (
          owner_id, name, category, state, city_village, destination_id, destination_name,
          description, services_json, contact_email, image_url, tier, verification_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
      .run(
        req.user!.userId,
        name.trim().slice(0, 120),
        category,
        state.trim().slice(0, 60),
        city_village.trim().slice(0, 80),
        destination_id ? Number(destination_id) : null,
        String(destination_name || city_village).trim().slice(0, 100),
        description.trim().slice(0, 1000),
        JSON.stringify(cleanServices),
        typeof contact_email === 'string' && contact_email.trim() ? contact_email.trim() : req.user!.email,
        cleanImg,
        tier === 'premium' ? 'premium' : 'free'
      );

    // Upgrade traveller account to business role if registering a business
    if (req.user!.role === 'traveller') {
      db.prepare("UPDATE users SET role = 'business' WHERE id = ?").run(req.user!.userId);
    }

    const created = db
      .prepare('SELECT * FROM businesses WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({
      business: mapBusinessRow(created),
      message: 'Business registered and queued for Admin verification (Pending Review).',
    });
  });

  app.patch('/api/businesses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT owner_id FROM businesses WHERE id = ?').get(id) as
      | { owner_id: number }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Business listing not found.' });
      return;
    }
    if (existing.owner_id !== req.user!.userId && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'You can only update your own business listing.' });
      return;
    }

    const { name, description, services, tier, city_village } = req.body ?? {};
    db.prepare(
      `UPDATE businesses
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           services_json = COALESCE(?, services_json),
           tier = COALESCE(?, tier),
           city_village = COALESCE(?, city_village)
       WHERE id = ?`
    ).run(
      typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : null,
      typeof description === 'string' && description.trim() ? description.trim().slice(0, 1000) : null,
      Array.isArray(services) ? JSON.stringify(services.map((s) => String(s).trim()).filter(Boolean)) : null,
      tier === 'free' || tier === 'premium' ? tier : null,
      typeof city_village === 'string' && city_village.trim() ? city_village.trim().slice(0, 80) : null,
      id
    );

    const updated = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id) as Record<string, unknown>;
    res.json({ business: mapBusinessRow(updated) });
  });

  app.post('/api/businesses/:id/view', (req, res) => {
    const id = Number(req.params.id);
    db.prepare('UPDATE businesses SET views_count = views_count + 1 WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.post('/api/businesses/:id/enquire', optionalAuth, (req: AuthenticatedRequest, res) => {
    const businessId = Number(req.params.id);
    const biz = db.prepare('SELECT id FROM businesses WHERE id = ?').get(businessId);
    if (!biz) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }
    const { sender_name, sender_email, message, travel_dates = '' } = req.body ?? {};
    if (typeof sender_name !== 'string' || !sender_name.trim()) {
      res.status(400).json({ error: 'Your name is required.' });
      return;
    }
    if (typeof sender_email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender_email.trim())) {
      res.status(400).json({ error: 'Valid contact email is required.' });
      return;
    }
    if (typeof message !== 'string' || message.trim().length < 10) {
      res.status(400).json({ error: 'Please include at least 10 characters in your enquiry.' });
      return;
    }

    db.prepare(
      'INSERT INTO enquiries (business_id, user_id, sender_name, sender_email, message, travel_dates) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      businessId,
      req.user?.userId ?? null,
      sender_name.trim().slice(0, 80),
      sender_email.trim(),
      message.trim().slice(0, 1000),
      String(travel_dates || '').slice(0, 80)
    );

    res.status(201).json({ message: 'Enquiry delivered to the local host.' });
  });

  app.get('/api/businesses/owner/enquiries', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = db
      .prepare(
        `SELECT e.*, b.name as business_name
         FROM enquiries e
         JOIN businesses b ON b.id = e.business_id
         WHERE b.owner_id = ?
         ORDER BY e.created_at DESC`
      )
      .all(req.user!.userId);
    res.json({ enquiries: rows });
  });

  // --- Admin Dashboard (Role-Protected) ---
  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    const counts = {
      destinations: (db.prepare('SELECT COUNT(*) as c FROM destinations').get() as { c: number }).c,
      foods: (db.prepare('SELECT COUNT(*) as c FROM foods').get() as { c: number }).c,
      verifiedPosts: (
        db.prepare("SELECT COUNT(*) as c FROM community_posts WHERE verification_status = 'verified'").get() as {
          c: number;
        }
      ).c,
      pendingPosts: (
        db.prepare("SELECT COUNT(*) as c FROM community_posts WHERE verification_status = 'pending'").get() as {
          c: number;
        }
      ).c,
      verifiedBusinesses: (
        db.prepare("SELECT COUNT(*) as c FROM businesses WHERE verification_status = 'verified'").get() as {
          c: number;
        }
      ).c,
      pendingBusinesses: (
        db.prepare("SELECT COUNT(*) as c FROM businesses WHERE verification_status = 'pending'").get() as {
          c: number;
        }
      ).c,
      openReports: (db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'open'").get() as { c: number }).c,
      savedItineraries: (db.prepare('SELECT COUNT(*) as c FROM itineraries').get() as { c: number }).c,
    };

    const communityQueue = (
      db.prepare('SELECT * FROM community_posts ORDER BY created_at DESC').all() as Record<string, unknown>[]
    ).map(mapPostRow);
    const businessQueue = (
      db.prepare('SELECT * FROM businesses ORDER BY created_at DESC').all() as Record<string, unknown>[]
    ).map(mapBusinessRow);
    const reports = db.prepare('SELECT * FROM reports ORDER BY created_at DESC').all();
    const destinations = getAllVerifiedDestinations();
    const foods = (db.prepare('SELECT * FROM foods ORDER BY id DESC').all() as Record<string, unknown>[]).map(mapFoodRow);

    res.json({ counts, communityQueue, businessQueue, reports, destinations, foods });
  });

  app.patch('/api/admin/community/:id', requireAuth, requireRole('admin'), (req, res) => {
    const { status } = req.body ?? {};
    if (status !== 'verified' && status !== 'rejected' && status !== 'pending') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    db.prepare('UPDATE community_posts SET verification_status = ? WHERE id = ?').run(status, Number(req.params.id));
    res.json({ updated: true, status });
  });

  app.patch('/api/admin/businesses/:id', requireAuth, requireRole('admin'), (req, res) => {
    const { status } = req.body ?? {};
    if (status !== 'verified' && status !== 'rejected' && status !== 'pending') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    db.prepare('UPDATE businesses SET verification_status = ? WHERE id = ?').run(status, Number(req.params.id));
    res.json({ updated: true, status });
  });

  app.patch('/api/admin/reports/:id', requireAuth, requireRole('admin'), (req, res) => {
    const { status } = req.body ?? {};
    if (status !== 'resolved' && status !== 'dismissed' && status !== 'open') {
      res.status(400).json({ error: 'Invalid report status.' });
      return;
    }
    db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, Number(req.params.id));
    res.json({ updated: true, status });
  });

  app.post('/api/admin/destinations', requireAuth, requireRole('admin'), (req, res) => {
    const {
      name,
      state,
      region,
      category,
      short_tagline,
      description,
      image_url = '',
      best_season = 'October – March',
      estimated_budget_inr = 10000,
      lat = 23.5,
      lng = 78.9,
      underexposure_score = 85,
      source_attribution = 'LokVista Editorial Verification',
    } = req.body ?? {};

    if (!name || !state || !region || !short_tagline || !description) {
      res.status(400).json({ error: 'Name, state, region, tagline, and description are required.' });
      return;
    }

    const cleanImg = sanitizeImageUrl(image_url);
    const slug = `${String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

    const result = db
      .prepare(
        `INSERT INTO destinations (
          slug, name, state, region, category, themes_json, short_tagline, description,
          best_season, estimated_budget_inr, lat, lng, image_url, underexposure_score, source_attribution, verification_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified')`
      )
      .run(
        slug,
        String(name).trim(),
        String(state).trim(),
        String(region).trim(),
        String(category || 'Culture').trim(),
        JSON.stringify([String(category || 'culture').toLowerCase()]),
        String(short_tagline).trim(),
        String(description).trim(),
        String(best_season).trim(),
        Number(estimated_budget_inr) || 10000,
        Number(lat) || 23.5,
        Number(lng) || 78.9,
        cleanImg,
        Number(underexposure_score) || 85,
        String(source_attribution).trim()
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), slug });
  });

  app.post('/api/admin/foods', requireAuth, requireRole('admin'), (req, res) => {
    const {
      name,
      region,
      state,
      category = 'Regional Delicacy',
      destination_name = '',
      description,
      image_url = '',
      ingredients = [],
      cooking_practice = '',
      cultural_story = '',
    } = req.body ?? {};

    if (!name || !region || !state || !description) {
      res.status(400).json({ error: 'Dish name, region, state, and description are required.' });
      return;
    }

    const cleanImg = sanitizeImageUrl(image_url);
    const slug = `${String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

    const result = db
      .prepare(
        `INSERT INTO foods (
          slug, name, region, state, category, destination_name, description, ingredients_json, cooking_practice, cultural_story, image_url, is_verified
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        slug,
        String(name).trim(),
        String(region).trim(),
        String(state).trim(),
        String(category).trim(),
        String(destination_name).trim(),
        String(description).trim(),
        JSON.stringify(Array.isArray(ingredients) ? ingredients : []),
        String(cooking_practice || 'Prepared using traditional regional hearth methods.').trim(),
        String(cultural_story || 'Documented regional culinary heritage.').trim(),
        cleanImg
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), slug });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`LokVista AI server listening on http://localhost:${port}`);
  });
}

import { pathToFileURL } from 'node:url';

const isDirectEntry =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectEntry && process.env.VITEST !== 'true' && process.env.LOKVISTA_NO_LISTEN !== 'true') {
  startServer();
}
