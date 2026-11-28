import { useState, useEffect, type FormEvent } from 'react';
import { CheckCircle2, Clock, Eye, Mail, Store, X } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import { ImageUploader } from '../components/ImageUploader';
import { useAuth } from '../context/AuthContext';
import type { BusinessListing, PageId } from '../types';

interface BusinessPageProps {
  businesses: BusinessListing[];
  onRefreshBusinesses: () => void;
  onNavigate: (page: PageId) => void;
}

interface EnquiryRecord {
  id: number;
  business_name: string;
  sender_name: string;
  sender_email: string;
  travel_dates: string;
  message: string;
  created_at: string;
}

const CATEGORIES = [
  { id: 'all', label: 'All Local Partners' },
  { id: 'homestay', label: 'Homestays' },
  { id: 'artisan', label: 'Artisans' },
  { id: 'food_vendor', label: 'Food Kitchens' },
  { id: 'guide', label: 'Local Guides' },
  { id: 'cultural_provider', label: 'Cultural Experiences' },
];

export function BusinessPage({ businesses, onRefreshBusinesses, onNavigate }: BusinessPageProps) {
  const { user, apiFetch } = useAuth();
  const [tab, setTab] = useState<'directory' | 'owner'>('directory');
  const [catFilter, setCatFilter] = useState('all');

  // Owner state
  const [myBusinesses, setMyBusinesses] = useState<BusinessListing[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);

  // Registration Form
  const [name, setName] = useState('');
  const [category, setCategory] = useState<BusinessListing['category']>('homestay');
  const [state, setState] = useState('');
  const [cityVillage, setCityVillage] = useState('');
  const [description, setDescription] = useState('');
  const [servicesText, setServicesText] = useState('');
  const [tier, setTier] = useState<'free' | 'premium'>('free');
  const [imageUrl, setImageUrl] = useState('');
  const [regMsg, setRegMsg] = useState('');
  const [regErr, setRegErr] = useState('');

  // Traveller Enquiry Modal
  const [activeBiz, setActiveBiz] = useState<BusinessListing | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [travelDates, setTravelDates] = useState('');
  const [message, setMessage] = useState('');
  const [enquiryStatus, setEnquiryStatus] = useState('');

  const loadOwnerData = async () => {
    if (!user) return;
    try {
      const [bizRes, enqRes] = await Promise.all([
        apiFetch<{ businesses: BusinessListing[] }>('/api/businesses?mine=true'),
        apiFetch<{ enquiries: EnquiryRecord[] }>('/api/businesses/owner/enquiries'),
      ]);
      setMyBusinesses(bizRes.businesses || []);
      setEnquiries(enqRes.enquiries || []);
    } catch {
      // Ignore transient error
    }
  };

  useEffect(() => {
    if (user && tab === 'owner') {
      loadOwnerData();
    }
  }, [user, tab]);

  const handleRegisterBusiness = async (e: FormEvent) => {
    e.preventDefault();
    setRegMsg('');
    setRegErr('');
    try {
      const services = servicesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch<{ message: string }>('/api/businesses', {
        method: 'POST',
        body: JSON.stringify({
          name,
          category,
          state,
          city_village: cityVillage,
          description,
          services,
          tier,
          image_url: imageUrl,
        }),
      });
      setRegMsg(res.message);
      setName('');
      setState('');
      setCityVillage('');
      setDescription('');
      setServicesText('');
      setImageUrl('');
      loadOwnerData();
      onRefreshBusinesses();
    } catch (err) {
      setRegErr(err instanceof Error ? err.message : 'Unable to register business.');
    }
  };

  const handleToggleTier = async (biz: BusinessListing) => {
    const nextTier = biz.tier === 'free' ? 'premium' : 'free';
    try {
      await apiFetch(`/api/businesses/${biz.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ tier: nextTier }),
      });
      loadOwnerData();
    } catch {
      // ignore
    }
  };

  const handleOpenEnquiry = (biz: BusinessListing) => {
    setActiveBiz(biz);
    setEnquiryStatus('');
    setSenderName(user?.name || '');
    setSenderEmail(user?.email || '');
    fetch(`/api/businesses/${biz.id}/view`, { method: 'POST' }).catch(() => {});
  };

  const handleSendEnquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeBiz) return;
    try {
      const res = await apiFetch<{ message: string }>(`/api/businesses/${activeBiz.id}/enquire`, {
        method: 'POST',
        body: JSON.stringify({
          sender_name: senderName,
          sender_email: senderEmail,
          travel_dates: travelDates,
          message,
        }),
      });
      setEnquiryStatus(res.message);
      setMessage('');
    } catch (err) {
      setEnquiryStatus(err instanceof Error ? err.message : 'Could not send enquiry.');
    }
  };

  const filteredDirectory = businesses.filter((b) =>
    catFilter === 'all' ? true : b.category === catFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E2DDD3]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#9A4A2D]">Local Partner Ecosystem</p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
            Artisans, Homestays &amp; Regional Hosts
          </h1>
          <p className="mt-2 text-sm text-[#57615A] max-w-2xl">
            Connect directly with verified craft guilds, rural kitchens, and community hosts—or register your local enterprise.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F1ECE3] rounded-lg border border-[#E2DDD3] self-start">
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
              tab === 'directory' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
            }`}
          >
            Verified Directory
          </button>
          <button
            type="button"
            onClick={() => setTab('owner')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors ${
              tab === 'owner' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
            }`}
          >
            Business Dashboard
          </button>
        </div>
      </div>

      {tab === 'directory' ? (
        <>
          <div className="mt-6 flex flex-wrap gap-1.5 bg-[#F1ECE3] p-1 rounded-lg border border-[#E2DDD3] w-fit">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  catFilter === c.id ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDirectory.map((biz) => (
              <article key={biz.id} className="bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col">
                <EditorialVisual
                  imageUrl={biz.image_url}
                  title={biz.name}
                  region="Central India"
                  subtitle={`${biz.city_village}, ${biz.state}`}
                  kind="business"
                  className="h-44 w-full"
                />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between text-xs text-[#57615A]">
                    <span>{biz.category.replace('_', ' ')} · {biz.city_village}</span>
                    <span className="text-[#1B4332] font-medium">
                      {biz.tier === 'premium' ? 'Partner Tier' : 'Community Listing'}
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-semibold text-[#1A241E]">{biz.name}</h2>
                  <p className="mt-2 text-sm text-[#57615A] leading-relaxed flex-1">{biz.description}</p>

                  {biz.services.length > 0 && (
                    <ul className="mt-3 pt-3 border-t border-[#E2DDD3] text-xs text-[#57615A] space-y-1">
                      {biz.services.slice(0, 3).map((s) => (
                        <li key={s}>· {s}</li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between text-xs">
                    <span className="text-[#57615A] tabular-nums inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {biz.views_count} views
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenEnquiry(biz)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] font-semibold hover:bg-[#122F23]"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Enquire</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : !user ? (
        <div className="mt-10 bg-white border border-[#E2DDD3] rounded-xl p-10 text-center max-w-lg mx-auto">
          <Store className="h-9 w-9 text-[#1B4332] mx-auto" />
          <h2 className="mt-3 font-serif text-2xl font-semibold text-[#1A241E]">Sign In to Manage Your Listing</h2>
          <p className="mt-2 text-sm text-[#57615A]">
            Register as a Local Business (or use our demo Artisan account) to create listings, track engagement, and respond to traveller enquiries.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold"
          >
            Go to Sign In / Register
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Registration Form */}
          <form
            onSubmit={handleRegisterBusiness}
            className="lg:col-span-5 bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">Register Local Business</h2>
            <p className="text-xs text-[#57615A]">
              New listings start as Pending Review until verified by an administrator.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Business Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mandakini Clay & Weaving Studio"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57615A] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessListing['category'])}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                >
                  <option value="homestay">Homestay</option>
                  <option value="artisan">Artisan Studio</option>
                  <option value="food_vendor">Food Vendor</option>
                  <option value="guide">Local Guide</option>
                  <option value="cultural_provider">Cultural Provider</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57615A] mb-1">Listing Tier</label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as 'free' | 'premium')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                >
                  <option value="free">Free Community Tier</option>
                  <option value="premium">Partner Tier (Subscription-Ready)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#57615A] mb-1">Village / Town</label>
                <input
                  type="text"
                  required
                  value={cityVillage}
                  onChange={(e) => setCityVillage(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#57615A] mb-1">State</label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Services Offered (comma-separated)</label>
              <input
                type="text"
                value={servicesText}
                onChange={(e) => setServicesText(e.target.value)}
                placeholder="Clay workshop, Home-cooked thali, Village walk"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>

            <ImageUploader
              value={imageUrl}
              onChange={setImageUrl}
              label="Business Photo (Upload or HTTPS URL)"
            />

            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>

            <p className="text-[11px] text-[#57615A]">
              Note: Partner Tier selection records your preference without processing live payments in MVP mode.
            </p>

            {regErr && <p className="text-xs text-[#991B1B]">{regErr}</p>}
            {regMsg && <p className="text-xs text-[#1B4332] font-medium">{regMsg}</p>}

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold hover:bg-[#122F23]"
            >
              Submit Business Profile
            </button>
          </form>

          {/* Owner Listings & Enquiries */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
              <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Your Listings</h3>
              {myBusinesses.length === 0 ? (
                <p className="mt-2 text-sm text-[#57615A]">You have not registered a business profile yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {myBusinesses.map((biz) => (
                    <div key={biz.id} className="pt-4 border-t border-[#E2DDD3] first:border-0 first:pt-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#1A241E]">{biz.name}</span>
                        <span className="inline-flex items-center gap-1 text-[#1B4332]">
                          {biz.verification_status === 'verified' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-[#9A4A2D]" />
                          )}
                          <span>{biz.verification_status === 'verified' ? 'Verified' : 'Pending Review'}</span>
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#57615A]">
                        {biz.city_village}, {biz.state} · Profile Views: <span className="tabular-nums font-semibold">{biz.views_count}</span>
                      </p>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-[#57615A]">
                          Current Tier: <strong className="text-[#1A241E]">{biz.tier.toUpperCase()}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleTier(biz)}
                          className="text-[#1B4332] font-semibold hover:underline"
                        >
                          Switch to {biz.tier === 'free' ? 'Partner Tier' : 'Free Tier'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white border border-[#E2DDD3] rounded-xl p-6">
              <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Traveller Enquiries Received</h3>
              {enquiries.length === 0 ? (
                <p className="mt-2 text-sm text-[#57615A]">No traveller enquiries received yet.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {enquiries.map((enq) => (
                    <div key={enq.id} className="pt-3 border-t border-[#E2DDD3] first:border-0 first:pt-0 text-sm">
                      <p className="text-xs text-[#57615A]">
                        For <strong className="text-[#1A241E]">{enq.business_name}</strong> · From {enq.sender_name} ({enq.sender_email})
                      </p>
                      {enq.travel_dates && (
                        <p className="text-xs text-[#1B4332] mt-0.5">Dates: {enq.travel_dates}</p>
                      )}
                      <p className="mt-1 text-[#1A241E]">{enq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Traveller Enquiry Modal */}
      {activeBiz && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2DDD3] rounded-xl max-w-md w-full p-6 relative">
            <button
              type="button"
              onClick={() => setActiveBiz(null)}
              aria-label="Close enquiry"
              className="absolute top-4 right-4 text-[#57615A] hover:text-[#1A241E]"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Enquire: {activeBiz.name}</h3>
            <p className="mt-1 text-xs text-[#57615A]">
              {activeBiz.city_village}, {activeBiz.state}
            </p>
            <form onSubmit={handleSendEnquiry} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <input
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="Your Email"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <input
                type="text"
                value={travelDates}
                onChange={(e) => setTravelDates(e.target.value)}
                placeholder="Travel Dates (optional)"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your enquiry..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              {enquiryStatus && <p className="text-xs text-[#1B4332] font-medium">{enquiryStatus}</p>}
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
              >
                Send Direct Enquiry
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
