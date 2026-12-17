# Relier WOOB et Foatch (proposition, pas encore branchée)

## Ce qui est déjà en place
- **Un seul compte** : WOOB utilise le projet Firebase de Foatch (`foatch-29f8d`). Même e-mail, même mot de passe, même `uid`.
- **Données lisibles des deux côtés** : chaque séance WOOB terminée est dans `woob/{uid}/sessions/{id}` avec des champs simples
  (`status`, `category`, `startedAt`, `finishedAt`, `durationSec`). Foatch garde ses repas dans `users/{uid}/meals`.
- **Même clé Gemini** : la clé de l'utilisateur est déjà dans `users/{uid}.geminiKey` (saisie dans Foatch › Réglages).
  WOOB pourra la lire (même propriétaire, mêmes règles) : pas besoin de la redemander.

## Étape 1 — Foatch tient compte des séances (le plus simple, le plus utile)
- Dans Foatch, sur la journée : « Séance WOOB : Haut du corps, 55 min, ≈ 320 kcal dépensées ».
- Calories dépensées estimées = MET × poids (kg) × durée (h) — MET ≈ 5 pour la musculation, 7–8 pour le cardio.
  Il faut donc le **poids** de l'utilisateur (à ajouter dans un profil commun `users/{uid}`).
- Objectif du jour ajusté : objectif kcal + dépense de la séance ; objectif protéines un peu plus haut les jours d'entraînement.

## Étape 2 — L'IA dans WOOB (même clé Gemini)
- « Génère-moi une séance » : objectif (prise de muscle, perte de poids, reprise), durée, fréquence, **équipements de la salle active**
  → Gemini répond avec une liste d'exercices pris **uniquement dans le catalogue WOOB** (110 ids), séries, reps, repos.
  WOOB l'enregistre comme un template normal, modifiable.
- Adaptation : Gemini voit les 4 dernières semaines (charges notées, séances manquées) et propose de monter/baisser les charges.

## Étape 3 — Boucle complète
- Foatch → WOOB : si les apports des derniers jours sont très bas (ou les protéines), WOOB propose une séance plus légère.
- WOOB → Foatch : après une grosse séance de jambes, Foatch suggère un repas plus riche en glucides/protéines.
- Profil commun `users/{uid}.profile` : poids, taille, âge, objectif — saisi une fois, utilisé par les deux apps.

## Interface commune
- Même logique de connexion (e-mail + mot de passe), même pop-up d'installation, même ton (tutoiement).
- Un lien croisé dans chaque app : « Ouvrir Foatch » / « Ouvrir WOOB » (mêmes comptes, donc déjà connecté).
