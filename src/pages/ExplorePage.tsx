import { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal, Compass, Map as MapIcon, RotateCcw } from 'lucide-react';
import { DestinationCard } from '../components/DestinationCard';
import type { Destination, PageId } from '../types';

interface ExplorePageProps {
  initialMode: 'explore' | 'hidden-gems';
  initialRegion?: string;
  savedDestIds: Set<number>;
  onToggleSaveDest: (id: number) => void;
  onNavigate: (page: PageId, param?: string) => void;
}

const INTEREST_OPTIONS = [
  { id: 'nature', label: 'Nature' },
  { id: 'heritage', label: 'Heritage' },
  { id: 'culture', label: 'Culture' },
  { id: 'spirituality', label: 'Spirituality' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'culinary', label: 'Culinary' },
];

const REGION_OPTIONS = [
  'all',
  'North India',
  'South India',
  'East India',
  'West India',
  'Northeast India',
  'Central India',
];

const TRAVEL_STYLES = ['solo', 'couple', 'family', 'group'];

export function ExplorePage({
  initialMode,
  initialRegion = 'all',
  savedDestIds,
  onToggleSaveDest,
  onNavigate,
}: ExplorePageProps) {
  const [mode, setMode] = useState<'explore' | 'hidden-gems'>(initialMode);
  const [region, setRegion] = useState<string>(initialRegion);
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [budget, setBudget] = useState<number>(20000);
  const [distanceBand, setDistanceBand] = useState<string>('any');
  const [durationDays, setDurationDays] = useState<number>(3);
  const [travelStyle, setTravelStyle] = useState<string>('solo');
  const [interests, setInterests] = useState<string[]>(['culture', 'heritage']);
  const [searchText, setSearchText] = useState<string>('');
  const [results, setResults] = useState<Destination[]>([]);
  const [engineUsed, setEngineUsed] = useState<string>('python');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialRegion) setRegion(initialRegion);
  }, [initialRegion]);

  const fetchRecommendations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interests,
          budget_inr: budget,
          distance_band: distanceBand,
          duration_days: durationDays,
          travel_style: travelStyle,
          state: stateFilter,
          region,
          query: searchText,
          limit: 14,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to rank destinations');
      setResults(data.recommendations || []);
      setEngineUsed(data.engine || 'python');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch destinations.');
    } finally {
      setLoading(false);
    }
  }, [interests, budget, distanceBand, durationDays, travelStyle, stateFilter, region, searchText]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const toggleInterest = (id: string) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetFilters = () => {
    setRegion('all');
    setStateFilter('all');
    setBudget(20000);
    setDistanceBand('any');
    setDurationDays(3);
    setTravelStyle('solo');
    setInterests(['culture', 'heritage']);
    setSearchText('');
  };

  const statesList = Array.from(new Set(results.map((r) => r.state))).sort();
  const topMatch = results[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E2DDD3]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
            {mode === 'hidden-gems' ? 'Hybrid Recommendation Engine' : 'Destination Atlas'}
          </p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
            {mode === 'hidden-gems' ? 'AI Hidden Gem Discovery Engine' : 'Explore Lesser-Known India'}
          </h1>
          <p className="mt-2 text-sm text-[#57615A] max-w-2xl">
            Ranked transparently with our 5-factor formula: 35% Interest Match + 20% Cultural Relevance + 15% Accessibility + 15% Content Quality + 15% Underexposure.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex p-1 bg-[#F1ECE3] rounded-lg border border-[#E2DDD3]">
            <button
              type="button"
              onClick={() => setMode('explore')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'explore' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A] hover:text-[#1A241E]'
              }`}
            >
              Catalog View
            </button>
            <button
              type="button"
              onClick={() => setMode('hidden-gems')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                mode === 'hidden-gems' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A] hover:text-[#1A241E]'
              }`}
            >
              Hidden Gems Engine
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#E2DDD3] bg-white text-xs font-semibold text-[#1A241E] hover:border-[#1B4332] transition-colors whitespace-nowrap"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#1B4332]" />
            <span>Map View</span>
          </button>
        </div>
      </div>

      {/* Filters Workbench */}
      <div className="mt-8 bg-white border border-[#E2DDD3] rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1A241E]">
            <SlidersHorizontal className="h-4 w-4 text-[#1B4332]" />
            <span>Discovery Parameters</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57615A] hover:text-[#1B4332]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">Search place or craft</label>
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="e.g. Majuli, masks, stepwell..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2] focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">Region</label>
            <select
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setStateFilter('all');
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2] focus:outline-none focus:border-[#1B4332]"
            >
              {REGION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'all' ? 'All Indian Regions' : opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">State</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2] focus:outline-none focus:border-[#1B4332]"
            >
              <option value="all">All States</option>
              {statesList.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">
              Max Budget: <span className="font-mono tabular-nums font-semibold text-[#1A241E]">₹{budget.toLocaleString('en-IN')}</span>
            </label>
            <input
              type="range"
              min={6000}
              max={25000}
              step={500}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[#1B4332] mt-2"
            />
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-[#E2DDD3] grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[#57615A] mb-2">Travel Interests</p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const active = interests.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleInterest(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                        : 'bg-[#FAF7F2] text-[#57615A] border-[#E2DDD3] hover:border-[#1B4332]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">Travel Distance</label>
            <select
              value={distanceBand}
              onChange={(e) => setDistanceBand(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            >
              <option value="any">Any Distance</option>
              <option value="short">Short Escape</option>
              <option value="medium">Medium Rail/Road</option>
              <option value="long">Long Expedition</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">Duration (Days)</label>
            <select
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            >
              {[2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>
                  {d} Days
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-[#57615A] mb-1.5">Traveller Type</label>
            <select
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            >
              {TRAVEL_STYLES.map((st) => (
                <option key={st} value={st}>
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Top Match Transparent Score Breakdown (Visible in Hidden Gems mode) */}
      {mode === 'hidden-gems' && topMatch && topMatch.score_breakdown && (
        <div className="mt-6 bg-[#F1ECE3] border border-[#E2DDD3] rounded-xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                Top Ranked Hidden Gem · Engine: {engineUsed === 'python' ? 'Python Hybrid Scorer' : 'Deterministic Scorer'}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1A241E]">
                {topMatch.name}, {topMatch.state} — {topMatch.final_score}/100
              </h2>
              <p className="mt-1 text-sm text-[#57615A]">
                {(topMatch.recommendation_reasons || []).join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('destination', topMatch.slug)}
              className="px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23] whitespace-nowrap self-start"
            >
              Inspect Destination Dossier
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-[#E2DDD3] text-xs">
            <div>
              <span className="text-[#57615A]">Interest Match (35%)</span>
              <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#1A241E]">
                {topMatch.score_breakdown.interest_match}/100
              </p>
            </div>
            <div>
              <span className="text-[#57615A]">Cultural Depth (20%)</span>
              <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#1A241E]">
                {topMatch.score_breakdown.cultural_relevance}/100
              </p>
            </div>
            <div>
              <span className="text-[#57615A]">Accessibility (15%)</span>
              <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#1A241E]">
                {topMatch.score_breakdown.accessibility}/100
              </p>
            </div>
            <div>
              <span className="text-[#57615A]">Content Quality (15%)</span>
              <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#1A241E]">
                {topMatch.score_breakdown.content_quality}/100
              </p>
            </div>
            <div>
              <span className="text-[#57615A]">Underexposure (15%)</span>
              <p className="mt-1 font-mono tabular-nums text-base font-semibold text-[#1B4332]">
                {topMatch.score_breakdown.underexposure}/100
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Results Grid */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4 text-xs text-[#57615A]">
          <span className="tabular-nums">{results.length} destinations ranked</span>
          <span>Ordered by weighted relevance score</span>
        </div>

        {error && (
          <div className="p-4 bg-[#FDF2F2] border border-[#F5C2C2] rounded-xl text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-96 bg-white border border-[#E2DDD3] rounded-xl animate-pulse" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="p-10 bg-white border border-[#E2DDD3] rounded-xl text-center">
            <Compass className="h-8 w-8 text-[#57615A] mx-auto" />
            <h3 className="mt-3 font-serif text-xl font-semibold text-[#1A241E]">
              No destinations matched those exact filters
            </h3>
            <p className="mt-1 text-sm text-[#57615A]">
              Try increasing your budget ceiling or resetting the state filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {results.map((dest) => (
              <DestinationCard
                key={dest.id}
                destination={dest}
                onSelect={(slug) => onNavigate('destination', slug)}
                isSaved={savedDestIds.has(dest.id)}
                onToggleSave={onToggleSaveDest}
                showScoreDetails
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
