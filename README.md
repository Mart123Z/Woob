# WOOB — Workout Builder

PWA d'entraînement : tu décris les équipements de ta salle, WOOB te propose les exercices
réalisables (110 fiches), tu construis tes séances (ou tu pars d'un des 11 templates officiels),
tu vois les muscles travaillés, tu planifies dans un calendrier, puis tu t'entraînes exercice
par exercice en notant tes charges réelles. Historique, régularité et évolution des charges
dans le profil. Français et anglais, thème clair ou sombre.

- **App** : https://mart123z.github.io/Woob/ (site vitrine) · https://mart123z.github.io/Woob/app.html (application)
- **Comptes et données** : Firebase, **le même projet que [Foatch](https://github.com/Mart123Z/Foatch)** (`foatch-29f8d`) :
  un seul compte pour les deux apps.
- **Hébergement** : GitHub Pages, déployé automatiquement à chaque push sur `main`.
- **Installation** : une pop-up propose d'ajouter l'app à l'écran d'accueil quand on l'ouvre dans le navigateur d'un téléphone.

## Mise en place (une fois)

1. **GitHub Pages** : dans le dépôt, **Settings › Pages › Build and deployment › Source : GitHub Actions**.
2. **Règles Firestore** : console Firebase du projet `foatch-29f8d` › **Firestore Database › Règles** :
   remplace le contenu par celui de [`firestore.rules`](firestore.rules) (il contient les règles de Foatch **et** de WOOB),
   puis **Publier**. Sans ça, WOOB ne peut pas enregistrer les données.
3. **Compte admin** : mets ton adresse dans `ADMIN_EMAILS` ([`src/firebase-config.js`](src/firebase-config.js)) **et** à la place de
   `ADMIN_EMAIL_A_REMPLIR` dans [`firestore.rules`](firestore.rules) (puis republie les règles). L'admin gère le catalogue de machines
   et d'exercices (visible par tous), répond aux tickets, voit la liste des comptes, peut promouvoir un autre admin ou désactiver un compte.
4. **Domaine autorisé** : `mart123z.github.io` est déjà autorisé pour Foatch (Authentication › Paramètres › Domaines autorisés), rien à faire.

## Comment c'est construit

L'application elle-même est la version compilée de WOOB (`site/assets/app-*.js`). À l'origine c'était une
démo qui gardait tout dans le navigateur. Le build (`npm run build`, voir [`scripts/build.mjs`](scripts/build.mjs)) :

1. copie `site/` dans `dist/` ;
2. retire de l'app les mentions « version de démonstration » ;
3. compile [`src/firebaseApi.js`](src/firebaseApi.js) à la place de l'API locale de démo
   ([`vendor/localApi-demo.js`](vendor/localApi-demo.js), dont il réutilise toute la logique métier) :
   comptes Firebase Authentication, données dans Firestore ;
4. ajoute la pop-up d'installation ([`src/install-prompt.js`](src/install-prompt.js)) et le service worker ([`src/sw.js`](src/sw.js)) ;
5. remplace l'ancienne adresse `woob.pages.dev` par celle de GitHub Pages.

```bash
npm install
npm run build        # → dist/
npm run preview      # http://localhost:5173/app.html
```

Tests locaux avec les émulateurs Firebase : `npx firebase emulators:start --only auth,firestore --project foatch-29f8d`,
puis `WOOB_EMULATOR=1 SITE_URL=http://127.0.0.1:5173 npm run build`.

## Données dans Firestore

| Chemin | Contenu | Accès |
|---|---|---|
| `woob/{uid}` | profil, préférences (langue, thème, salle active…) | propriétaire |
| `woob/{uid}/gyms/{id}` | salles et leurs équipements | propriétaire |
| `woob/{uid}/plans/{id}` | templates personnels | propriétaire |
| `woob/{uid}/scheduled/{id}` | séances planifiées (calendrier) | propriétaire |
| `woob/{uid}/sessions/{id}` | séances réalisées (+ champs `status`, `startedAt`, `finishedAt`, `durationSec`, `category` lisibles par Foatch) | propriétaire |
| `woob/{uid}/shares/{id}`, `woobShares/{jeton}` | liens de partage (7 jours) | lecture par lien, écriture propriétaire |
| `woobTickets/{id}` | demandes au support | auteur + admin |
| `woobCatalog/overrides` | machines et exercices modifiés par l'admin | lecture : tous les comptes ; écriture : admin |
| `woobRoles/{uid}`, `woobBans/{uid}` | admins promus, comptes désactivés | admin |

Foatch garde ses données sous `users/{uid}` (même `uid`). Supprimer son compte dans WOOB efface les données WOOB
et ne supprime le compte de connexion que s'il ne sert pas à Foatch.

## Logo

« W ruban » en dégradé rouge `#FF375F` → vert `#2FCB6B` → bleu `#2F7BFF`. Sources dans [`brand/`](brand/).
