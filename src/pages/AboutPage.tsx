import type { PageId } from '../types';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="pb-8 border-b border-[#E2DDD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">About LokVista AI</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
          Discover the India Beyond the Famous
        </h1>
        <p className="mt-3 text-base text-[#57615A] leading-relaxed">
          Mainstream tourism platforms concentrate attention on a handful of saturated circuits while river islands, living craft villages, regional kitchens, and community homestays remain invisible online. LokVista AI rebalances discovery using transparent hybrid scoring and grounded cultural storytelling.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">
          Hybrid Hidden-Gem Recommendation Formula
        </h2>
        <p className="text-sm text-[#57615A] leading-relaxed">
          Our Python recommendation engine evaluates every destination on a normalized 0–100 scale without black-box bias:
        </p>
        <div className="bg-white border border-[#E2DDD3] rounded-xl p-6 font-mono text-xs sm:text-sm text-[#1B4332] leading-relaxed">
          Final Score = 0.35 × Interest Match + 0.20 × Cultural Relevance + 0.15 × Accessibility + 0.15 × Content Quality + 0.15 × Underexposure Score
        </div>
        <p className="text-sm text-[#57615A] leading-relaxed">
          The underexposure factor elevates lesser-known destinations while pairing with accessibility and content quality floors so recommendations remain safe, practical, and accurate.
        </p>
      </section>

      <section className="space-y-4 pt-6 border-t border-[#E2DDD3]">
        <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">
          Source Attribution &amp; Factual Integrity Charter
        </h2>
        <ul className="space-y-2 text-sm text-[#57615A] list-disc pl-5 leading-relaxed">
          <li>Verified heritage records cite state tourism archives, ASI documentation, INTACH dossiers, and UNESCO submissions.</li>
          <li>Community-submitted hidden gems and travel stories enter a Pending Review queue and are never auto-labelled as verified.</li>
          <li>CultureLens AI separates verified cultural facts from community anecdotes and avoids fabricating visitor statistics or ratings.</li>
          <li>Smart Yatra Planner clearly discloses indicative budget estimates without claiming live booking or transit inventory.</li>
        </ul>
      </section>

      <div className="pt-6 border-t border-[#E2DDD3] flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('hidden-gems')}
          className="px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
        >
          Try Hidden Gems Engine
        </button>
        <button
          type="button"
          onClick={() => onNavigate('community')}
          className="px-5 py-2.5 rounded-lg border border-[#E2DDD3] bg-white text-xs font-semibold text-[#1A241E]"
        >
          Explore Community Stories
        </button>
      </div>
    </div>
  );
}
