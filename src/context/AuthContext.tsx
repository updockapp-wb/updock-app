import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';
import { AuthContext } from './useAuth';

export interface AuthContextType {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signOut: () => Promise<void>;
}

// auth-js refait un JSON.parse de la session stockée à chaque lecture : `getSession()` puis
// l'événement INITIAL_SESSION / TOKEN_REFRESHED livrent des objets `user` distincts pour le
// même compte (relevé 02-01, M6), ce qui relançait les effets `[user]` de Favorites et Profile
// (requêtes `favorites` et `profiles` en double). On garde l'ancienne référence si c'est le même
// compte (id ET email identiques, seuls champs lus par l'app) ; un changement de compte produit
// toujours un nouvel objet. `session` (jeton) est, elle, toujours mise à jour.
function stableUser(prev: User | null, next: User | null): User | null {
    return prev && next && prev.id === next.id && prev.email === next.email ? prev : next;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // 1. Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(prev => stableUser(prev, session?.user ?? null));
            setLoading(false);
        });

        // 2. Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            setUser(prev => stableUser(prev, session?.user ?? null));
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signOut = useCallback(async () => {
        // Le context n'a pas d'accès i18n (Pitfall 4) : on log puis rethrow vers l'appelant
        // (Profile) qui affiche le feedback traduit via t(). Ne plus avaler l'erreur (D-05).
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
        } catch (err) {
            console.error('Error signing out:', err);
            throw err;
        }
    }, []);

    const value = useMemo(() => ({ user, session, loading, signOut }), [user, session, loading, signOut]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
