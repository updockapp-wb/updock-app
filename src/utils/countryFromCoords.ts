export interface CountryLookup {
    /** Code ISO 3166-1 alpha-2 du pays qui contient le point, ou `null` (pleine mer). */
    codeAt(lat: number, lng: number): string | null;
    /** Nom anglais fourni par country-coder (repli si `Intl.DisplayNames` manque). */
    englishName(code: string): string | undefined;
}

// Rattachement point → pays chargé à la demande (D-05/D-06) : country-coder embarque ses
// frontières (~620 kB minifié), donc il vit dans un chunk séparé chargé seulement à
// l'ouverture de l'écran Stats. Ce fichier est importé statiquement par le bundle initial
// (Profile → CommunityStatsScreen) : aucun import statique de valeur du paquet ici ni ailleurs.
export async function loadCountryLookup(): Promise<CountryLookup> {
    const cc = await import('@rapideditor/country-coder');
    return {
        // ATTENTION : country-coder attend [longitude, latitude] alors que
        // Spot.position vaut [lat, lng] (Piège 2) — l'erreur serait silencieuse.
        codeAt: (lat, lng) => cc.iso1A2Code([lng, lat]),
        englishName: (code) => cc.feature(code)?.properties.nameEn,
    };
}

/**
 * Nom du pays dans la langue de l'app. `Intl.DisplayNames` manque sur les vieilles
 * WebView Android (Piège 4) : repli sur le nom anglais de country-coder, puis le code.
 */
export function countryName(code: string, language: 'fr' | 'en', fallbackEn?: string): string {
    try {
        if (typeof Intl.DisplayNames === 'function') {
            const name = new Intl.DisplayNames([language], { type: 'region' }).of(code);
            if (name && name !== code) return name;
        }
    } catch {
        // Code ou langue refusés par le moteur : on passe au repli.
    }
    return fallbackEn ?? code;
}

// Appelé uniquement avec un code renvoyé par country-coder (jamais pour un pays introuvable).
export function countryCodeToFlag(code: string): string {
    return code
        .toUpperCase()
        .split('')
        .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
        .join('');
}
