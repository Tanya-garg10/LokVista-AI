import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'lokvista.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('traveller', 'business', 'admin')) DEFAULT 'traveller',
    bio TEXT NOT NULL DEFAULT '',
    home_city TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS destinations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    state TEXT NOT NULL,
    region TEXT NOT NULL,
    category TEXT NOT NULL,
    themes_json TEXT NOT NULL DEFAULT '[]',
    short_tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    best_season TEXT NOT NULL,
    estimated_budget_inr INTEGER NOT NULL,
    distance_band TEXT NOT NULL CHECK(distance_band IN ('short', 'medium', 'long')) DEFAULT 'medium',
    travel_duration_days INTEGER NOT NULL DEFAULT 3,
    travel_styles_json TEXT NOT NULL DEFAULT '["solo","couple","family"]',
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    cultural_relevance INTEGER NOT NULL DEFAULT 80,
    accessibility_score INTEGER NOT NULL DEFAULT 75,
    content_quality INTEGER NOT NULL DEFAULT 85,
    underexposure_score INTEGER NOT NULL DEFAULT 80,
    cultural_highlights_json TEXT NOT NULL DEFAULT '[]',
    food_highlights_json TEXT NOT NULL DEFAULT '[]',
    history_summary TEXT NOT NULL DEFAULT '',
    traditions_json TEXT NOT NULL DEFAULT '[]',
    festivals_json TEXT NOT NULL DEFAULT '[]',
    folk_art TEXT NOT NULL DEFAULT '',
    handicrafts TEXT NOT NULL DEFAULT '',
    regional_languages TEXT NOT NULL DEFAULT '',
    source_attribution TEXT NOT NULL DEFAULT '',
    verification_status TEXT NOT NULL CHECK(verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'verified',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS foods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    region TEXT NOT NULL,
    state TEXT NOT NULL,
    category TEXT NOT NULL,
    destination_id INTEGER,
    destination_name TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    ingredients_json TEXT NOT NULL DEFAULT '[]',
    cooking_practice TEXT NOT NULL,
    cultural_story TEXT NOT NULL,
    vendor_info TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    is_verified INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS culture_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    state TEXT NOT NULL,
    category TEXT NOT NULL,
    historical_background TEXT NOT NULL,
    traditions TEXT NOT NULL,
    festivals TEXT NOT NULL,
    folk_art TEXT NOT NULL,
    handicrafts TEXT NOT NULL,
    languages TEXT NOT NULL,
    significance TEXT NOT NULL,
    source_attribution TEXT NOT NULL,
    verification_status TEXT NOT NULL CHECK(verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'verified',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    author_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    verification_status TEXT NOT NULL CHECK(verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'verified',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS businesses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('food_vendor', 'homestay', 'guide', 'artisan', 'cultural_provider')),
    state TEXT NOT NULL,
    city_village TEXT NOT NULL,
    destination_id INTEGER,
    destination_name TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL,
    services_json TEXT NOT NULL DEFAULT '[]',
    contact_email TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    tier TEXT NOT NULL CHECK(tier IN ('free', 'premium')) DEFAULT 'free',
    verification_status TEXT NOT NULL CHECK(verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'pending',
    views_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    business_id INTEGER NOT NULL,
    user_id INTEGER,
    sender_name TEXT NOT NULL,
    sender_email TEXT NOT NULL,
    message TEXT NOT NULL,
    travel_dates TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS itineraries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    start_location TEXT NOT NULL,
    destination_or_region TEXT NOT NULL,
    days INTEGER NOT NULL,
    budget_inr INTEGER NOT NULL,
    interests_json TEXT NOT NULL DEFAULT '[]',
    travellers_count INTEGER NOT NULL DEFAULT 2,
    travel_type TEXT NOT NULL DEFAULT 'couple',
    plan_json TEXT NOT NULL,
    ai_mode TEXT NOT NULL DEFAULT 'live',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS community_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    author_name TEXT NOT NULL,
    post_type TEXT NOT NULL CHECK(post_type IN ('hidden_gem', 'cultural_story', 'food_tip', 'travel_journal')),
    title TEXT NOT NULL,
    state TEXT NOT NULL,
    destination_name TEXT NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT NOT NULL DEFAULT '',
    verification_status TEXT NOT NULL CHECK(verification_status IN ('pending', 'verified', 'rejected')) DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    reporter_name TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id INTEGER NOT NULL,
    target_title TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('open', 'resolved', 'dismissed')) DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS saved_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item_type TEXT NOT NULL CHECK(item_type IN ('destination', 'food')),
    item_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, item_type, item_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
