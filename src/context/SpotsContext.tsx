import { useState, useEffect, useCallback, type ReactNode, useMemo } from 'react';
import { spots as staticSpots, type Spot, type StartType } from '../data/spots';
import { supabase } from '../lib/supabase';
import { getDistance } from '../utils/distance';
import { Geolocation } from '@capacitor/geolocation';
import { SpotsContext } from './useSpots';
import { useAuth } from './useAuth';

// Shape of a spot row as returned by Supabase (`spots` table). `type` is stored either
// as a JSON-encoded string or a raw array depending on how the row was written.
interface DbSpotRow {
    id: string;
    name: string;
    type: string | string[] | null;
    lat: number;
    lng: number;
    description: string;
    difficulty: string;
    height: number | null;
    image_urls: string[] | null;
    is_approved: boolean;
    user_id: string | null;
}

// 'pending' tant qu'on attend un premier point ; 'unavailable' dès que la permission
// est refusée, indisponible ou que le délai d'attente expire. Sans cet état, l'UI ne
// peut pas distinguer « ça arrive » de « ça n'arrivera jamais » et boucle sur le
// spinner (refus Play Store : éléments d'IU non réactifs).
export type LocationStatus = 'pending' | 'granted' | 'unavailable';

// Au-delà de ce délai sans position, on bascule en 'unavailable' : certains appareils
// ne rappellent jamais le callback (GPS coupé, mode avion) sans lever d'erreur.
const LOCATION_TIMEOUT_MS = 15000;

// Seuil de déplacement en dessous duquel un nouveau fix GPS est ignoré (REVIEW-04).
// `watchPosition({ enableHighAccuracy: true })` rappelle en continu, même immobile : sans ce
// seuil, chaque fix crée un nouveau tableau `userLocation` et re-rend toute l'app.
// 10 m est sous la précision d'un fix GPS courant ; au-delà de 1 km la distance affichée est
// arrondie à 0,1 km (formatDistance), en deçà l'écart affiché reste de 10 m au plus.
const MIN_MOVE_KM = 0.01;

// `type` est stocké soit en chaîne JSON, soit en tableau brut selon la façon dont la ligne a
// été écrite. Défaut `['Dockstart']` si absent. Format de stockage inchangé (refactor reporté).
function parseSpotType(raw: DbSpotRow['type']): StartType[] {
    if (Array.isArray(raw)) return raw as StartType[];
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [raw as StartType];
        } catch {
            return [raw as StartType];
        }
    }
    return ['Dockstart'];
}

export interface SpotsContextType {
    spots: Spot[];
    nearbySpots: Spot[];
    userLocation: [number, number] | null;
    locationStatus: LocationStatus;
    retryLocation: () => void;
    loading: boolean;
    addSpot: (spot: Omit<Spot, 'id' | 'user_id'>, imageFiles?: File[]) => Promise<void>;
    approveSpot: (id: string) => Promise<void>;
    deleteSpot: (id: string) => Promise<void>;
    updateSpot: (spot: Spot) => Promise<void>;
}

