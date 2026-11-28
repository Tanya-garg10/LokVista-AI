import { useState, useEffect, type FormEvent } from 'react';
import { Check, Shield, X } from 'lucide-react';
import { ImageUploader } from '../components/ImageUploader';
import { useAuth } from '../context/AuthContext';
import type { BusinessListing, CommunityPost, Destination, FoodItem, PageId } from '../types';

interface AdminDashboardPageProps {
  onNavigate: (page: PageId) => void;
  onRefreshAll: () => void;
}

interface ReportRecord {
  id: number;
  reporter_name: string;
  target_type: string;
  target_title: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
}

interface AdminCounts {
  destinations: number;
  foods: number;
  verifiedPosts: number;
  pendingPosts: number;
  verifiedBusinesses: number;
  pendingBusinesses: number;
  openReports: number;
  savedItineraries: number;
}

export function AdminDashboardPage({ onNavigate, onRefreshAll }: AdminDashboardPageProps) {
  const { user, apiFetch } = useAuth();
  const [counts, setCounts] = useState<AdminCounts | null>(null);
  const [communityQueue, setCommunityQueue] = useState<CommunityPost[]>([]);
  const [businessQueue, setBusinessQueue] = useState<BusinessListing[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Add Destination form
  const [destName, setDestName] = useState('');
  const [destState, setDestState] = useState('');
  const [destRegion, setDestRegion] = useState('Central India');
  const [destCategory, setDestCategory] = useState('Heritage');
  const [destTagline, setDestTagline] = useState('');
  const [destDesc, setDestDesc] = useState('');
  const [destImageUrl, setDestImageUrl] = useState('');
  const [destMsg, setDestMsg] = useState('');

  // Add Food form
  const [foodName, setFoodName] = useState('');
  const [foodState, setFoodState] = useState('');
  const [foodRegion, setFoodRegion] = useState('Central India');
  const [foodDesc, setFoodDesc] = useState('');
  const [foodImageUrl, setFoodImageUrl] = useState('');
  const [foodMsg, setFoodMsg] = useState('');

  const loadOverview = async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<{
        counts: AdminCounts;
        communityQueue: CommunityPost[];
        businessQueue: BusinessListing[];
        reports: ReportRecord[];
        destinations: Destination[];
        foods: FoodItem[];
      }>('/api/admin/overview');
      setCounts(data.counts);
      setCommunityQueue(data.communityQueue || []);
      setBusinessQueue(data.businessQueue || []);
      setReports(data.reports || []);
      setDestinations(data.destinations || []);
      setFoods(data.foods || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [user]);

  const updateCommunityStatus = async (id: number, status: 'verified' | 'rejected') => {
    await apiFetch(`/api/admin/community/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadOverview();
    onRefreshAll();
  };

  const updateBusinessStatus = async (id: number, status: 'verified' | 'rejected') => {
    await apiFetch(`/api/admin/businesses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadOverview();
    onRefreshAll();
  };

  const updateReportStatus = async (id: number, status: 'resolved' | 'dismissed') => {
    await apiFetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadOverview();
  };

  const handleAddDestination = async (e: FormEvent) => {
    e.preventDefault();
    setDestMsg('');
    try {
      await apiFetch('/api/admin/destinations', {
        method: 'POST',
        body: JSON.stringify({
          name: destName,
          state: destState,
          region: destRegion,
          category: destCategory,
          short_tagline: destTagline,
          description: destDesc,
          image_url: destImageUrl,
        }),
      });
      setDestName('');
      setDestState('');
      setDestTagline('');
      setDestDesc('');
      setDestImageUrl('');
      setDestMsg('Destination published.');
      await loadOverview();
      onRefreshAll();
    } catch (err) {
      setDestMsg(err instanceof Error ? err.message : 'Failed to add destination.');
    }
  };

  const handleAddFood = async (e: FormEvent) => {
    e.preventDefault();
    setFoodMsg('');
    try {
      await apiFetch('/api/admin/foods', {
        method: 'POST',
        body: JSON.stringify({
          name: foodName,
          state: foodState,
          region: foodRegion,
          description: foodDesc,
          image_url: foodImageUrl,
        }),
      });
      setFoodName('');
      setFoodState('');
      setFoodDesc('');
      setFoodImageUrl('');
      setFoodMsg('Regional dish published.');
      await loadOverview();
      onRefreshAll();
    } catch (err) {
      setFoodMsg(err instanceof Error ? err.message : 'Failed to add food.');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <Shield className="h-9 w-9 text-[#1B4332] mx-auto" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-[#1A241E]">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-[#57615A]">
          Sign in with an Admin account (or claim the first-run Admin role on the Auth page) to moderate submissions, verify local businesses, and manage destination records.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('auth')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold"
        >
          Go to Sign In / Admin Setup
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="pb-6 border-b border-[#E2DDD3]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">Moderation &amp; Verification</p>
        <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#1A241E]">LokVista Admin Console</h1>
        <p className="mt-1 text-sm text-[#57615A]">
          All counts and moderation actions below connect directly to live platform database tables.
        </p>
      </div>

      {error && <p className="text-sm text-[#991B1B]">{error}</p>}

      {counts && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2DDD3] rounded-xl p-4">
            <span className="text-xs text-[#57615A]">Verified Destinations</span>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1A241E]">{counts.destinations}</p>
          </div>
          <div className="bg-white border border-[#E2DDD3] rounded-xl p-4">
            <span className="text-xs text-[#57615A]">Pending Community Posts</span>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#9A4A2D]">{counts.pendingPosts}</p>
          </div>
          <div className="bg-white border border-[#E2DDD3] rounded-xl p-4">
            <span className="text-xs text-[#57615A]">Pending Businesses</span>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#9A4A2D]">{counts.pendingBusinesses}</p>
          </div>
          <div className="bg-white border border-[#E2DDD3] rounded-xl p-4">
            <span className="text-xs text-[#57615A]">Open Reports</span>
            <p className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1B4332]">{counts.openReports}</p>
          </div>
        </div>
      )}

      {/* Community Moderation Queue */}
      <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
        <h2 className="font-serif text-2xl font-semibold text-[#1A241E] mb-4">Community Submissions Queue</h2>
        {loading ? (
          <p className="text-sm text-[#57615A]">Loading queue...</p>
        ) : (
          <div className="divide-y divide-[#E2DDD3]">
            {communityQueue.map((post) => (
              <div key={post.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#57615A]">
                    {post.post_type} · {post.destination_name}, {post.state} · By {post.author_name} · Status:{' '}
                    <strong className="text-[#1A241E]">{post.verification_status}</strong>
                  </p>
                  <p className="font-semibold text-sm text-[#1A241E] mt-0.5">{post.title}</p>
                  <p className="text-xs text-[#57615A] mt-1 line-clamp-2">{post.content}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateCommunityStatus(post.id, 'verified')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Verify</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCommunityStatus(post.id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD3] text-xs font-semibold text-[#991B1B]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Business Verification & Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E] mb-4">Business Registrations</h2>
          <div className="divide-y divide-[#E2DDD3]">
            {businessQueue.map((biz) => (
              <div key={biz.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#57615A]">
                    {biz.city_village}, {biz.state} · Status: <strong>{biz.verification_status}</strong>
                  </p>
                  <p className="text-sm font-semibold text-[#1A241E]">{biz.name}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateBusinessStatus(biz.id, 'verified')}
                    className="px-2.5 py-1.5 rounded bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                  >
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => updateBusinessStatus(biz.id, 'rejected')}
                    className="px-2.5 py-1.5 rounded border border-[#E2DDD3] text-xs font-semibold text-[#991B1B]"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E] mb-4">User Reports Moderation</h2>
          {reports.length === 0 ? (
            <p className="text-sm text-[#57615A]">No reports filed.</p>
          ) : (
            <div className="divide-y divide-[#E2DDD3]">
              {reports.map((rep) => (
                <div key={rep.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#57615A]">
                      {rep.target_type}: {rep.target_title} · Status: <strong>{rep.status}</strong>
                    </p>
                    <p className="text-sm text-[#1A241E] mt-0.5">{rep.reason}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateReportStatus(rep.id, 'resolved')}
                      className="px-2.5 py-1.5 rounded bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() => updateReportStatus(rep.id, 'dismissed')}
                      className="px-2.5 py-1.5 rounded border border-[#E2DDD3] text-xs font-semibold"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add Destination & Food */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <form onSubmit={handleAddDestination} className="bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E]">
            Add Verified Destination ({destinations.length} live)
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={destName}
              onChange={(e) => setDestName(e.target.value)}
              placeholder="Destination Name"
              className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
            <input
              type="text"
              required
              value={destState}
              onChange={(e) => setDestState(e.target.value)}
              placeholder="State"
              className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={destRegion}
              onChange={(e) => setDestRegion(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            >
              <option value="North India">North India</option>
              <option value="South India">South India</option>
              <option value="East India">East India</option>
              <option value="West India">West India</option>
              <option value="Northeast India">Northeast India</option>
              <option value="Central India">Central India</option>
            </select>
            <select
              value={destCategory}
              onChange={(e) => setDestCategory(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            >
              <option value="Heritage">Heritage</option>
              <option value="Culture">Culture</option>
              <option value="Nature">Nature</option>
              <option value="Spirituality">Spirituality</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={destTagline}
            onChange={(e) => setDestTagline(e.target.value)}
            placeholder="Short Tagline"
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
          />
          <textarea
            rows={2}
            required
            value={destDesc}
            onChange={(e) => setDestDesc(e.target.value)}
            placeholder="Factual description..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
          />
          <ImageUploader
            value={destImageUrl}
            onChange={setDestImageUrl}
            label="Destination Photo (Upload or URL)"
          />
          {destMsg && <p className="text-xs text-[#1B4332]">{destMsg}</p>}
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold">
            Publish Destination
          </button>
        </form>

        <form onSubmit={handleAddFood} className="bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#1A241E]">
            Add Regional Dish ({foods.length} live)
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="Dish Name"
              className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
            <input
              type="text"
              required
              value={foodState}
              onChange={(e) => setFoodState(e.target.value)}
              placeholder="State"
              className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>
          <select
            value={foodRegion}
            onChange={(e) => setFoodRegion(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
          >
            <option value="North India">North India</option>
            <option value="South India">South India</option>
            <option value="East India">East India</option>
            <option value="West India">West India</option>
            <option value="Northeast India">Northeast India</option>
            <option value="Central India">Central India</option>
          </select>
          <textarea
            rows={3}
            required
            value={foodDesc}
            onChange={(e) => setFoodDesc(e.target.value)}
            placeholder="Dish description and culinary tradition..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
          />
          <ImageUploader
            value={foodImageUrl}
            onChange={setFoodImageUrl}
            label="Dish Photo (Upload or URL)"
          />
          {foodMsg && <p className="text-xs text-[#1B4332]">{foodMsg}</p>}
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold">
            Publish Regional Dish
          </button>
        </form>
      </div>
    </div>
  );
}
