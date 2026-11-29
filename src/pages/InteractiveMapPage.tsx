import React, { useState, useEffect, useMemo } from 'react';
import {
  Map as MapIcon,
  Layers,
  AlertOctagon,
  Home,
  LifeBuoy,
  Navigation,
  Compass,
  Search,
  Crosshair,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  ChevronRight,
  Phone,
  Users,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ShieldCheck,
  PanelRightClose,
  PanelRightOpen
} from 'lucide-react';
import { CrisisEvent, Shelter, AssistanceRequest } from '../types';
import { api } from '../services/api';
import { MapComponent } from '../components/MapComponent';

// Haversine formula to compute distance between two GPS coordinates in kilometers
const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
};

export const InteractiveMapPage: React.FC = () => {
  const [incidents, setIncidents] = useState<CrisisEvent[]>([]);
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [requests, setRequests] = useState<AssistanceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Layer toggles
  const [showIncidents, setShowIncidents] = useState(true);
  const [showShelters, setShowShelters] = useState(true);
  const [showRequests, setShowRequests] = useState(true);

  // Live GPS geolocation state
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([6.9271, 79.8612]);
  const [mapZoom, setMapZoom] = useState(9);

  // Location Directory & Navigator states
  const [showDirectory, setShowDirectory] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'incidents' | 'shelters' | 'requests'>('all');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        setSelectedLocation(coords);
        setMapCenter(coords);
        setMapZoom(13);
        setIsLocating(false);
      },
      (err) => {
        console.warn('GPS location error:', err);
        setIsLocating(false);
        alert('Could not retrieve live GPS position. Please ensure browser location permission is enabled.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        setLoading(true);
        const [inc, sh, req] = await Promise.all([
          api.getCrisisEvents(),
          api.getShelters(),
          api.getRequests()
        ]);
        setIncidents(inc);
        setShelters(sh);
        setRequests(req);
      } catch (err) {
        console.error('Failed to load map entities:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMapData();
  }, []);

  // Filtered lists according to search query
  const filteredIncidents = useMemo(() => {
    if (!searchQuery.trim()) return incidents;
    const q = searchQuery.toLowerCase();
    return incidents.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.location.toLowerCase().includes(q) ||
        i.severity.toLowerCase().includes(q) ||
        (i.disasterType && i.disasterType.toLowerCase().includes(q))
    );
  }, [incidents, searchQuery]);

  const filteredShelters = useMemo(() => {
    if (!searchQuery.trim()) return shelters;
    const q = searchQuery.toLowerCase();
    return shelters.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        (s.facilities && s.facilities.some((f) => f.toLowerCase().includes(q)))
    );
  }, [shelters, searchQuery]);

  const filteredRequests = useMemo(() => {
    if (!searchQuery.trim()) return requests;
    const q = searchQuery.toLowerCase();
    return requests.filter(
      (r) =>
        (r.title && r.title.toLowerCase().includes(q)) ||
        (r.location && r.location.toLowerCase().includes(q)) ||
        (r.address && r.address.toLowerCase().includes(q)) ||
        (r.category && r.category.toLowerCase().includes(q)) ||
        (r.urgency && r.urgency.toLowerCase().includes(q))
    );
  }, [requests, searchQuery]);

  // Handle focus on entity and fly map
  const handleFocusEntity = (
    type: 'incident' | 'shelter' | 'request',
    item: { id: string; latitude: number; longitude: number }
  ) => {
    const lat = item.latitude;
    const lon = item.longitude;
    const zoomLevel = type === 'incident' ? 13 : 15;

    // Enable corresponding layer if it was toggled off
    if (type === 'incident' && !showIncidents) setShowIncidents(true);
    if (type === 'shelter' && !showShelters) setShowShelters(true);
    if (type === 'request' && !showRequests) setShowRequests(true);

    setSelectedEntityId(item.id);
    setSelectedLocation([lat, lon]);
    setMapCenter([lat, lon]);
    setMapZoom(zoomLevel);
  };

  const handleResetView = () => {
    setMapCenter([6.9271, 79.8612]);
    setMapZoom(9);
    setSelectedLocation(null);
    setSelectedEntityId(null);
  };

  return (
    <div className="space-y-4">
      {/* Header with Layer Toggles and Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400">
              <Compass className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Operational GIS Command Map
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time geospatial visualization of disaster zones, verified safe havens, and citizen rescue coordinates.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls & Layer Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Incidents Toggle */}
          <button
            onClick={() => {
              setShowIncidents(!showIncidents);
              setActiveTab('incidents');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              showIncidents
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/40 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent opacity-60'
            }`}
            title="Toggle Incidents layer on map"
          >
            <AlertOctagon className="w-3.5 h-3.5" />
            Incidents ({incidents.length})
          </button>

          {/* Shelters Toggle */}
          <button
            onClick={() => {
              setShowShelters(!showShelters);
              setActiveTab('shelters');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              showShelters
                ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/40 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent opacity-60'
            }`}
            title="Toggle Shelters layer on map"
          >
            <Home className="w-3.5 h-3.5" />
            Shelters ({shelters.length})
          </button>

          {/* Requests Toggle */}
          <button
            onClick={() => {
              setShowRequests(!showRequests);
              setActiveTab('requests');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              showRequests
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent opacity-60'
            }`}
            title="Toggle Citizen SOS Requests layer on map"
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            Requests ({requests.length})
          </button>

          {/* Live GPS Locate */}
          <button
            onClick={handleLocateMe}
            disabled={isLocating}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all cursor-pointer disabled:opacity-50"
            title="Auto-detect and center map on my current GPS location"
          >
            <Navigation className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            {isLocating ? 'Detecting GPS...' : 'My Live GPS'}
          </button>

          {/* Reset National View */}
          <button
            onClick={handleResetView}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            title="Reset map view to entire Sri Lanka disaster zone"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset View
          </button>

          {/* Toggle Directory Panel */}
          <button
            onClick={() => setShowDirectory(!showDirectory)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              showDirectory
                ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
            title={showDirectory ? 'Collapse Location Directory' : 'Expand Location Directory'}
          >
            {showDirectory ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span>{showDirectory ? 'Hide Finder' : 'Location Directory'}</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Split View (Map Canvas + Location Directory) */}
      <div className="flex flex-col xl:flex-row gap-4 items-stretch">
        {/* Left Area: Map Canvas */}
        <div className="relative flex-1 h-[750px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-slate-50 dark:bg-slate-950">
          {loading ? (
            <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs z-10 flex flex-col items-center justify-center">
              <div className="w-10 h-10 border-3 border-teal-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Rendering Geographic Layers...</p>
            </div>
          ) : null}

          <MapComponent
            incidents={showIncidents ? incidents : []}
            shelters={showShelters ? shelters : []}
            requests={showRequests ? requests : []}
            selectedLocation={selectedLocation}
            center={mapCenter}
            zoom={mapZoom}
            height="100%"
            scrollWheelZoom={true}
          />

          {/* Floating Map Legend */}
          <div className="absolute bottom-5 left-5 z-[500] p-3.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-lg text-xs space-y-2 max-w-xs">
            <p className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] flex items-center justify-between">
              <span>Map Legend & Indicators</span>
              <span className="text-[10px] text-teal-600 dark:text-teal-400 font-normal">WGS 84 / EPSG:4326</span>
            </p>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Crisis Incidents (4)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-teal-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Safe Shelters (5)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300 font-medium">Assistance SOS (3)</span>
            </div>
            {selectedLocation && (
              <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="w-3 h-3 rounded-full bg-blue-600 shrink-0 ring-2 ring-blue-300 animate-pulse" />
                <span className="text-blue-700 dark:text-blue-400 font-bold">Target Focused Location</span>
              </div>
            )}
            {userLocation && (
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-600 shrink-0" />
                <span className="text-blue-700 dark:text-blue-400 font-bold">Coordinator Live GPS Position</span>
              </div>
            )}
            <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
              Click any entity in the Directory to fly & zoom directly into its coordinates.
            </p>
          </div>
        </div>

        {/* Right Area: Interactive Location Finder & Entity Directory */}
        {showDirectory && (
          <div className="w-full xl:w-[420px] flex flex-col h-[750px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            {/* Directory Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Location Directory & Navigator
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Select any site to zoom in & view precise coordinates
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300">
                  {filteredIncidents.length + filteredShelters.length + filteredRequests.length} Sites
                </span>
              </div>

              {/* Search Box */}
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by city, district, hazard (e.g. Kelaniya, Ratnapura)..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500 placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800/80 text-xs">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`flex-1 py-1 px-2 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  All ({filteredIncidents.length + filteredShelters.length + filteredRequests.length})
                </button>
                <button
                  onClick={() => setActiveTab('incidents')}
                  className={`flex-1 py-1 px-2 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                    activeTab === 'incidents'
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                  }`}
                >
                  Incidents ({filteredIncidents.length})
                </button>
                <button
                  onClick={() => setActiveTab('shelters')}
                  className={`flex-1 py-1 px-2 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                    activeTab === 'shelters'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30'
                  }`}
                >
                  Shelters ({filteredShelters.length})
                </button>
                <button
                  onClick={() => setActiveTab('requests')}
                  className={`flex-1 py-1 px-2 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                    activeTab === 'requests'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                  }`}
                >
                  Requests ({filteredRequests.length})
                </button>
              </div>
            </div>

            {/* Scrollable Entity Cards List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {/* INCIDENTS LIST */}
              {(activeTab === 'all' || activeTab === 'incidents') &&
                filteredIncidents.map((inc) => {
                  const isSelected = selectedEntityId === inc.id;
                  const distance = userLocation
                    ? calculateDistanceKm(userLocation[0], userLocation[1], inc.latitude, inc.longitude)
                    : null;

                  return (
                    <div
                      key={inc.id}
                      onClick={() => handleFocusEntity('incident', inc)}
                      className={`group p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-400 dark:border-rose-600 shadow-sm ring-2 ring-rose-400/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-800 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
                            <AlertOctagon className="w-4 h-4" />
                          </span>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                              Crisis Incident
                            </span>
                            <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-rose-600 transition-colors">
                              {inc.title}
                            </h3>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300">
                          {inc.severity}
                        </span>
                      </div>

                      <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{inc.location}</span>
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span>
                            GPS: {inc.latitude.toFixed(4)}° N, {inc.longitude.toFixed(4)}° E
                          </span>
                          {distance !== null && (
                            <span className="font-bold text-blue-600 dark:text-blue-400">
                              📍 {distance} km away
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-500">
                          👥 {(inc.affectedCount || 0).toLocaleString()} affected • {inc.radiusKm || 10} km radius
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFocusEntity('incident', inc);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-rose-600 hover:bg-rose-700 text-white transition-all"
                        >
                          <Crosshair className="w-3 h-3" />
                          Locate on Map
                        </button>
                      </div>
                    </div>
                  );
                })}

              {/* SHELTERS LIST */}
              {(activeTab === 'all' || activeTab === 'shelters') &&
                filteredShelters.map((s) => {
                  const isSelected = selectedEntityId === s.id;
                  const distance = userLocation
                    ? calculateDistanceKm(userLocation[0], userLocation[1], s.latitude, s.longitude)
                    : null;

                  return (
                    <div
                      key={s.id}
                      onClick={() => handleFocusEntity('shelter', s)}
                      className={`group p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50 dark:bg-teal-950/30 border-teal-400 dark:border-teal-600 shadow-sm ring-2 ring-teal-400/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-teal-300 dark:hover:border-teal-800 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
                            <Home className="w-4 h-4" />
                          </span>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                              Evacuation Shelter
                            </span>
                            <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-teal-600 transition-colors">
                              {s.name}
                            </h3>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            s.availableCapacity > 0
                              ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                              : 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {s.availableCapacity > 0 ? `${s.availableCapacity} Beds Free` : 'Camp Full'}
                        </span>
                      </div>

                      <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{s.address}</span>
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span>
                            GPS: {s.latitude.toFixed(4)}° N, {s.longitude.toFixed(4)}° E
                          </span>
                          {distance !== null && (
                            <span className="font-bold text-blue-600 dark:text-blue-400">
                              📍 {distance} km away
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {s.contactPhone}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFocusEntity('shelter', s);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-teal-600 hover:bg-teal-700 text-white transition-all"
                        >
                          <Crosshair className="w-3 h-3" />
                          Locate on Map
                        </button>
                      </div>
                    </div>
                  );
                })}

              {/* REQUESTS LIST */}
              {(activeTab === 'all' || activeTab === 'requests') &&
                filteredRequests.map((r) => {
                  const isSelected = selectedEntityId === r.id;
                  const distance = userLocation
                    ? calculateDistanceKm(userLocation[0], userLocation[1], r.latitude, r.longitude)
                    : null;

                  return (
                    <div
                      key={r.id}
                      onClick={() => handleFocusEntity('request', r)}
                      className={`group p-3 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 shadow-sm ring-2 ring-amber-400/30'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                            <LifeBuoy className="w-4 h-4" />
                          </span>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                              Citizen SOS Request
                            </span>
                            <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-amber-600 transition-colors">
                              {r.title}
                            </h3>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                          {r.urgency}
                        </span>
                      </div>

                      <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{r.location || r.address}</span>
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span>
                            GPS: {r.latitude.toFixed(4)}° N, {r.longitude.toFixed(4)}° E
                          </span>
                          {distance !== null && (
                            <span className="font-bold text-blue-600 dark:text-blue-400">
                              📍 {distance} km away
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-500">
                          👥 {r.affectedCount || r.peopleCount} people • {r.category}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFocusEntity('request', r);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-600 hover:bg-amber-700 text-white transition-all"
                        >
                          <Crosshair className="w-3 h-3" />
                          Locate on Map
                        </button>
                      </div>
                    </div>
                  );
                })}

              {/* Empty Search Result State */}
              {filteredIncidents.length === 0 &&
                filteredShelters.length === 0 &&
                filteredRequests.length === 0 && (
                  <div className="p-8 text-center text-slate-500 dark:text-slate-400 space-y-2">
                    <Search className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs font-semibold">No disaster locations found</p>
                    <p className="text-[11px]">Try searching for a different city or hazard name</p>
                  </div>
                )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
