import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PageId } from '../types';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId, slug?: string) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { id: PageId; label: string }[] = [
    { id: 'explore', label: 'Explore' },
    { id: 'food', label: 'FoodTrail' },
    { id: 'culture', label: 'CultureLens' },
    { id: 'map', label: 'Map' },
    { id: 'planner', label: 'Planner' },
  ];

  const handleNav = (id: PageId) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const primaryActionPage: PageId = !user
    ? 'auth'
    : user.role === 'admin'
      ? 'admin'
      : user.role === 'business'
        ? 'business'
        : 'dashboard';

  const primaryActionLabel = !user
    ? 'Sign In'
    : user.role === 'admin'
      ? 'Admin Console'
      : user.role === 'business'
        ? 'Business Hub'
        : 'Dashboard';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E2DDD3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] rounded"
        >
          LokVista AI
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57615A]" aria-label="Primary">
          {navLinks.map((link) => {
            const isActive =
              currentPage === link.id || (link.id === 'explore' && currentPage === 'hidden-gems');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[#1B4332] border-[#1B4332]'
                    : 'border-transparent hover:text-[#1A241E] hover:border-[#B68D40]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(primaryActionPage)}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#1B4332] rounded-lg hover:bg-[#122F23] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            {primaryActionLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-[#1A241E] hover:bg-[#F1ECE3] min-h-[44px] min-w-[44px]"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2DDD3] bg-[#FAF7F2] px-4 py-4 space-y-2">
          {[
            { id: 'landing' as PageId, label: 'Home' },
            { id: 'explore' as PageId, label: 'Explore Destinations' },
            { id: 'hidden-gems' as PageId, label: 'Hidden Gems Engine' },
            { id: 'food' as PageId, label: 'FoodTrail Explorer' },
            { id: 'culture' as PageId, label: 'CultureLens AI' },
            { id: 'planner' as PageId, label: 'Smart Yatra Planner' },
            { id: 'map' as PageId, label: 'Interactive Map' },
            { id: 'community' as PageId, label: 'Local Community' },
            { id: 'business' as PageId, label: 'Local Businesses' },
            { id: 'about' as PageId, label: 'About LokVista' },
            { id: primaryActionPage, label: primaryActionLabel },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentPage === item.id
                  ? 'bg-[#1B4332] text-[#FAF7F2]'
                  : 'text-[#1A241E] hover:bg-[#F1ECE3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
