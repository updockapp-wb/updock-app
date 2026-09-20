import { motion } from 'framer-motion';
import { MapPin, Navigation, ChevronRight, Info } from 'lucide-react';
import { useSpots } from '../context/useSpots';
import { useLanguage } from '../context/useLanguage';
import { type Spot } from '../data/spots';
import { formatDistance } from '../utils/distance';

interface NearbySpotsListProps {
    onSpotClick: (spot: Spot) => void;
}

export default function NearbySpotsList({ onSpotClick }: NearbySpotsListProps) {
    const { spots, nearbySpots, userLocation, locationStatus, retryLocation } = useSpots();
    const { t } = useLanguage();

    // Le spinner n'est affiché que tant qu'une position reste plausible. Dès que la
    // localisation est indisponible on retombe sur la liste complète : un écran qui
    // tourne sans fin est lu comme une IU non réactive (refus Play Store).
    if (!userLocation && locationStatus === 'pending') {
        return (
            <div className="bg-white/95 backdrop-blur-md rounded-[32px] p-6 shadow-xl border border-white/20">
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <Navigation size={32} className="mb-3 animate-pulse" />
                    <p className="text-sm font-medium">{t('nearby.locating')}</p>
                </div>
            </div>
        );
    }

    // Sans position : tous les spots approuvés, non triés par distance.
    const displayedSpots = userLocation ? nearbySpots : spots.filter(s => s.is_approved);
    const showDistance = Boolean(userLocation);

    if (displayedSpots.length === 0) {
        return (
            <div className="bg-white/95 backdrop-blur-md rounded-[32px] p-6 shadow-xl border border-white/20">
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <MapPin size={32} className="mb-3" />
                    <p className="text-sm font-medium">{t('nearby.empty')}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white/95 backdrop-blur-md rounded-[32px] p-6 shadow-xl border border-white/20">
            <div className="flex items-center gap-2 mb-4">
                <div className="bg-sky-500/10 p-2 rounded-xl">
                    <Navigation className="text-sky-500" size={20} />
                </div>
                <h3 className="font-bold text-slate-900">
                    {showDistance ? (t('nearby.title') || "Nearest Spots") : t('nearby.allSpots')}
                </h3>
            </div>

            {!showDistance && (
                <div className="mb-4 flex items-start gap-3 rounded-2xl bg-slate-50 p-3">
                    <Info size={16} className="mt-0.5 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                        <p className="text-xs text-slate-600">{t('nearby.locationUnavailable')}</p>
                        <button
                            onClick={retryLocation}
                            className="mt-1 text-xs font-bold text-sky-600 hover:text-sky-700 transition-colors"
                        >
                            {t('nearby.enableLocation')}
                        </button>
                    </div>
                </div>
            )}

            <div className="space-y-3">
                {displayedSpots.map((spot, index) => (
                    <motion.button
                        key={spot.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        onClick={() => onSpotClick(spot)}
                        className="w-full group flex items-center justify-between p-3 rounded-2xl hover:bg-sky-50 transition-all text-left"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-sky-100 group-hover:text-sky-600 transition-colors capitalize">
                                {spot.name.charAt(0)}
                            </div>
                            <div>
                                <motion.p
                                    layoutId={`spot-name-${spot.id}`}
                                    className="font-bold text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-1"
                                >
                                    {spot.name}
                                </motion.p>
                                <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                                    <MapPin size={10} />
                                    {showDistance && (
                                        <>
                                            <span>{formatDistance(spot.distance || 0)}</span>
                                            <span className="mx-1">•</span>
                                        </>
                                    )}
                                    <span>{spot.type[0]}</span>
                                </div>
                            </div>
                        </div>
                        <ChevronRight size={18} className="text-slate-300 group-hover:text-sky-500 transition-colors" />
                    </motion.button>
                ))}
            </div>
        </div>
    );
}
