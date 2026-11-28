import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { DestinationRecord, ScoreBreakdown } from './types.ts';

export interface RecommendationPreferences {
  interests?: string[];
  budget_inr?: number | null;
  distance_band?: string;
  duration_days?: number | null;
  travel_style?: string;
  state?: string;
  region?: string;
  query?: string;
  limit?: number;
}

interface PythonRecommendationItem {
  id: number;
  slug: string;
  final_score: number;
  score_breakdown: ScoreBreakdown;
  recommendation_reasons: string[];
}

export function runRecommendationEngine(
  destinations: DestinationRecord[],
  preferences: RecommendationPreferences
): { engine: 'python' | 'typescript-fallback'; results: DestinationRecord[] } {
  const scriptPath = path.resolve(process.cwd(), 'python', 'recommendation_engine.py');
  const payload = JSON.stringify({ destinations, preferences });

  try {
    const stdout = execFileSync('python3', [scriptPath], {
      input: payload,
      encoding: 'utf8',
      timeout: 5000,
      maxBuffer: 4 * 1024 * 1024,
    });
    const parsed = JSON.parse(stdout) as { recommendations: PythonRecommendationItem[] };
    const byId = new Map(destinations.map((d) => [d.id, d]));
    const ranked: DestinationRecord[] = [];
    for (const rec of parsed.recommendations || []) {
      const dest = byId.get(rec.id);
      if (dest) {
        ranked.push({
          ...dest,
          final_score: rec.final_score,
          score_breakdown: rec.score_breakdown,
          recommendation_reasons: rec.recommendation_reasons,
        });
      }
    }
    return { engine: 'python', results: ranked };
  } catch {
    // Fallback mirror if python3 binary is unavailable in a given environment
    const scored = destinations
      .filter((d) => {
        if (preferences.state && preferences.state !== 'all') {
          if (!d.state.toLowerCase().includes(preferences.state.toLowerCase())) return false;
        }
        if (preferences.region && preferences.region !== 'all') {
          if (d.region.toLowerCase() !== preferences.region.toLowerCase()) return false;
        }
        return true;
      })
      .map((d) => {
        const interests = (preferences.interests || []).map((i) => i.toLowerCase());
        const tags = new Set([d.category.toLowerCase(), ...d.themes.map((t) => t.toLowerCase())]);
        const matched = interests.filter((i) => tags.has(i));
        const interestMatch =
          interests.length > 0 ? Math.min(100, 35 + (matched.length / interests.length) * 65) : 76;
        const finalScore = Number(
          (
            0.35 * interestMatch +
            0.2 * d.cultural_relevance +
            0.15 * d.accessibility_score +
            0.15 * d.content_quality +
            0.15 * d.underexposure_score
          ).toFixed(1)
        );
        return {
          ...d,
          final_score: finalScore,
          score_breakdown: {
            interest_match: Number(interestMatch.toFixed(1)),
            cultural_relevance: d.cultural_relevance,
            accessibility: d.accessibility_score,
            content_quality: d.content_quality,
            underexposure: d.underexposure_score,
          },
          recommendation_reasons:
            matched.length > 0
              ? [`Aligns with your ${matched.join(', ')} focus`]
              : ['Balanced heritage relevance and low mainstream crowding'],
        };
      })
      .sort((a, b) => (b.final_score ?? 0) - (a.final_score ?? 0));

    const limit = preferences.limit ?? scored.length;
    return { engine: 'typescript-fallback', results: scored.slice(0, limit) };
  }
}
