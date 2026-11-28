#!/usr/bin/env python3
"""
LokVista AI — Hybrid Content-Based Recommendation Engine

Calculates normalized 0-100 destination relevance using:
Final Score =
  0.35 * Interest Match +
  0.20 * Cultural Relevance +
  0.15 * Accessibility +
  0.15 * Content Quality +
  0.15 * Underexposure Score
"""

from __future__ import annotations

import json
import re
import sys
from typing import Any, Dict, List


WEIGHTS = {
    "interest_match": 0.35,
    "cultural_relevance": 0.20,
    "accessibility": 0.15,
    "content_quality": 0.15,
    "underexposure": 0.15,
}


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def tokenize(text: str) -> set[str]:
    if not text:
        return set()
    return {
        tok
        for tok in re.findall(r"[a-z0-9]+", text.lower())
        if len(tok) > 2
    }


def compute_interest_match(dest: Dict[str, Any], prefs: Dict[str, Any]) -> tuple[float, List[str]]:
    reasons: List[str] = []
    subscores: List[tuple[float, float]] = []  # (score 0..100, weight)

    user_interests = [str(i).strip().lower() for i in (prefs.get("interests") or []) if str(i).strip()]
    dest_categories = {str(dest.get("category", "")).strip().lower()}
    dest_themes = {str(t).strip().lower() for t in (dest.get("themes") or [])}
    all_dest_tags = dest_categories | dest_themes

    # 1. Interest overlap (45% of interest match)
    if user_interests:
        matched = [i for i in user_interests if i in all_dest_tags]
        overlap_ratio = len(matched) / len(user_interests)
        interest_score = clamp(25.0 + overlap_ratio * 75.0)
        if matched:
            reasons.append(f"Aligns with your {', '.join(m.title() for m in matched)} focus")
        subscores.append((interest_score, 0.45))
    else:
        subscores.append((72.0, 0.45))

    # 2. Budget compatibility (20% of interest match)
    budget = prefs.get("budget_inr")
    est_budget = float(dest.get("estimated_budget_inr") or 12000)
    if budget is not None and float(budget) > 0:
        b = float(budget)
        if est_budget <= b:
            ratio = est_budget / b
            budget_score = 100.0 if ratio >= 0.45 else 85.0
            reasons.append(f"Fits comfortably within ₹{int(b):,} budget (est. ₹{int(est_budget):,})")
        else:
            over_ratio = (est_budget - b) / max(b, 1.0)
            budget_score = clamp(80.0 - over_ratio * 90.0)
        subscores.append((budget_score, 0.20))
    else:
        subscores.append((78.0, 0.20))

    # 3. Duration compatibility (15% of interest match)
    req_days = prefs.get("duration_days")
    ideal_days = float(dest.get("travel_duration_days") or 3)
    if req_days is not None and float(req_days) > 0:
        diff = abs(float(req_days) - ideal_days)
        dur_score = clamp(100.0 - diff * 18.0)
        if diff <= 1:
            reasons.append(f"Well-paced for a {int(ideal_days)}-day journey")
        subscores.append((dur_score, 0.15))
    else:
        subscores.append((80.0, 0.15))

    # 4. Travel style match (10% of interest match)
    travel_style = str(prefs.get("travel_style") or "").strip().lower()
    dest_styles = {str(s).strip().lower() for s in (dest.get("travel_styles") or [])}
    if travel_style:
        if travel_style in dest_styles:
            style_score = 100.0
            reasons.append(f"Suited for {travel_style} travellers")
        else:
            style_score = 52.0
        subscores.append((style_score, 0.10))
    else:
        subscores.append((75.0, 0.10))

    # 5. Distance band & query relevance (10% of interest match)
    dist_pref = str(prefs.get("distance_band") or "").strip().lower()
    dest_dist = str(dest.get("distance_band") or "").strip().lower()
    dist_score = 80.0
    if dist_pref and dist_pref != "any":
        dist_score = 100.0 if dist_pref == dest_dist else 58.0
        if dist_pref == dest_dist:
            reasons.append(f"Matches your {dest_dist} travel range")

    query = str(prefs.get("query") or "").strip()
    if query:
        q_tokens = tokenize(query)
        corpus = " ".join(
            [
                str(dest.get("name", "")),
                str(dest.get("state", "")),
                str(dest.get("region", "")),
                str(dest.get("short_tagline", "")),
                str(dest.get("description", "")),
                " ".join(dest.get("cultural_highlights") or []),
                " ".join(dest.get("food_highlights") or []),
            ]
        )
        c_tokens = tokenize(corpus)
        if q_tokens:
            hit_count = len(q_tokens & c_tokens)
            q_score = clamp(35.0 + (hit_count / len(q_tokens)) * 65.0)
            if hit_count > 0:
                reasons.append("Directly matches keywords in your discovery query")
            dist_score = (dist_score * 0.4) + (q_score * 0.6)

    subscores.append((dist_score, 0.10))

    weighted_sum = sum(score * w for score, w in subscores)
    return round(clamp(weighted_sum), 1), reasons


