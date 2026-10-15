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
| Avant  |              |                       |                       |                                 |          |
| Après  |              |                       |                       |                                 |          |

## 2. Cache des spots (FLUID-03)

### Observation à la baseline

### Vérification après

## 3. Release 1.3.0

(rempli par le plan 03-03)
