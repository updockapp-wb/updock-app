import { useState, useEffect, useRef, useCallback, useMemo, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { cacheSpotImages } from '../utils/offline';
import { useSpots } from './useSpots';
import { FavoritesContext } from './useFavorites';

export interface FavoritesContextType {
    favorites: string[];
    toggleFavorite: (spotId: string) => Promise<void>;
    isFavorite: (spotId: string) => boolean;
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
    const [favorites, setFavorites] = useState<string[]>(() => {
        const cached = localStorage.getItem('updock_favorites_cache');
        if (!cached) return [];
        // Un cache corrompu ne doit pas faire planter le Provider racine (toute l'app) :
        // même garde que le cache des spots (SpotsContext).
        try {
            return JSON.parse(cached);
        } catch (e) {
            console.error('Failed to parse cached favorites:', e);
            return [];
        }
    });
    const { user } = useAuth();
    const { spots } = useSpots();

    // Miroir de `spots` dans un ref : la mise en cache des images utilise la dernière liste
    // de spots connue sans rendre l'effet de fetch réactif à `spots` (éviter un re-fetch des
    // favoris à chaque mise à jour de la liste des spots).
    const spotsRef = useRef(spots);
    useEffect(() => {
        spotsRef.current = spots;
    }, [spots]);

    // Fetch favorites when user connects
    useEffect(() => {
        if (!user) {
            // Au logout, vider aussi le cache local : sur un appareil partagé, un autre compte
            // ne doit pas retrouver les favoris du précédent (l'effet d'écriture plus bas ne
            // persiste que si la liste est non vide, il ne l'aurait jamais effacé).
            localStorage.removeItem('updock_favorites_cache');
            setFavorites([]);
            return;
        }

        let cancelled = false;
        const fetchFavorites = async () => {
            const { data, error } = await supabase
                .from('favorites')
                .select('spot_id');

            // Logout ou changement de compte pendant la requête : ne pas réécrire les favoris
            // du compte précédent (state + cache) par-dessus la purge.
            if (cancelled) return;

            if (error) {
                console.error('Error fetching favorites:', error);
                return;
            }

            if (data) {
                const favIds = data.map((row: { spot_id: string }) => row.spot_id);
                setFavorites(favIds);
                localStorage.setItem('updock_favorites_cache', JSON.stringify(favIds));

                // Cache images for all favorites
                const favSpots = spotsRef.current.filter(s => favIds.includes(s.id));
                favSpots.forEach(s => cacheSpotImages(s.image_urls));
            }
        };

        fetchFavorites();
        return () => { cancelled = true; };
    }, [user]);

    // Save to local storage whenever favorites change
    useEffect(() => {
        if (favorites.length > 0) {
            localStorage.setItem('updock_favorites_cache', JSON.stringify(favorites));
        }
    }, [favorites]);

    // `toggleFavorite` et `isFavorite` sont stables tant que `user`/`favorites` ne changent pas,
    // et la `value` est mémoïsée : un changement de `spots` (lu via spotsRef) ne re-rend plus
    // les consommateurs de useFavorites() (REVIEW-04).
    const toggleFavorite = useCallback(async (spotId: string) => {
        if (!user) return;

        const isCurrentlyFavorite = favorites.includes(spotId);

        // Optimistic UI Update
        setFavorites(prev =>
            isCurrentlyFavorite
                ? prev.filter(id => id !== spotId)
                : [...prev, spotId]
        );

        try {
            if (isCurrentlyFavorite) {
                // Remove
                const { error } = await supabase
                    .from('favorites')
                    .delete()
                    .eq('spot_id', spotId)
                    .eq('user_id', user.id); // Redundant thanks to RLS but safer

                if (error) throw error;
            } else {
                // Add
                const { error } = await supabase
                    .from('favorites')
                    .insert([{ user_id: user.id, spot_id: spotId }]);

                if (error) throw error;

                // If added, cache images
                const spot = spotsRef.current.find(s => s.id === spotId);
                if (spot) cacheSpotImages(spot.image_urls);
            }
        } catch (err) {
            console.error('Error updating favorites:', err);
            // Revert on error
            setFavorites(prev =>
                isCurrentlyFavorite
                    ? [...prev, spotId]
                    : prev.filter(id => id !== spotId)
            );
            // Propager l'echec apres le revert : le composant appelant affiche
            // le feedback traduit (t()) — le context n'a pas acces a i18n (Pitfall 4).
            throw err;
        }
    }, [user, favorites]);

    const isFavorite = useCallback((spotId: string) => favorites.includes(spotId), [favorites]);

    const value = useMemo(
        () => ({ favorites, toggleFavorite, isFavorite }),
        [favorites, toggleFavorite, isFavorite]
    );

    return (
        <FavoritesContext.Provider value={value}>
            {children}
        </FavoritesContext.Provider>
    );
}
