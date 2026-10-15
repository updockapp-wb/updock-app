// E-mail du compte administrateur. Sert uniquement à l'affichage (rangée Admin du profil,
// bouton d'édition d'une fiche) ; l'autorité est la RLS (`admin_permissions.sql`,
// `004_spot_owner_update.sql`), qui compare `auth.jwt() ->> 'email'` côté base.
export const ADMIN_EMAIL = 'updock.app@gmail.com';
