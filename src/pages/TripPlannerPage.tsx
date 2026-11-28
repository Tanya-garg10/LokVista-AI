import { useState, useEffect, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Edit3, RefreshCw, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { GeneratedItinerary, ItineraryDay, PageId } from '../types';

interface TripPlannerPageProps {
  initialDestination?: string;
  onNavigate: (page: PageId) => void;
}

const INTERESTS = ['heritage', 'culture', 'nature', 'culinary', 'spirituality', 'adventure'];

export function TripPlannerPage({ initialDestination = 'Orchha', onNavigate }: TripPlannerPageProps) {
  const { user, apiFetch } = useAuth();
  const [startLocation, setStartLocation] = useState('New Delhi');
  const [destinationOrRegion, setDestinationOrRegion] = useState(initialDestination || 'Orchha');
  const [days, setDays] = useState(3);
  const [budgetInr, setBudgetInr] = useState(14000);
  const [travellersCount, setTravellersCount] = useState(2);
  const [travelType, setTravelType] = useState('couple');
  const [interests, setInterests] = useState<string[]>(['heritage', 'culture', 'culinary']);

  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [editingDay, setEditingDay] = useState<number | null>(null);

  useEffect(() => {
    if (initialDestination) {
      setDestinationOrRegion(initialDestination);
    }
  }, [initialDestination]);

  const toggleInterest = (id: string) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const generatePlan = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    setSaveMessage('');
    try {
      const res = await fetch('/api/ai/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startLocation,
          destinationOrRegion,
          days,
          budgetInr,
          interests,
          travellersCount,
          travelType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate itinerary');
      setItinerary(data.itinerary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate itinerary.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveItinerary = async () => {
    if (!itinerary) return;
    if (!user) {
      onNavigate('auth');
      return;
    }
    setSaveMessage('');
    try {
      const res = await apiFetch<{ message: string }>('/api/itineraries', {
        method: 'POST',
        body: JSON.stringify({
          title: itinerary.title,
          startLocation,
          destinationOrRegion,
          days,
          budgetInr,
          interests,
          travellersCount,
          travelType,
          plan: itinerary,
          aiMode: itinerary.mode,
        }),
      });
      setSaveMessage(res.message);
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Failed to save itinerary.');
    }
  };

  const updateDayField = (dayNum: number, field: keyof ItineraryDay, value: string) => {
    if (!itinerary) return;
    setItinerary({
      ...itinerary,
      days_plan: itinerary.days_plan.map((d) =>
        d.day === dayNum
          ? {
              ...d,
              [field]:
                field === 'title' || field === 'travel_sequence' || field === 'practical_note'
                  ? value
                  : value.split(',').map((s) => s.trim()).filter(Boolean),
            }
          : d
      ),
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-8 border-b border-[#E2DDD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">Smart Yatra Planner</p>
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
          AI-Guided Slow Travel Itinerary Builder
        </h1>
        <p className="mt-2 text-sm text-[#57615A] max-w-2xl">
          Generate a day-by-day cultural and culinary travel plan, customize any day inline, and save it to your traveller dashboard.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={generatePlan}
          className="lg:col-span-4 bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1">Starting City / Hub</label>
            <input
              type="text"
              required
              value={startLocation}
              onChange={(e) => setStartLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1">Destination or Preferred Region</label>
            <input
              type="text"
              required
              value={destinationOrRegion}
              onChange={(e) => setDestinationOrRegion(e.target.value)}
              placeholder="e.g. Majuli, Orchha, Ziro Valley, Kerala"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Days</label>
              <input
                type="number"
                min={1}
                max={10}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Total Budget (INR)</label>
              <input
                type="number"
                min={3000}
                step={1000}
                value={budgetInr}
                onChange={(e) => setBudgetInr(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Travellers</label>
              <input
                type="number"
                min={1}
                max={20}
                value={travellersCount}
                onChange={(e) => setTravellersCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Travel Style</label>
              <select
                value={travelType}
                onChange={(e) => setTravelType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              >
                <option value="solo">Solo</option>
                <option value="couple">Couple</option>
                <option value="family">Family</option>
                <option value="group">Group</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#57615A] mb-2">Interests</p>
            <div className="flex flex-wrap gap-1.5">
              {INTERESTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleInterest(item)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors ${
                    interests.includes(item)
                      ? 'bg-[#1B4332] text-[#FAF7F2] border-[#1B4332]'
                      : 'bg-[#FAF7F2] text-[#57615A] border-[#E2DDD3]'
                  }`}
                >
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold hover:bg-[#122F23] transition-colors disabled:opacity-60"
          >
            {loading ? 'Building Itinerary...' : 'Generate Yatra Plan'}
          </button>

          {error && <p className="text-xs text-[#991B1B]">{error}</p>}
        </form>

        {/* Output Panel */}
        <div className="lg:col-span-8">
          {!itinerary ? (
            <div className="bg-white border border-[#E2DDD3] rounded-xl p-10 text-center">
              <Calendar className="h-9 w-9 text-[#1B4332] mx-auto" />
              <h2 className="mt-3 font-serif text-2xl font-semibold text-[#1A241E]">
                Your Personalized Yatra Awaits
              </h2>
              <p className="mt-2 text-sm text-[#57615A] max-w-md mx-auto">
                Configure your starting point, preferred hidden destination or region, days, and budget on the left to generate a day-wise schedule.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white border border-[#E2DDD3] rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                      {itinerary.mode === 'live' ? 'Gemini Live Itinerary' : 'Demo Mode Itinerary'} · Est. Total ₹
                      <span className="tabular-nums">{itinerary.total_estimated_inr.toLocaleString('en-IN')}</span>
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1A241E]">{itinerary.title}</h2>
                    <p className="mt-1.5 text-sm text-[#57615A]">{itinerary.overview}</p>
                    {itinerary.notice && <p className="mt-1 text-xs text-[#9A4A2D]">{itinerary.notice}</p>}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => generatePlan()}
                      disabled={loading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2DDD3] text-xs font-semibold hover:border-[#1B4332]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Regenerate</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveItinerary}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23]"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{user ? 'Save Plan' : 'Sign In to Save'}</span>
                    </button>
                  </div>
                </div>

                {saveMessage && (
                  <p className="mt-3 text-xs font-medium text-[#1B4332] flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{saveMessage}</span>
                  </p>
                )}
              </div>

              {/* Day-wise cards */}
              <div className="space-y-4">
                {itinerary.days_plan.map((day) => {
                  const isEditing = editingDay === day.day;
                  return (
                    <article key={day.day} className="bg-white border border-[#E2DDD3] rounded-xl p-6">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <span className="font-mono text-xs text-[#9A4A2D] font-semibold">
                            DAY 0{day.day} · Est. ₹{day.estimated_expense_inr.toLocaleString('en-IN')}
                          </span>
                          {isEditing ? (
                            <input
                              type="text"
                              value={day.title}
                              onChange={(e) => updateDayField(day.day, 'title', e.target.value)}
                              className="mt-1 block w-full px-3 py-1.5 text-base font-serif font-semibold rounded border border-[#1B4332] bg-[#FAF7F2]"
                            />
                          ) : (
                            <h3 className="mt-1 font-serif text-xl font-semibold text-[#1A241E]">{day.title}</h3>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingDay(isEditing ? null : day.day)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline shrink-0"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>{isEditing ? 'Done Editing' : 'Edit Day'}</span>
                        </button>
                      </div>

                      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#E2DDD3] text-xs">
                        <div>
                          <p className="font-semibold text-[#1B4332] mb-1">Places to Visit</p>
                          <ul className="space-y-1 text-[#57615A] list-disc pl-4">
                            {day.places_to_visit.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-[#9A4A2D] mb-1">Food Experiences</p>
                          <ul className="space-y-1 text-[#57615A] list-disc pl-4">
                            {day.food_experiences.map((f, i) => (
                              <li key={i}>{f}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-[#1A241E] mb-1">Cultural Activities</p>
                          <ul className="space-y-1 text-[#57615A] list-disc pl-4">
                            {day.cultural_activities.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E2DDD3] text-xs text-[#57615A] space-y-1">
                        <p>
                          <span className="font-semibold text-[#1A241E]">Sequence:</span>{' '}
                          {isEditing ? (
                            <input
                              type="text"
                              value={day.travel_sequence}
                              onChange={(e) => updateDayField(day.day, 'travel_sequence', e.target.value)}
                              className="w-full mt-1 px-2 py-1 rounded border border-[#E2DDD3] bg-[#FAF7F2]"
                            />
                          ) : (
                            day.travel_sequence
                          )}
                        </p>
                        <p>
                          <span className="font-semibold text-[#1A241E]">Practical Note:</span>{' '}
                          {isEditing ? (
                            <input
                              type="text"
                              value={day.practical_note}
                              onChange={(e) => updateDayField(day.day, 'practical_note', e.target.value)}
                              className="w-full mt-1 px-2 py-1 rounded border border-[#E2DDD3] bg-[#FAF7F2]"
                            />
                          ) : (
                            day.practical_note
                          )}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="bg-[#F1ECE3] border border-[#E2DDD3] rounded-xl p-5 text-xs text-[#57615A] space-y-2">
                <p className="font-semibold text-[#1A241E]">Practical Recommendations</p>
                <ul className="list-disc pl-4 space-y-1">
                  {itinerary.practical_recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
                <p className="pt-2 border-t border-[#E2DDD3] text-[11px]">{itinerary.disclaimer}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
