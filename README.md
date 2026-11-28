# LokVista AI

> **"Discover the India Beyond the Famous."**

**LokVista AI** is a full-stack, AI-powered cultural, culinary, and hidden-destination tourism discovery platform for India. It combines a transparent 5-factor Python hybrid recommendation engine, server-side Gemini AI storytelling and itinerary generation, an interactive geographic map, a community moderation workflow, and a local artisan & homestay partner ecosystem.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Leaflet, Motion, Lucide React
- **Backend:** Express.js, TypeScript (`tsx`), SQLite (`data/lokvista.db`)
- **AI & Recommendations:** Google Gemini API (`@google/genai`) with Demo Mode fallback, Python 3 hybrid scoring engine (`python/recommendation_engine.py`)

---

## Core Modules

1. **AI Hidden Gem Discovery Engine** (`python/recommendation_engine.py`)
   - Ranks destinations on a normalized `0–100` scale using a transparent weighted formula:
     ```text
     Final Score = 0.35 × Interest Match
                 + 0.20 × Cultural Relevance
                 + 0.15 × Accessibility
                 + 0.15 × Content Quality
                 + 0.15 × Underexposure Score
     ```
   - Explains *why* each destination is recommended without fabricating visitor counts or ratings.

2. **CultureLens AI** (`server/geminiService.ts`)
   - Converts verified heritage archives into **Short Story Mode** or **Detailed Cultural Guides**, keeping verified records clearly separated from community-submitted notes.

3. **FoodTrail Explorer**
   - State-wise and region-wise culinary discovery across North, South, East, West, Northeast, and Central India with traditional ingredients, cooking practices, and culinary stories.

4. **AI Smart Yatra Planner**
   - Generates day-wise itineraries with places, food experiences, cultural activities, travel sequences, and indicative INR budgets—complete with inline day editing and dashboard saving.

5. **Interactive Explore Map**
   - Built with Leaflet + OpenStreetMap tiles alongside an Editorial India Geo-Atlas view for reliable inspection in offline or sandboxed environments.

6. **Community Connect & Admin Moderation**
   - Authenticated travellers submit hidden gems, cultural stories, and food tips as `Pending Review`. Administrators verify or reject submissions, verify local businesses, and moderate user reports.

7. **Local Business Portal**
   - Homestays, artisans, local guides, and food kitchens register listings, track engagement counts, select Free vs Partner Tier preferences, and receive direct traveller enquiries.

---

## Project Structure

```text
lokvista-ai/
├── data/                       # SQLite database (lokvista.db)
├── python/
│   ├── recommendation_engine.py
│   └── test_recommendation_engine.py
├── server/
│   ├── api.test.ts             # Backend API tests
│   ├── auth.ts                 # Authentication & role helpers
│   ├── db.ts                   # SQLite connection & schema
│   ├── geminiService.ts        # Server-side Gemini AI integration
│   ├── recommendationBridge.ts # Node-to-Python recommendation bridge
│   ├── seed.ts                 # Demo data seeding
│   └── types.ts
├── src/
│   ├── assets/images/          # Curated destination & culinary imagery
│   ├── components/             # Reusable UI components (Navbar, Footer, Cards, etc.)
│   ├── context/                # AuthContext
│   ├── pages/                  # Landing, Explore, Map, CultureLens, FoodTrail, Planner, Dashboards
│   ├── App.tsx
│   ├── main.tsx
│   └── types.ts
├── server.ts                   # Express + Vite server entry point
├── .env.example                # Environment variable template
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **Python 3** (for the recommendation engine and its unit tests)

### 1. Clone & Install

```bash
git clone https://github.com/Tanya-garg10/LokVista-AI.git
cd LokVista-AI
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
| :--- | :--- |
| `GEMINI_API_KEY` | Server-side Gemini API key (falls back to clearly labelled **Demo Mode** when unset) |
| `APP_URL` | Deployment base URL |
| `ADMIN_PASSCODE` | Optional server-side passcode for Admin login (if unset, use the First-Run Admin setup form) |

### 3. Run Locally

```bash
npm run dev      # Starts Express + Vite on port 3000
npm run build    # Builds production frontend into dist/
npm run lint     # TypeScript check (tsc --noEmit)
npm start        # Runs Express server in production mode
```

### 4. Run Tests

```bash
python3 -m unittest python/test_recommendation_engine.py
npx tsx server/api.test.ts
```

---

## Seeded Demo Credentials

| Role | Email | Password / Access |
| :--- | :--- | :--- |
| **Traveller** | `aarav@lokvista.in` | `Traveler@2026` |
| **Local Business / Artisan** | `meera.craft@lokvista.in` | `Artisan@2026` |
| **Admin** | — | Set `ADMIN_PASSCODE` in `.env`, or use the **First-Run Admin Claim** tab in Sign In when no admin exists yet. |

---

## Key REST API Endpoints

| Domain | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register` · `POST /api/auth/login` · `POST /api/auth/claim-admin` · `GET/PATCH /api/auth/me` |
| **Discovery** | `GET /api/destinations` · `GET /api/destinations/:slug` · `POST /api/recommendations` · `GET /api/foods` · `GET /api/culture` |
| **AI Services** | `POST /api/ai/discover` · `POST /api/ai/culture-story` · `POST /api/ai/itinerary` |
| **User & Trips** | `GET /api/user/dashboard` · `POST /api/user/saved` · `POST/PATCH/DELETE /api/itineraries` |
| **Community** | `GET/POST /api/community` · `POST /api/destinations/:id/reviews` · `POST /api/reports` |
| **Businesses** | `GET/POST/PATCH /api/businesses` · `POST /api/businesses/:id/enquire` · `GET /api/businesses/owner/enquiries` |
| **Admin** | `GET /api/admin/overview` · `PATCH /api/admin/community/:id` · `PATCH /api/admin/businesses/:id` · `PATCH /api/admin/reports/:id` · `POST /api/admin/destinations` · `POST /api/admin/foods` |
