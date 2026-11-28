import { useState, type FormEvent } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PageId, User } from '../types';

interface AuthPageProps {
  onNavigate: (page: PageId) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const { setSession, adminExists, adminConfigured, refreshHealth } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'admin-setup'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'traveller' | 'business'>('traveller');
  const [homeCity, setHomeCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const endpoint =
        mode === 'login'
          ? '/api/auth/login'
          : mode === 'register'
            ? '/api/auth/register'
            : '/api/auth/claim-admin';

      const body =
        mode === 'login'
          ? { email, password }
          : mode === 'register'
            ? { name, email, password, role, home_city: homeCity }
            : { name: name || 'LokVista Admin', email: email || 'admin@lokvista.in', password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { token?: string; user?: User; error?: string };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setSession(data.token, data.user);
      await refreshHealth();

      if (data.user.role === 'admin') onNavigate('admin');
      else if (data.user.role === 'business') onNavigate('business');
      else onNavigate('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPass: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-7 bg-white border border-[#E2DDD3] rounded-xl p-6 sm:p-8">
          <div className="flex flex-wrap gap-1.5 bg-[#F1ECE3] p-1 rounded-lg border border-[#E2DDD3] mb-6 w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                mode === 'login' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                mode === 'register' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin-setup');
                setError('');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                mode === 'admin-setup' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
              }`}
            >
              {adminExists ? 'Admin Access' : 'First-Run Admin Claim'}
            </button>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A241E]">
            {mode === 'login'
              ? 'Sign In to LokVista AI'
              : mode === 'register'
                ? 'Join LokVista AI'
                : adminConfigured && !adminExists
                  ? 'Sign In with Server Admin Passcode'
                  : adminExists
                    ? 'Admin Account Claimed'
                    : 'Claim Initial Admin Account'}
          </h1>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#57615A] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#57615A] mb-1">Account Type</label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as 'traveller' | 'business')}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                    >
                      <option value="traveller">Traveller</option>
                      <option value="business">Local Business / Artisan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#57615A] mb-1">Home City</label>
                    <input
                      type="text"
                      value={homeCity}
                      onChange={(e) => setHomeCity(e.target.value)}
                      placeholder="e.g. Jaipur"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                    />
                  </div>
                </div>
              </>
            )}

            {mode === 'admin-setup' && !adminExists && (
              <>
                <p className="text-xs text-[#57615A] leading-relaxed">
                  No administrator account has been claimed yet. Choose your admin credentials below to initialize moderation access (one-time bootstrap).
                </p>
                <div>
                  <label className="block text-xs font-medium text-[#57615A] mb-1">Admin Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="LokVista Curator"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">Email Address</label>
              <input
                type="email"
                required={mode !== 'admin-setup' || !adminConfigured}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'admin-setup' ? 'admin@lokvista.in' : 'you@example.com'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#57615A] mb-1">
                {mode === 'admin-setup' ? 'Admin Password / Passcode (min 8 chars)' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-[#FAF7F2]"
              />
            </div>

            {error && <p className="text-xs text-[#991B1B]">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-sm font-semibold hover:bg-[#122F23]"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Claim / Enter Admin Console'}
            </button>
          </form>
        </div>

        {/* Seeded Demo Credentials Card */}
        <aside className="md:col-span-5 bg-[#F1ECE3] border border-[#E2DDD3] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            <KeyRound className="h-4 w-4" />
            <span>Seeded Demo Accounts</span>
          </div>
          <p className="text-xs text-[#57615A] leading-relaxed">
            Use these seeded accounts to test traveller saving, itinerary persistence, local business enquiries, or claim Admin moderation.
          </p>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 bg-white border border-[#E2DDD3] rounded-lg">
              <p className="font-semibold text-[#1A241E]">Traveller Account</p>
              <p className="mt-1 font-mono text-[#57615A]">aarav@lokvista.in</p>
              <p className="font-mono text-[#57615A]">Traveler@2026</p>
              <button
                type="button"
                onClick={() => fillDemo('aarav@lokvista.in', 'Traveler@2026')}
                className="mt-2 text-[#1B4332] font-semibold hover:underline"
              >
                Fill Traveller Credentials →
              </button>
            </div>

            <div className="p-3.5 bg-white border border-[#E2DDD3] rounded-lg">
              <p className="font-semibold text-[#1A241E]">Local Business / Artisan Account</p>
              <p className="mt-1 font-mono text-[#57615A]">meera.craft@lokvista.in</p>
              <p className="font-mono text-[#57615A]">Artisan@2026</p>
              <button
                type="button"
                onClick={() => fillDemo('meera.craft@lokvista.in', 'Artisan@2026')}
                className="mt-2 text-[#1B4332] font-semibold hover:underline"
              >
                Fill Business Credentials →
              </button>
            </div>

            <div className="p-3.5 bg-white border border-[#E2DDD3] rounded-lg">
              <p className="font-semibold text-[#1A241E] inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" />
                <span>Admin Moderation</span>
              </p>
              <p className="mt-1 text-[#57615A]">
                {adminExists
                  ? 'Admin account is claimed. Sign in with your chosen admin email and password.'
                  : 'Click "First-Run Admin Claim" on the left to set your admin password.'}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
