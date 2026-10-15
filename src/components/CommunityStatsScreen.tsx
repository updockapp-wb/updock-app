import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/useLanguage';
import { useSpots } from '../context/useSpots';
import { supabase } from '../lib/supabase';
// Le rattachement pays (country-coder, ~620 kB minifié) n'est chargé qu'à l'ouverture de
// l'écran via loadCountryLookup() : son chunk reste hors du bundle initial (D-06).
import {
    loadCountryLookup,
    countryName,
    countryCodeToFlag,
    type CountryLookup,
} from '../utils/countryFromCoords';
import Card from '../ui/Card';

interface CommunityStatsScreenProps {
    isOpen: boolean;
    onClose: () => void;
}

interface CountryCount {
    /** `null` = aucun pays trouvé (pleine mer) → seau « Autre », sans drapeau. */
    code: string | null;
    count: number;
}

export default function CommunityStatsScreen({ isOpen, onClose }: CommunityStatsScreenProps) {
    const { t, language } = useLanguage();
    // Les spots sont déjà en mémoire (statiques + base, visibles sous RLS) : seul le
    // nombre de riders demande encore une requête.
    const { spots, loading: spotsLoading } = useSpots();
    const [loading, setLoading] = useState(true);
    const [totalSpots, setTotalSpots] = useState(0);
    const [totalUsers, setTotalUsers] = useState(0);
    const [countryCounts, setCountryCounts] = useState<CountryCount[]>([]);
    const [lookup, setLookup] = useState<CountryLookup | null>(null);

    useEffect(() => {
        // On attend la fin du chargement des spots (SpotsContext remet `loading` à false
        // dans le `finally` de fetchSpots, y compris hors ligne).
        if (!isOpen || spotsLoading) return;

        // Remise en état de chargement à chaque ouverture avant le fetch (comportement voulu).
        setLoading(true);
        let cancelled = false;

        const fetchStats = async () => {
            const approved = spots.filter((s) => s.is_approved);
            try {
                const [loaded, { count: usersCount, error }] = await Promise.all([
                    loadCountryLookup().catch((e: unknown) => {
                        console.error('Failed to load country lookup:', e);
                        return null;
                    }),
                    supabase.from('profiles').select('id', { count: 'exact', head: true }),
                ]);
                if (cancelled) return;
                if (error) console.error('Failed to count users:', error);

                const countryMap = new Map<string | null, number>();
                if (loaded) {
                    for (const s of approved) {
                        const code = loaded.codeAt(s.position[0], s.position[1]);
                        countryMap.set(code, (countryMap.get(code) ?? 0) + 1);
                    }
                }

                setLookup(loaded);
                setTotalSpots(approved.length);
                setTotalUsers(usersCount ?? 0);
                setCountryCounts(
                    Array.from(countryMap, ([code, count]) => ({ code, count })),
                );
            } catch (e) {
                console.error('Failed to load community stats:', e);
                if (cancelled) return;
                setTotalSpots(approved.length);
                setCountryCounts([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchStats();
        return () => {
            cancelled = true;
        };
    }, [isOpen, spots, spotsLoading]);

    // Noms traduits au rendu : un changement de langue retraduit sans refetch.
    // Tri : nombre décroissant puis nom ; le seau « Autre » toujours en dernier.
    const countryRows = useMemo(
        () =>
            countryCounts
                .map(({ code, count }) => ({
                    code,
                    count,
                    name:
                        code === null
                            ? t('community_stats.unknown_country')
                            : countryName(code, language, lookup?.englishName(code)),
                }))
                .sort((a, b) => {
                    if (a.code === null) return 1;
                    if (b.code === null) return -1;
                    return b.count - a.count || a.name.localeCompare(b.name, language);
                }),
        [countryCounts, language, lookup, t],
    );

    if (!isOpen) return null;

    const fmt = (n: number) =>
        new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US').format(n);

    return (
        <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
            {/* Header custom : src/ui/Header n'a pas de forme avec flèche retour à gauche. */}
            <div className="flex items-center gap-3 px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] border-b border-slate-100 bg-white">
                <button
                    onClick={onClose}
                    className="text-slate-600 hover:text-text transition-colors"
                >
                    <ArrowLeft size={24} />
                </button>
                <h1 className="text-lg font-bold text-text">{t('community_stats.title')}</h1>
            </div>

            {/* Content — pb : dégage la NavBar (z-[1000]) qui recouvre le bas de cet écran fixe */}
            <div className="px-6 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] space-y-6">
                {loading || spotsLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <>
                        {/* KPI Cards */}
                        <div className="grid grid-cols-2 gap-4">
                            <Card>
                                <p className="text-slate-400 text-xs font-bold uppercase mb-1">
                                    {t('community_stats.total_spots')}
                                </p>
                                <p className="text-2xl font-black text-text">{fmt(totalSpots)}</p>
                            </Card>
                            <Card>
                                <p className="text-slate-400 text-xs font-bold uppercase mb-1">
                                    {t('community_stats.total_users')}
                                </p>
                                <p className="text-2xl font-black text-text">{fmt(totalUsers)}</p>
                            </Card>
                        </div>

                        {/* Spots by Country */}
                        {countryRows.length > 0 && (
                            <div>
                                <p className="text-sm font-bold text-text mb-3">
                                    {t('community_stats.spots_by_country')}
                                </p>
                                <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                                    {countryRows.map(({ code, name, count }) => (
                                        <div
                                            key={code ?? 'unknown'}
                                            className="flex items-center justify-between p-4 border-b border-slate-50 last:border-b-0"
                                        >
                                            <span className="text-sm font-medium text-slate-700">
                                                {code !== null && `${countryCodeToFlag(code)} `}
                                                {name}
                                            </span>
                                            <span className="text-sm font-bold text-muted">
                                                {fmt(count)} {t('community_stats.spots_count')}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