export function SpotsProvider({ children }: { children: ReactNode }) {
    // Start with static spots + cached spots
    const [spots, setSpots] = useState<Spot[]>(() => {
        const cached = localStorage.getItem('updock_spots_cache');
        if (cached) {
            try {
                return JSON.parse(cached);
            } catch (e) {
                console.error('Failed to parse cached spots:', e);
            }
        }
        return staticSpots.map(s => ({ ...s, is_approved: true }));
    });
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
    const [locationStatus, setLocationStatus] = useState<LocationStatus>('pending');
    const [locationAttempt, setLocationAttempt] = useState(0);
    const [loading, setLoading] = useState(true);

    // Relance une tentative de localisation (bouton « Activer la position »).
    const retryLocation = useCallback(() => {
        setLocationStatus('pending');
        setLocationAttempt((n) => n + 1);
    }, []);

    // Watch user location
    useEffect(() => {
        let watchId: string | undefined;
        let cancelled = false;

        // Un échec doit toujours produire un état terminal : sans ça l'écran « Spots
        // proches » reste bloqué sur « Localisation en cours… » indéfiniment.
        const markUnavailable = () => {
            if (!cancelled) setLocationStatus('unavailable');
        };

        const timeoutId = setTimeout(markUnavailable, LOCATION_TIMEOUT_MS);

        (async () => {
            try {
                // Sur Android la permission doit être demandée explicitement ; sans cet
                // appel, watchPosition() peut rester silencieux au lieu de lever.
                const perm = await Geolocation.requestPermissions();
                if (cancelled) return;
                if (perm.location === 'denied' && perm.coarseLocation === 'denied') {
                    clearTimeout(timeoutId);
                    markUnavailable();
                    return;
                }

                const id = await Geolocation.watchPosition(
                    { enableHighAccuracy: true },
                    (pos, err) => {
                        if (cancelled) return;
                        if (err || !pos) {
                            clearTimeout(timeoutId);
                            markUnavailable();
                            return;
                        }
                        clearTimeout(timeoutId);
                        const lat = pos.coords.latitude;
                        const lng = pos.coords.longitude;
                        // Fix « immobile » (< MIN_MOVE_KM) : on garde la même référence, React
                        // n'a rien à re-rendre. `setLocationStatus('granted')` déjà à cette valeur
                        // est lui aussi ignoré par React.
                        setUserLocation(prev =>
                            prev && getDistance(prev[0], prev[1], lat, lng) < MIN_MOVE_KM ? prev : [lat, lng]
                        );
                        setLocationStatus('granted');
                    }
                );
                if (cancelled) {
                    Geolocation.clearWatch({ id });
                    return;
                }
                watchId = id;
            } catch (error) {
                // Permission refusée, service coupé, plugin indisponible : tous ces cas
                // rejettent ici et doivent dégrader l'UI au lieu de la figer.
                console.error('[Geolocation] watch error:', error);
                clearTimeout(timeoutId);
                markUnavailable();
            }
        })();

        return () => {
            cancelled = true;
            clearTimeout(timeoutId);
            if (watchId) Geolocation.clearWatch({ id: watchId });
        };
    }, [locationAttempt]);

    // Compute nearby spots (Top 10)
    const nearbySpots = useMemo(() => {
        if (!userLocation) return [];

        return spots
            .filter(s => s.is_approved)
            .map(s => ({
                ...s,
                distance: getDistance(userLocation[0], userLocation[1], s.position[0], s.position[1])
            }))
            .sort((a, b) => (a.distance || 0) - (b.distance || 0))
            .slice(0, 10);
    }, [spots, userLocation]);

    // Fetch spots from Supabase — une fois la session connue, puis à chaque connexion/déconnexion :
    // la RLS renvoie aussi les spots en attente de l'utilisateur (tous pour l'admin), qui doivent
    // apparaître après un login et disparaître du state et du cache après un logout.
    const { user, loading: authLoading } = useAuth();
    const userId = user?.id;
    useEffect(() => {
        if (authLoading) return;
        let cancelled = false;
        fetchSpots(() => cancelled);
        return () => { cancelled = true; };
    }, [authLoading, userId]);

    const fetchSpots = async (isCancelled: () => boolean) => {
        try {
            const { data, error } = await supabase
                .from('spots')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Réponse d'une session précédente (login/logout entre-temps) : ne pas l'écrire.
            if (isCancelled()) return;

            if (data) {
                // Map DB spots
                const dbSpots: Spot[] = data.map((s: DbSpotRow) => {
                    return {
                        id: s.id,
                        name: s.name,
                        type: parseSpotType(s.type),
                        position: [s.lat, s.lng],
                        description: s.description,
                        difficulty: s.difficulty as Spot['difficulty'],
                        height: s.height ?? undefined,
                        image_urls: s.image_urls ?? undefined,
                        is_approved: s.is_approved,
                        user_id: s.user_id ?? undefined
                    };
                });

                // Merge
                const allSpots = [...staticSpots.map(s => ({ ...s, is_approved: true })), ...dbSpots];
                setSpots(allSpots);
                localStorage.setItem('updock_spots_cache', JSON.stringify(allSpots));
            }
        } catch (error) {
            console.error('Error fetching spots:', error);
        } finally {
            setLoading(false);
        }
    };

    // Les 4 fonctions CRUD n'utilisent que `setSpots` (stable) et `supabase` (module) : elles
    // sont créées une seule fois, ce qui garde la `value` du Provider stable (voir plus bas).
    const addSpot = useCallback(async (newSpotData: Omit<Spot, 'id' | 'user_id'>, imageFiles?: File[]) => {
        // Le context n'a pas d'accès i18n (Pitfall 4) : on rethrow vers l'appelant
        // (AddSpotForm) qui affiche le feedback traduit via t(). Aucun Toast codé en dur ici.
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            throw new Error('Not authenticated');
        }

        try {
            const imageUrls: string[] = [];

            // Upload Images if present (up to 5)
            if (imageFiles && imageFiles.length > 0) {
                const filesToUpload = imageFiles.slice(0, 5);

                for (const imageFile of filesToUpload) {
                    const fileExt = imageFile.name.split('.').pop();
                    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
                    const filePath = `public/${fileName}`;

                    const { error: uploadError } = await supabase.storage
                        .from('spots')
                        .upload(filePath, imageFile);

                    if (uploadError) {
                        console.error('Upload error:', uploadError);
                    } else {
                        const { data: { publicUrl } } = supabase.storage
                            .from('spots')
                            .getPublicUrl(filePath);
                        imageUrls.push(publicUrl);
                    }
                }
            }

            const dbPayload = {
                name: newSpotData.name,
                description: newSpotData.description,
                type: JSON.stringify(newSpotData.type),
                lat: newSpotData.position[0],
                lng: newSpotData.position[1],
                difficulty: newSpotData.difficulty,
                height: newSpotData.height,
                image_urls: imageUrls.length > 0 ? imageUrls : null,
                user_id: user.id
            };

            const { data, error } = await supabase.from('spots').insert([dbPayload]).select().single();
            if (error) throw error;

            if (data) {
                const createdSpot: Spot = {
                    id: data.id,
                    name: data.name,
                    type: parseSpotType(data.type),
                    position: [data.lat, data.lng],
                    description: data.description,
                    difficulty: data.difficulty as Spot['difficulty'],
                    height: data.height,
                    image_urls: data.image_urls,
                    is_approved: data.is_approved,
                    user_id: data.user_id
                };

                setSpots(prev => [createdSpot, ...prev]);
            }
        } catch (error) {
            console.error('Error adding spot:', error);
            throw error;
        }
    }, []);

    const approveSpot = useCallback(async (id: string) => {
        try {
            const { error } = await supabase.from('spots').update({ is_approved: true }).eq('id', id);
            if (error) throw error;
            setSpots(prev => prev.map(s => s.id === id ? { ...s, is_approved: true } : s));
        } catch (error) {
            console.error('Error approving:', error);
            throw error;
        }
    }, []);

    // La confirmation de suppression est remontée au site d'appel (AdminDashboard) via
    // le Modal de l'app : `deleteSpot` reçoit un appel déjà confirmé, exécute la suppression
    // et rethrow en cas d'échec pour que l'appelant affiche un Toast traduit.
    const deleteSpot = useCallback(async (id: string) => {
        // Handle static spots (local only)
        if (id.startsWith('fr-') || id.startsWith('ch-') || id.startsWith('es-')) {
            setSpots(prev => prev.filter(s => s.id !== id));
            return;
        }

        try {
            // 1. Delete associated favorites first to avoid FK constraint issues
            const { error: favError } = await supabase
                .from('favorites')
                .delete()
                .eq('spot_id', id);

            if (favError) {
                console.warn('Could not delete favorites, proceeding anyway:', favError);
            }

            // 2. Delete the spot itself
            const { error } = await supabase.from('spots').delete().eq('id', id);
            if (error) throw error;

            setSpots(prev => prev.filter(s => s.id !== id));
        } catch (error) {
            console.error('Error deleting spot:', error);
            throw error;
        }
    }, []);

    const updateSpot = useCallback(async (updatedSpot: Spot) => {
        try {
            const { error } = await supabase
                .from('spots')
                .update({
                    name: updatedSpot.name,
                    description: updatedSpot.description,
                    type: JSON.stringify(updatedSpot.type), // Use JSON string
                    // lat/lng could also be updated if we added dragndrop, but for now we assume simple text edits
                    difficulty: updatedSpot.difficulty,
                    image_urls: updatedSpot.image_urls || null,
                })
                .eq('id', updatedSpot.id);

            if (error) throw error;

            setSpots(prev => prev.map(s => s.id === updatedSpot.id ? updatedSpot : s));
        } catch (error) {
            console.error('Error updating spot:', error);
            throw error;
        }
    }, []);

    // La `value` doit rester référentiellement stable : sinon chaque rendu du Provider (fix GPS,
    // rendu d'un parent…) re-rend tous les consommateurs de useSpots(), c'est-à-dire toute l'app
    // (REVIEW-04). Elle ne change plus que lorsqu'une donnée exposée change réellement ; les
    // fonctions sont des useCallback et les setters React sont stables.
    const value = useMemo(() => ({
        spots,
        nearbySpots,
        userLocation,
        locationStatus,
        retryLocation,
        loading,
        addSpot,
        approveSpot,
        deleteSpot,
        updateSpot
    }), [spots, nearbySpots, userLocation, locationStatus, retryLocation, loading,
        addSpot, approveSpot, deleteSpot, updateSpot]);

    return (
        <SpotsContext.Provider value={value}>
            {children}
        </SpotsContext.Provider>
    );
}
