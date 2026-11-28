import { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { ExplorePage } from './pages/ExplorePage';
import { FoodExplorerPage } from './pages/FoodExplorerPage';
import { CultureLensPage } from './pages/CultureLensPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { ExploreMapPage } from './pages/ExploreMapPage';
import { DestinationDetailPage } from './pages/DestinationDetailPage';
import { CommunityPage } from './pages/CommunityPage';
import { BusinessPage } from './pages/BusinessPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { AboutPage } from './pages/AboutPage';
import type { BusinessListing, CommunityPost, Destination, FoodItem, PageId } from './types';

function LokVistaAppShell() {
  const { user, apiFetch } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageId>('landing');
  const [selectedSlug, setSelectedSlug] = useState<string>('orchha');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [plannerDest, setPlannerDest] = useState<string>('Orchha');

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [businesses, setBusinesses] = useState<BusinessListing[]>([]);

  const [savedDestIds, setSavedDestIds] = useState<Set<number>>(new Set());
  const [savedFoodIds, setSavedFoodIds] = useState<Set<number>>(new Set());

  const loadDestinations = useCallback(async () => {
    try {
      const res = await fetch('/api/destinations');
      if (res.ok) {
        const data = await res.json();
        setDestinations(data.destinations || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadFoods = useCallback(async () => {
    try {
      const res = await fetch('/api/foods');
      if (res.ok) {
        const data = await res.json();
        setFoods(data.foods || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadCommunity = useCallback(async () => {
    try {
      const data = await apiFetch<{ posts: CommunityPost[] }>('/api/community');
      setPosts(data.posts || []);
    } catch {
      // ignore
    }
  }, [apiFetch]);

  const loadBusinesses = useCallback(async () => {
    try {
      const res = await fetch('/api/businesses');
      if (res.ok) {
        const data = await res.json();
        setBusinesses(data.businesses || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadUserSaved = useCallback(async () => {
    if (!user) {
      setSavedDestIds(new Set());
      setSavedFoodIds(new Set());
      return;
    }
    try {
      const data = await apiFetch<{
        savedDestinations: Destination[];
        savedFoods: FoodItem[];
      }>('/api/user/dashboard');
      setSavedDestIds(new Set((data.savedDestinations || []).map((d) => d.id)));
      setSavedFoodIds(new Set((data.savedFoods || []).map((f) => f.id)));
    } catch {
      // ignore
    }
  }, [user, apiFetch]);

  useEffect(() => {
    loadDestinations();
    loadFoods();
    loadBusinesses();
  }, [loadDestinations, loadFoods, loadBusinesses]);

  useEffect(() => {
    loadCommunity();
    loadUserSaved();
  }, [loadCommunity, loadUserSaved]);

  const handleNavigate = (page: PageId, param?: string) => {
    if (page === 'destination' && param) {
      setSelectedSlug(param);
    } else if (page === 'planner' && param) {
      setPlannerDest(param);
    } else if (page === 'explore' && !param) {
      setSelectedRegion('all');
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectRegion = (regionName: string) => {
    setSelectedRegion(regionName);
    setCurrentPage('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSaveDest = async (id: number) => {
    if (!user) {
      handleNavigate('auth');
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean }>('/api/user/saved', {
        method: 'POST',
        body: JSON.stringify({ itemType: 'destination', itemId: id }),
      });
      setSavedDestIds((prev) => {
        const next = new Set(prev);
        if (res.saved) next.add(id);
        else next.delete(id);
        return next;
      });
    } catch {
      // ignore
    }
  };

  const handleToggleSaveFood = async (id: number) => {
    if (!user) {
      handleNavigate('auth');
      return;
    }
    try {
      const res = await apiFetch<{ saved: boolean }>('/api/user/saved', {
        method: 'POST',
        body: JSON.stringify({ itemType: 'food', itemId: id }),
      });
      setSavedFoodIds((prev) => {
        const next = new Set(prev);
        if (res.saved) next.add(id);
        else next.delete(id);
        return next;
      });
    } catch {
      // ignore
    }
  };

  const refreshAll = () => {
    loadDestinations();
    loadFoods();
    loadCommunity();
    loadBusinesses();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1A241E]">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentPage}-${selectedSlug}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {currentPage === 'landing' && (
              <LandingPage
                destinations={destinations}
                foods={foods}
                posts={posts}
                businesses={businesses}
                savedDestIds={savedDestIds}
                onToggleSaveDest={handleToggleSaveDest}
                onNavigate={handleNavigate}
                onSelectRegion={handleSelectRegion}
              />
            )}
            {(currentPage === 'explore' || currentPage === 'hidden-gems') && (
              <ExplorePage
                initialMode={currentPage === 'hidden-gems' ? 'hidden-gems' : 'explore'}
                initialRegion={selectedRegion}
                savedDestIds={savedDestIds}
                onToggleSaveDest={handleToggleSaveDest}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'food' && (
              <FoodExplorerPage
                foods={foods}
                savedFoodIds={savedFoodIds}
                onToggleSaveFood={handleToggleSaveFood}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'culture' && (
              <CultureLensPage destinations={destinations} onNavigate={handleNavigate} />
            )}
            {currentPage === 'planner' && (
              <TripPlannerPage initialDestination={plannerDest} onNavigate={handleNavigate} />
            )}
            {currentPage === 'map' && (
              <ExploreMapPage
                destinations={destinations}
                foods={foods}
                businesses={businesses}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'destination' && (
              <DestinationDetailPage
                slug={selectedSlug}
                savedDestIds={savedDestIds}
                onToggleSaveDest={handleToggleSaveDest}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'community' && (
              <CommunityPage
                posts={posts}
                onRefreshPosts={loadCommunity}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'business' && (
              <BusinessPage
                businesses={businesses}
                onRefreshBusinesses={loadBusinesses}
                onNavigate={handleNavigate}
              />
            )}
            {currentPage === 'dashboard' && (
              <UserDashboardPage
                onNavigate={handleNavigate}
                onToggleSaveDest={handleToggleSaveDest}
                onToggleSaveFood={handleToggleSaveFood}
              />
            )}
            {currentPage === 'admin' && (
              <AdminDashboardPage onNavigate={handleNavigate} onRefreshAll={refreshAll} />
            )}
            {currentPage === 'auth' && <AuthPage onNavigate={handleNavigate} />}
            {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LokVistaAppShell />
    </AuthProvider>
  );
}
