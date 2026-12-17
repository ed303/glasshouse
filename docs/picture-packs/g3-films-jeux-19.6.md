# LG G3 · Films et jeux

Proposition pour la LG **OLED77G36LA**, d’après la feuille fournie
*LG OLEDs 2023–2025 Optimized Settings*, version **19.6**, créditée à
P40L0 et Aesop. Les réglages de la feuille servent de point de départ pour
la G3. [Publication de référence](https://www.patreon.com/techoptimized/posts/lg-2017-2026-for-63754947)

## Importer dans Glasshouse

Le [pack JSON](g3-films-jeux-19.6.json), révision 3, contient sept variantes.
Il fixe aussi la teinte à **0** et la température de couleur à **Chaud 45**
pour chaque variante, quand le réglage est disponible. La luminosité OLED
SDR est personnelle. La feuille part de **65**, à ajuster selon la pièce.

| Cible | Signal | Mode | Contraste | Niveau de noir | Profondeur de couleur | Netteté | Luminosité OLED |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Films webOS | SDR | Filmmaker | 85 | 49 | 55 | 14 | Personnelle |
| Films webOS | HDR | Cinéma | 100 | 49 | 50 | 14 | 100 |
| Films webOS | Dolby Vision | Vif | 100 | 46 | 48 | 14 | 100 |
| Films HDMI | HDR | Cinéma | 100 | 49 | 50 | 14 | 100 |
| Films HDMI | Dolby Vision | Vif | 100 | 46 | 48 | 14 | 100 |
| Jeux HDMI | SDR | Filmmaker | 85 | 49 | 55 | 0 | Personnelle |
| Jeux HDMI | HDR | Filmmaker | 100 | 50 | 50 | 0 | 100 |

Pour les **apps webOS**, garde cochées les trois lignes webOS. Pour une
**entrée HDMI**, place-toi sur le port physique concerné et coche les lignes
HDMI utiles à cet appareil. Plusieurs modes du même port peuvent être
confirmés ensemble. Refaire la sélection sur chaque port HDMI à régler.
La variante Dolby Vision HDMI vise les films sur les appareils capables
d’envoyer ce signal. La feuille ne propose pas de variante Dolby Vision pour
le jeu.

**Films SDR sur HDMI.** Pour un port mixte films et jeux, la feuille propose
**Expert ISF sombre** avec les valeurs films SDR **85 / 49 / 55**. Ce mode se
règle dans le menu LG, car le lot exclut les modes Expert ISF.

## Réglages qui dépendent du mode

L’aperçu signale les réglages qui attendent un signal correspondant. Pour
inclure un autre mode du même signal sur l’entrée affichée, coche la
bascule temporaire avant la confirmation. Glasshouse vérifie la
disponibilité de chaque choix, puis le retour au mode d’origine.

Les réglages du tableau figurent dans le pack à l’exception de TruMotion,
d’OLED Motion et de HGiG en HDR jeu, à régler dans le menu LG si disponible.
Le niveau de noir numérique du JSON et la **plage vidéo** de l’entrée sont
deux réglages différents.

| Réglage | Films SDR | Films HDR | Films Dolby Vision | Jeux SDR | Jeux HDR |
| --- | --- | --- | --- | --- | --- |
| Luminosité de crête | Désactivée | Élevée | Élevée | Désactivée | Élevée |
| Contraste dynamique automatique | Désactivé | Désactivé | Désactivé | Désactivé | Désactivé |
| Mappage dynamique des tons | — | Activé | — | — | HGiG si offert |
| Expression Enhancer | — | Désactivé | Désactivé | — | Désactivé |
| Gamma | 2,2 si proposé | 2,2 si proposé | 2,2 si proposé | 2,2 si proposé | 2,2 si proposé |
| Gamme de couleurs | Détection auto | Détection auto | Native | Détection auto | Détection auto |
| Super Résolution | Faible | Faible | Faible | Désactivée | Désactivée |
| Réduction du bruit et du bruit MPEG | Désactivées | Désactivées | Désactivées | Désactivées | Désactivées |
| Dégradés fluides | Faible | Faible | Faible | Désactivés | Désactivés |
| Cinéma réel | Activé | Activé | Activé | Désactivé | Désactivé |
| TruMotion | Mouvement cinématographique | Mouvement cinématographique | Mouvement cinématographique | Désactivé | Désactivé |
| OLED Motion (insertion d’images noires) | Désactivé | Désactivé | Désactivé | Désactivé | Désactivé |

Les colonnes films s’appliquent aux apps webOS et aux profils films HDMI
correspondants. La feuille propose aussi de désactiver l’auto-démarrage de
Filmmaker, la réduction de lumière bleue, le réglage fin des couleurs et les
traitements IA d’image, de
luminosité et de genre. La retouche SDR de balance des blancs **22 points /
2,5 % / luminance +5** reste une intervention de calibration à part.

## HDMI, jeux et audio

- **Vidéo HDMI.** La feuille propose Ultra Deep Color en **4K**, **Just Scan**
  activé, ratio **Original** pour les films et **16:9** pour le jeu. Sur HDMI,
  faire correspondre la plage de la TV à celle de la source. **Limitée** est
  le réglage proposé quand le périphérique émet lui aussi en plage limitée.
- **Port dédié au PC ou au jeu.** La feuille part de l’icône **PC** avec
  **4:4:4 Passthrough** activé. Pour un port mixte films et jeux, elle part de
  l’icône **Console** avec **4:4:4 Passthrough** désactivé et ALLM activé.
- **Game Optimiser.** La base proposée est le genre **Standard**, des
  stabilisateurs noir et blanc à **10**, la réduction de délai sur **Boost**
  et les réglages Jeu IA désactivés. Utiliser VRR/G-Sync ou FreeSync selon la
  source. En HDR jeu, utiliser HGiG si le mode actuel l’offre. Les réglages
  spéciaux G5/C5 de la feuille ne sont pas repris pour la G3.
- **Audio.** Pour un ampli ou une barre HDMI, la feuille propose la sortie
  **HDMI ARC/eARC**, le format HDMI **Bitstream** et la sortie numérique en
  **Pass Through**. Pour les haut-parleurs TV, elle propose le mode audio
  **Game Optimiser** et la sortie numérique sur **Auto**. Ces choix dépendent
  de la chaîne audio en place et restent manuels.
- **Protections OLED.** Conserver les protections de la dalle telles
  qu’elles sont configurées sur ta G3. Le pack ne touche ni au déplacement
  de l’image, ni à la protection des logos, ni aux menus de service.
