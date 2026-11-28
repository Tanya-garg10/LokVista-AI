import { useState, useMemo } from 'react';
import { Bookmark, Search, Utensils, X } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import type { FoodItem, PageId } from '../types';

interface FoodExplorerPageProps {
  foods: FoodItem[];
  savedFoodIds: Set<number>;
  onToggleSaveFood: (id: number) => void;
  onNavigate: (page: PageId, param?: string) => void;
}

const REGIONS = [
  'all',
  'North India',
  'South India',
  'East India',
  'West India',
  'Northeast India',
  'Central India',
];

export function FoodExplorerPage({
  foods,
  savedFoodIds,
  onToggleSaveFood,
  onNavigate,
}: FoodExplorerPageProps) {
  const [region, setRegion] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [activeFood, setActiveFood] = useState<FoodItem | null>(null);

  const states = useMemo(() => {
    const subset = region === 'all' ? foods : foods.filter((f) => f.region === region);
    return Array.from(new Set(subset.map((f) => f.state))).sort();
  }, [foods, region]);

  const filtered = useMemo(() => {
    return foods.filter((f) => {
      if (region !== 'all' && f.region !== region) return false;
      if (stateFilter !== 'all' && f.state !== stateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          f.state.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q) ||
          f.ingredients.some((i) => i.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [foods, region, stateFilter, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-8 border-b border-[#E2DDD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#9A4A2D]">FoodTrail Explorer</p>
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
          Regional Kitchens &amp; Culinary Heritage
        </h1>
        <p className="mt-2 text-sm text-[#57615A] max-w-2xl">
          Discover heirloom grains, fermented forest condiments, traditional hearth techniques, and village eateries across India.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 bg-[#F1ECE3] p-1 rounded-lg border border-[#E2DDD3]">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRegion(r);
                setStateFilter('all');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                region === r ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A] hover:text-[#1A241E]'
              }`}
            >
              {r === 'all' ? 'All Regions' : r}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label="Filter food by state"
            className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-white"
          >
            <option value="all">All States</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-[#57615A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dish or ingredient..."
              className="pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-white w-full sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Food Cards */}
      {filtered.length === 0 ? (
        <div className="mt-10 p-10 bg-white border border-[#E2DDD3] rounded-xl text-center">
          <Utensils className="h-8 w-8 text-[#57615A] mx-auto" />
          <p className="mt-3 font-serif text-xl font-semibold text-[#1A241E]">No regional dishes match this filter</p>
          <button
            type="button"
            onClick={() => {
              setRegion('all');
              setStateFilter('all');
              setSearch('');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
          >
            Reset Food Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((food) => {
            const saved = savedFoodIds.has(food.id);
            return (
              <article
                key={food.id}
                className="group bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveFood(food)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveFood(food);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <EditorialVisual
                    imageUrl={food.image_url}
                    title={food.name}
                    region={food.region}
                    subtitle={`${food.state} · ${food.category}`}
                    kind="food"
                    className="h-48 w-full"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-[#57615A]">
                    {food.state} <span aria-hidden="true">·</span> {food.region}
                  </p>
                  <h2 className="mt-1.5 font-serif text-xl font-semibold text-[#1A241E]">
                    <button type="button" onClick={() => setActiveFood(food)} className="text-left hover:text-[#1B4332]">
                      {food.name}
                    </button>
                  </h2>
                  <p className="mt-2 text-sm text-[#57615A] line-clamp-2 leading-relaxed">{food.description}</p>
                  <p className="mt-3 text-xs text-[#1B4332]">
                    Key ingredients: {food.ingredients.slice(0, 3).join(', ')}
                  </p>

                  <div className="mt-auto pt-4 border-t border-[#E2DDD3] flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveFood(food)}
                      className="font-semibold text-[#1B4332] hover:underline"
                    >
                      Read Culinary Story
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSaveFood(food.id)}
                      aria-label={saved ? `Remove ${food.name} from saved` : `Save ${food.name}`}
                      className={`p-2 rounded-lg border transition-colors ${
                        saved
                          ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                          : 'bg-white text-[#57615A] border-[#E2DDD3] hover:text-[#1B4332]'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeFood && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E2DDD3] rounded-xl max-w-2xl w-full overflow-hidden my-8">
            <div className="relative">
              <EditorialVisual
                imageUrl={activeFood.image_url}
                title={activeFood.name}
                region={activeFood.region}
                kind="food"
                className="h-56 w-full"
              />
              <button
                type="button"
                onClick={() => setActiveFood(null)}
                aria-label="Close food details"
                className="absolute top-3 right-3 p-2 rounded-lg bg-white/90 text-[#1A241E] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-[#57615A]">
                {activeFood.state} · {activeFood.region} · {activeFood.category}
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">{activeFood.name}</h2>
              <p className="text-sm text-[#1A241E] leading-relaxed">{activeFood.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E2DDD3] text-sm">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">Traditional Ingredients</h3>
                  <ul className="mt-1.5 space-y-1 text-xs text-[#57615A] list-disc pl-4">
                    {activeFood.ingredients.map((ing) => (
                      <li key={ing}>{ing}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">Cooking Practice</h3>
                  <p className="mt-1.5 text-xs text-[#57615A] leading-relaxed">{activeFood.cooking_practice}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2DDD3]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9A4A2D]">Cultural Significance</h3>
                <p className="mt-1 text-sm text-[#57615A] leading-relaxed">{activeFood.cultural_story}</p>
                {activeFood.vendor_info && (
                  <p className="mt-2 text-xs text-[#1A241E]">
                    <span className="font-semibold">Where to taste:</span> {activeFood.vendor_info}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#E2DDD3] flex items-center justify-between gap-4">
                {activeFood.destination_name ? (
                  <button
                    type="button"
                    onClick={() => {
                      const slug = activeFood.destination_name.toLowerCase().includes('orchha')
                        ? 'orchha'
                        : activeFood.destination_name.toLowerCase().includes('majuli')
                          ? 'majuli'
                          : activeFood.destination_name.toLowerCase().includes('ziro')
                            ? 'ziro-valley'
                            : activeFood.destination_name.toLowerCase().includes('chettinad')
                              ? 'chettinad'
                              : activeFood.destination_name.toLowerCase().includes('barmer')
                                ? 'barmer'
                                : activeFood.destination_name.toLowerCase().includes('bekal')
                                  ? 'bekal'
                                  : activeFood.destination_name.toLowerCase().includes('raghurajpur')
                                    ? 'raghurajpur'
                                    : activeFood.destination_name.toLowerCase().includes('chitrakoot')
                                      ? 'chitrakoot'
                                      : 'nalanda-rajgir';
                      setActiveFood(null);
                      onNavigate('destination', slug);
                    }}
                    className="text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    Explore {activeFood.destination_name} →
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setActiveFood(null)}
                  className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
