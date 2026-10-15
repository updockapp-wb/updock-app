# Phase 2: Review complète du code - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-15
**Phase:** 02-review-complete-du-code
**Areas discussed:** Bugs croisés pendant la review, Stats pays, Design system

Mode : discussion condensée. Selon la préférence d'autonomie de l'utilisateur, une seule question regroupée a été posée, sur les 3 choix qui relèvent du produit. Le reste a été décidé par Claude et annoncé avant la question.

---

## Bugs croisés pendant la review

| Option | Description | Selected |
|--------|-------------|----------|
| Oui, s'ils sont petits (Recommandé) | Corrigés si la correction est locale et sans risque ; ce qui demande une décision produit est reporté avec sa raison | ✓ |
| Non, tout reporter | Aucun changement de comportement, chaque bug consigné « reporté » | |

**User's choice:** Oui, s'ils sont petits

---

## Stats pays

| Option | Description | Selected |
|--------|-------------|----------|
| Frontières réelles en local (Recommandé) | Point-dans-pays sur frontières simplifiées chargées à l'ouverture de l'écran Stats, sans réseau, noms FR/EN | ✓ |
| Pays stocké en base | Colonne pays remplie à la soumission, avec rattrapage des spots existants ; touche la base de production | |
| Étendre les rectangles | Ajouter des pays à la liste actuelle ; reste approximatif | |

**User's choice:** Frontières réelles en local

---

## Design system

| Option | Description | Selected |
|--------|-------------|----------|
| Aligner sur l'existant (Recommandé) | Tokens et 5 composants maîtres actuels, aucun nouveau composant | ✓ |
| Autoriser un nouveau composant | Création d'un composant maître si la duplication touche 3 endroits ou plus | |

**User's choice:** Aligner sur l'existant

---

## Claude's Discretion

Décisions annoncées à l'utilisateur avant la question, sans objection :
- un plan par zone, qui relit puis corrige dans la foulée ;
- un relevé unique `02-REVIEW-LOG.md` ;
- les mesures avant/après faites dans le navigateur ;
- les dossiers générés ajoutés aux fichiers ignorés par le lint ;
- aucune modification du globe, du relief ni du chargement initial de la carte (réservés à la Phase 3) ;
- la recette sur iPhone, avec la réserve Android maintenue.

Points laissés ouverts pour le planning : la source GeoJSON et la simplification des frontières, le cas « pays introuvable », le sort de `email-campaigns/`, le seuil d'un « petit bug ».

## Deferred Ideas

- Perf carte au démarrage → Phase 3
- Pays stocké en base → écarté pour cette phase
- Nouveaux composants maîtres du DS → hors milestone
