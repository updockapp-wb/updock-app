#!/usr/bin/env node
/**
 * email-campaigns/generate.mjs
 *
 * Génère les emails de la campagne "cap des 100 spots" pour Updock.
 * - Interroge Supabase (clé service_role) pour dériver les chiffres réels.
 * - Vérifie le seuil de 100 spots validés (WARNING si non atteint, ne bloque pas).
 * - Construit les données par contributeur (ses spots + statut photo).
 * - Rend les 4 templates vers email-campaigns/output/ (gitignoré — contient de la PII).
 *
 * Aucune nouvelle dépendance : @supabase/supabase-js est déjà installé, fetch est natif Node.
 * Aucun envoi automatisé : Wandrille enverra les emails via son propre outil d'emailing.
 *
 * Usage : node email-campaigns/generate.mjs
 * Prérequis : VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY dans ./.env (ou l'environnement).
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, '..');
const TEMPLATES_DIR = join(__dirname, 'templates');
const OUTPUT_DIR = join(__dirname, 'output');
const STATIC_SPOTS_FILE = join(REPO_ROOT, 'src/data/spots.ts');

const SPOTS_THRESHOLD = 100;

// --- Chargement .env maison (zéro dépendance) ---------------------------------
// .env.local (gitignoré) d'abord : c'est là que vit SUPABASE_SERVICE_ROLE_KEY, car
// .env est versionné (Xcode Cloud en a besoin pour les VITE_*). Première valeur gagne.
function loadDotEnv() {
  for (const name of ['.env.local', '.env']) loadEnvFile(join(REPO_ROOT, name));
}

function loadEnvFile(envPath) {
  if (!existsSync(envPath)) return;
  const raw = readFileSync(envPath, 'utf8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    // Retirer les guillemets englobants éventuels
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

// --- Utilitaires --------------------------------------------------------------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Échappe une valeur pour un champ CSV (RFC 4180) : entoure de guillemets si la valeur
 *  contient une virgule, un guillemet ou un saut de ligne ; double les guillemets internes. */
function csvField(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'contributeur';
}

function prenomFromEmail(email) {
  if (!email) return 'rider';
  const local = email.split('@')[0] || 'rider';
  const first = local.split(/[._-]/)[0] || 'rider';
  return first.charAt(0).toUpperCase() + first.slice(1);
}

// --- Frontières pays (best-effort, bounding boxes) -----------------------------
// Copie synchronisée à la main depuis src/utils/countryFromCoords.ts, pour que le
// nombre de pays du broadcast corresponde EXACTEMENT à l'écran "Stats communauté"
// de l'app (même méthode, pas d'appel réseau). Si ce fichier source évolue,
// reporter le changement ici.
const COUNTRY_BOUNDS = [
  { code: 'CH', name: 'Switzerland', latMin: 45.8, latMax: 47.9, lngMin: 5.9, lngMax: 10.5 },
  { code: 'FR', name: 'France', latMin: 41.3, latMax: 51.1, lngMin: -5.2, lngMax: 9.6 },
  { code: 'ES', name: 'Spain', latMin: 35.9, latMax: 43.8, lngMin: -9.3, lngMax: 4.3 },
  { code: 'PT', name: 'Portugal', latMin: 36.9, latMax: 42.2, lngMin: -9.5, lngMax: -6.2 },
  { code: 'IT', name: 'Italy', latMin: 36.6, latMax: 47.1, lngMin: 6.6, lngMax: 18.5 },
  { code: 'DE', name: 'Germany', latMin: 47.3, latMax: 55.1, lngMin: 5.9, lngMax: 15.0 },
  { code: 'NL', name: 'Netherlands', latMin: 50.7, latMax: 53.6, lngMin: 3.3, lngMax: 7.2 },
  { code: 'BE', name: 'Belgium', latMin: 49.5, latMax: 51.5, lngMin: 2.5, lngMax: 6.4 },
  { code: 'GB', name: 'United Kingdom', latMin: 49.9, latMax: 60.9, lngMin: -8.2, lngMax: 1.8 },
  { code: 'GR', name: 'Greece', latMin: 34.8, latMax: 41.7, lngMin: 19.4, lngMax: 29.6 },
  { code: 'HR', name: 'Croatia', latMin: 42.4, latMax: 46.6, lngMin: 13.5, lngMax: 19.4 },
  { code: 'US', name: 'United States', latMin: 24.5, latMax: 49.4, lngMin: -125.0, lngMax: -66.9 },
  { code: 'AU', name: 'Australia', latMin: -43.6, latMax: -10.7, lngMin: 113.2, lngMax: 153.6 },
  { code: 'BR', name: 'Brazil', latMin: -33.7, latMax: 5.3, lngMin: -73.9, lngMax: -34.8 },
];

