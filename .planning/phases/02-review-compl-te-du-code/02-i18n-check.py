#!/usr/bin/env python3
"""Contrôle i18n de la Phase 02 (bibliothèque standard uniquement).

Usage (depuis la racine du dépôt ou n'importe où) :
    python3 .planning/phases/02-review-compl-te-du-code/02-i18n-check.py contract
    python3 .planning/phases/02-review-compl-te-du-code/02-i18n-check.py final

Modes :
- contract (posé par 02-02) : JSON valides ; set(fr) == set(en) ; les 29 clés du
  contrat présentes ; `modal.close` présente ; aucune des 21 clés mortes ;
  jetons {query} / {count} / {index} présents dans les deux langues.
- final (clôture 02-08) : tout `contract` sauf la présence obligatoire des
  29 clés, plus : clés utilisées dans src/ (t('…') / t("…"), fichiers .ts/.tsx)
  ⊆ clés de fr ; clés de fr ⊆ clés utilisées (aucune clé morte) ; aucun appel
  t( suivi d'un backtick ou d'un identifiant (clé dynamique) dans src/.

Code de sortie 0 si tout passe, 1 sinon (avec la liste des écarts).
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
TRANSLATIONS = ROOT / "src" / "translations"
SRC = ROOT / "src"

# Les 29 clés ajoutées par le contrat i18n de la phase (02-02).
CONTRACT_KEYS = [
    "add.photo",
    "add.max_photos",
    "add.info.title",
    "add.info.zoom_title",
    "add.info.zoom_desc",
    "add.info.tap_title",
    "add.info.tap_desc",
    "add.info.visibility_title",
    "add.info.visibility_desc",
    "add.info.images_title",
    "add.info.images_desc",
    "add.info.review_title",
    "add.info.review_desc",
    "add.info.continue",
    "search.cancel",
    "search.hint",
    "search.no_results",
    "spot.photos",
    "spot.view_photos",
    "spot.no_photos",
    "profile.beta",
    "profile.spots_added",
    "profile.logout",
    "community_stats.riders_count",
    "community_stats.unknown_country",
    "admin.photos",
    "photo.alt",
    "photo.thumb_alt",
    "nav.add_spot",
]

# Clé conservée par décision orchestrateur n°6 (réutilisée par les plans de zone).
KEPT_KEYS = ["modal.close"]

# Les 21 clés mortes retirées par 02-02.
DEAD_KEYS = [
    "add.btn_photos",
    "add.photo_change",
    "fav.view",
    "filters.difficulty",
    "landing.get_started",
    "landing.riders_only",
    "landing.subtitle",
    "landing.title",
    "limit.favs",
    "limit.spots",
    "map.add",
    "map.filter",
    "profile.title",
    "profile.upload_photo",
    "review.avg_rating",
    "review.confirm_delete",
    "review.tab",
    "spot.edit_add_photo",
    "spot.edit_delete_photo",
    "spot.photos_login_required",
    "spot.type",
]

# Exceptions : clés mortes volontairement conservées (aucune à ce jour).
DEAD_KEY_EXCEPTIONS: list[str] = []

# Jetons à remplacer côté composant par .replace('{token}', …).
TOKENS = {
    "search.no_results": "{query}",
    "spot.view_photos": "{count}",
    "admin.photos": "{count}",
    "photo.alt": "{index}",
    "photo.thumb_alt": "{index}",
}

USED_KEY_RE = re.compile(r"\bt\(\s*['\"]([^'\"]+)['\"]")
DYNAMIC_CALL_RE = re.compile(r"\bt\(\s*[`A-Za-z_$]")


def load(lang, errors):
    path = TRANSLATIONS / f"{lang}.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        errors.append(f"{path.relative_to(ROOT)} illisible ou JSON invalide : {exc}")
        return None
    if not isinstance(data, dict) or not all(isinstance(v, str) for v in data.values()):
        errors.append(f"{path.relative_to(ROOT)} n'est pas un objet plat clé → chaîne")
        return None
    return data


def check_common(fr, en, errors, require_contract):
    only_fr = sorted(set(fr) - set(en))
    only_en = sorted(set(en) - set(fr))
    if only_fr:
        errors.append(f"clés présentes en fr seulement : {only_fr}")
    if only_en:
        errors.append(f"clés présentes en en seulement : {only_en}")

    required = list(KEPT_KEYS)
    if require_contract:
        required += CONTRACT_KEYS
    for lang, d in (("fr", fr), ("en", en)):
        missing = [k for k in required if k not in d]
        if missing:
            errors.append(f"{lang} : clés requises absentes : {missing}")
        dead = [k for k in DEAD_KEYS if k in d and k not in DEAD_KEY_EXCEPTIONS]
        if dead:
            errors.append(f"{lang} : clés mortes encore présentes : {dead}")
        for key, token in TOKENS.items():
            if key in d and token not in d[key]:
                errors.append(f"{lang} : '{key}' ne contient pas le jeton {token}")


def scan_sources():
    used = set()
    dynamic = []
    for path in sorted(SRC.rglob("*")):
        if path.suffix not in (".ts", ".tsx") or not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")
        used.update(USED_KEY_RE.findall(text))
        for m in DYNAMIC_CALL_RE.finditer(text):
            line = text.count("\n", 0, m.start()) + 1
            dynamic.append(f"{path.relative_to(ROOT)}:{line}")
    return used, dynamic


def check_final(fr, errors):
    used, dynamic = scan_sources()
    unknown = sorted(used - set(fr))
    unused = sorted(set(fr) - used)
    if unknown:
        errors.append(f"clés utilisées dans src/ mais absentes de fr : {unknown}")
    if unused:
        errors.append(f"clés de fr jamais utilisées dans src/ (mortes) : {unused}")
    if dynamic:
        errors.append(f"appels t( avec clé dynamique : {dynamic}")
    return used


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 1 or argv[0] not in ("contract", "final"):
        print("usage : 02-i18n-check.py contract|final", file=sys.stderr)
        return 2
    mode = argv[0]
    errors = []
    fr = load("fr", errors)
    en = load("en", errors)
    if fr is not None and en is not None:
        check_common(fr, en, errors, require_contract=(mode == "contract"))
        if mode == "final":
            check_final(fr, errors)

    if errors:
        print(f"i18n {mode} : ÉCHEC ({len(errors)} écart(s))")
        for e in errors:
            print(f"  - {e}")
        return 1
    print(f"i18n {mode} : OK ({len(fr)} clés fr = {len(en)} clés en)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
