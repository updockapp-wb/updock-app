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

const SPOTS_THRESHOLD = 100;

// --- Chargement .env maison (zéro dépendance) ---------------------------------
function loadDotEnv() {
  const envPath = join(REPO_ROOT, '.env');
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

// --- Reverse geocoding best-effort (pays) -------------------------------------
async function countCountries(coords, mapboxToken) {
  if (!mapboxToken || coords.length === 0) return undefined;
  const countries = new Set();
  try {
    for (const { lat, lng } of coords) {
      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?types=country&limit=1&access_token=${mapboxToken}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      const feat = json?.features?.[0];
      const code = feat?.properties?.short_code || feat?.text;
      if (code) countries.add(String(code).toLowerCase());
    }
  } catch (err) {
    console.warn(`⚠️  Reverse-geocoding pays ignoré (${err.message}).`);
    return undefined;
  }
  return countries.size > 0 ? countries.size : undefined;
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
  const mapboxToken = process.env.VITE_MAPBOX_TOKEN;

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

  const nb_spots = spots.length;
  const seuilAtteint = nb_spots >= SPOTS_THRESHOLD;
  if (!seuilAtteint) {
    console.warn(
      `⚠️  Seuil non atteint : ${nb_spots}/${SPOTS_THRESHOLD} spots validés — script exécuté quand même en mode aperçu.`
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

  // Calculs broadcast
  const distinctUserIds = new Set(spots.map((s) => s.user_id).filter(Boolean));
  const nb_contributeurs = distinctUserIds.size;

  // nb_pays best-effort (coords distinctes arrondies)
  const seenCoords = new Set();
  const distinctCoords = [];
  for (const s of spots) {
    if (s.lat == null || s.lng == null) continue;
    const key = `${Number(s.lat).toFixed(2)},${Number(s.lng).toFixed(2)}`;
    if (seenCoords.has(key)) continue;
    seenCoords.add(key);
    distinctCoords.push({ lat: s.lat, lng: s.lng });
  }
  const nb_pays = await countCountries(distinctCoords, mapboxToken);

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
    nb_pays !== undefined
      ? `<p style="margin:0 0 16px 0; font-size:16px; line-height:1.6;">Et vos spots couvrent déjà <strong>${nb_pays} pays</strong> 🌍</p>`
      : '';
  const blocPaysTxt = nb_pays !== undefined ? `  🌍  ${nb_pays} pays couverts\n` : '';

  const broadcastData = {
    nb_spots,
    nb_contributeurs,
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
  for (const c of contributors) {
    const blocSansPhotoHtml =
      c.nb_spots_sans_photo > 0
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 16px 0;"><tr><td style="padding:14px 16px; background-color:#fff7ed; border-radius:12px; font-size:15px; line-height:1.6; color:#9a3412;">📸 <strong>${c.nb_spots_sans_photo} de tes spots n'ont pas encore de photo.</strong> Une photo aide énormément les autres riders à repérer le spot et à savoir à quoi s'attendre — ça ne prend qu'une minute depuis l'app 🙏</td></tr></table>`
        : '';
    const blocSansPhotoTxt =
      c.nb_spots_sans_photo > 0
        ? `📸 ${c.nb_spots_sans_photo} de tes spots n'ont pas encore de photo. Une photo aide énormément les autres riders à repérer le spot — ça ne prend qu'une minute depuis l'app 🙏\n`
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
  }

  // --- Dump contributors.json (vérification) ---
  writeFileSync(
    join(OUTPUT_DIR, 'contributors.json'),
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        nb_spots,
        seuil_atteint: seuilAtteint,
        nb_contributeurs,
        nb_pays: nb_pays ?? null,
        contributors,
      },
      null,
      2
    )
  );

  // --- Récap console ---
  console.log('\n─────────── Récapitulatif campagne emails ───────────');
  console.log(`  Spots validés          : ${nb_spots}`);
  console.log(`  Seuil ${SPOTS_THRESHOLD} spots         : ${seuilAtteint ? '✅ atteint' : '⚠️  NON atteint'}`);
  console.log(`  Contributeurs distincts: ${nb_contributeurs}`);
  console.log(`  Pays couverts          : ${nb_pays !== undefined ? nb_pays : 'n/a (Mapbox indisponible)'}`);
  console.log(`  Emails perso générés   : ${generatedCount}`);
  console.log(`  Sorties                : email-campaigns/output/`);
  console.log('──────────────────────────────────────────────────────\n');
  console.log('ℹ️  Pensez à remplacer {{app_store_url}} et {{play_store_url}} par les vraies URLs avant envoi.');
}

main().catch((err) => {
  console.error(`❌ Échec inattendu : ${err.stack || err.message}`);
  process.exit(1);
});
