import { Bookmark, ArrowUpRight } from 'lucide-react';
import { EditorialVisual } from './EditorialVisual';
import type { Destination } from '../types';

interface DestinationCardProps {
  destination: Destination;
  onSelect: (slug: string) => void;
  isSaved?: boolean;
  onToggleSave?: (id: number) => void;
  showScoreDetails?: boolean;
}

export function DestinationCard({
  destination,
  onSelect,
  isSaved = false,
  onToggleSave,
  showScoreDetails = false,
}: DestinationCardProps) {
  return (
    <article className="group bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col transition-shadow hover:shadow-md">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(destination.slug)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(destination.slug);
          }
        }}
        className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4332]"
      >
        <EditorialVisual
          imageUrl={destination.image_url}
          title={destination.name}
          region={destination.region}
          subtitle={`${destination.state} · ${destination.category}`}
          className="h-52 w-full"
        />
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-[#57615A]">
          <span className="truncate">
            {destination.state} <span aria-hidden="true">·</span> {destination.region}
          </span>
          {typeof destination.final_score === 'number' && (
            <span className="font-mono tabular-nums font-medium text-[#1B4332] whitespace-nowrap shrink-0">
              Match {destination.final_score.toFixed(0)}/100
            </span>
          )}
        </div>

        <h3 className="mt-2 font-serif text-xl font-semibold text-[#1A241E] leading-snug">
          <button
            type="button"
            onClick={() => onSelect(destination.slug)}
            className="text-left hover:text-[#1B4332] transition-colors"
          >
            {destination.name}
          </button>
        </h3>

        <p className="mt-1.5 text-sm text-[#57615A] line-clamp-2 leading-relaxed">
          {destination.short_tagline}
        </p>

        {showScoreDetails && destination.recommendation_reasons && destination.recommendation_reasons.length > 0 && (
          <div className="mt-3 pt-3 border-t border-[#E2DDD3] text-xs text-[#1B4332] leading-relaxed">
            <span className="font-semibold">Why recommended: </span>
            {destination.recommendation_reasons[0]}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-[#E2DDD3]/70 text-xs text-[#57615A]">
          <span className="tabular-nums">
            Est. ₹{destination.estimated_budget_inr.toLocaleString('en-IN')} <span aria-hidden="true">·</span>{' '}
            {destination.travel_duration_days}d
          </span>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleSave && (
              <button
                type="button"
                onClick={() => onToggleSave(destination.id)}
                aria-label={isSaved ? `Remove ${destination.name} from saved` : `Save ${destination.name}`}
                className={`p-2 rounded-lg border transition-colors ${
                  isSaved
                    ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                    : 'bg-white text-[#57615A] border-[#E2DDD3] hover:text-[#1B4332] hover:border-[#1B4332]'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelect(destination.slug)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold text-[#1B4332] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap"
            >
              <span>Explore</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
