# Phase 3: Fluidité au démarrage & release - Discussion Log

> Pour référence humaine seulement. Les agents lisent 03-CONTEXT.md.

**Date:** 2026-10-15
**Format :** discussion compressée (4 décisions en une seule question groupée, pas de sélection de zones ni de deep-dive), à la demande implicite de l'utilisateur après la Phase 2 jugée trop lourde.

| Sujet | Options | Choix |
|---|---|---|
| Mesure avant/après | Légère (chrono carte prête + ressenti) / Protocole complet FPS / Ressenti seul | **Légère** |
| Compromis visuel | Différer le relief / Retirer le relief sur mobile / Décider après mesure | **Différer le relief** (globe conservé) |
| Mapbox v3 | Non pas maintenant / Oui dans cette phase | **Non** |
| Android | iOS seul / Trouver un appareil / Publier sans recette device | **Publier sans recette device** (compilation + émulateur) |

## Notes
- Constat pendant le scout : le cache local des spots (FLUID-03) existe déjà ; il reste à le vérifier.
- Pas de SDK Android ni d'adb sur la machine : il faudra l'installer pour compiler l'AAB et lancer l'émulateur.
