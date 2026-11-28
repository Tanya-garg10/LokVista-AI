# LokVista AI

**Tagline:** *"Discover the India Beyond the Famous."*

LokVista AI is a full-stack AI-powered cultural, culinary, and hidden-destination tourism discovery platform for India. It combines a transparent 5-factor Python hybrid recommendation engine, server-side Gemini AI storytelling and itinerary generation, an interactive geographic map, a community moderation workflow, and a local artisan & homestay partner ecosystem.

---

## Core Modules

1. **AI Hidden Gem Discovery Engine** (`python/recommendation_engine.py`)
   - Ranks destinations on a normalized `0–100` scale using:
     `Final Score = 0.35 × Interest Match + 0.20 × Cultural Relevance + 0.15 × Accessibility + 0.15 × Content Quality + 0.15 × Underexposure Score`
   - Explains *why* each destination is recommended without fabricating visitor counts or ratings.
2. **CultureLens AI** (`server/geminiService.ts`)
   - Converts verified heritage archives into Short Story Mode or Detailed Cultural Guides, keeping verified records clearly separated from community-submitted notes.
3. **FoodTrail Explorer**
   - State-wise and region-wise discovery across North, South, East, West, Northeast, and Central India with traditional ingredients, cooking practices, and culinary stories.
4. **AI Smart Yatra Planner**
   - Generates day-wise itineraries with places, food experiences, cultural activities, travel sequences, and indicative INR budgets—with inline day editing and dashboard saving.
5. **Interactive Explore Map**
   - Built with Leaflet + OpenStreetMap tiles plus an Editorial India Geo-Atlas view for reliable inspection in offline/sandboxed environments.
6. **Community Connect & Admin Moderation**
   - Authenticated travellers submit hidden gems, cultural stories, and food tips as `Pending Review`. Administrators verify or reject submissions, verify local businesses, and moderate user reports.
7. **Local Business Portal**
   - Homestays, artisans, local guides, and food kitchens register listings, view engagement counts, select Free vs Partner Tier preferences, and receive direct traveller enquiries.

---

## Seeded Demo Credentials

- **Traveller:** `aarav@lokvista.in` / `Traveler@2026`
- **Local Business / Artisan:** `meera.craft@lokvista.in` / `Artisan@2026`
- **Admin:** Set `ADMIN_PASSCODE` in environment secrets, or use the **First-Run Admin Claim** tab in the Sign In portal when no admin account exists yet.

---

## Local Setup & Commands

```bash
npm install
npm run dev      # Starts Express + Vite on port 3000
npm run build    # Builds production frontend into dist/
npm run lint     # TypeScript check (tsc --noEmit)
npm start        # Runs Express server in production mode
```

### Tests

```bash
python3 -m unittest python/test_recommendation_engine.py
npx tsx server/api.test.ts
```

---

## Key REST API Endpoints

- `GET /api/health` — Server status, AI mode (`live` or `demo`), admin setup state
- `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/claim-admin` · `GET/PATCH /api/auth/me`
- `GET /api/destinations` · `GET /api/destinations/:slug` · `POST /api/recommendations`
- `GET /api/foods` · `GET /api/culture`
- `POST /api/ai/discover` · `POST /api/ai/culture-story` · `POST /api/ai/itinerary`
- `GET /api/user/dashboard` · `POST /api/user/saved` · `POST/PATCH/DELETE /api/itineraries`
- `GET/POST /api/community` · `POST /api/destinations/:id/reviews` · `POST /api/reports`
- `GET/POST/PATCH /api/businesses` · `POST /api/businesses/:id/enquire` · `GET /api/businesses/owner/enquiries`
- `GET /api/admin/overview` · `PATCH /api/admin/community/:id` · `PATCH /api/admin/businesses/:id` · `PATCH /api/admin/reports/:id` · `POST /api/admin/destinations` · `POST /api/admin/foods`

---

## Environment Variables (`.env.example`)

- `GEMINI_API_KEY` — Server-side Gemini API key (falls back to clearly labelled Demo Mode when unset)
- `APP_URL` — Deployment base URL
- `ADMIN_PASSCODE` — Optional server passcode for Admin access
