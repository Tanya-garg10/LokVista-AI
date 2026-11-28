import { useState, type FormEvent } from 'react';
import { Search, ArrowRight, Compass, Utensils, Landmark, Users, Store } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import { DestinationCard } from '../components/DestinationCard';
import type { BusinessListing, CommunityPost, Destination, FoodItem, PageId } from '../types';

interface LandingPageProps {
  destinations: Destination[];
  foods: FoodItem[];
  posts: CommunityPost[];
  businesses: BusinessListing[];
  savedDestIds: Set<number>;
  onToggleSaveDest: (id: number) => void;
  onNavigate: (page: PageId, param?: string) => void;
  onSelectRegion: (region: string) => void;
}

const REGIONS = [
  { name: 'Northeast India', note: 'Majuli, Ziro Valley, Nongriat & Mon' },
  { name: 'Central India', note: 'Orchha, Mandu & Bundela valleys' },
  { name: 'South India', note: 'Chettinad, Bekal & Anegundi' },
  { name: 'West India', note: 'Barmer Thar craft ateliers' },
  { name: 'East India', note: 'Raghurajpur & Rajgir foothills' },
  { name: 'North India', note: 'Chitrakoot ghats & Dudhwa Terai' },
];

export function LandingPage({
  destinations,
  foods,
  posts,
  businesses,
  savedDestIds,
  onToggleSaveDest,
  onNavigate,
  onSelectRegion,
}: LandingPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<{
    mode: 'live' | 'demo';
    notice?: string;
    editorial_note: string;
    recommendations: Destination[];
  } | null>(null);

  const handleAiSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: searchQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Discovery search failed');
      setAiResult(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to run discovery search.');
    } finally {
      setAiLoading(false);
    }
  };

  const featuredDests = destinations.slice(0, 4);
  const featuredFoods = foods.slice(0, 3);
  const featuredPosts = posts.filter((p) => p.verification_status === 'verified').slice(0, 2);
  const featuredBusinesses = businesses.filter((b) => b.verification_status === 'verified').slice(0, 3);

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative bg-[#142920] text-[#FAF7F2] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/src/assets/images/hero_lokvista_india_1795845827526.jpg"
            alt="Sunrise over serene sandstone riverfront ghats and misty hills in rural India"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1E17]/95 via-[#0D1E17]/55 to-[#0D1E17]/40" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#E4C988]">
              LokVista AI · Discover the India Beyond the Famous
            </p>
            <h1 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-balance text-[#FAF7F2]">
              The India You Haven&apos;t Discovered Yet.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#E6E2D8] max-w-2xl leading-relaxed">
              Go beyond popular destinations. Discover hidden places, authentic flavours and unforgettable cultural experiences with AI.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('hidden-gems')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#B68D40] text-[#142018] font-semibold text-sm hover:bg-[#C9A052] transition-colors whitespace-nowrap"
              >
                <span>Explore Hidden Gems</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#FAF7F2]/40 text-[#FAF7F2] font-semibold text-sm hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <span>Plan My Journey</span>
              </button>
            </div>
          </div>

          {/* Functional AI Discovery Search Bar */}
          <form
            onSubmit={handleAiSearch}
            className="mt-10 max-w-3xl bg-[#FAF7F2] text-[#1A241E] p-2 rounded-xl border border-[#E2DDD3] shadow-lg flex flex-col sm:flex-row gap-2"
          >
            <div className="flex-1 flex items-center gap-3 px-3">
              <Search className="h-4 w-4 text-[#57615A] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Try: 'quiet river island with folk crafts under 15000' or 'Northeast tribal heritage'"
                aria-label="AI Destination Discovery Search"
                className="w-full py-2.5 text-sm bg-transparent text-[#1A241E] placeholder:text-[#57615A]/75 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={aiLoading}
              className="px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold hover:bg-[#122F23] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {aiLoading ? 'Discovering...' : 'Discover with AI'}
            </button>
          </form>
          {aiError && <p className="mt-2 text-sm text-[#FECACA]">{aiError}</p>}
        </div>
      </section>

      {/* AI Discovery Search Output Panel (when user runs a query) */}
      {aiResult && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-[#E2DDD3]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                AI Discovery Matches · {aiResult.mode === 'live' ? 'Gemini Live' : 'Demo Mode'}
              </p>
              <p className="mt-1 text-sm text-[#57615A] max-w-3xl">{aiResult.editorial_note}</p>
              {aiResult.notice && <p className="mt-1 text-xs text-[#9A4A2D]">{aiResult.notice}</p>}
            </div>
            <button
              type="button"
              onClick={() => setAiResult(null)}
              className="text-xs font-semibold text-[#57615A] hover:text-[#1A241E] self-start"
            >
              Clear Results
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {aiResult.recommendations.map((dest) => (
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
        </section>
      )}

      {/* 2. Trending Hidden Destinations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#9A4A2D]">Curated Atlas</p>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#1A241E]">
              Hidden Destinations Worth Slowing Down For
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline whitespace-nowrap"
          >
            <span>Browse all {destinations.length} places</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredDests.map((dest) => (
            <DestinationCard
              key={dest.id}
              destination={dest}
              onSelect={(slug) => onNavigate('destination', slug)}
              isSaved={savedDestIds.has(dest.id)}
              onToggleSave={onToggleSaveDest}
            />
          ))}
        </div>
      </section>

      {/* 3. Explore by Region */}
      <section className="border-y border-[#E2DDD3] bg-[#F1ECE3]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">Regional Discovery</p>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#1A241E]">
              Explore by Indian Region
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {REGIONS.map((reg) => (
              <button
                key={reg.name}
                type="button"
                onClick={() => onSelectRegion(reg.name)}
                className="text-left p-5 bg-white border border-[#E2DDD3] rounded-xl hover:border-[#1B4332] transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#1A241E]">{reg.name}</h3>
                  <p className="mt-1 text-xs text-[#57615A]">{reg.note}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-[#1B4332] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Regional Food & Cultural Experiences Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col">
            <EditorialVisual
              imageUrl="/src/assets/images/food_regional_thali_1795845829075.jpg"
              title="FoodTrail Regional Kitchens"
              region="Central India"
              kind="food"
              className="h-64 w-full"
            />
            <div className="p-6 flex-1 flex flex-col">
              <div className="flex items-center gap-2 text-xs text-[#9A4A2D] font-semibold uppercase tracking-wider">
                <Utensils className="h-3.5 w-3.5" />
                <span>FoodTrail Explorer</span>
              </div>
              <h3 className="mt-2 font-serif text-2xl font-semibold text-[#1A241E]">
                Heirloom Grains, Forest Botanicals &amp; Hearth Traditions
              </h3>
              <div className="mt-4 space-y-3 flex-1">
                {featuredFoods.map((food) => (
                  <div key={food.id} className="pt-3 border-t border-[#E2DDD3] text-sm">
                    <p className="font-semibold text-[#1A241E]">
                      {food.name}{' '}
                      <span className="font-normal text-xs text-[#57615A]">
                        · {food.state} ({food.region})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#57615A] line-clamp-1">{food.description}</p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('food')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline self-start"
              >
                <span>Open FoodTrail Explorer</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col">
            <EditorialVisual
              imageUrl="/src/assets/images/culture_folk_artisan_1795845829643.jpg"
              title="CultureLens AI Archive"
              region="West India"
              kind="culture"
              className="h-64 w-full"
            />
            <div className="p-6 flex-1 flex flex-col">
              <div className="flex items-center gap-2 text-xs text-[#1B4332] font-semibold uppercase tracking-wider">
                <Landmark className="h-3.5 w-3.5" />
                <span>CultureLens AI</span>
              </div>
              <h3 className="mt-2 font-serif text-2xl font-semibold text-[#1A241E]">
                Living Crafts, Folk Theatre &amp; Verified Cultural Storytelling
              </h3>
              <p className="mt-3 text-sm text-[#57615A] leading-relaxed flex-1">
                Explore Samaguri Satra bamboo masks in Assam, 16-stage natural indigo Ajrakh printing in Barmer, and Pattachitra scroll lineages in Raghurajpur—grounded in verified state archives and artisan guilds.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('culture')}
                  className="px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23] transition-colors"
                >
                  Launch CultureLens AI
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="px-4 py-2.5 rounded-lg border border-[#E2DDD3] text-[#1A241E] text-xs font-semibold hover:border-[#1B4332] transition-colors"
                >
                  View Interactive Map
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. How LokVista Works */}
      <section className="border-y border-[#E2DDD3] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">Platform Architecture</p>
            <h2 className="mt-1.5 font-serif text-3xl font-semibold text-[#1A241E]">
              How LokVista Surfaces Underrated India
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-4 border-t border-[#E2DDD3]">
              <p className="font-mono text-xs text-[#B68D40] font-semibold">01. Hybrid Discovery</p>
              <h3 className="mt-2 font-serif text-xl font-semibold text-[#1A241E]">
                Underexposure Without Compromising Quality
              </h3>
              <p className="mt-2 text-sm text-[#57615A] leading-relaxed">
                Our Python recommendation engine balances your travel interests, budget, and duration with cultural relevance, accessibility, and underexposure so lesser-known places surface fairly.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E2DDD3]">
              <p className="font-mono text-xs text-[#B68D40] font-semibold">02. Grounded Storytelling</p>
              <h3 className="mt-2 font-serif text-xl font-semibold text-[#1A241E]">
                CultureLens AI &amp; Smart Yatra Planning
              </h3>
              <p className="mt-2 text-sm text-[#57615A] leading-relaxed">
                Gemini transforms verified heritage archives into readable regional stories and day-wise itineraries while keeping community notes clearly separated from verified records.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E2DDD3]">
              <p className="font-mono text-xs text-[#B68D40] font-semibold">03. Local Visibility</p>
              <h3 className="mt-2 font-serif text-xl font-semibold text-[#1A241E]">
                Direct Connections to Homestays &amp; Artisans
              </h3>
              <p className="mt-2 text-sm text-[#57615A] leading-relaxed">
                Rural food kitchens, craft guilds, and cultural guides create verified profiles and receive direct traveller enquiries without middleman commissions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Community Stories & Local Business Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                <Users className="h-4 w-4" />
                <span>Community Stories</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="text-xs font-semibold text-[#1B4332] hover:underline"
              >
                All Stories
              </button>
            </div>
            <div className="space-y-4">
              {featuredPosts.map((post) => (
                <article key={post.id} className="p-5 bg-white border border-[#E2DDD3] rounded-xl">
                  <p className="text-xs text-[#57615A]">
                    {post.destination_name}, {post.state} <span aria-hidden="true">·</span> Verified Community Story
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#1A241E]">{post.title}</h3>
                  <p className="mt-2 text-sm text-[#57615A] line-clamp-3 leading-relaxed">{post.content}</p>
                  <p className="mt-3 text-xs text-[#1B4332] font-medium">Shared by {post.author_name}</p>
                </article>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A4A2D]">
                <Store className="h-4 w-4" />
                <span>Local Business Highlights</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('business')}
                className="text-xs font-semibold text-[#1B4332] hover:underline"
              >
                Explore Directory
              </button>
            </div>
            <div className="space-y-4">
              {featuredBusinesses.map((biz) => (
                <article key={biz.id} className="p-5 bg-white border border-[#E2DDD3] rounded-xl">
                  <p className="text-xs text-[#57615A]">
                    {biz.city_village}, {biz.state} <span aria-hidden="true">·</span> {biz.category.replace('_', ' ')}
                  </p>
                  <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#1A241E]">{biz.name}</h3>
                  <p className="mt-2 text-sm text-[#57615A] line-clamp-2 leading-relaxed">{biz.description}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Final CTA */}
      <section className="bg-[#1B4332] text-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl font-semibold text-balance">
              Ready to plan a slower, deeper journey across India?
            </h2>
            <p className="mt-2 text-sm text-[#D6DDD8] max-w-2xl">
              Generate a personalized cultural itinerary or contribute a hidden regional gem for community review.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="px-5 py-3 rounded-lg bg-[#B68D40] text-[#142018] text-sm font-semibold hover:bg-[#C9A052] transition-colors whitespace-nowrap"
            >
              Open Smart Yatra Planner
            </button>
            <button
              type="button"
              onClick={() => onNavigate('business')}
              className="px-5 py-3 rounded-lg border border-[#FAF7F2]/35 text-[#FAF7F2] text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              List a Local Business
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
