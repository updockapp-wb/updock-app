import { X, Check, Trash2, MapPin, Edit, LayoutList, CircleAlert, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { Toast } from '@capacitor/toast';
import { useSpots } from '../context/useSpots';
import { useLanguage } from '../context/useLanguage';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { type Spot, type StartType } from '../data/spots';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Modal from '../ui/Modal';

interface AdminDashboardProps {
    isOpen: boolean;
    onClose: () => void;
    onSpotSelect: (spot: Spot) => void;
}

export default function AdminDashboard({ isOpen, onClose, onSpotSelect }: AdminDashboardProps) {
    const { spots, approveSpot, deleteSpot, updateSpot } = useSpots();
    const { t } = useLanguage();
    const [view, setView] = useState<'pending' | 'all'>('pending');
    const [editingSpot, setEditingSpot] = useState<Spot | null>(null);
    const [previewSpot, setPreviewSpot] = useState<Spot | null>(null);
    const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
    const [editError, setEditError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    // Confirmation de suppression via le Modal de l'app (remplace le native confirm() du context, D-05).
    const [spotToDelete, setSpotToDelete] = useState<string | null>(null);

    const pendingSpots = spots.filter(s => s.is_approved === false);

    const handleSaveEdit = async () => {
        if (!editingSpot) return;
        setEditError(null);
        const trimmedName = editingSpot.name.trim();
        if (trimmedName.length === 0) { setEditError(t('form.error.name_required')); return; }
        if (trimmedName.length > 100) { setEditError(t('form.error.name_too_long')); return; }
        if (editingSpot.description.trim().length === 0) { setEditError(t('form.error.desc_required')); return; }
        if (editingSpot.description.length > 2000) { setEditError(t('form.error.desc_too_long')); return; }
        if (editingSpot.type.length === 0) { setEditError(t('form.error.type_required')); return; }
        setIsSaving(true);
        try {
            await updateSpot(editingSpot);
            setEditingSpot(null);
        } catch {
            // updateSpot rethrows on failure (04-02) — keep overlay open, data preserved (D-07)
            Toast.show({ text: t('form.error.submit_failed'), duration: 'long' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <>
            <AnimatePresence>
                {isOpen && (
                    <div className="fixed inset-0 z-[5000] bg-background">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="w-full h-full flex flex-col"
                        >
                            {/* Header — pt uses safe-area-inset-top to clear Dynamic Island / status bar */}
                            <div className="bg-secondary text-white px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-0">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <h2 className="text-2xl font-bold">{t('admin.title')}</h2>
                                        <p className="text-slate-400 text-sm">{t('admin.subtitle')}</p>
                                    </div>
                                    {/* Close button — enlarged hitbox (p-4, min 44×44 pt), inset from corner */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onClose(); }}
                                        className="p-4 -mr-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors active:bg-white/30 min-w-[44px] min-h-[44px] flex items-center justify-center"
                                        aria-label={t('modal.close')}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                {/* Tabs */}
                                <div className="flex gap-6 border-b border-slate-700">
                                    <button
                                        onClick={() => setView('pending')}
                                        className={`pb-4 text-sm font-bold flex items-center gap-2 transition-colors relative ${view === 'pending' ? 'text-white' : 'text-muted hover:text-slate-300'}`}
                                    >
                                        <CircleAlert size={16} />
                                        {t('admin.tab_pending')} ({pendingSpots.length})
                                        {pendingSpots.length > 0 && (
                                            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                                        )}
                                        {view === 'pending' && <motion.div layoutId="underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />}
                                    </button>
                                    <button
                                        onClick={() => setView('all')}
                                        className={`pb-4 text-sm font-bold flex items-center gap-2 transition-colors relative ${view === 'all' ? 'text-white' : 'text-muted hover:text-slate-300'}`}
                                    >
                                        <LayoutList size={16} />
                                        {t('admin.tab_all')} ({spots.length})
                                        {view === 'all' && <motion.div layoutId="underline" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />}
                                    </button>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-6 bg-background relative">
                                {view === 'pending' ? (
                                    pendingSpots.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-slate-400">
                                            <Check size={48} className="mb-4 text-emerald-500 opacity-50" />
                                            <p className="font-medium">{t('admin.empty_title')}</p>
                                            <p className="text-sm">{t('admin.empty_desc')}</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {pendingSpots.map(spot => (
                                                <div
                                                    key={spot.id}
                                                    className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col gap-4 cursor-pointer hover:border-sky-300 hover:shadow-md transition-all"
                                                    onClick={() => {
                                                        setPreviewSpot(spot);
                                                        setCurrentPhotoIndex(0);
                                                    }}
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div className="flex-1">
                                                            <h3 className="text-lg font-bold text-text flex items-center gap-2">
                                                                {spot.name}
                                                                <span className="text-xs bg-slate-100 text-muted px-2 py-1 rounded-md uppercase tracking-wide">
                                                                    {spot.type.join(', ')}
                                                                </span>
                                                            </h3>
                                                            <p className="text-muted text-sm mt-1">{spot.description}</p>
                                                        </div>
                                                        <div className="flex items-start gap-3">
                                                            <div className="text-right">
                                                                <div className="flex items-center gap-1 text-slate-400 text-xs font-mono bg-background px-2 py-1 rounded border border-slate-100">
                                                                    <MapPin size={12} />
                                                                    {spot.position[0].toFixed(4)}, {spot.position[1].toFixed(4)}
                                                                </div>
                                                            </div>
                                                            <Eye size={20} className="text-primary mt-1" />
                                                        </div>
                                                    </div>

                                                    <div className="flex gap-3 pt-4 border-t border-slate-50" onClick={(e) => e.stopPropagation()}>
                                                        <Button
                                                            variant="danger"
                                                            size="md"
                                                            className="flex-1 !bg-emerald-500 hover:!bg-emerald-600"
                                                            loading={actionLoadingId === spot.id}
                                                            disabled={actionLoadingId === spot.id}
                                                            onClick={async () => {
                                                                setActionLoadingId(spot.id);
                                                                try {
                                                                    await approveSpot(spot.id);
                                                                } catch {
                                                                    Toast.show({ text: t('error.generic'), duration: 'short' });
                                                                } finally {
                                                                    setActionLoadingId(null);
                                                                }
                                                            }}
                                                        >
                                                            <Check size={18} />
                                                            {t('admin.approve')}
                                                        </Button>
                                                        <Button
                                                            variant="danger"
                                                            size="md"
                                                            iconOnly
                                                            aria-label={t('admin.delete')}
                                                            className="px-4 !bg-rose-50 hover:!bg-rose-100 !text-accent"
                                                            disabled={actionLoadingId === spot.id}
                                                            onClick={() => setSpotToDelete(spot.id)}
                                                        >
                                                            <Trash2 size={18} />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )
                                ) : (
                                    // All Spots List
                                    spots.length === 0 ? (
                                        <div className="h-full flex flex-col items-center justify-center text-slate-400">
                                            <LayoutList size={48} className="mb-4 opacity-50" />
                                            <p className="font-medium">{t('admin.no_spots')}</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {spots.map(spot => (
                                                <div key={spot.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                                                    <div className="flex-1 min-w-0 mr-3">
                                                        <h3 className="font-bold text-text flex items-center gap-2">
                                                            {spot.name}
                                                            {!spot.is_approved && <span className="text-[10px] bg-amber-100 text-amber-600 px-1.5 py-0.5 rounded uppercase font-bold">{t('admin.tab_pending')}</span>}
                                                        </h3>
                                                        <p className="text-xs text-slate-400 uppercase font-bold">{spot.type.join(', ')}</p>
                                                        {spot.description && (
                                                            <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[250px]">{spot.description}</p>
                                                        )}
                                                    </div>
                                                    {/* Exception DS : boutons icône bruts, aucune variante <Button> ne
                                                        reproduit ce rendu p-2 rounded-lg (migration non identique). */}
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => setEditingSpot(spot)}
                                                            aria-label={t('spot.edit')}
                                                            className="p-2 bg-background text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                                                        >
                                                            <Edit size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => setSpotToDelete(spot.id)}
                                                            aria-label={t('admin.delete')}
                                                            className="p-2 bg-rose-50 text-accent hover:bg-rose-100 rounded-lg transition-colors"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )
                                )}

                                {/* Edit Overlay */}
                                <AnimatePresence>
                                    {editingSpot && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 20 }}
                                            className="absolute inset-0 bg-white z-50 p-6 flex flex-col"
                                        >
                                            <div className="flex justify-between items-center mb-6">
                                                <h3 className="text-xl font-bold text-text">{t('spot.edit_title')}</h3>
                                                <button onClick={() => { setEditingSpot(null); setEditError(null); }} aria-label={t('modal.close')} className="p-2 bg-slate-100 rounded-full">
                                                    <X size={20} />
                                                </button>
                                            </div>

                                            <div className="flex-1 overflow-y-auto space-y-6">
                                                <Input
                                                    surface="light"
                                                    label={t('spot.edit_name')}
                                                    value={editingSpot.name}
                                                    onChange={e => setEditingSpot({ ...editingSpot, name: e.target.value })}
                                                    maxLength={100}
                                                />
                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 mb-2">{t('spot.edit_type')}</label>
                                                    <div className="flex flex-wrap gap-2">
                                                        {(['Dockstart', 'Rockstart', 'Dropstart', 'Deadstart', 'Rampstart', 'Beachstart'] as StartType[]).map(tp => (
                                                            <button
                                                                key={tp}
                                                                onClick={() => {
                                                                    const newTypes = editingSpot.type.includes(tp)
                                                                        ? editingSpot.type.filter(x => x !== tp)
                                                                        : [...editingSpot.type, tp];
                                                                    if (newTypes.length > 0) setEditingSpot({ ...editingSpot, type: newTypes });
                                                                }}
                                                                className={`py-2 px-3 rounded-lg text-xs font-bold border-2 transition-all flex-grow
                                                                ${editingSpot.type.includes(tp)
                                                                        ? 'border-primary bg-sky-50 text-sky-600'
                                                                        : 'border-slate-100 bg-white text-slate-400'}`}
                                                            >
                                                                {tp}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                                <Input
                                                    surface="light"
                                                    multiline
                                                    label={t('spot.edit_description')}
                                                    value={editingSpot.description}
                                                    onChange={e => setEditingSpot({ ...editingSpot, description: e.target.value })}
                                                    maxLength={2000}
                                                />
                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 mb-2">{t('spot.edit_difficulty')}</label>
                                                    <div className="flex gap-1">
                                                        {['Easy', 'Medium', 'Hard', 'Extreme'].map(d => (
                                                            <button
                                                                key={d}
                                                                onClick={() => setEditingSpot({ ...editingSpot, difficulty: d as Spot['difficulty'] })}
                                                                className={`flex-1 py-2 rounded-lg text-xs font-bold border-2 ${editingSpot.difficulty === d ? 'border-primary bg-sky-50 text-sky-600' : 'border-slate-100 text-slate-400'}`}
                                                            >
                                                                {d}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="pt-4 border-t border-slate-100 space-y-3">
                                                {editError && (
                                                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{editError}</div>
                                                )}
                                                <Button
                                                    variant="primary"
                                                    size="lg"
                                                    loading={isSaving}
                                                    onClick={handleSaveEdit}
                                                    className="w-full"
                                                >
                                                    {t('spot.edit_save')}
                                                </Button>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Spot Preview Modal */}
            <AnimatePresence>
                {previewSpot && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[6000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
                        onClick={() => setPreviewSpot(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Header */}
                            <div className="p-6 border-b border-slate-200 flex justify-between items-start">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900">{previewSpot.name}</h2>
                                    <div className="flex items-center gap-2 mt-2">
                                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${previewSpot.type.includes('Dockstart') ? 'bg-sky-100 text-sky-700' :
                                            previewSpot.type.includes('Rockstart') ? 'bg-pink-100 text-pink-700' :
                                                'bg-teal-100 text-teal-700'
                                            }`}>
                                            {previewSpot.type.join(' • ')}
                                        </div>
                                        <span className="text-sm text-muted">
                                            {previewSpot.difficulty}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setPreviewSpot(null)}
                                    aria-label={t('modal.close')}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="flex-1 overflow-y-auto p-6">
                                {/* Photos Gallery */}
                                {previewSpot.image_urls && previewSpot.image_urls.length > 0 && (
                                    <div className="mb-6">
                                        <h3 className="font-bold text-text mb-3">{t('admin.photos').replace('{count}', String(previewSpot.image_urls.length))}</h3>
                                        <div className="relative rounded-xl overflow-hidden bg-slate-100 aspect-video">
                                            <img
                                                src={previewSpot.image_urls[currentPhotoIndex]}
                                                alt={`${previewSpot.name} - ${t('photo.alt').replace('{index}', String(currentPhotoIndex + 1))}`}
                                                className="w-full h-full object-cover"
                                            />

                                            {/* Navigation Arrows */}
                                            {previewSpot.image_urls.length > 1 && (
                                                <>
                                                    <button
                                                        onClick={() => setCurrentPhotoIndex(prev =>
                                                            prev > 0 ? prev - 1 : previewSpot.image_urls!.length - 1
                                                        )}
                                                        aria-label={t('photo.previous')}
                                                        className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
                                                    >
                                                        <ChevronLeft size={24} className="text-white" />
                                                    </button>
                                                    <button
                                                        onClick={() => setCurrentPhotoIndex(prev =>
                                                            prev < previewSpot.image_urls!.length - 1 ? prev + 1 : 0
                                                        )}
                                                        aria-label={t('photo.next')}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
                                                    >
                                                        <ChevronRight size={24} className="text-white" />
                                                    </button>
                                                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                                                        {currentPhotoIndex + 1} / {previewSpot.image_urls.length}
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        {/* Thumbnails */}
                                        {previewSpot.image_urls.length > 1 && (
                                            <div className="grid grid-cols-5 gap-2 mt-3">
                                                {previewSpot.image_urls.map((url, idx) => (
                                                    <div
                                                        key={idx}
                                                        onClick={() => setCurrentPhotoIndex(idx)}
                                                        className={`aspect-square rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${idx === currentPhotoIndex ? 'border-primary scale-105' : 'border-transparent hover:border-slate-300'
                                                            }`}
                                                    >
                                                        <img src={url} alt={t('photo.thumb_alt').replace('{index}', String(idx + 1))} className="w-full h-full object-cover" />
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Details Grid */}
                                <div className="grid grid-cols-2 gap-4 mb-6">
                                    <div className="bg-background rounded-xl p-4">
                                        <p className="text-xs text-muted mb-1">{t('spot.difficulty')}</p>
                                        <p className="font-bold text-slate-900">{previewSpot.difficulty}</p>
                                    </div>
                                    <div className="bg-background rounded-xl p-4 col-span-2">
                                        <p className="text-xs text-muted mb-1">{t('admin.coordinates')}</p>
                                        <p className="font-mono text-sm text-slate-900">
                                            {previewSpot.position[0].toFixed(6)}, {previewSpot.position[1].toFixed(6)}
                                        </p>
                                    </div>
                                </div>

                                {/* Description */}
                                <div className="mb-6">
                                    <h3 className="font-bold text-text mb-3">{t('spot.desc')}</h3>
                                    <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                                        {previewSpot.description}
                                    </p>
                                </div>
                            </div>

                            {/* Footer Actions */}
                            <div className="p-6 border-t border-slate-200 flex gap-3">
                                <Button
                                    variant="primary"
                                    size="md"
                                    className="flex-1"
                                    onClick={() => {
                                        onSpotSelect(previewSpot);
                                        setPreviewSpot(null);
                                    }}
                                >
                                    <MapPin size={18} />
                                    {t('admin.view_on_map')}
                                </Button>
                                {!previewSpot.is_approved && (
                                    <>
                                        <Button
                                            variant="danger"
                                            size="md"
                                            className="px-6 !bg-emerald-500 hover:!bg-emerald-600"
                                            onClick={() => {
                                                approveSpot(previewSpot.id).catch(() => Toast.show({ text: t('error.generic'), duration: 'short' }));
                                                setPreviewSpot(null);
                                            }}
                                        >
                                            <Check size={18} />
                                            {t('admin.approve')}
                                        </Button>
                                        <Button
                                            variant="danger"
                                            size="md"
                                            iconOnly
                                            aria-label={t('admin.delete')}
                                            className="px-6"
                                            onClick={() => {
                                                setSpotToDelete(previewSpot.id);
                                                setPreviewSpot(null);
                                            }}
                                        >
                                            <Trash2 size={18} />
                                        </Button>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Confirmation de suppression (D-05) — Modal light+center de l'app remplaçant le
                native confirm() du context. `deleteSpot` rethrow → Toast traduit en cas d'échec. */}
            <Modal isOpen={!!spotToDelete} onClose={() => setSpotToDelete(null)} surface="light" layout="center">
                <div className="text-center space-y-4">
                    <h3 className="text-xl font-bold text-text">{t('admin.delete_confirm.title')}</h3>
                    <p className="text-sm text-muted">{t('admin.delete_confirm.body')}</p>
                    <div className="flex flex-col gap-2 pt-2">
                        <Button
                            variant="danger"
                            size="lg"
                            className="w-full"
                            onClick={() => {
                                const id = spotToDelete;
                                setSpotToDelete(null);
                                if (id) deleteSpot(id).catch(() => Toast.show({ text: t('error.generic'), duration: 'short' }));
                            }}
                        >
                            {t('admin.delete_confirm.confirm')}
                        </Button>
                        <Button
                            variant="secondary"
                            size="lg"
                            className="w-full"
                            onClick={() => setSpotToDelete(null)}
                        >
                            {t('admin.delete_confirm.cancel')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
