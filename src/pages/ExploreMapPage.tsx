import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import type { BusinessListing, Destination, FoodItem, PageId } from '../types';

interface ExploreMapPageProps {
  destinations: Destination[];
  foods: FoodItem[];
  businesses: BusinessListing[];
  onNavigate: (page: PageId, param?: string) => void;
}

type MarkerKind = 'all' | 'destination' | 'food' | 'business';

interface MapPinItem {
  id: string;
  kind: 'destination' | 'food' | 'business';
  title: string;
  state: string;
  region: string;
  subtitle: string;
  lat: number;
  lng: number;
  imageUrl: string;
  slug?: string;
}

export function ExploreMapPage({
  destinations,
  foods,
  businesses,
  onNavigate,
}: ExploreMapPageProps) {
  const [kindFilter, setKindFilter] = useState<MarkerKind>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'leaflet' | 'atlas'>('leaflet');
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const allPins = useMemo<MapPinItem[]>(() => {
    const destByName = new Map(destinations.map((d) => [d.name.toLowerCase(), d]));
    const items: MapPinItem[] = [];

    for (const d of destinations) {
      items.push({
        id: `dest-${d.id}`,
        kind: 'destination',
        title: d.name,
        state: d.state,
        region: d.region,
        subtitle: d.short_tagline,
        lat: d.lat,
        lng: d.lng,
        imageUrl: d.image_url,
        slug: d.slug,
      });
    }

    for (const f of foods) {
      const parent = destByName.get(f.destination_name.toLowerCase());
      if (parent) {
        items.push({
          id: `food-${f.id}`,
          kind: 'food',
          title: f.name,
          state: f.state,
          region: f.region,
          subtitle: `FoodTrail · ${f.category} (${parent.name})`,
          lat: parent.lat + 0.08,
          lng: parent.lng + 0.08,
          imageUrl: f.image_url,
          slug: parent.slug,
        });
      }
    }

    for (const b of businesses.filter((x) => x.verification_status === 'verified')) {
      const parent = destByName.get(b.destination_name.toLowerCase());
      if (parent) {
        items.push({
          id: `biz-${b.id}`,
          kind: 'business',
          title: b.name,
          state: b.state,
          region: parent.region,
          subtitle: `Local Host · ${b.city_village}`,
          lat: parent.lat - 0.07,
          lng: parent.lng - 0.07,
          imageUrl: b.image_url,
          slug: parent.slug,
        });
      }
    }

    return items;
  }, [destinations, foods, businesses]);

  const states = useMemo(() => Array.from(new Set(allPins.map((p) => p.state))).sort(), [allPins]);

  const filteredPins = useMemo(() => {
    return allPins.filter((p) => {
      if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
      if (stateFilter !== 'all' && p.state !== stateFilter) return false;
      return true;
    });
  }, [allPins, kindFilter, stateFilter]);

  useEffect(() => {
    if (!selectedPin && filteredPins.length > 0) {
      setSelectedPin(filteredPins[0]);
    }
  }, [filteredPins, selectedPin]);

  useEffect(() => {
    if (viewMode !== 'leaflet' || !mapContainerRef.current) return;

    if (!leafletMapRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [22.9, 80.5],
        zoom: 5,
        scrollWheelZoom: true,
      });

      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      });
      tileLayer.on('tileerror', () => {
        // Fallback smoothly if OSM tiles are blocked in an isolated sandbox
      });
      tileLayer.addTo(map);

      leafletMapRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    }

    const layer = markersLayerRef.current;
    if (layer) {
      layer.clearLayers();
      for (const pin of filteredPins) {
        const color =
          pin.kind === 'destination' ? '#1B4332' : pin.kind === 'food' ? '#9A4A2D' : '#B68D40';
        const marker = L.circleMarker([pin.lat, pin.lng], {
          radius: 8,
          fillColor: color,
          color: '#FAF7F2',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.92,
        });
        marker.bindTooltip(`${pin.title} (${pin.state})`, { direction: 'top' });
        marker.on('click', () => {
          setSelectedPin(pin);
        });
        marker.addTo(layer);
      }
    }

    return () => {
      // Keep instance alive until view switches or unmounts
    };
  }, [filteredPins, viewMode]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, [viewMode]);

  // Helper to project lat/lng onto India Geo-Atlas SVG box (68..97 E, 8..35 N)
  const projectToSvg = (lat: number, lng: number) => {
    const x = ((lng - 68) / (97 - 68)) * 520 + 40;
    const y = ((35 - lat) / (35 - 8)) * 480 + 30;
    return { x, y };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2DDD3]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1B4332]">Geographic Atlas</p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#1A241E]">
            Interactive Explore Map
          </h1>
          <p className="mt-2 text-sm text-[#57615A]">
            Inspect hidden destinations, regional FoodTrail spots, and verified local craft hosts across India.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F1ECE3] rounded-lg border border-[#E2DDD3] self-start">
          <button
            type="button"
            onClick={() => setViewMode('leaflet')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              viewMode === 'leaflet' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
            }`}
          >
            OpenStreetMap View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('atlas')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              viewMode === 'atlas' ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
            }`}
          >
            Editorial Geo-Atlas
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5 bg-[#F1ECE3] p-1 rounded-lg border border-[#E2DDD3]">
          {[
            { id: 'all' as MarkerKind, label: 'All Markers' },
            { id: 'destination' as MarkerKind, label: 'Hidden Destinations' },
            { id: 'food' as MarkerKind, label: 'FoodTrail Spots' },
            { id: 'business' as MarkerKind, label: 'Local Hosts' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                kindFilter === tab.id ? 'bg-white text-[#1B4332] shadow-sm' : 'text-[#57615A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          aria-label="Filter map by state"
          className="px-3 py-2 text-sm rounded-lg border border-[#E2DDD3] bg-white"
        >
          <option value="all">All States ({states.length})</option>
          {states.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Map + Preview Panel */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-white border border-[#E2DDD3] rounded-xl overflow-hidden min-h-[460px] relative">
          {viewMode === 'leaflet' ? (
            <div ref={mapContainerRef} className="h-[480px] w-full z-10" />
          ) : (
            <div className="h-[480px] w-full bg-[#EFE9DD] relative flex items-center justify-center p-4">
              <svg viewBox="0 0 600 540" className="h-full w-full max-w-[580px]">
                {/* Graticule grid */}
                {[100, 200, 300, 400, 500].map((v) => (
                  <line key={`x-${v}`} x1={v} y1={20} x2={v} y2={520} stroke="#D8D0C1" strokeDasharray="3 4" />
                ))}
                {[100, 200, 300, 400].map((v) => (
                  <line key={`y-${v}`} x1={20} y1={v} x2={580} y2={v} stroke="#D8D0C1" strokeDasharray="3 4" />
                ))}
                {/* Stylized India outline */}
                <path
                  d="M 195 45 L 250 38 L 280 95 L 335 125 L 430 140 L 510 110 L 545 140 L 520 190 L 470 215 L 415 190 L 385 265 L 325 320 L 275 415 L 235 495 L 200 460 L 160 365 L 125 275 L 85 245 L 105 185 L 155 150 L 175 95 Z"
                  fill="#FAF7F2"
                  stroke="#B8AF9E"
                  strokeWidth="1.5"
                />
                {filteredPins.map((pin) => {
                  const { x, y } = projectToSvg(pin.lat, pin.lng);
                  const active = selectedPin?.id === pin.id;
                  const fill =
                    pin.kind === 'destination' ? '#1B4332' : pin.kind === 'food' ? '#9A4A2D' : '#B68D40';
                  return (
                    <g
                      key={pin.id}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setSelectedPin(pin)}
                      className="cursor-pointer"
                    >
                      <circle r={active ? 11 : 7} fill={fill} stroke="#FAF7F2" strokeWidth="2" />
                      <text
                        x="11"
                        y="4"
                        fontSize="10"
                        fill="#1A241E"
                        fontWeight={active ? '700' : '500'}
                      >
                        {pin.title}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          <div className="px-4 py-2.5 border-t border-[#E2DDD3] bg-[#FAF7F2] flex flex-wrap items-center justify-between gap-3 text-xs text-[#57615A]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1B4332]" />
                <span>Destinations</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#9A4A2D]" />
                <span>FoodTrail</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B68D40]" />
                <span>Local Hosts</span>
              </span>
            </div>
            <span className="tabular-nums">{filteredPins.length} markers visible</span>
          </div>
        </div>

        {/* Selected Marker Preview */}
        <div className="lg:col-span-4 bg-white border border-[#E2DDD3] rounded-xl overflow-hidden flex flex-col">
          {selectedPin ? (
            <>
              <EditorialVisual
                imageUrl={selectedPin.imageUrl}
                title={selectedPin.title}
                region={selectedPin.region}
                subtitle={selectedPin.state}
                kind={selectedPin.kind === 'food' ? 'food' : selectedPin.kind === 'business' ? 'business' : 'destination'}
                className="h-52 w-full"
              />
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-[#57615A] flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>
                    {selectedPin.state} · {selectedPin.region}
                  </span>
                </p>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1A241E]">{selectedPin.title}</h2>
                <p className="mt-2 text-sm text-[#57615A] leading-relaxed">{selectedPin.subtitle}</p>
                <p className="mt-3 font-mono text-xs text-[#57615A] tabular-nums">
                  {selectedPin.lat.toFixed(3)}°N, {selectedPin.lng.toFixed(3)}°E
                </p>

                <div className="mt-auto pt-5 flex flex-wrap gap-2">
                  {selectedPin.slug && (
                    <button
                      type="button"
                      onClick={() => onNavigate('destination', selectedPin.slug)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1B4332] text-[#FAF7F2] text-xs font-semibold hover:bg-[#122F23]"
                    >
                      <span>Open Destination</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('planner', selectedPin.title)}
                    className="px-4 py-2.5 rounded-lg border border-[#E2DDD3] text-xs font-semibold text-[#1A241E] hover:border-[#1B4332]"
                  >
                    Plan Yatra
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-8 text-center my-auto">
              <Compass className="h-8 w-8 text-[#57615A] mx-auto" />
              <p className="mt-2 text-sm text-[#57615A]">Select any marker on the map to preview details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
