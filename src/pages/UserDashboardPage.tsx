import { useState, useEffect, type FormEvent } from 'react';
import { LogOut, Trash2, User as UserIcon } from 'lucide-react';
import { DestinationCard } from '../components/DestinationCard';
import { useAuth } from '../context/AuthContext';
import type { CommunityPost, Destination, FoodItem, GeneratedItinerary, PageId } from '../types';

interface UserDashboardPageProps {
  onNavigate: (page: PageId, param?: string) => void;
  onToggleSaveDest: (id: number) => void;
  onToggleSaveFood: (id: number) => void;
}

interface SavedItineraryRow {
  id: number;
  title: string;
  start_location: string;
  destination_or_region: string;
  days: number;
  budget_inr: number;
  ai_mode: string;
  plan: GeneratedItinerary;
  created_at: string;
}

export function UserDashboardPage({
  onNavigate,
  onToggleSaveDest,
  onToggleSaveFood,
}: UserDashboardPageProps) {
  const { user, logout, updateUser, apiFetch } = useAuth();
  const [savedDestinations, setSavedDestinations] = useState<Destination[]>([]);
  const [savedFoods, setSavedFoods] = useState<FoodItem[]>([]);
  const [itineraries, setItineraries] = useState<SavedItineraryRow[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState(user?.name || '');
  const [homeCity, setHomeCity] = useState(user?.home_city || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profileMsg, setProfileMsg] = useState('');

  const loadDashboard = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await apiFetch<{
        savedDestinations: Destination[];
        savedFoods: FoodItem[];
        itineraries: SavedItineraryRow[];
        posts: CommunityPost[];
      }>('/api/user/dashboard');
      setSavedDestinations(data.savedDestinations || []);
      setSavedFoods(data.savedFoods || []);
      setItineraries(data.itineraries || []);
      setPosts(data.posts || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      setHomeCity(user.home_city);
      setBio(user.bio);
      loadDashboard();
    }
  }, [user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      const res = await apiFetch<{ user: typeof user }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, home_city: homeCity, bio }),
      });
      if (res.user) updateUser(res.user);
      setProfileMsg('Profile updated.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteItinerary = async (id: number) => {
    try {
      await apiFetch(`/api/itineraries/${id}`, { method: 'DELETE' });
      setItineraries((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // ignore
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <UserIcon className="h-9 w-9 text-[#1B4332] mx-auto" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-[#1A241E]">Sign In to View Your Dashboard</h1>
        <p className="mt-2 text-sm text-[#57615A]">
          Access your saved hidden destinations, regional foods, Yatra itineraries, and community contributions.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('auth')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E2DDD3]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">
            Traveller Hub · {user.role.toUpperCase()}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1A241E]">Welcome, {user.name}</h1>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 rounded-lg border border-[#1B4332] text-xs font-semibold text-[#1B4332]"
            >
              Open Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              onNavigate('landing');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2DDD3] bg-white text-xs font-semibold text-[#57615A] hover:text-[#991B1B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Profile Editor + Saved Itineraries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleSaveProfile} className="lg:col-span-4 bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E]">Your Profile</h2>
          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1">Home City</label>
            <input
              type="text"
              value={homeCity}
              onChange={(e) => setHomeCity(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1">Travel Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>
          {profileMsg && <p className="text-xs text-[#1B4332]">{profileMsg}</p>}
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold">
            Save Profile
          </button>
        </form>

        <section className="lg:col-span-8 bg-white border border-[#E2DDD3] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#1A241E]">Saved Yatra Itineraries</h2>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-semibold text-[#1B4332] hover:underline"
            >
              Create New Plan →
            </button>
          </div>
          {loading ? (
            <p className="text-sm text-[#57615A]">Loading saved journeys...</p>
          ) : itineraries.length === 0 ? (
            <p className="text-sm text-[#57615A]">No saved itineraries yet. Use Smart Yatra Planner to build one.</p>
          ) : (
            <div className="space-y-4">
              {itineraries.map((it) => (
                <div key={it.id} className="pt-4 border-t border-[#E2DDD3] first:border-0 first:pt-0 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#57615A]">
                      {it.start_location} → {it.destination_or_region} · {it.days} days · Est. ₹
                      <span className="tabular-nums">{it.budget_inr.toLocaleString('en-IN')}</span>
                    </p>
                    <h3 className="font-serif text-lg font-semibold text-[#1A241E] mt-0.5">{it.title}</h3>
                    {it.plan?.days_plan && (
                      <p className="mt-1 text-xs text-[#57615A]">
                        {it.plan.days_plan.map((d) => `Day ${d.day}: ${d.title}`).join(' · ')}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItinerary(it.id)}
                    aria-label="Delete itinerary"
                    className="p-2 text-[#57615A] hover:text-[#991B1B]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Saved Destinations */}
      <section>
        <h2 className="font-serif text-2xl font-semibold text-[#1A241E] mb-4">Saved Destinations</h2>
        {savedDestinations.length === 0 ? (
          <p className="text-sm text-[#57615A]">No saved destinations yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedDestinations.map((dest) => (
              <DestinationCard
                key={dest.id}
                destination={dest}
                onSelect={(slug) => onNavigate('destination', slug)}
                isSaved
                onToggleSave={(id) => {
                  onToggleSaveDest(id);
                  setSavedDestinations((prev) => prev.filter((d) => d.id !== id));
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Saved Food & Community Contributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E] mb-4">Saved FoodTrail Dishes</h2>
          {savedFoods.length === 0 ? (
            <p className="text-sm text-[#57615A]">No saved dishes yet.</p>
          ) : (
            <ul className="space-y-3">
              {savedFoods.map((food) => (
                <li key={food.id} className="flex items-center justify-between pt-3 border-t border-[#E2DDD3] first:border-0 first:pt-0 text-sm">
                  <div>
                    <p className="font-semibold text-[#1A241E]">{food.name}</p>
                    <p className="text-xs text-[#57615A]">
                      {food.state} · {food.region}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSaveFood(food.id);
                      setSavedFoods((prev) => prev.filter((f) => f.id !== food.id));
                    }}
                    className="text-xs text-[#991B1B] hover:underline"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E] mb-4">Your Community Contributions</h2>
          {posts.length === 0 ? (
            <p className="text-sm text-[#57615A]">You have not submitted any community posts yet.</p>
          ) : (
            <ul className="space-y-3">
              {posts.map((post) => (
                <li key={post.id} className="pt-3 border-t border-[#E2DDD3] first:border-0 first:pt-0 text-sm">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#57615A]">{post.destination_name}, {post.state}</span>
                    <span className="font-medium text-[#1B4332]">{post.verification_status}</span>
                  </div>
                  <p className="font-semibold text-[#1A241E] mt-0.5">{post.title}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
