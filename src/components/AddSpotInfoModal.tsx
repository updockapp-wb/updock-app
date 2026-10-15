import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/useLanguage';

interface AddSpotInfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    onContinue: () => void;
}

export default function AddSpotInfoModal({ isOpen, onClose, onContinue }: AddSpotInfoModalProps) {
    const { t } = useLanguage();

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-[#1c1c1e] text-white w-full max-w-sm rounded-4xl p-8 relative shadow-2xl overflow-hidden"
                    >
                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            aria-label={t('modal.close')}
                            className="absolute top-4 right-4 p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                        >
                            <X size={20} className="text-white/70" />
                        </button>

                        <h2 className="text-2xl font-bold mb-6">{t('add.info.title')}</h2>

                        <div className="space-y-6">
                            <div>
                                <h3 className="font-bold text-lg mb-1">{t('add.info.zoom_title')}</h3>
                                <p className="text-white/70 text-sm leading-relaxed">
                                    {t('add.info.zoom_desc')}
                                </p>
                            </div>

                            <div>
                                <h3 className="font-bold text-lg mb-1">{t('add.info.tap_title')}</h3>
                                <p className="text-white/70 text-sm leading-relaxed">
                                    {t('add.info.tap_desc')}
                                </p>
                            </div>

                            <div>
                                <h3 className="font-bold text-lg mb-1">{t('add.info.visibility_title')}</h3>
                                <p className="text-white/70 text-sm leading-relaxed">
                                    {t('add.info.visibility_desc')}
                                </p>
                            </div>

                            <div>
                                <h3 className="font-bold text-lg mb-1">{t('add.info.images_title')}</h3>
                                <p className="text-white/70 text-sm leading-relaxed">
                                    {t('add.info.images_desc')}
                                </p>
                            </div>

                            <div>
                                <h3 className="font-bold text-lg mb-1">{t('add.info.review_title')}</h3>
                                <p className="text-white/70 text-sm leading-relaxed">
                                    {t('add.info.review_desc')}
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={onContinue}
                            className="w-full mt-8 bg-primary hover:bg-sky-400 text-white font-bold py-4 rounded-2xl transition-all active:scale-[0.98]"
                        >
                            {t('add.info.continue')}
                        </button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
