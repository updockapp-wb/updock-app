import { User, CreditCard, ChevronRight, Globe, LogOut, Shield, Camera, MapPin, BarChart2 } from 'lucide-react';
import { Toast } from '@capacitor/toast';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/useLanguage';
import { useFavorites } from '../context/useFavorites';
import { useAuth } from '../context/useAuth';
import { useProfile } from '../context/useProfile';
import { useSpots } from '../context/useSpots';
import { useState, useRef, useEffect, useMemo, lazy, Suspense } from 'react';
// Lazy-loaded at its call site: the premium chunk loads only on user tap (D-08).
const PremiumModal = lazy(() => import('./PremiumModal'));
import CommunityStatsScreen from './CommunityStatsScreen';
import { supabase } from '../lib/supabase';
import { ADMIN_EMAIL } from '../config/admin';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface ProfileProps {
    onOpenAuth?: () => void;
    onAdminClick?: () => void;
}

export default function Profile({ onOpenAuth, onAdminClick }: ProfileProps) {
    const { t } = useLanguage();
    const { favorites } = useFavorites();
    const { user, signOut } = useAuth();
    const { profile, updateDisplayName, uploadAvatar } = useProfile();
    const { spots, loading: spotsLoading } = useSpots();

    const [isPremiumOpen, setIsPremiumOpen] = useState(false);
    const [editingName, setEditingName] = useState(false);
    const [nameInput, setNameInput] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isCommunityStatsOpen, setIsCommunityStatsOpen] = useState(false);
    const [anonTotalUsers, setAnonTotalUsers] = useState<number | null>(null);

    // Compteurs de spots dérivés de SpotsContext (spots statiques + lignes visibles sous la
    // même RLS que les anciens `count`) : plus aucune requête relancée à chaque visite de l'onglet.
    const spotsCount = useMemo(
        () => (user ? spots.filter(s => s.user_id === user.id).length : 0),
        [spots, user]
    );
    const anonTotalSpots = useMemo(() => spots.filter(s => s.is_approved).length, [spots]);

    useEffect(() => {
        if (user) return;
        let cancelled = false;
        supabase
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .then(({ count }) => {
                if (!cancelled) setAnonTotalUsers(count ?? 0);
            });
        return () => {
            cancelled = true;
        };
    }, [user]);

    // Anonymous Profile Screen
    if (!user) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full h-full flex flex-col items-center justify-center px-6 bg-background"
            >
                {/* Illustration */}
                <div className="w-[120px] h-[120px] rounded-full bg-sky-50 flex items-center justify-center">
                    <MapPin size={48} className="text-primary" />
                </div>

                {/* Title */}
                <h2 className="text-xl font-bold text-text text-center mt-6">
                    {t('anon_profile.title')}
                </h2>

                {/* Subtitle */}
                <p className="text-base font-normal text-muted text-center mt-2 max-w-[280px]">
                    {t('anon_profile.subtitle')}
                </p>

                {/* Sign in button (primary) */}
                {/* Exception DS : pas de <Button variant="primary"> (il ajoute shadow-lg shadow-sky-500/20
                    et active:scale, absents de ce bouton plat), migration non identique. */}
                <button
                    onClick={() => onOpenAuth?.()}
                    className="w-full max-w-[320px] bg-primary hover:bg-sky-400 text-white font-bold py-4 rounded-xl mt-8 transition-colors"
                >
                    {t('anon_profile.btn_login')}
                </button>

                {/* Create account button (secondary) */}
                <button
                    onClick={() => onOpenAuth?.()}
                    className="w-full max-w-[320px] bg-white border border-slate-200 text-slate-700 font-bold py-4 rounded-xl mt-3 hover:bg-background transition-colors"
                >
                    {t('anon_profile.btn_signup')}
                </button>

                {/* Community stats preview */}
                {anonTotalUsers !== null && !spotsLoading && (
                    <div className="flex items-center justify-center gap-4 mt-6">
                        <span className="text-sm text-slate-400">
                            {anonTotalSpots} {t('community_stats.spots_count')}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="text-sm text-slate-400">
                            {anonTotalUsers} {t('community_stats.riders_count')}
                        </span>
                    </div>
                )}

                {/* Language toggle (settings accessible for anonymous) */}
                <div className="mt-12 w-full max-w-[320px]">
                    <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                        <div className="flex items-center justify-between p-4 hover:bg-background transition-colors">
                            <div className="flex items-center gap-3 text-slate-700">
                                <Globe size={20} className="text-primary" />
                                <span className="font-medium">{t('profile.language')}</span>
                            </div>
                            <LanguageToggle />
                        </div>
                    </div>
                </div>

                {/* Version */}
                <p className="text-xs text-slate-300 mt-8">Updock v{__APP_VERSION__} {t('profile.beta')}</p>
            </motion.div>
        );
    }

    const isAdmin = user?.email === ADMIN_EMAIL;

    return (
        <div className="w-full h-full flex flex-col p-6 overflow-y-auto bg-background">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <div className="relative group">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-sky-400 to-blue-600 p-1 shadow-lg shadow-sky-200">
                        <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                            {profile?.avatar_url ? (
                                <img
                                    src={profile.avatar_url}
                                    className="w-full h-full object-cover"
                                    alt="Avatar"
                                />
                            ) : (
                                <User size={40} className="text-slate-300" />
                            )}
                        </div>
                    </div>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md border border-slate-100 text-primary hover:text-sky-600 transition-transform active:scale-90"
                    >
                        <Camera size={14} />
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                                try {
                                    await uploadAvatar(file);
                                } catch {
                                    // uploadAvatar logue puis relance (convention des contexts) : feedback traduit ici.
                                    Toast.show({ text: t('error.generic'), duration: 'short' });
                                }
                            }
                            e.target.value = '';
                        }}
                    />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-text">
                        {profile?.display_name || user.email?.split('@')[0] || 'Updocker'}
                    </h2>
                    <p className="text-slate-400 text-sm mt-1 truncate max-w-[200px]">
                        {user.email}
                    </p>
                </div>
            </div>

            {/* Display Name Section */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-muted mb-2">{t('profile.display_name')}</label>
                {editingName ? (
                    <div className="flex gap-2">
                        {/* Exception DS : <Input variant="light"> intègre son propre label et un autre
                            gabarit, rendu différent dans cette rangée nom + bouton ; migration non identique. */}
                        <input
                            type="text"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            maxLength={30}
                            className="flex-1 p-3 bg-background border-2 border-slate-100 rounded-xl focus:border-primary focus:outline-none font-medium"
                            placeholder={t('profile.name_placeholder')}
                            autoFocus
                        />
                        <button
                            onClick={async () => {
                                if (nameInput.trim()) {
                                    try {
                                        await updateDisplayName(nameInput.trim());
                                    } catch {
                                        // updateDisplayName logue puis relance (convention des contexts).
                                        Toast.show({ text: t('error.generic'), duration: 'short' });
                                    }
                                }
                                setEditingName(false);
                            }}
                            className="px-4 py-3 bg-primary text-white rounded-xl font-medium"
                        >
                            {t('profile.save')}
                        </button>
                    </div>
                ) : (
                    <button
                        onClick={() => {
                            setNameInput(profile?.display_name || '');
                            setEditingName(true);
                        }}
                        className="w-full text-left p-3 bg-background rounded-xl font-medium text-slate-900 hover:bg-slate-100 transition-colors"
                    >
                        {profile?.display_name || t('profile.set_name')}
                    </button>
                )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8">
                <Card>
                    <p className="text-slate-400 text-xs font-bold uppercase mb-1">{t('profile.spots_added')}</p>
                    <p className="text-2xl font-black text-text">{spotsCount}</p>
                </Card>
                <Card>
                    <p className="text-slate-400 text-xs font-bold uppercase mb-1">{t('nav.favorites')}</p>
                    <p className="text-2xl font-black text-text">{favorites.length}</p>
                </Card>
            </div>

            {/* Community Stats Nav Row */}
            <div
                onClick={() => setIsCommunityStatsOpen(true)}
                className="bg-white rounded-3xl border border-slate-100 overflow-hidden mb-6 cursor-pointer hover:bg-background transition-colors"
            >
                <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3 text-slate-700">
                        <BarChart2 size={20} className="text-primary" />
                        <span className="font-medium">{t('community_stats.nav_label')}</span>
                    </div>
                    <ChevronRight size={20} className="text-slate-300" />
                </div>
            </div>

            {/* Settings Sections */}
            <h3 className="text-slate-400 text-xs font-bold uppercase mb-4 ml-2">{t('profile.settings')}</h3>

            <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden mb-6">
                {/* Language Toggle */}
                <div className="flex items-center justify-between p-4 border-b border-slate-50 hover:bg-background transition-colors">
                    <div className="flex items-center gap-3 text-slate-700">
                        <Globe size={20} className="text-primary" />
                        <span className="font-medium">{t('profile.language')}</span>
                    </div>
                    <LanguageToggle />
                </div>

                <div
                    onClick={() => setIsPremiumOpen(true)}
                    className="flex items-center justify-between p-4 hover:bg-background transition-colors cursor-pointer"
                >
                    <div className="flex items-center gap-3 text-slate-700">
                        <CreditCard size={20} className="text-accent" />
                        <span className="font-medium">{t('profile.go_premium')}</span>
                    </div>
                    <ChevronRight size={20} className="text-slate-300" />
                </div>

                {isAdmin && (
                    <div
                        onClick={onAdminClick}
                        className="flex items-center justify-between p-4 hover:bg-background transition-colors cursor-pointer border-t border-slate-50"
                    >
                        <div className="flex items-center gap-3 text-slate-700">
                            <Shield size={20} className="text-emerald-500" />
                            <span className="font-bold text-emerald-600">{t('profile.admin_dashboard')}</span>
                        </div>
                        <ChevronRight size={20} className="text-slate-300" />
                    </div>
                )}
            </div>

            <Button variant="secondary" size="lg" onClick={() => signOut().catch(() => Toast.show({ text: t('error.generic'), duration: 'short' }))} className="w-full mb-8">
                <LogOut size={18} />
                {t('profile.logout')}
            </Button>

            <div className="mt-auto text-center pb-8">
                <p className="text-xs text-slate-300">Updock v{__APP_VERSION__} {t('profile.beta')}</p>
            </div>

            {isPremiumOpen && (
                <Suspense fallback={null}>
                    <PremiumModal isOpen onClose={() => setIsPremiumOpen(false)} />
                </Suspense>
            )}

            <CommunityStatsScreen
                isOpen={isCommunityStatsOpen}
                onClose={() => setIsCommunityStatsOpen(false)}
            />
        </div>
    );
}

// Sélecteur FR/EN partagé par les branches anonyme et connectée (composant local, non exporté).
function LanguageToggle() {
    const { language, setLanguage } = useLanguage();
    return (
        <div className="flex bg-slate-100 rounded-lg p-1">
            <button
                onClick={() => setLanguage('fr')}
                className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${language === 'fr' ? 'bg-white shadow text-sky-600' : 'text-slate-400'}`}
            >
                FR
            </button>
            <button
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${language === 'en' ? 'bg-white shadow text-sky-600' : 'text-slate-400'}`}
            >
                EN
            </button>
        </div>
    );
}
