import type { PageId } from '../types';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#E2DDD3] bg-[#F1ECE3] text-[#1A241E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1">
            <p className="font-serif text-2xl font-bold text-[#1B4332]">LokVista AI</p>
            <p className="mt-3 text-sm text-[#57615A] leading-relaxed">
              Discover the India Beyond the Famous. Built to bring visibility to lesser-known places, regional kitchens, folk arts, and local hosts.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#57615A] mb-3">Discovery</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('explore')} className="hover:text-[#1B4332] transition-colors">
                  Explore Destinations
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('hidden-gems')} className="hover:text-[#1B4332] transition-colors">
                  Hidden Gems Engine
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('food')} className="hover:text-[#1B4332] transition-colors">
                  FoodTrail Explorer
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('culture')} className="hover:text-[#1B4332] transition-colors">
                  CultureLens AI
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#57615A] mb-3">Plan & Connect</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('planner')} className="hover:text-[#1B4332] transition-colors">
                  Smart Yatra Planner
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('map')} className="hover:text-[#1B4332] transition-colors">
                  Interactive Explore Map
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('community')} className="hover:text-[#1B4332] transition-colors">
                  Local Community
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('business')} className="hover:text-[#1B4332] transition-colors">
                  Local Business Portal
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#57615A] mb-3">Platform</p>
            <ul className="space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#1B4332] transition-colors">
                  About LokVista
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-[#1B4332] transition-colors">
                  Traveller Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin')} className="hover:text-[#1B4332] transition-colors">
                  Admin Console
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('auth')} className="hover:text-[#1B4332] transition-colors">
                  Sign In / Register
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E2DDD3] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57615A]">
          <p>© {new Date().getFullYear()} LokVista AI · Cultural &amp; Regional Tourism Discovery Platform</p>
          <p>Verified heritage metadata clearly separated from community-submitted notes.</p>
        </div>
      </div>
    </footer>
  );
}