function getCountryCode(lat, lng) {
  for (const c of COUNTRY_BOUNDS) {
    if (lat >= c.latMin && lat <= c.latMax && lng >= c.lngMin && lng <= c.lngMax) return c.code;
  }
  return 'XX';
}

/** Nombre de pays réels distincts (le seau 'XX' = Other n'est pas compté). */
function countDistinctCountries(coords) {
  const codes = new Set();
  for (const { lat, lng } of coords) {
    if (lat == null || lng == null) continue;
    const code = getCountryCode(Number(lat), Number(lng));
    if (code !== 'XX') codes.add(code);
  }
  return codes.size;
}

// --- Spots statiques (seed) -----------------------------------------------------
// L'app additionne ces spots de démo (src/data/spots.ts) aux spots DB validés pour
// son compteur "Total Spots" (CommunityStatsScreen.tsx) — on fait pareil ici pour
// que {{nb_spots}} corresponde à ce que la communauté voit réellement dans l'app.
function loadStaticSpots() {
  try {
    const src = readFileSync(STATIC_SPOTS_FILE, 'utf8');
    const positions = [...src.matchAll(/position:\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/g)].map(
      (m) => ({ lat: Number(m[1]), lng: Number(m[2]) })
    );
    return positions;
  } catch (err) {
    console.warn(
      `⚠️  Impossible de lire les spots statiques (${STATIC_SPOTS_FILE}): ${err.message}. nb_spots sera sous-évalué par rapport à l'app.`
    );
    return [];
  }
}

/** Retire le bloc d'en-tête doc (objet suggéré + liste des placeholders) des templates .txt,
 *  délimité par une ligne "---" seule. Les templates .html utilisent un vrai commentaire HTML
 *  <!-- --> à la place, qui ne s'affiche déjà pas dans un client mail. */
function stripDocHeader(str) {
  const match = str.match(/^[\s\S]*?\n---\n(\n)?([\s\S]*)$/);
  return match ? match[2] : str;
}

/** Remplace {{key}} par data[key] (chaîne vide si absent). */
function renderTemplate(str, data) {
  return str.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_, key) => {
    const v = data[key];
    return v === undefined || v === null ? '' : String(v);
  });
}

// --- Rendu de la liste des spots (HTML + texte) -------------------------------
function renderSpotListHtml(spots) {
  return spots
    .map((s) => {
      const badge = s.hasPhoto ? '📷 photo(s)' : '⚠️ sans photo';
      return `<li style="margin-bottom:6px;"><strong>${escapeHtml(s.name || 'Spot sans nom')}</strong> — ${badge}</li>`;
    })
    .join('\n                ');
}

function renderSpotListText(spots) {
  return spots
    .map((s) => {
      const badge = s.hasPhoto ? '📷 photo(s)' : '⚠️ sans photo';
      return `  • ${s.name || 'Spot sans nom'} — ${badge}`;
    })
    .join('\n');
}

