# 03-RELEVE — Fluidité au démarrage & release 1.3.0

## 1. Mesures avant/après

iPhone uniquement, pas d'appareil Android (D-03, D-08).

Protocole :
1. Build installé par `scripts/install-device.sh` (configuration Debug, console JS relayée sur la sortie native).
2. iPhone déverrouillé, posé, sans interaction pendant les mesures.
3. 3 lancements à froid via `xcrun devicectl device process launch --console --terminate-existing --device <UDID> com.updock.app.wandrille`, extraction des lignes `[perf] map-load <n>ms` et `[perf] map-idle <n>ms`.
4. Médianes de map-load et map-idle, plus verdict ressenti de l'utilisateur sur le zoom/pan des premières secondes, sur l'échelle « fluide / quelques saccades / saccades nettes ».

| Mesure | Build (hash) | map-load médiane (ms) | map-idle médiane (ms) | Ressenti zoom/pan (utilisateur) | Remarque |
|--------|--------------|-----------------------|-----------------------|---------------------------------|----------|
| Avant  | 4ed55e0      | 949                   | 4459                  | fluide (« ça me paraît bien, même plus rapide qu'avant ») | map-idle bruts : 4769 / 949 / 4459 ms (map-load bruts : 1109 / 949 / 815 ms). Au lancement 2, idle est survenu dès le load (949 ms). Globe, fog et relief actifs. |
| Après  |              |                       |                       |                                 |          |

## 2. Cache des spots (FLUID-03)

### Observation à la baseline

Cache OK : aucun défaut de chargement, de clignotement ni de doublon des spots signalé au relancement (« ça me paraît bien »).

Artefact signalé, hors cache : transition des clusters au zoom. Quand un cluster se divise (ex. « 11 » qui devient « 8 » et « 3 »), le compteur de l'ancien cluster (« 11 ») reste visible un court instant après l'apparition des clusters enfants, puis disparaît. Verbatim : « le 11 est encore présent quand 8 et 3 sont créés pendant un tout petit instant […] C'est pas gênant, gênant, mais […] si c'est modifiable vas-y ».

Cause probable : fondu par défaut (~300 ms) des couches symbol de mapbox-gl (`fadeDuration`), alors que les cercles changent instantanément. Correction prévue dans le plan 03-02 (`fadeDuration={0}` sur `<Map>`), à vérifier visuellement par l'utilisateur à la recette Après.

### Vérification après

## 3. Release 1.3.0

(rempli par le plan 03-03)
