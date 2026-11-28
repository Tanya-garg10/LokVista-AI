export type UserRole = 'traveller' | 'business' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface UserRecord {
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

export interface DestinationRecord {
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
  created_at: string;
  final_score?: number;
  score_breakdown?: ScoreBreakdown;
  recommendation_reasons?: string[];
}

export interface FoodRecord {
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
  created_at: string;
}

export interface BusinessRecord {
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

export interface CommunityPostRecord {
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