def recommend_destinations(
    destinations: List[Dict[str, Any]],
    preferences: Dict[str, Any],
) -> List[Dict[str, Any]]:
    state_filter = str(preferences.get("state") or "").strip().lower()
    region_filter = str(preferences.get("region") or "").strip().lower()
    limit = int(preferences.get("limit") or len(destinations) or 20)

    ranked: List[Dict[str, Any]] = []

    for dest in destinations:
        if state_filter and state_filter != "all":
            if state_filter not in str(dest.get("state", "")).lower():
                continue
        if region_filter and region_filter != "all":
            if region_filter != str(dest.get("region", "")).lower():
                continue

        interest_match, reasons = compute_interest_match(dest, preferences)
        cultural_relevance = clamp(float(dest.get("cultural_relevance") or 75.0))
        accessibility = clamp(float(dest.get("accessibility_score") or 70.0))
        content_quality = clamp(float(dest.get("content_quality") or 80.0))
        underexposure = clamp(float(dest.get("underexposure_score") or 75.0))

        # Balance underexposure with accessibility/content quality safety floor
        if accessibility < 45 or content_quality < 50:
            effective_underexposure = underexposure * 0.6
        else:
            effective_underexposure = underexposure

        final_score = (
            WEIGHTS["interest_match"] * interest_match
            + WEIGHTS["cultural_relevance"] * cultural_relevance
            + WEIGHTS["accessibility"] * accessibility
            + WEIGHTS["content_quality"] * content_quality
            + WEIGHTS["underexposure"] * effective_underexposure
        )
        final_score = round(clamp(final_score), 1)

        if underexposure >= 80:
            reasons.append("Surfaced for high cultural depth with low mainstream crowding")
        elif cultural_relevance >= 88:
            reasons.append("Recognized for distinctive living heritage and regional traditions")

        if not reasons:
            reasons.append(
                f"Balanced score across heritage depth ({int(cultural_relevance)}/100) and visitor readiness"
            )

        ranked.append(
            {
                "id": dest.get("id"),
                "slug": dest.get("slug"),
                "final_score": final_score,
                "score_breakdown": {
                    "interest_match": round(interest_match, 1),
                    "cultural_relevance": round(cultural_relevance, 1),
                    "accessibility": round(accessibility, 1),
                    "content_quality": round(content_quality, 1),
                    "underexposure": round(effective_underexposure, 1),
                },
                "recommendation_reasons": reasons[:3],
            }
        )

    ranked.sort(key=lambda item: item["final_score"], reverse=True)
    return ranked[:limit]


def main() -> None:
    raw = sys.stdin.read().strip()
    if not raw:
        print(json.dumps({"recommendations": []}))
        return
    payload = json.loads(raw)
    destinations = payload.get("destinations") or []
    preferences = payload.get("preferences") or {}
    results = recommend_destinations(destinations, preferences)
    print(json.dumps({"recommendations": results}))


if __name__ == "__main__":
    main()
