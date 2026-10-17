import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import Map, { NavigationControl, GeolocateControl, Source, Layer, Marker, type LayerProps, type MapRef, type GeoJSONSource, type MapLayerMouseEvent } from 'react-map-gl';
// Mapbox CSS lives with the lazy Map chunk so it defers off the initial parse path (D-07).
import 'mapbox-gl/dist/mapbox-gl.css';
import { type Spot, type StartType } from '../data/spots';
import AddSpotInfoModal from './AddSpotInfoModal';
import AddSpotForm from './AddSpotForm';
import FiltersModal from './FiltersModal';
import { SlidersHorizontal, X, Search, MapPin } from 'lucide-react';
import { useSpots } from '../context/useSpots';
import { useLanguage } from '../context/useLanguage';
import { mapboxConfig, MAP_COLORS } from '../config/mapbox';
import type { Feature, FeatureCollection, Point } from 'geojson';
import SearchModal from './SearchModal';

// Persists across tab remounts — fly-to runs only once per app session
let hasFlownToUserLocation = false;
// Chronométrage du premier affichage de la carte, loggé une seule fois par session (Phase 3, D-01)
let hasLoggedStartupPerf = false;
// Relief 3D différé (Phase 3, D-04) : charger le DEM au premier rendu fait saccader zoom/pan
// juste après l'ouverture. On l'active au plus tôt TERRAIN_DELAY_MS après load, carte au repos.
// Une fois activé dans la session, les remontages d'onglet l'affichent tout de suite.
const TERRAIN_DELAY_MS = 3000;
let hasEnabledTerrain = false;

// Layer Styles
const clusterLayer: LayerProps = {
    id: 'clusters',
    type: 'circle',
    source: 'spots',
    filter: ['has', 'point_count'],
    paint: {
        'circle-color': [
            'step',
            ['get', 'point_count'],
            MAP_COLORS.clusterSmall, // Cyan-400 (< 5)
            5,
            MAP_COLORS.clusterMedium, // Sky-400 (5-20)
            20,
            MAP_COLORS.clusterLarge  // White (> 20)
        ],
        'circle-radius': [
            'step',
            ['get', 'point_count'],
            20,
            100,
            30,
            750,
            40
        ],
        'circle-stroke-width': 2,
        'circle-stroke-color': MAP_COLORS.markerStroke
    }
};

const clusterCountLayer: LayerProps = {
    id: 'cluster-count',
    type: 'symbol',
    source: 'spots',
    filter: ['has', 'point_count'],
    layout: {
        'text-field': '{point_count_abbreviated}',
        'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
        'text-size': 12
    },
    paint: {
        'text-color': [
            'step',
            ['get', 'point_count'],
            MAP_COLORS.clusterTextLight, // White text on Cyan
            5,
            MAP_COLORS.clusterTextLight, // White text on Sky Blue
            20,
            MAP_COLORS.clusterTextDark  // Dark text on White circle
        ]
    }
};

const unclusteredPointLayer: LayerProps = {
    id: 'unclustered-point',
    type: 'circle',
    source: 'spots',
    filter: ['!', ['has', 'point_count']],
    paint: {
        'circle-color': [
            'case',
            ['==', ['get', 'is_approved'], false], MAP_COLORS.pending, // Orange for pending spots
            [
                'match',
                ['get', 'type'],
                'Dockstart', MAP_COLORS.Dockstart,
                'Rockstart', MAP_COLORS.Rockstart,
                'Dropstart', MAP_COLORS.Dropstart,
                'Deadstart', MAP_COLORS.Deadstart,
                'Rampstart', MAP_COLORS.Rampstart,
                'Beachstart', MAP_COLORS.Beachstart,
                MAP_COLORS.Dockstart // default (même valeur que Dockstart dans l'original)
            ]
        ],
        'circle-radius': 10,
        'circle-stroke-width': 3,
        'circle-stroke-color': MAP_COLORS.markerStroke,
        'circle-opacity': 1,
    }
};

interface MapProps {
    onSpotClick: (spot: Spot) => void;
    selectedSpot: Spot | null;
    isAddingSpotMode: boolean;
    onSetAddingSpotMode: (isAdding: boolean) => void;
}

