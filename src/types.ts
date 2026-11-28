export type PageId =
  | 'landing'
  | 'explore'
  | 'hidden-gems'
  | 'food'
  | 'culture'
  | 'planner'
  | 'map'
  | 'destination'
  | 'community'
  | 'business'
  | 'dashboard'
  | 'admin'
  | 'auth'
  | 'about';

export type UserRole = 'traveller' | 'business' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  bio: string;
  home_city: string;
  created_at: string;
}

export interface ScoreBreakdown {
  interest_match: number;
  cultural_relevance: number;
  accessibility: number;
  content_quality: number;
  underexposure: number;
}

export interface Destination {
  id: number;
  slug: string;
  name: string;
  state: string;
  region: string;
  category: string;
  themes: string[];
  short_tagline: string;
  description: string;
  best_season: string;
  estimated_budget_inr: number;
  distance_band: 'short' | 'medium' | 'long';
  travel_duration_days: number;
  travel_styles: string[];
  lat: number;
  lng: number;
  image_url: string;
  cultural_relevance: number;
  accessibility_score: number;
  content_quality: number;
  underexposure_score: number;
  cultural_highlights: string[];
  food_highlights: string[];
  history_summary: string;
  traditions: string[];
  festivals: string[];
  folk_art: string;
  handicrafts: string;
  regional_languages: string;
  source_attribution: string;
  verification_status: VerificationStatus;
  final_score?: number;
  score_breakdown?: ScoreBreakdown;
  recommendation_reasons?: string[];
}

export interface FoodItem {
  id: number;
  slug: string;
  name: string;
  region: string;
  state: string;
  category: string;
  destination_id: number | null;
  destination_name: string;
  description: string;
  ingredients: string[];
  cooking_practice: string;
  cultural_story: string;
  vendor_info: string;
  image_url: string;
  is_verified: boolean;
}

export interface CultureRecord {
  id: number;
  destination_id: number;
  destination_slug?: string;
  destination_name?: string;
  destination_image?: string;
  title: string;
  state: string;
  category: string;
  historical_background: string;
  traditions: string;
  festivals: string;
  folk_art: string;
  handicrafts: string;
  languages: string;
  significance: string;
  source_attribution: string;
  verification_status: VerificationStatus;
}

export interface BusinessListing {
  id: number;
  owner_id: number;
  name: string;
  category: 'food_vendor' | 'homestay' | 'guide' | 'artisan' | 'cultural_provider';
  state: string;
  city_village: string;
  destination_id: number | null;
  destination_name: string;
  description: string;
  services: string[];
  contact_email: string;
  image_url: string;
  tier: 'free' | 'premium';
  verification_status: VerificationStatus;
  views_count: number;
  created_at: string;
}

export interface CommunityPost {
  id: number;
  user_id: number;
  author_name: string;
  post_type: 'hidden_gem' | 'cultural_story' | 'food_tip' | 'travel_journal';
  title: string;
  state: string;
  destination_name: string;
  content: string;
  image_url: string;
  verification_status: VerificationStatus;
  created_at: string;
}

export interface ReviewItem {
  id: number;
  destination_id: number;
  user_id: number;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface ItineraryDay {
  day: number;
  title: string;
  places_to_visit: string[];
  food_experiences: string[];
  cultural_activities: string[];
  estimated_expense_inr: number;
  travel_sequence: string;
  practical_note: string;
}

export interface GeneratedItinerary {
  mode: 'live' | 'demo';
  notice?: string;
  title: string;
  overview: string;
  total_estimated_inr: number;
  days_plan: ItineraryDay[];
  practical_recommendations: string[];
  disclaimer: string;
}
