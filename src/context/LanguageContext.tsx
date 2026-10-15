import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';

import fr from '../translations/fr.json';
import en from '../translations/en.json';
import { LanguageContext } from './useLanguage';

type Language = 'fr' | 'en';

const dictionaries: Record<Language, Record<string, string>> = { fr, en };

export interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState<Language>(() => {
        const saved = localStorage.getItem('updock_language');
        // Une valeur inconnue (stockage corrompu) donnerait un dictionnaire `undefined` et ferait
        // planter t() dans toute l'app : on retombe sur le français par défaut.
        return saved === 'fr' || saved === 'en' ? saved : 'fr'; // Default to French
    });

    useEffect(() => {
        localStorage.setItem('updock_language', language);
    }, [language]);

    // `t` est consommé par presque tous les composants : stable tant que la langue ne change pas.
    // Le repli `|| key` est un invariant (une clé absente s'affiche telle quelle, jamais vide).
    const t = useCallback((key: string): string => {
        return dictionaries[language][key] || key;
    }, [language]);

    // setLanguage est un setter React, stable par construction.
    const value = useMemo(() => ({ language, setLanguage, t }), [language, t]);

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
}