export default function MapComponent({ onSpotClick, selectedSpot, isAddingSpotMode, onSetAddingSpotMode }: MapProps) {
    const mapRef = useRef<MapRef>(null);
    const { spots } = useSpots();
    const { t } = useLanguage();
    const [filter, setFilter] = useState<StartType | 'All'>('All');

    // UI States
    const [isAddFormOpen, setIsAddFormOpen] = useState(false);
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [newSpotPosition, setNewSpotPosition] = useState<[number, number] | null>(null);

    // Relief 3D différé (voir TERRAIN_DELAY_MS)
    const [terrainEnabled, setTerrainEnabled] = useState(hasEnabledTerrain);
    const terrainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (terrainTimerRef.current) clearTimeout(terrainTimerRef.current);
    }, []);

    // Effect: Fly to selected spot
    useEffect(() => {
        if (selectedSpot && mapRef.current) {
            const map = mapRef.current.getMap();
            const performFlyTo = () => {
                map.flyTo({
                    center: [selectedSpot.position[1], selectedSpot.position[0]],
                    zoom: 16,
                    duration: 1500,
                    essential: true
                });
            };

            if (map && map.loaded()) {
                performFlyTo();
            } else if (map) {
                map.once('style.load', performFlyTo);
            }
        }
    }, [selectedSpot]);

    // Génération des objets Feature — c'est l'allocation coûteuse : elle n'est refaite
    // QUE lorsque `spots` change, plus à chaque changement de filtre (MAP-01 / PERF-01).
    const allFeatures = useMemo<Feature[]>(() => spots.map(spot => ({
        type: 'Feature',
        geometry: {
            type: 'Point',
            coordinates: [spot.position[1], spot.position[0]]
        },
        properties: {
            id: spot.id,
            name: spot.name,
            type: spot.type[0],
            is_approved: spot.is_approved
        }
    })), [spots]);

    // Tableaux de types complets, indexés EN PARALLÈLE de `allFeatures` (même source `spots`,
    // même ordre, même dépendance de mémoïsation). Indispensable car `properties.type` ne
    // conserve que `spot.type[0]` : filtrer sur cette propriété ferait disparaître les spots
    // multi-type et changerait l'ensemble de markers affichés. Le payload GeoJSON envoyé à
    // Mapbox reste ainsi strictement identique à avant le refactor.
    const allFeatureTypes = useMemo<StartType[][]>(() => spots.map(spot => spot.type), [spots]);

    // Filtrage bon marché : ne ré-alloue aucun objet Feature, seulement le tableau de refs.
    // Le chemin `setData` est conservé via <Source data={spotsGeoJson}> — surtout pas de
    // filtrage natif au niveau layer, qui casserait les compteurs de cluster sur une
    // source clusterisée (le clustering opère au niveau source, pas layer).
    const spotsGeoJson: FeatureCollection = useMemo(() => ({
        type: 'FeatureCollection',
        features: filter === 'All'
            ? allFeatures
            : allFeatures.filter((_, i) => allFeatureTypes[i].includes(filter as StartType))
    }), [allFeatures, allFeatureTypes, filter]);

    // Mode ajout : InfoModal tant que l'info n'est pas acquittée, puis bandeau + curseur en croix.
    const [hasAcknowledgedInfo, setHasAcknowledgedInfo] = useState(false);

    // Derived state for Map interaction
    const isInteractingWithMap = isAddingSpotMode && hasAcknowledgedInfo;

    // Handle map click
    const onMapClick = useCallback((event: MapLayerMouseEvent) => {
        if (isInteractingWithMap) {
            const { lng, lat } = event.lngLat;
            setNewSpotPosition([lat, lng]);
            setIsAddFormOpen(true);
            onSetAddingSpotMode(false);
            setHasAcknowledgedInfo(false);
            return;
        }

        const feature = event.features?.[0];

        // Handle Cluster Click
        if (feature?.layer?.id === 'clusters') {
            const clusterId = feature.properties?.cluster_id;
            const mapboxSource = mapRef.current?.getSource('spots') as GeoJSONSource;

            mapboxSource.getClusterExpansionZoom(clusterId, (err, zoom) => {
                if (err || !mapRef.current) return;

                mapRef.current.easeTo({
                    center: (feature.geometry as Point).coordinates as [number, number],
                    zoom: zoom ?? 14,
                    duration: 500
                });
            });
            return;
        }

        // Handle Unclustered Point Click
        if (feature?.layer?.id === 'unclustered-point') {
            const spotData = feature.properties;
            const fullSpot = spots.find(s => s.id === spotData?.id);

            if (fullSpot) {
                onSpotClick(fullSpot);
            }
            return;
        }
    }, [isInteractingWithMap, spots, onSpotClick, onSetAddingSpotMode]);

    // Cursor handling
    const [cursor, setCursor] = useState<string>('grab');
    const onMouseEnter = useCallback(() => setCursor('pointer'), []);
    const onMouseLeave = useCallback(() => setCursor('grab'), []);

    const handleSpotSubmit = () => {
        setIsAddFormOpen(false);
        setNewSpotPosition(null);
    };

    return (
        <div className="w-full h-full relative bg-slate-900">
            {/* SOLID TOP BAR */}
            <div className="absolute top-0 left-0 right-0 min-h-[70px] pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] bg-white/95 backdrop-blur-md z-[1000] shadow-sm flex items-center justify-between px-4 border-b border-white/10 pointer-events-auto">
                <button
                    onClick={() => setIsSearchOpen(true)}
                    className="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
                >
                    <Search size={22} />
                </button>

                <div className="flex flex-col items-center">
                    <span className="font-bold text-slate-900 text-lg tracking-tight">UPDOCK</span>
                    {filter !== 'All' && <span className="text-[10px] font-bold text-primary uppercase tracking-widest">{filter}</span>}
                </div>

                <button
                    onClick={() => setIsFiltersOpen(true)}
                    className={`w-10 h-10 flex items-center justify-center transition-colors rounded-full ${filter !== 'All' ? 'bg-sky-50 text-sky-600' : 'text-slate-500 hover:text-slate-900'}`}
                >
                    <SlidersHorizontal size={22} />
                </button>
            </div>

            <Map
                ref={mapRef}
                initialViewState={{
                    longitude: 0,
                    latitude: 20,
                    zoom: 1.5
                }}
                style={{ width: '100%', height: '100%' }}
                mapStyle={mapboxConfig.styleUrl}
                mapboxAccessToken={mapboxConfig.accessToken}
                projection={{ name: 'globe' }}
                // Pas de fondu des libellés : le compteur d'un cluster divisé disparaît en même temps que son cercle
                fadeDuration={0}
                onLoad={() => {
                    // 0. Chronométrage « carte prête » (ms depuis le lancement de la WebView)
                    if (!hasLoggedStartupPerf) {
                        hasLoggedStartupPerf = true;
                        console.info('[perf] map-load ' + Math.round(performance.now()) + 'ms');
                        mapRef.current?.getMap().once('idle', () => {
                            console.info('[perf] map-idle ' + Math.round(performance.now()) + 'ms');
                        });
                    }

                    // 0b. Relief 3D différé : jamais pendant l'animation initiale ni pendant un geste
                    if (!hasEnabledTerrain) {
                        terrainTimerRef.current = setTimeout(() => {
                            const map = mapRef.current?.getMap();
                            if (!map) return;
                            const enable = () => {
                                hasEnabledTerrain = true;
                                setTerrainEnabled(true);
                                console.info('[perf] terrain-on ' + Math.round(performance.now()) + 'ms' + (map.getSource('mapbox-dem') ? '' : ' (source mapbox-dem absente du style)'));
                            };
                            if (map.isMoving() || !map.areTilesLoaded()) {
                                map.once('idle', enable);
                            } else {
                                enable();
                            }
                        }, TERRAIN_DELAY_MS);
                    }

                    // 1. If we have a selected spot, prioritize it
                    if (selectedSpot) {
                        mapRef.current?.flyTo({
                            center: [selectedSpot.position[1], selectedSpot.position[0]],
                            zoom: 16,
                            duration: 2000,
                            essential: true
                        });
                        return; // Skip geolocation if we have a spot
                    }

                    // 2. Otherwise animation to user position — only on first load
                    if (!hasFlownToUserLocation) {
                        hasFlownToUserLocation = true;
                        Geolocation.getCurrentPosition({ enableHighAccuracy: true }).then((position) => {
                            mapRef.current?.flyTo({
                                center: [position.coords.longitude, position.coords.latitude],
                                zoom: 12,
                                duration: 3500,
                                essential: true
                            });
                        }).catch(() => {
                            // Staying on globe view if denied
                        });
                    }
                }}
                onClick={onMapClick}
                cursor={isInteractingWithMap ? 'crosshair' : cursor}
                interactiveLayerIds={!isInteractingWithMap ? ['clusters', 'unclustered-point'] : undefined}
                onMouseEnter={!isInteractingWithMap ? onMouseEnter : undefined}
                onMouseLeave={!isInteractingWithMap ? onMouseLeave : undefined}
                fog={{
                    range: [1.0, 8.0],
                    color: '#242B4B',
                    'horizon-blend': 0.1
                }}
                terrain={terrainEnabled ? { source: 'mapbox-dem', exaggeration: 1.5 } : undefined}
            >
                <GeolocateControl position="bottom-right" style={{ marginBottom: '10px' }} />
                <NavigationControl position="bottom-right" style={{ marginBottom: '130px' }} />

                <Source
                    id="spots"
                    type="geojson"
                    data={spotsGeoJson}
                    cluster={true}
                    clusterMaxZoom={14}
                    clusterRadius={50}
                >
                    <Layer {...clusterLayer} />
                    <Layer {...clusterCountLayer} />
                    <Layer {...unclusteredPointLayer} />
                </Source>

                {/* New Spot Marker Preview */}
                {newSpotPosition && (
                    <Marker longitude={newSpotPosition[1]} latitude={newSpotPosition[0]} anchor="bottom">
                        <div className="w-6 h-6 bg-white rounded-full border-4 border-slate-900 animate-bounce" />
                    </Marker>
                )}
            </Map>

            {/* Instruction Banner - Only show if acknowledged and in placing mode */}
            {isInteractingWithMap && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[1000] animate-in fade-in slide-in-from-top-4 w-full px-4 flex justify-center pointer-events-none">
                    <div className="bg-slate-900/80 backdrop-blur-md text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-white/10 pointer-events-auto max-w-sm">
                        <div className="bg-sky-500/20 p-2 rounded-full">
                            <MapPin className="text-sky-400" size={24} />
                        </div>
                        <div className="flex-1">
                            <p className="font-bold text-sm">{t('add.instruction.title')}</p>
                            <p className="text-xs text-slate-300">{t('add.instruction.desc')}</p>
                        </div>
                        <button
                            onClick={() => {
                                onSetAddingSpotMode(false);
                                setHasAcknowledgedInfo(false);
                            }}
                            className="bg-white/10 hover:bg-white/20 rounded-full p-2 transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Add Spot Info Modal */}
            <AddSpotInfoModal
                isOpen={isAddingSpotMode && !hasAcknowledgedInfo}
                onClose={() => {
                    onSetAddingSpotMode(false);
                    setHasAcknowledgedInfo(false);
                }}
                onContinue={() => {
                    setHasAcknowledgedInfo(true);
                }}
            />

            {/* Add Spot Form */}
            <AddSpotForm
                isOpen={isAddFormOpen}
                onClose={() => {
                    setIsAddFormOpen(false);
                    setNewSpotPosition(null);
                }}
                onSubmit={handleSpotSubmit}
                position={newSpotPosition}
            />

            <FiltersModal
                isOpen={isFiltersOpen}
                onClose={() => setIsFiltersOpen(false)}
                selectedFilter={filter}
                onFilterChange={setFilter}
            />

            <SearchModal
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
                onSpotSelect={(spot) => {
                    setIsSearchOpen(false);
                    // Fly to spot
                    mapRef.current?.flyTo({
                        center: [spot.position[1], spot.position[0]],
                        zoom: 15,
                        duration: 2000,
                        essential: true
                    });
                    // Open detail
                    onSpotClick(spot);
                }}
            />
        </div>
    );
}
