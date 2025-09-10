"use client";
import React, { useState, useEffect, useRef } from 'react';
import type { LatLngExpression } from 'leaflet';

// --- TypeScript Interfaces for API Data ---
interface Incident {
  id: number;
  type: string;
  description: string;
  reported_by: string;
  reported_time: string;
  status: string;
  priority: string;
}

interface BusStop {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  estimated_arrival: string;
  is_next_stop: boolean;
}

interface BusLine {
  id: number;
  name: string;
  status: string;
  current_location: {
    latitude: number;
    longitude: number;
  };
  passengers: {
    current: number;
    capacity: number;
  };
  bus_stops: BusStop[];
  incidents: Incident[];
}

interface CompanyInfo {
    name: string;
    description: string;
}

interface ApiData {
  company_info: CompanyInfo;
  bus_lines: BusLine[];
}

// --- Mock Data ---
const initialBusData: ApiData = {
  "company_info": {
    "name": "Amana Transportation",
    "description": "Modern public bus service connecting key areas in Kuala Lumpur and surrounding regions, focused on reliability and passenger comfort."
  },
  "bus_lines": [
    {
      "id": 1,
      "name": "KLCC - Petaling Jaya Express",
      "current_location": { "latitude": 3.155, "longitude": 101.705 },
      "status": "Active",
      "passengers": { "current": 32, "capacity": 45 },
      "bus_stops": [
        { "id": 1, "name": "KLCC Station", "latitude": 3.1578, "longitude": 101.7114, "estimated_arrival": "14:20", "is_next_stop": true },
        { "id": 2, "name": "Pavilion KL", "latitude": 3.149, "longitude": 101.7101, "estimated_arrival": "14:28", "is_next_stop": false },
        { "id": 3, "name": "Mid Valley Megamall", "latitude": 3.1177, "longitude": 101.6774, "estimated_arrival": "14:42", "is_next_stop": false },
        { "id": 4, "name": "KL Sentral", "latitude": 3.1338, "longitude": 101.6869, "estimated_arrival": "14:50", "is_next_stop": false }
      ],
      "incidents": [
        { "id": 1, "type": "Weather", "description": "Flood on route", "reported_by": "Driver-1A", "reported_time": "11:57 PM", "status": "Reported", "priority": "Medium" }
      ]
    },
    {
      "id": 2,
      "name": "Old Town - Mont Kiara Connector",
      "current_location": { "latitude": 3.141, "longitude": 101.692 },
      "status": "Active",
      "passengers": { "current": 28, "capacity": 40 },
      "bus_stops": [
        { "id": 1, "name": "KL Sentral", "latitude": 3.1338, "longitude": 101.6869, "estimated_arrival": "14:15", "is_next_stop": false },
        { "id": 2, "name": "Central Market", "latitude": 3.1427, "longitude": 101.6964, "estimated_arrival": "14:25", "is_next_stop": true },
        { "id": 3, "name": "Chinatown", "latitude": 3.1436, "longitude": 101.6958, "estimated_arrival": "14:30", "is_next_stop": false }
      ],
      "incidents": []
    },
    {
      "id": 3,
      "name": "Airport - City Circle",
      "current_location": { "latitude": 2.8, "longitude": 101.70 },
      "status": "Active",
      "passengers": { "current": 15, "capacity": 50 },
      "bus_stops": [
        { "id": 1, "name": "KLIA Terminal 1", "latitude": 2.7456, "longitude": 101.7072, "estimated_arrival": "14:30", "is_next_stop": false },
        { "id": 2, "name": "KLIA Terminal 2", "latitude": 2.7389, "longitude": 101.6997, "estimated_arrival": "14:40", "is_next_stop": false },
        { "id": 3, "name": "Putrajaya Central", "latitude": 2.9264, "longitude": 101.6964, "estimated_arrival": "15:10", "is_next_stop": true }
      ],
      "incidents": []
    },
    {
      "id": 4,
      "name": "University Express",
      "current_location": { "latitude": 3.1204, "longitude": 101.6535 },
      "status": "Maintenance",
      "passengers": { "current": 0, "capacity": 35 },
      "bus_stops": [
        { "id": 1, "name": "Universiti Malaya", "latitude": 3.1204, "longitude": 101.6535, "estimated_arrival": "N/A", "is_next_stop": false }
      ],
       "incidents": [
        { "id": 1, "type": "Maintenance", "description": "Scheduled engine check", "reported_by": "System", "reported_time": "9:00 AM", "status": "Ongoing", "priority": "Low" }
      ]
    },
    {
      "id": 5,
      "name": "Shopping District Shuttle",
      "current_location": { "latitude": 3.148, "longitude": 101.71 },
      "status": "Active",
      "passengers": { "current": 42, "capacity": 45 },
      "bus_stops": [
        { "id": 1, "name": "Pavilion KL", "latitude": 3.149, "longitude": 101.7101, "estimated_arrival": "14:22", "is_next_stop": false },
        { "id": 2, "name": "Lot 10 Shopping Centre", "latitude": 3.1479, "longitude": 101.71, "estimated_arrival": "14:25", "is_next_stop": true }
      ],
      "incidents": [
        { "id": 1, "type": "Traffic", "description": "Heavy traffic jam", "reported_by": "Driver-5A", "reported_time": "6:12 PM", "status": "Reported", "priority": "Medium" }
      ]
    }
  ]
};

