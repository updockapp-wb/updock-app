import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { ProfileContext } from './useProfile';

interface ProfileData {
    display_name: string | null;
    avatar_url: string | null;
}

export interface ProfileContextType {
    profile: ProfileData | null;
    isLoading: boolean;
    updateDisplayName: (name: string) => Promise<void>;
    uploadAvatar: (file: File) => Promise<void>;
}

export function ProfileProvider({ children }: { children: ReactNode }) {
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { user } = useAuth();

    // Fetch profile whenever user changes
    useEffect(() => {
        if (!user) {
            // Reset au logout : on efface le profil local quand l'utilisateur se déconnecte
            // (comportement T-05-01 validé par la recette — ne pas retirer).
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setProfile(null);
            // Un fetch annulé par le logout (garde `cancelled` ci-dessous) ne remet plus
            // isLoading à false : on le fait ici pour ne pas rester bloqué en chargement.
            setIsLoading(false);
            return;
        }

        // IN-04 : si `user` change (logout, changement de compte) pendant la requête, la réponse
        // tardive ne doit pas écrire le profil de l'utilisateur précédent.
        let cancelled = false;

        const fetchProfile = async () => {
            setIsLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('display_name, avatar_url')
                .eq('id', user.id)
                .single();

            if (cancelled) return;
            if (data && !error) {
                setProfile({
                    display_name: data.display_name ?? null,
                    avatar_url: data.avatar_url ?? null,
                });
            }
            setIsLoading(false);
        };

        fetchProfile();
        return () => {
            cancelled = true;
        };
    }, [user]);

    const updateDisplayName = useCallback(async (name: string) => {
        if (!user) return;

        const { error } = await supabase
            .from('profiles')
            .upsert({ id: user.id, display_name: name });

        if (error) {
            console.error('Error updating display name:', error);
            throw error;
        }

        // Optimistic update
        setProfile(prev => prev ? { ...prev, display_name: name } : prev);
    }, [user]);

    const uploadAvatar = useCallback(async (file: File) => {
        if (!user) return;

        const fileExt = file.name.split('.').pop();
        const filePath = `${user.id}/avatar.${fileExt}`;

        const { error: uploadError } = await supabase.storage
            .from('avatars')
            .upload(filePath, file, { upsert: true });

        if (uploadError) {
            console.error('Error uploading avatar:', uploadError);
            throw uploadError;
        }

        const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(filePath);

        const { error: dbError } = await supabase
            .from('profiles')
            .upsert({ id: user.id, avatar_url: publicUrl });

        if (dbError) {
            console.error('Error saving avatar URL:', dbError);
            throw dbError;
        }

        // Update local profile state with new avatar_url
        setProfile(prev => prev ? { ...prev, avatar_url: publicUrl } : prev);
    }, [user]);

    // Value stable tant que le profil ne change pas (REVIEW-04, cohérence avec les autres Providers).
    const value = useMemo(
        () => ({ profile, isLoading, updateDisplayName, uploadAvatar }),
        [profile, isLoading, updateDisplayName, uploadAvatar]
    );

    return (
        <ProfileContext.Provider value={value}>
            {children}
        </ProfileContext.Provider>
    );
}
