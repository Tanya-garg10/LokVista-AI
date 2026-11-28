import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Flag,
  Landmark,
  MapPin,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import { useAuth } from '../context/AuthContext';
import type {
  BusinessListing,
  CommunityPost,
  Destination,
  FoodItem,
  PageId,
  ReviewItem,
} from '../types';

interface DestinationDetailPageProps {
  slug: string;
  savedDestIds: Set<number>;
  onToggleSaveDest: (id: number) => void;
  onNavigate: (page: PageId, param?: string) => void;
}

interface CultureStoryResult {
  mode: 'live' | 'demo';
  notice?: string;
  story_mode: 'short_story' | 'detailed_guide';
  title: string;
  narrative: string;
  interesting_facts: string[];
  suggested_experiences: string[];
  verified_sources_note: string;
}

export function DestinationDetailPage({
  slug,
  savedDestIds,
  onToggleSaveDest,
  onNavigate,
}: DestinationDetailPageProps) {
  const { user, apiFetch } = useAuth();
  const [destination, setDestination] = useState<Destination | null>(null);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [businesses, setBusinesses] = useState<BusinessListing[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [communityStories, setCommunityStories] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // CultureLens AI state
  const [storyMode, setStoryMode] = useState<'short_story' | 'detailed_guide'>('short_story');
  const [storyData, setStoryData] = useState<CultureStoryResult | null>(null);
  const [storyLoading, setStoryLoading] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportStatus, setReportStatus] = useState('');

  // Business enquiry modal
  const [enquiryBiz, setEnquiryBiz] = useState<BusinessListing | null>(null);
  const [enquiryName, setEnquiryName] = useState(user?.name || '');
  const [enquiryEmail, setEnquiryEmail] = useState(user?.email || '');
  const [enquiryDates, setEnquiryDates] = useState('');
  const [enquiryMsg, setEnquiryMsg] = useState('');
  const [enquiryDone, setEnquiryDone] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setStoryData(null);
    fetch(`/api/destinations/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || 'Destination not found');
        return data;
      })
      .then((data) => {
        if (!active) return;
        setDestination(data.destination);
        setFoods(data.foods || []);
        setBusinesses(data.businesses || []);
        setReviews(data.reviews || []);
        setCommunityStories(data.communityStories || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load destination.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleGenerateCultureStory = async (mode: 'short_story' | 'detailed_guide') => {
    if (!destination) return;
    setStoryMode(mode);
    setStoryLoading(true);
    try {
      const res = await fetch('/api/ai/culture-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destinationId: destination.id, storyMode: mode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'CultureLens request failed');
      setStoryData(data.story);
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Could not load CultureLens AI story.');
    } finally {
      setStoryLoading(false);
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!destination) return;
    setReviewMsg('');
    try {
      const res = await apiFetch<{ review: ReviewItem }>(`/api/destinations/${destination.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      setReviewMsg('Review added.');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!destination) return;
    try {
      const res = await apiFetch<{ message: string }>('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          target_type: 'destination',
          target_id: destination.id,
          target_title: destination.name,
          reason: reportReason,
        }),
      });
      setReportStatus(res.message);
      setReportReason('');
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : 'Failed to submit report.');
    }
  };

  const handleSendEnquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!enquiryBiz) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/businesses/${enquiryBiz.id}/enquire`, {
        method: 'POST',
        body: JSON.stringify({
          sender_name: enquiryName,
          sender_email: enquiryEmail,
          travel_dates: enquiryDates,
          message: enquiryMsg,
        }),
      });
      setEnquiryDone(res.message);
      setEnquiryMsg('');
    } catch (err) {
      setEnquiryDone(err instanceof Error ? err.message : 'Unable to send enquiry.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-80 bg-white border border-[#E2DDD3] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-base text-[#991B1B]">{error || 'Destination not found.'}</p>
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="mt-4 px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold"
        >
          Back to Explore
        </button>
      </div>
    );
  }

  const isSaved = savedDestIds.has(destination.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57615A] hover:text-[#1B4332]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2DDD3] bg-white text-xs font-medium text-[#57615A] hover:text-[#9A4A2D]"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Report Issue</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSaveDest(destination.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              isSaved
                ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                : 'bg-white text-[#1A241E] border-[#E2DDD3] hover:border-[#1B4332]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
            <span>{isSaved ? 'Saved' : 'Save Destination'}</span>
          </button>
        </div>
      </div>

      {/* Hero Monograph Card */}
      <div className="bg-white border border-[#E2DDD3] rounded-xl overflow-hidden">
        <EditorialVisual
          imageUrl={destination.image_url}
          title={destination.name}
          region={destination.region}
          subtitle={destination.short_tagline}
          className="h-72 sm:h-96 w-full"
        />

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57615A]">
            <span className="inline-flex items-center gap-1 text-[#1B4332] font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Verified Heritage Listing</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{destination.state}</span>
            <span aria-hidden="true">·</span>
            <span>{destination.region}</span>
            <span aria-hidden="true">·</span>
            <span>Best Season: {destination.best_season}</span>
          </div>

          <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
            {destination.name}
          </h1>
          <p className="mt-2 text-base text-[#57615A] leading-relaxed max-w-3xl">
            {destination.description}
          </p>

          {/* Quantitative Planning Strip */}
          <div className="mt-6 pt-6 border-t border-[#E2DDD3] grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-xs text-[#57615A]">Estimated Budget</span>
              <p className="mt-1 font-mono tabular-nums font-semibold text-[#1A241E]">
                ₹{destination.estimated_budget_inr.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#57615A]">Recommended Stay</span>
              <p className="mt-1 font-mono tabular-nums font-semibold text-[#1A241E]">
                {destination.travel_duration_days} Days
              </p>
            </div>
            <div>
              <span className="text-xs text-[#57615A]">Cultural Relevance</span>
              <p className="mt-1 font-mono tabular-nums font-semibold text-[#1B4332]">
                {destination.cultural_relevance}/100
              </p>
            </div>
            <div>
              <span className="text-xs text-[#57615A]">Coordinates</span>
              <p className="mt-1 font-mono tabular-nums text-xs font-medium text-[#1A241E] flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#9A4A2D]" />
                {destination.lat.toFixed(2)}°N, {destination.lng.toFixed(2)}°E
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Cultural Dossier & CultureLens AI */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                <Sparkles className="h-4 w-4" />
                <span>CultureLens AI Storytelling</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateCultureStory('short_story')}
                  disabled={storyLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    storyMode === 'short_story' && storyData
                      ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                      : 'bg-[#FAF7F2] text-[#1A241E] border-[#E2DDD3] hover:border-[#1B4332]'
                  }`}
                >
                  Short Story Mode
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateCultureStory('detailed_guide')}
                  disabled={storyLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    storyMode === 'detailed_guide' && storyData
                      ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                      : 'bg-[#FAF7F2] text-[#1A241E] border-[#E2DDD3] hover:border-[#1B4332]'
                  }`}
                >
                  Detailed Guide
                </button>
              </div>
            </div>

            {storyLoading ? (
              <p className="mt-4 text-sm text-[#57615A]">Composing grounded cultural guide...</p>
            ) : storyData ? (
              <div className="mt-4 pt-4 border-t border-[#E2DDD3] space-y-3">
                <div className="flex items-center justify-between text-xs text-[#57615A]">
                  <span>{storyData.mode === 'live' ? 'Gemini Live Story' : 'Demo Mode Archive Story'}</span>
                  <span>{storyData.verified_sources_note}</span>
                </div>
                {storyData.notice && <p className="text-xs text-[#9A4A2D]">{storyData.notice}</p>}
                <h3 className="font-serif text-xl font-semibold text-[#1A241E]">{storyData.title}</h3>
                <p className="text-sm text-[#1A241E] leading-relaxed whitespace-pre-line">{storyData.narrative}</p>
                <div className="pt-3 border-t border-[#E2DDD3] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#1B4332] mb-1.5">Interesting Facts</p>
                    <ul className="space-y-1 text-[#57615A] list-disc pl-4">
                      {storyData.interesting_facts.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1B4332] mb-1.5">Suggested Experiences</p>
                    <ul className="space-y-1 text-[#57615A] list-disc pl-4">
                      {storyData.suggested_experiences.map((exp, i) => (
                        <li key={i}>{exp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#57615A]">
                Choose Short Story Mode or Detailed Guide above to read an AI-narrated heritage briefing grounded strictly in verified sources.
              </p>
            )}
          </section>

          <section className="bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              <Landmark className="h-4 w-4" />
              <span>Verified Heritage Metadata</span>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1A241E]">Historical Context</h3>
              <p className="mt-1 text-sm text-[#57615A] leading-relaxed">{destination.history_summary}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E2DDD3] text-sm">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#57615A]">Folk Art &amp; Crafts</h4>
                <p className="mt-1 text-[#1A241E]">{destination.folk_art}</p>
                <p className="mt-1 text-xs text-[#57615A]">{destination.handicrafts}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#57615A]">Festivals &amp; Languages</h4>
                <p className="mt-1 text-[#1A241E]">{destination.festivals.join(', ')}</p>
                <p className="mt-1 text-xs text-[#57615A]">Languages: {destination.regional_languages}</p>
              </div>
            </div>
            <p className="pt-3 border-t border-[#E2DDD3] text-xs text-[#57615A]">
              Source Attribution: {destination.source_attribution}
            </p>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Regional Food Highlights */}
          <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A4A2D]">
                <Utensils className="h-4 w-4" />
                <span>Local Culinary Pairings</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('food')}
                className="text-xs font-semibold text-[#1B4332] hover:underline"
              >
                FoodTrail
              </button>
            </div>
            <ul className="space-y-3 text-sm">
              {destination.food_highlights.map((dish) => (
                <li key={dish} className="pb-2.5 border-b border-[#E2DDD3] last:border-0 last:pb-0 text-[#1A241E]">
                  {dish}
                </li>
              ))}
            </ul>
            {foods.map((f) => (
              <div key={f.id} className="mt-4 pt-3 border-t border-[#E2DDD3] text-xs text-[#57615A]">
                <p className="font-semibold text-[#1A241E]">{f.name}</p>
                <p className="mt-1">{f.cultural_story}</p>
              </div>
            ))}
          </section>

          {/* Local Businesses */}
          <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
            <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Verified Local Hosts &amp; Artisans</h3>
            {businesses.length === 0 ? (
              <p className="mt-2 text-sm text-[#57615A]">
                No local businesses listed here yet.{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('business')}
                  className="text-[#1B4332] font-semibold underline"
                >
                  Register a local service
                </button>
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {businesses.map((biz) => (
                  <div key={biz.id} className="pt-3 border-t border-[#E2DDD3] first:border-0 first:pt-0">
                    <p className="text-xs text-[#57615A]">{biz.category.replace('_', ' ')} · {biz.city_village}</p>
                    <p className="font-semibold text-sm text-[#1A241E] mt-0.5">{biz.name}</p>
                    <p className="text-xs text-[#57615A] mt-1">{biz.description}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setEnquiryBiz(biz);
                        setEnquiryDone('');
                        setEnquiryName(user?.name || '');
                        setEnquiryEmail(user?.email || '');
                      }}
                      className="mt-2 text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      Send Enquiry
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Plan Itinerary CTA */}
          <div className="bg-[#F1ECE3] border border-[#E2DDD3] rounded-xl p-6">
            <h3 className="font-serif text-lg font-semibold text-[#1A241E]">
              Build a Yatra around {destination.name}
            </h3>
            <p className="mt-1 text-xs text-[#57615A]">
              Generate a personalized day-by-day cultural and culinary schedule with indicative expenses.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('planner', destination.name)}
              className="mt-4 px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23]"
            >
              Plan Trip to {destination.name}
            </button>
          </div>
        </div>
      </div>

      {/* Community Stories (Separated from Verified Metadata) & Reviews */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
          <h3 className="font-serif text-xl font-semibold text-[#1A241E]">
            Community-Submitted Field Notes
          </h3>
          <p className="text-xs text-[#57615A] mt-1">
            Personal traveller accounts reviewed by moderators (distinct from official heritage archives).
          </p>
          {communityStories.length === 0 ? (
            <p className="mt-4 text-sm text-[#57615A]">No community notes published for {destination.name} yet.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {communityStories.map((story) => (
                <article key={story.id} className="pt-3 border-t border-[#E2DDD3]">
                  <p className="text-xs text-[#1B4332] font-medium">
                    Verified Community Note · By {story.author_name}
                  </p>
                  <h4 className="font-semibold text-sm text-[#1A241E] mt-1">{story.title}</h4>
                  <p className="text-sm text-[#57615A] mt-1">{story.content}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
          <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Traveller Reviews</h3>
          {user ? (
            <form onSubmit={handleSubmitReview} className="mt-4 space-y-3 pb-4 border-b border-[#E2DDD3]">
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-[#57615A]">Rating</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} / 5
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={2}
                placeholder="Share your authentic experience, local tips, or accessibility observations..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                >
                  Post Review
                </button>
                {reviewMsg && <span className="text-xs text-[#1B4332]">{reviewMsg}</span>}
              </div>
            </form>
          ) : (
            <p className="mt-2 text-xs text-[#57615A]">
              <button type="button" onClick={() => onNavigate('auth')} className="text-[#1B4332] font-semibold underline">
                Sign in
              </button>{' '}
              to leave a traveller review.
            </p>
          )}

          <div className="mt-4 space-y-3">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#57615A]">No traveller reviews yet.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="pt-3 border-t border-[#E2DDD3] first:border-0 first:pt-0 text-sm">
                  <p className="text-xs text-[#57615A]">
                    <span className="font-semibold text-[#1A241E]">{rev.author_name}</span> · Rated {rev.rating}/5
                  </p>
                  <p className="mt-1 text-[#57615A]">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2DDD3] rounded-xl max-w-md w-full p-6">
            <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Report Inaccurate Content</h3>
            <p className="mt-1 text-xs text-[#57615A]">
              Help our moderators keep {destination.name} factually accurate and respectful.
            </p>
            <form onSubmit={handleSubmitReport} className="mt-4 space-y-3">
              <textarea
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                rows={3}
                required
                placeholder="Describe what needs correction..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              {reportStatus && <p className="text-xs text-[#1B4332]">{reportStatus}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2DDD3] text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Business Enquiry Modal */}
      {enquiryBiz && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2DDD3] rounded-xl max-w-md w-full p-6">
            <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Enquire: {enquiryBiz.name}</h3>
            <p className="mt-1 text-xs text-[#57615A]">{enquiryBiz.city_village}, {enquiryBiz.state}</p>
            <form onSubmit={handleSendEnquiry} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={enquiryName}
                onChange={(e) => setEnquiryName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <input
                type="email"
                required
                value={enquiryEmail}
                onChange={(e) => setEnquiryEmail(e.target.value)}
                placeholder="Your Email"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <input
                type="text"
                value={enquiryDates}
                onChange={(e) => setEnquiryDates(e.target.value)}
                placeholder="Preferred dates (e.g. Nov 12–15)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <textarea
                rows={3}
                required
                value={enquiryMsg}
                onChange={(e) => setEnquiryMsg(e.target.value)}
                placeholder="Ask about availability, workshops, or meals..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              {enquiryDone && <p className="text-xs text-[#1B4332]">{enquiryDone}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEnquiryBiz(null)}
                  className="px-4 py-2 rounded-lg border border-[#E2DDD3] text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                >
                  Send Enquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
