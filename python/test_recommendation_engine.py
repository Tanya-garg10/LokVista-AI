import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
from recommendation_engine import recommend_destinations, WEIGHTS


SAMPLE_DESTINATIONS = [
    {
        "id": 1,
        "slug": "majuli",
        "name": "Majuli",
        "state": "Assam",
        "region": "Northeast India",
        "category": "Culture",
        "themes": ["culture", "spirituality", "nature"],
        "estimated_budget_inr": 14000,
        "travel_duration_days": 3,
        "travel_styles": ["solo", "couple", "family"],
        "distance_band": "long",
        "cultural_relevance": 96,
        "accessibility_score": 72,
        "content_quality": 90,
        "underexposure_score": 89,
        "short_tagline": "River island Satras and mask craft",
        "description": "Brahmputra river island known for Neo-Vaishnavite monasteries and Samaguri masks.",
        "cultural_highlights": ["Samaguri Satra masks", "Mising handloom"],
        "food_highlights": ["Khar", "Masor Tenga"],
    },
    {
        "id": 2,
        "slug": "orchha",
        "name": "Orchha",
        "state": "Madhya Pradesh",
        "region": "Central India",
        "category": "Heritage",
        "themes": ["heritage", "culture", "spirituality"],
        "estimated_budget_inr": 9500,
        "travel_duration_days": 2,
        "travel_styles": ["solo", "couple", "family", "group"],
        "distance_band": "medium",
        "cultural_relevance": 91,
        "accessibility_score": 88,
        "content_quality": 89,
        "underexposure_score": 76,
        "short_tagline": "Bundela cenotaphs on the Betwa river",
        "description": "16th-century fortified palaces and riverfront chhatris in Bundelkhand.",
        "cultural_highlights": ["Jahangir Mahal", "Betwa cenotaphs"],
        "food_highlights": ["Bundeli Bhakri"],
    },
]


class RecommendationEngineTests(unittest.TestCase):
    def test_weights_sum_to_one(self):
        self.assertAlmostEqual(sum(WEIGHTS.values()), 1.0, places=5)

    def test_scores_stay_within_zero_to_hundred(self):
        results = recommend_destinations(
            SAMPLE_DESTINATIONS,
            {
                "interests": ["culture", "nature"],
                "budget_inr": 15000,
                "duration_days": 3,
                "travel_style": "solo",
            },
        )
        self.assertEqual(len(results), 2)
        for r in results:
            self.assertGreaterEqual(r["final_score"], 0.0)
            self.assertLessEqual(r["final_score"], 100.0)
            self.assertTrue(len(r["recommendation_reasons"]) >= 1)

    def test_state_and_region_filters(self):
        results = recommend_destinations(
            SAMPLE_DESTINATIONS,
            {"region": "Northeast India"},
        )
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["slug"], "majuli")

    def test_underexposure_surfaces_majuli_for_culture_nature(self):
        results = recommend_destinations(
            SAMPLE_DESTINATIONS,
            {
                "interests": ["culture", "nature"],
                "budget_inr": 18000,
                "duration_days": 3,
                "travel_style": "solo",
            },
        )
        self.assertEqual(results[0]["slug"], "majuli")


if __name__ == "__main__":
    unittest.main()