/**
 * A visual progress bar for passenger capacity.
 */
const PassengerCapacityBar = ({ current, capacity }: { current: number; capacity: number }) => {
  const percentage = capacity > 0 ? Math.round((current / capacity) * 100) : 0;
  let barColor = 'bg-green-500';
  if (percentage > 85) barColor = 'bg-red-500';
  else if (percentage > 60) barColor = 'bg-yellow-500';

  return (
    <div className="w-full bg-gray-300 dark:bg-gray-600 rounded-full h-2.5 mt-1.5" title={`${percentage}% full`}>
      <div className={`${barColor} h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
    </div>
  );
};

/**
 * A modal to display incident details for a bus.
 */
const IncidentModal = ({ bus, onClose }: { bus: BusLine | null; onClose: () => void }) => {
  if (!bus || !bus.incidents || bus.incidents.length === 0) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-[1000]" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-6 m-4 max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Incidents for {bus.name}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-3xl leading-none">&times;</button>
        </div>
        <div className="space-y-4 max-h-80 overflow-y-auto">
          {bus.incidents.map(incident => (
            <div key={incident.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700/50">
              <p className="font-semibold text-lg">{incident.type} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({incident.priority} priority)</span></p>
              <p className="text-gray-800 dark:text-gray-200">{incident.description}</p>
              <p className={`mt-2 text-sm font-medium ${incident.status === 'Reported' ? 'text-blue-500' : 'text-green-500'}`}>Status: {incident.status}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">Reported by {incident.reported_by} at {incident.reported_time}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * A card-like button to select a bus, showing capacity and incidents.
 */
const BusCard = ({ bus, active, onClick, onIncidentClick }: { bus: BusLine; active?: boolean; onClick: () => void; onIncidentClick: () => void; }) => {
    const capacityPercentage = bus.passengers.capacity > 0 ? Math.round((bus.passengers.current / bus.passengers.capacity) * 100) : 0;
    return (
        <div
            onClick={onClick}
            className={`p-3 rounded-lg text-left shadow-md transition-all duration-300 transform hover:scale-105 min-w-[220px] flex-shrink-0 cursor-pointer ${
                active
                    ? "bg-green-600 text-white shadow-lg ring-2 ring-white"
                    : "bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600"
            } ${bus.status !== 'Active' ? 'opacity-60 cursor-not-allowed grayscale' : ''}`}
        >
            <div className="flex justify-between items-start">
                <span className="font-semibold text-sm pr-2">{bus.name} (#{bus.id})</span>
                {bus.incidents && bus.incidents.length > 0 && (
                <div onClick={(e) => { e.stopPropagation(); onIncidentClick(); }} className="cursor-pointer" title={`${bus.incidents.length} active incident(s)`}>
                    <svg className="w-6 h-6 text-yellow-400 animate-pulse" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.23 3.03-1.742 3.03H4.42c-1.512 0-2.492-1.696-1.742-3.03l5.58-9.92zM10 13a1 1 0 110-2 1 1 0 010 2zm-1-8a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"></path></svg>
                </div>
                )}
            </div>
            <div className="text-xs mt-1 opacity-90">
                {bus.passengers.current}/{bus.passengers.capacity} passengers ({capacityPercentage}%)
            </div>
            <PassengerCapacityBar current={bus.passengers.current} capacity={bus.passengers.capacity} />
        </div>
    );
};


/**
 * A component to display a single row in the bus schedule.
 */
const ScheduleRow = ({ stop, time, isNext }: { stop: string; time: string; isNext?: boolean }) => (
    <div className={`grid grid-cols-2 gap-4 items-center p-4 rounded-lg transition-shadow duration-300 ${isNext ? 'bg-amber-400 shadow-lg' : 'bg-gray-100 dark:bg-gray-800'}`}>
        <p className={`font-medium ${isNext ? 'text-black' : 'dark:text-gray-200'}`}>{stop}</p>
        <p className={`text-right font-mono ${isNext ? 'text-black' : 'dark:text-gray-400'}`}>{time}</p>
    </div>
);

/**
 * The main page for the Amana Transportation application.
 */
export default function AmanaTransportationPage() {
    const [busData, setBusData] = useState<ApiData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isLeafletLoaded, setIsLeafletLoaded] = useState(false);
    
    const [activeBusId, setActiveBusId] = useState<number | null>(null);
    const [filterStatus, setFilterStatus] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [filteredBuses, setFilteredBuses] = useState<BusLine[]>([]);
    const [viewingIncidentsForBus, setViewingIncidentsForBus] = useState<BusLine | null>(null);

    const mapRef = useRef<any>(null);
    const routeLayerRef = useRef<any>(null); 
    const animationFrameRef = useRef<number | null>(null);
    
    // --- Data Loading and Auto-Refresh Effect ---
    useEffect(() => {
        const loadInitialData = () => {
             try {
                setBusData(initialBusData);
                const firstActiveBus = initialBusData.bus_lines.find(bus => bus.status === 'Active');
                if (firstActiveBus && !activeBusId) {
                    setActiveBusId(firstActiveBus.id);
                }
            } catch (err) {
                setError('Failed to load bus data.');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        loadInitialData();

        const intervalId = setInterval(() => {
            // In a real app, you would fetch from an API here.
            // For simulation, we'll update the mock data with slight variations.
            setBusData(prevData => {
                if (!prevData) return null;
                const updatedBusLines = prevData.bus_lines.map(bus => {
                    if (bus.status === 'Active') {
                        const passengerChange = Math.floor(Math.random() * 5) - 2; // -2 to +2
                        const newPassengerCount = Math.max(0, Math.min(bus.passengers.capacity, bus.passengers.current + passengerChange));
                        return { ...bus, passengers: { ...bus.passengers, current: newPassengerCount } };
                    }
                    return bus;
                });
                return { ...prevData, bus_lines: updatedBusLines };
            });
        }, 30000); // Refresh every 30 seconds

        return () => clearInterval(intervalId); // Cleanup on component unmount
    }, [activeBusId]);
    
    // --- Filtering and Search Effect ---
    useEffect(() => {
        if (!busData) return;
        let buses = busData.bus_lines;

        if (filterStatus !== 'All') {
            buses = buses.filter(bus => bus.status === filterStatus);
        }

        if (searchQuery) {
            buses = buses.filter(bus => 
                bus.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                bus.id.toString().includes(searchQuery)
            );
        }
        setFilteredBuses(buses);
    }, [busData, filterStatus, searchQuery]);

    // --- Leaflet Dynamic Import via CDN ---
     useEffect(() => {
        if (typeof window !== 'undefined') {
            if ((window as any).L) {
                setIsLeafletLoaded(true);
                return;
            }
            const cssLink = document.createElement('link');
            cssLink.rel = 'stylesheet';
            cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(cssLink);
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.async = true;
            script.onload = () => setIsLeafletLoaded(true);
            document.body.appendChild(script);
        }
    }, []);

    // --- One-time Map Initialization Effect ---
    useEffect(() => {
        const L = (window as any).L;
        if (!isLeafletLoaded || !L || !L.Icon?.Default || mapRef.current) return;

        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        });
        
        mapRef.current = L.map('map').setView([3.1390, 101.6869], 12);
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        }).addTo(mapRef.current);
        
        routeLayerRef.current = L.layerGroup().addTo(mapRef.current);

    }, [isLeafletLoaded]);

    // --- Effect to Draw Active Bus Route and Animate ---
    useEffect(() => {
        if (!mapRef.current || !busData || !activeBusId || !isLeafletLoaded) return;

        const L = (window as any).L;
        const activeBus = busData.bus_lines.find(b => b.id === activeBusId);
        if (!activeBus) return;

        routeLayerRef.current.clearLayers();

        const latlngs = activeBus.bus_stops.map(stop => [stop.latitude, stop.longitude] as LatLngExpression);
        L.polyline(latlngs, { color: 'gray', weight: 5, opacity: 0.7 }).addTo(routeLayerRef.current);

        activeBus.bus_stops.forEach(stop => {
            L.marker([stop.latitude, stop.longitude]).addTo(routeLayerRef.current);
        });
        
        const busIcon = L.divIcon({
            html: `<div style="background-color: #2E7D32; border-radius: 5px; padding: 4px; box-shadow: 0 2px 5px rgba(0,0,0,0.5);"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-truck"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 20 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg></div>`,
            className: '', iconSize: [32, 32], iconAnchor: [16, 16]
        });

        const capacityPercentage = Math.round((activeBus.passengers.current / activeBus.passengers.capacity) * 100);
        const popupContent = `
            <div style="border: 2px solid #E53935; background-color: #FFEBEE; padding: 12px; border-radius: 8px; font-family: sans-serif; color: black; min-width: 150px; text-align: center;">
                <div style="font-weight: bold; font-size: 16px; margin-bottom: 8px;">Bus ${activeBus.id}</div>
                <p style="margin: 4px 0;"><strong>Status:</strong> ${activeBus.status}</p>
                <p style="margin: 4px 0;"><strong>Capacity:</strong> ${capacityPercentage}%</p>
                <p style="margin: 4px 0;"><strong>Next Stop:</strong> ${activeBus.bus_stops.find(s => s.is_next_stop)?.name || 'N/A'}</p>
            </div>
        `;
        
        const nextStopIndex = activeBus.bus_stops.findIndex(s => s.is_next_stop);
        const startPos: LatLngExpression = nextStopIndex > 0 
            ? [activeBus.bus_stops[nextStopIndex - 1].latitude, activeBus.bus_stops[nextStopIndex - 1].longitude]
            : [activeBus.current_location.latitude, activeBus.current_location.longitude];
        const endPos: LatLngExpression = [activeBus.current_location.latitude, activeBus.current_location.longitude];
        
        const busMarker = L.marker(startPos, { icon: busIcon }).addTo(routeLayerRef.current);
        
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);

        if (nextStopIndex > 0 && (startPos[0] !== endPos[0] || startPos[1] !== endPos[1])) {
            const duration = 2000;
            const startTime = performance.now();

            const animate = (currentTime: number) => {
                const elapsedTime = currentTime - startTime;
                const progress = Math.min(elapsedTime / duration, 1);
                const lat = startPos[0] + (endPos[0] - startPos[0]) * progress;
                const lng = startPos[1] + (endPos[1] - startPos[1]) * progress;
                busMarker.setLatLng([lat, lng]);

                if (progress < 1) {
                    animationFrameRef.current = requestAnimationFrame(animate);
                } else {
                    busMarker.bindPopup(popupContent, { offset: [0, -10] }).openPopup();
                    animationFrameRef.current = null;
                }
            };
            animationFrameRef.current = requestAnimationFrame(animate);
        } else {
            busMarker.bindPopup(popupContent, { offset: [0, -10] }).openPopup();
        }

        mapRef.current.flyTo(endPos, 14, { animate: true, duration: 1 });

    }, [activeBusId, busData, isLeafletLoaded]);

    const activeBusDetails = busData?.bus_lines.find(bus => bus.id === activeBusId);

    if (isLoading) return <div className="flex justify-center items-center h-screen bg-gray-900 text-white">Loading Transportation Data...</div>;
    if (error) return <div className="flex justify-center items-center h-screen bg-red-100 text-red-700">{error}</div>;
    if (!busData) return <div className="flex justify-center items-center h-screen bg-gray-900 text-white">No bus data available.</div>;

    return (
    <>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-track {
          background: #4a5568;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #f59e0b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d97706;
        }
      `}</style>
      <IncidentModal bus={viewingIncidentsForBus} onClose={() => setViewingIncidentsForBus(null)} />
      <div className="bg-white dark:bg-gray-900 min-h-screen font-sans">
        <nav className="bg-black text-white p-4 flex justify-between items-center sticky top-0 z-50 shadow-lg">
          <div className="text-2xl font-bold tracking-wider">AT</div>
          <div className="flex items-center gap-6">
            <button className="font-semibold text-sm hover:text-amber-400 transition-colors">Analysis/Login</button>
            <button className="font-semibold text-sm hover:text-amber-400 transition-colors">Menu</button>
          </div>
        </nav>

        <div className="max-w-4xl mx-auto p-4 md:p-8">
          <header className="bg-gradient-to-br from-amber-400 to-amber-500 text-black text-center py-10 md:py-16 rounded-lg mb-8 shadow-xl">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">{busData.company_info.name}</h1>
            <p className="mt-4 text-base md:text-lg font-medium max-w-2xl mx-auto">{busData.company_info.description}</p>
          </header>

          <main className="space-y-12">
            <section>
              <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white border-l-4 border-amber-400 pl-4">Active Bus Map</h2>
              
              <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg mb-6 flex flex-col sm:flex-row gap-4 items-center shadow">
                  <div className="flex gap-2 items-center flex-wrap">
                      <span className="font-semibold text-sm text-gray-700 dark:text-gray-300 mr-2">Status:</span>
                      {['All', 'Active', 'Maintenance'].map(status => (
                          <button key={status} onClick={() => setFilterStatus(status)} className={`px-3 py-1 text-sm rounded-full transition-colors ${filterStatus === status ? 'bg-blue-600 text-white font-semibold' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>
                              {status}
                          </button>
                      ))}
                  </div>
                  <input
                      type="text"
                      placeholder="Search by name or bus #"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full sm:w-auto flex-grow px-4 py-2 rounded-lg bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
              </div>

              <div className="flex gap-4 mb-4 overflow-x-auto pb-4 custom-scrollbar">
                {filteredBuses.map(bus => (
                    <BusCard 
                      key={bus.id} 
                      bus={bus}
                      active={activeBusId === bus.id} 
                      onClick={() => bus.status === 'Active' && setActiveBusId(bus.id)}
                      onIncidentClick={() => setViewingIncidentsForBus(bus)}
                    />
                ))}
                {filteredBuses.length === 0 && <p className="text-gray-500 dark:text-gray-400 w-full text-center">No buses match your criteria.</p>}
              </div>
              <div id="map" className="bg-gray-100 dark:bg-gray-800 rounded-lg h-96 w-full z-0 border-2 border-dashed border-gray-300 dark:border-gray-600 shadow-inner"></div>
            </section>

            <section>
              <h2 className="text-3xl font-bold mb-6 text-gray-900 dark:text-white border-l-4 border-amber-400 pl-4">Bus Schedule</h2>
              <div className="flex gap-4 mb-4 overflow-x-auto pb-4 custom-scrollbar">
                   {filteredBuses.map(bus => (
                      <BusCard 
                        key={bus.id} 
                        bus={bus}
                        active={activeBusId === bus.id} 
                        onClick={() => bus.status === 'Active' && setActiveBusId(bus.id)}
                        onIncidentClick={() => setViewingIncidentsForBus(bus)}
                      />
                  ))}
                  {filteredBuses.length === 0 && <p className="text-gray-500 dark:text-gray-400 w-full text-center">No buses match your criteria.</p>}
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 px-4 font-semibold text-gray-500 dark:text-gray-400 text-sm">
                    <h3>Bus Stop</h3>
                    <h3 className="text-right">Next Time of Arrival</h3>
                </div>
                {activeBusDetails?.bus_stops.map((stop) => (
                    <ScheduleRow key={stop.id} stop={stop.name} time={stop.estimated_arrival} isNext={stop.is_next_stop} />
                ))}
                {!activeBusDetails && <p className="text-center text-gray-500 dark:text-gray-400 py-4">Select an active bus to see its schedule.</p>}
              </div>
            </section>
          </main>

          <footer className="bg-gray-800 text-white text-center py-6 rounded-lg mt-12 shadow-inner">
            <p className="text-sm">© 2024 Amana Transportation. All Rights Reserved.</p>
          </footer>
        </div>
      </div>
    </>
  );
}

