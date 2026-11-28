import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Clock, Flag, PlusCircle } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import { ImageUploader } from '../components/ImageUploader';
import { useAuth } from '../context/AuthContext';
import type { CommunityPost, PageId } from '../types';

interface CommunityPageProps {
  posts: CommunityPost[];
  onRefreshPosts: () => void;
  onNavigate: (page: PageId) => void;
}

const POST_TYPES = [
  { id: 'all', label: 'All Contributions' },
  { id: 'hidden_gem', label: 'Hidden Gems' },
  { id: 'cultural_story', label: 'Cultural Stories' },
  { id: 'food_tip', label: 'Food Tips' },
  { id: 'travel_journal', label: 'Travel Journals' },
];

export function CommunityPage({ posts, onRefreshPosts, onNavigate }: CommunityPageProps) {
  const { user, apiFetch } = useAuth();
  const [filterType, setFilterType] = useState('all');
  const [showForm, setShowForm] = useState(false);

  const [postType, setPostType] = useState<CommunityPost['post_type']>('hidden_gem');
  const [title, setTitle] = useState('');
  const [state, setState] = useState('');
  const [destinationName, setDestinationName] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState('');
  const [formErr, setFormErr] = useState('');

  // Report modal
  const [reportTarget, setReportTarget] = useState<CommunityPost | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportMsg, setReportMsg] = useState('');

  const visiblePosts = posts.filter((p) => (filterType === 'all' ? true : p.post_type === filterType));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormErr('');
    setFormMsg('');
    try {
      const res = await apiFetch<{ message: string }>('/api/community', {
        method: 'POST',
        body: JSON.stringify({
          post_type: postType,
          title,
          state,
          destination_name: destinationName,
          content,
          image_url: imageUrl,
        }),
      });
      setFormMsg(res.message);
      setTitle('');
      setState('');
      setDestinationName('');
      setContent('');
      setImageUrl('');
      onRefreshPosts();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Unable to submit post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      const res = await apiFetch<{ message: string }>('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          target_type: 'community_post',
          target_id: reportTarget.id,
          target_title: reportTarget.title,
          reason: reportReason,
        }),
      });
      setReportMsg(res.message);
      setReportReason('');
    } catch (err) {
      setReportMsg(err instanceof Error ? err.message : 'Could not file report.');
    }
  };

  const renderStatus = (status: CommunityPost['verification_status']) => {
    if (status === 'verified') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Verified</span>
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#991B1B]">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>Rejected</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9A4A2D]">
        <Clock className="h-3.5 w-3.5" />
        <span>Pending Review</span>
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E2DDD3]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">Community Connect</p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
            Field Notes &amp; Traveller Discoveries
          </h1>
          <p className="mt-2 text-sm text-[#57615A] max-w-2xl">
            Every community submission begins as Pending Review and enters the public feed only after moderator verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              onNavigate('auth');
            } else {
              setShowForm((prev) => !prev);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23] self-start"
        >
          <PlusCircle className="h-4 w-4" />
          <span>{user ? (showForm ? 'Close Submission Form' : 'Submit Hidden Gem / Story') : 'Sign In to Contribute'}</span>
        </button>
      </div>

      {/* Submission Studio */}
      {showForm && user && (
        <form onSubmit={handleSubmit} className="mt-8 bg-white border border-[#E2DDD3] rounded-xl p-6 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1A241E]">Contribute to LokVista Community</h2>
          <p className="text-xs text-[#57615A]">
            Posting as <span className="font-semibold text-[#1A241E]">{user.name}</span>. Submissions remain visible to you as Pending Review until an Admin verifies them.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Contribution Type</label>
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as CommunityPost['post_type'])}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              >
                <option value="hidden_gem">Hidden Destination</option>
                <option value="cultural_story">Cultural Experience</option>
                <option value="food_tip">Regional Food Tip</option>
                <option value="travel_journal">Travel Journal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Place / Village Name</label>
              <input
                type="text"
                required
                value={destinationName}
                onChange={(e) => setDestinationName(e.target.value)}
                placeholder="e.g. Chanderi"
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
                placeholder="e.g. Madhya Pradesh"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Story / Gem Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Concise, factual headline"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>
            <div className="md:col-span-2">
              <ImageUploader
                value={imageUrl}
                onChange={setImageUrl}
                label="Upload Photo from Device or Paste HTTPS URL (optional)"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57615A] mb-1">Your Observation or Cultural Note</label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share practical details, heritage context, local etiquette, or regional dish recommendations..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
            />
          </div>

          {formErr && <p className="text-xs text-[#991B1B]">{formErr}</p>}
          {formMsg && <p className="text-xs text-[#1B4332] font-medium">{formMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23]"
          >
            {submitting ? 'Submitting...' : 'Submit for Moderation'}
          </button>
        </form>
      )}

      {/* Filter Bar */}
      <div className="mt-6 flex flex-wrap gap-1.5 bg-[#F1ECE3] p-1 rounded-lg border border-[#E2DDD3] w-fit">
        {POST_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilterType(t.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              filterType === t.id ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visiblePosts.map((post) => (
          <article key={post.id} className="bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col">
            <EditorialVisual
              imageUrl={post.image_url}
              title={post.destination_name}
              region="Central India"
              subtitle={post.state}
              className="h-44 w-full"
            />
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 text-xs text-[#57615A]">
                <span>
                  {post.destination_name}, {post.state}
                </span>
                {renderStatus(post.verification_status)}
              </div>

              <h2 className="mt-2 font-serif text-xl font-semibold text-[#1A241E]">{post.title}</h2>
              <p className="mt-2 text-sm text-[#57615A] leading-relaxed flex-1">{post.content}</p>

              <div className="mt-4 pt-3 border-t border-[#E2DDD3] flex items-center justify-between text-xs text-[#57615A]">
                <span>By {post.author_name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget(post);
                    setReportMsg('');
                  }}
                  className="inline-flex items-center gap-1 hover:text-[#9A4A2D]"
                >
                  <Flag className="h-3 w-3" />
                  <span>Report</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2DDD3] rounded-xl max-w-md w-full p-6">
            <h3 className="font-serif text-xl font-semibold text-[#1A241E]">Report Community Post</h3>
            <p className="mt-1 text-xs text-[#57615A]">{reportTarget.title}</p>
            <form onSubmit={handleReport} className="mt-4 space-y-3">
              <textarea
                rows={3}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Reason for reporting..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
              {reportMsg && <p className="text-xs text-[#1B4332]">{reportMsg}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="px-4 py-2 rounded-lg border border-[#E2DDD3] text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