// --- Main ---------------------------------------------------------------------
async function main() {
  loadDotEnv();

  const url = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    console.error('❌ VITE_SUPABASE_URL manquant. Ajoutez-le dans ./.env (voir .env.example).');
    process.exit(1);
  }
  if (!serviceRoleKey) {
    console.error(
      '❌ SUPABASE_SERVICE_ROLE_KEY manquant.\n' +
        '   Récupérez la clé : Supabase Dashboard -> Project Settings -> API -> "service_role" secret.\n' +
        '   Ajoutez ensuite dans ./.env : SUPABASE_SERVICE_ROLE_KEY=<la clé>\n' +
        '   (voir email-campaigns/README.md — cette clé est requise pour lire les emails des contributeurs).'
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceRoleKey, { auth: { persistSession: false } });

  // 1. Spots validés uniquement
  const { data: spots, error: spotsError } = await supabase
    .from('spots')
    .select('id, name, image_urls, is_approved, user_id, lat, lng')
    .eq('is_approved', true);
  if (spotsError) {
    console.error(`❌ Erreur lecture spots : ${spotsError.message}`);
    process.exit(1);
  }

  // nb_spots = spots DB validés + spots de démo statiques, comme CommunityStatsScreen.tsx
  // (dbCount + staticSpots.length) — sinon ce chiffre ne correspond pas à ce que la
  // communauté voit dans l'onglet Stats de l'app.
  const staticSpots = loadStaticSpots();
  const nb_spots_db = spots.length;
  const nb_spots = nb_spots_db + staticSpots.length;
  const seuilAtteint = nb_spots >= SPOTS_THRESHOLD;
  if (!seuilAtteint) {
    console.warn(
      `⚠️  Seuil non atteint : ${nb_spots}/${SPOTS_THRESHOLD} spots (${nb_spots_db} DB validés + ${staticSpots.length} spots de démo) — script exécuté quand même en mode aperçu.`
    );
  }

  // 3. Profils : id -> display_name
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name');
  if (profilesError) {
    console.error(`❌ Erreur lecture profiles : ${profilesError.message}`);
    process.exit(1);
  }
  const displayNameById = new Map();
  for (const p of profiles) displayNameById.set(p.id, p.display_name || null);

  // 4. Emails via auth.admin.listUsers (paginé)
  const emailById = new Map();
  let page = 1;
  const perPage = 1000;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { data: usersPage, error: usersError } = await supabase.auth.admin.listUsers({ page, perPage });
    if (usersError) {
      console.error(`❌ Erreur lecture auth.users : ${usersError.message}`);
      process.exit(1);
    }
    const users = usersPage?.users || [];
    for (const u of users) emailById.set(u.id, u.email || null);
    if (users.length < perPage) break;
    page += 1;
  }

  // Destinataires du broadcast : tous les riders inscrits (table profiles) avec un email
  // résolu via auth.users. C'est la liste complète à qui envoyer l'email annonce, distincte
  // des "contributeurs" (qui n'ont ajouté qu'un sous-ensemble des spots).
  const broadcastRecipients = [];
  for (const p of profiles) {
    const email = emailById.get(p.id) || null;
    if (email) {
      broadcastRecipients.push({ user_id: p.id, email, prenom: p.display_name || prenomFromEmail(email) });
    }
  }
  const missingEmailCount = profiles.length - broadcastRecipients.length;
  if (missingEmailCount > 0) {
    console.warn(
      `⚠️  ${missingEmailCount} profil(s) sans email résolu (compte auth introuvable) — exclus de la liste destinataires broadcast.`
    );
  }

  // Calculs broadcast
  // nb_riders = total riders inscrits (table profiles), comme "Total Users" dans
  // CommunityStatsScreen.tsx — c'est CE chiffre qui correspond à ce que Wandrille voit
  // dans l'app (67), pas le nombre de contributeurs (qui n'ont ajouté qu'un sous-ensemble
  // des spots). nb_contributeurs reste calculé séparément pour contributors.json.
  const nb_riders = profiles.length;
  const distinctUserIds = new Set(spots.map((s) => s.user_id).filter(Boolean));
  const nb_contributeurs = distinctUserIds.size;

  // nb_pays : coords DB + coords statiques, même méthode locale que l'app (bounding boxes,
  // pas d'appel réseau) pour matcher exactement l'écran Stats.
  const seenCoords = new Set();
  const distinctCoords = [];
  for (const { lat, lng } of [...spots, ...staticSpots]) {
    if (lat == null || lng == null) continue;
    const key = `${Number(lat).toFixed(2)},${Number(lng).toFixed(2)}`;
    if (seenCoords.has(key)) continue;
    seenCoords.add(key);
    distinctCoords.push({ lat, lng });
  }
  const nb_pays = countDistinctCountries(distinctCoords);

  // Données par contributeur
  const spotsByUser = new Map();
  for (const s of spots) {
    if (!s.user_id) continue;
    const hasPhoto = Array.isArray(s.image_urls) && s.image_urls.length > 0;
    if (!spotsByUser.has(s.user_id)) spotsByUser.set(s.user_id, []);
    spotsByUser.get(s.user_id).push({ name: s.name, hasPhoto });
  }

  const contributors = [];
  for (const [user_id, userSpots] of spotsByUser.entries()) {
    const email = emailById.get(user_id) || null;
    const displayName = displayNameById.get(user_id);
    const prenom = displayName || prenomFromEmail(email);
    const nb_spots_sans_photo = userSpots.filter((s) => !s.hasPhoto).length;
    contributors.push({
      user_id,
      email,
      prenom,
      spots: userSpots,
      nb_spots_perso: userSpots.length,
      nb_spots_sans_photo,
    });
  }

  // --- Chargement des templates ---
  const tplBroadcastHtml = readFileSync(join(TEMPLATES_DIR, 'broadcast.html'), 'utf8');
  const tplBroadcastTxt = stripDocHeader(readFileSync(join(TEMPLATES_DIR, 'broadcast.txt'), 'utf8'));
  const tplPersoHtml = readFileSync(join(TEMPLATES_DIR, 'personalized.html'), 'utf8');
  const tplPersoTxt = stripDocHeader(readFileSync(join(TEMPLATES_DIR, 'personalized.txt'), 'utf8'));

  // --- Préparation dossier output (nettoyé à chaque run) ---
  if (existsSync(OUTPUT_DIR)) rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(join(OUTPUT_DIR, 'personalized'), { recursive: true });

  // --- Rendu broadcast (une fois) ---
  const blocPaysHtml =
    nb_pays > 0
      ? `<p style="margin:0 0 16px 0; font-size:16px; line-height:1.6;">Ces spots couvrent <strong>${nb_pays} pays</strong>.</p>`
      : '';
  const blocPaysTxt = nb_pays > 0 ? `  ${nb_pays} pays couverts\n` : '';

  const broadcastData = {
    nb_spots,
    nb_riders,
    app_store_url: '{{app_store_url}}',
    play_store_url: '{{play_store_url}}',
  };
  writeFileSync(
    join(OUTPUT_DIR, 'broadcast.html'),
    renderTemplate(tplBroadcastHtml, { ...broadcastData, bloc_pays: blocPaysHtml })
  );
  writeFileSync(
    join(OUTPUT_DIR, 'broadcast.txt'),
    renderTemplate(tplBroadcastTxt, { ...broadcastData, bloc_pays: blocPaysTxt })
  );

  // --- Rendu personnalisé (par contributeur) ---
  let generatedCount = 0;
  const usedSlugs = new Map();
  const mailMergeRows = [];
  for (const c of contributors) {
    const blocSansPhotoHtml =
      c.nb_spots_sans_photo > 0
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 16px 0;"><tr><td style="padding:14px 16px; background-color:#fff7ed; border-radius:12px; font-size:15px; line-height:1.6; color:#9a3412;"><strong>${c.nb_spots_sans_photo} de tes spots n'ont pas encore de photo.</strong> Une photo aide les autres utilisateurs à repérer le spot et à savoir à quoi s'attendre sur place.</td></tr></table>`
        : '';
    const blocSansPhotoTxt =
      c.nb_spots_sans_photo > 0
        ? `${c.nb_spots_sans_photo} de tes spots n'ont pas encore de photo. Une photo aide les autres utilisateurs à repérer le spot et à savoir à quoi s'attendre sur place.\n`
        : '';

    const persoData = {
      prenom: c.prenom,
      nb_spots_perso: c.nb_spots_perso,
      nb_spots_sans_photo: c.nb_spots_sans_photo,
      app_store_url: '{{app_store_url}}',
      play_store_url: '{{play_store_url}}',
    };

    const htmlOut = renderTemplate(tplPersoHtml, {
      ...persoData,
      liste_spots: renderSpotListHtml(c.spots),
      bloc_sans_photo: blocSansPhotoHtml,
    });
    const txtOut = renderTemplate(tplPersoTxt, {
      ...persoData,
      liste_spots: renderSpotListText(c.spots),
      bloc_sans_photo: blocSansPhotoTxt,
    });

    // Slug de fichier unique et stable
    let base = slugify(c.email || c.prenom || c.user_id);
    const count = usedSlugs.get(base) || 0;
    usedSlugs.set(base, count + 1);
    const slug = count === 0 ? base : `${base}-${count + 1}`;

    writeFileSync(join(OUTPUT_DIR, 'personalized', `${slug}.html`), htmlOut);
    writeFileSync(join(OUTPUT_DIR, 'personalized', `${slug}.txt`), txtOut);
    generatedCount += 1;

    // Ligne pour l'import "mail merge" dans un outil d'emailing (Brevo, Mailchimp, YAMM...) :
    // un contact par ligne, avec les blocs déjà rendus en attributs personnalisés.
    mailMergeRows.push({
      EMAIL: c.email || '',
      PRENOM: c.prenom,
      NB_SPOTS_PERSO: c.nb_spots_perso,
      NB_SPOTS_SANS_PHOTO: c.nb_spots_sans_photo,
      LISTE_SPOTS_HTML: renderSpotListHtml(c.spots),
      LISTE_SPOTS_TEXT: renderSpotListText(c.spots),
      BLOC_SANS_PHOTO_HTML: blocSansPhotoHtml,
      BLOC_SANS_PHOTO_TEXT: blocSansPhotoTxt,
    });
  }

  // --- CSV mail merge (import direct dans un outil d'emailing) ---
  const mailMergeHeader = [
    'EMAIL',
    'PRENOM',
    'NB_SPOTS_PERSO',
    'NB_SPOTS_SANS_PHOTO',
    'LISTE_SPOTS_HTML',
    'LISTE_SPOTS_TEXT',
    'BLOC_SANS_PHOTO_HTML',
    'BLOC_SANS_PHOTO_TEXT',
  ];
  const mailMergeCsv = [
    mailMergeHeader.join(','),
    ...mailMergeRows.map((row) => mailMergeHeader.map((key) => csvField(row[key])).join(',')),
  ].join('\n');
  writeFileSync(join(OUTPUT_DIR, 'personalized-contacts.csv'), mailMergeCsv + '\n');

  // --- Liste des destinataires broadcast (CSV + emails BCC prêts à coller) ---
  writeFileSync(
    join(OUTPUT_DIR, 'broadcast-recipients.csv'),
    'EMAIL,PRENOM\n' +
      broadcastRecipients.map((r) => `${csvField(r.email)},${csvField(r.prenom)}`).join('\n') +
      '\n'
  );
  writeFileSync(join(OUTPUT_DIR, 'broadcast-recipients-bcc.txt'), broadcastRecipients.map((r) => r.email).join(', '));

  // --- Dump contributors.json (vérification) ---
  writeFileSync(
    join(OUTPUT_DIR, 'contributors.json'),
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        nb_spots,
        nb_spots_db,
        nb_spots_static: staticSpots.length,
        seuil_atteint: seuilAtteint,
        nb_riders,
        nb_contributeurs,
        nb_pays,
        contributors,
      },
      null,
      2
    )
  );

  // --- Récap console ---
  console.log('\n─────────── Récapitulatif campagne emails ───────────');
  console.log(`  Spots (total, comme l'app) : ${nb_spots} (${nb_spots_db} DB validés + ${staticSpots.length} démo)`);
  console.log(`  Seuil ${SPOTS_THRESHOLD} spots             : ${seuilAtteint ? '✅ atteint' : '⚠️  NON atteint'}`);
  console.log(`  Riders inscrits            : ${nb_riders}`);
  console.log(`  ...dont contributeurs      : ${nb_contributeurs} (ont ajouté ≥1 spot validé)`);
  console.log(`  Pays couverts              : ${nb_pays}`);
  console.log(`  Emails perso générés       : ${generatedCount}`);
  console.log(`  Destinataires broadcast    : ${broadcastRecipients.length}${missingEmailCount > 0 ? ` (${missingEmailCount} sans email exclus)` : ''}`);
  console.log(`  Sorties                : email-campaigns/output/`);
  console.log('──────────────────────────────────────────────────────\n');
  console.log('ℹ️  Pensez à remplacer {{app_store_url}} et {{play_store_url}} par les vraies URLs avant envoi.');
}

main().catch((err) => {
  console.error(`❌ Échec inattendu : ${err.stack || err.message}`);
  process.exit(1);
});
