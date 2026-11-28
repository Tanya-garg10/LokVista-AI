import { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, Landmark, Sparkles } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import type { CultureRecord, Destination, PageId } from '../types';

interface CultureLensPageProps {
  destinations: Destination[];
  onNavigate: (page: PageId, param?: string) => void;
}

interface CultureStory {
  mode: 'live' | 'demo';
  notice?: string;
  story_mode: 'short_story' | 'detailed_guide';
  title: string;
  narrative: string;
  interesting_facts: string[];
  suggested_experiences: string[];
  verified_sources_note: string;
}

export function CultureLensPage({ destinations, onNavigate }: CultureLensPageProps) {
  const [records, setRecords] = useState<CultureRecord[]>([]);
  const [selectedDestId, setSelectedDestId] = useState<number>(destinations[0]?.id || 1);
  const [storyMode, setStoryMode] = useState<'short_story' | 'detailed_guide'>('short_story');
  const [story, setStory] = useState<CultureStory | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/culture')
      .then((r) => r.json())
      .then((data) => setRecords(data.records || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (destinations.length > 0 && !destinations.some((d) => d.id === selectedDestId)) {
      setSelectedDestId(destinations[0].id);
    }
  }, [destinations, selectedDestId]);

  const activeDest = destinations.find((d) => d.id === selectedDestId) || destinations[0];

  const handleGenerate = async (mode: 'short_story' | 'detailed_guide') => {
    if (!activeDest) return;
    setStoryMode(mode);
    setLoadingStory(true);
    setError('');
    try {
      const res = await fetch('/api/ai/culture-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destinationId: activeDest.id, storyMode: mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to generate story');
      setStory(data.story);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate cultural story.');
    } finally {
      setLoadingStory(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-8 border-b border-[#E2DDD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">CultureLens AI</p>
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
          Culture, Living Crafts &amp; Heritage Storytelling
        </h1>
        <p className="mt-2 text-sm text-[#57615A] max-w-2xl">
          Every CultureLens narrative separates verified state &amp; craft archive metadata from community-submitted notes.
        </p>
      </div>

      {/* Interactive CultureLens AI Studio */}
      {activeDest && (
        <section className="mt-8 bg-white border border-[#E2DDD3] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E2DDD3] flex flex-col">
            <EditorialVisual
              imageUrl={activeDest.image_url || '/src/assets/images/culture_folk_artisan_1795845829643.jpg'}
              title={activeDest.name}
              region={activeDest.region}
              subtitle={`${activeDest.state} · ${activeDest.folk_art}`}
              kind="culture"
              className="h-60 w-full"
            />
            <div className="p-6 space-y-4 flex-1">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57615A] mb-1.5">
                  Select Destination Archive
                </label>
                <select
                  value={selectedDestId}
                  onChange={(e) => {
                    setSelectedDestId(Number(e.target.value));
                    setStory(null);
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.state})
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs space-y-2 text-[#57615A]">
                <p>
                  <span className="font-semibold text-[#1A241E]">Folk Art:</span> {activeDest.folk_art}
                </p>
                <p>
                  <span className="font-semibold text-[#1A241E]">Handicrafts:</span> {activeDest.handicrafts}
                </p>
                <p>
                  <span className="font-semibold text-[#1A241E]">Festivals:</span> {activeDest.festivals.join(', ')}
                </p>
                <p>
                  <span className="font-semibold text-[#1A241E]">Languages:</span> {activeDest.regional_languages}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2DDD3] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerate('short_story')}
                  disabled={loadingStory}
                  className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23]"
                >
                  {loadingStory && storyMode === 'short_story' ? 'Composing...' : 'Generate Short Story'}
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerate('detailed_guide')}
                  disabled={loadingStory}
                  className="px-4 py-2 rounded-lg border border-[#1B4332] text-[#1B4332] text-xs font-semibold hover:bg-[#F1ECE3]"
                >
                  {loadingStory && storyMode === 'detailed_guide' ? 'Composing...' : 'Detailed Cultural Guide'}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#1B4332] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  <span>CultureLens AI Reader</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[#57615A] font-normal">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>Verified Heritage Grounding</span>
                </span>
              </div>

              {error && <p className="mt-4 text-sm text-[#991B1B]">{error}</p>}

              {story ? (
                <div className="mt-5 space-y-4">
                  {story.notice && <p className="text-xs text-[#9A4A2D]">{story.notice}</p>}
                  <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">{story.title}</h2>
                  <p className="text-sm text-[#1A241E] leading-relaxed whitespace-pre-line">{story.narrative}</p>

                  <div className="pt-4 border-t border-[#E2DDD3] grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                    <div>
                      <p className="font-semibold text-[#1B4332] mb-2">Interesting Cultural Facts</p>
                      <ul className="space-y-1.5 text-[#57615A] list-disc pl-4">
                        {story.interesting_facts.map((fact, idx) => (
                          <li key={idx}>{fact}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-[#1B4332] mb-2">Suggested Experiences</p>
                      <ul className="space-y-1.5 text-[#57615A] list-disc pl-4">
                        {story.suggested_experiences.map((exp, idx) => (
                          <li key={idx}>{exp}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="pt-3 border-t border-[#E2DDD3] text-xs text-[#57615A]">
                    {story.verified_sources_note}
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">
                    {activeDest.name}: Historical Overview
                  </h2>
                  <p className="text-sm text-[#57615A] leading-relaxed">{activeDest.history_summary}</p>
                  <div className="pt-4 border-t border-[#E2DDD3]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#57615A]">Living Traditions</p>
                    <ul className="mt-2 space-y-1.5 text-sm text-[#1A241E] list-disc pl-4">
                      {activeDest.traditions.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-xs text-[#57615A] pt-2">
                    Click &ldquo;Generate Short Story&rdquo; or &ldquo;Detailed Cultural Guide&rdquo; on the left to open the interactive AI narrative.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#E2DDD3] flex items-center justify-between text-xs">
              <span className="text-[#57615A]">Source: {activeDest.source_attribution}</span>
              <button
                type="button"
                onClick={() => onNavigate('destination', activeDest.slug)}
                className="font-semibold text-[#1B4332] hover:underline"
              >
                Open Full Destination Page →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Curated Cultural Archive Cards */}
      <section className="mt-12">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332] mb-6">
          <Landmark className="h-4 w-4" />
          <span>Verified Heritage Chronicles</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {records.map((rec) => (
            <article key={rec.id} className="bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#57615A]">
                <span>
                  {rec.state} · {rec.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[#1B4332] font-medium">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Verified Record</span>
                </span>
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#1A241E]">{rec.title}</h3>
              <p className="text-sm text-[#57615A] leading-relaxed">{rec.historical_background}</p>
              <p className="text-xs text-[#1A241E]">
                <span className="font-semibold">Significance:</span> {rec.significance}
              </p>
              <div className="pt-3 border-t border-[#E2DDD3] flex items-center justify-between text-xs text-[#57615A]">
                <span>{rec.source_attribution}</span>
                {rec.destination_slug && (
                  <button
                    type="button"
                    onClick={() => onNavigate('destination', rec.destination_slug)}
                    className="font-semibold text-[#1B4332] hover:underline"
                  >
                    Visit {rec.destination_name}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
