# Front - instructions Claude

Front web et Android du gestionnaire de recettes. **Claude écrit ce code** : les règles pédagogiques du `CLAUDE.md` racine ne s'y appliquent pas. Périmètre : section "Front" de `docs/cahier-des-charges.md`.

## Principes

- **L'API fait foi.** Les types de `src/api/` suivent les noms et les codes de `src/main/java/.../recipe/`. En cas d'écart, le front s'adapte. Ne jamais demander un changement de l'API ni toucher au code Java.
- Lecture seule, sans compte. Tout ce qui est personnel (favoris, réglages, progression) reste sur l'appareil.
- Un seul code pour le web et l'APK. Le natif se limite à ce que le web ne sait pas faire.
- Solution la plus simple : pas de bibliothèque d'état, pas d'abstraction pour un seul usage.

## Stack

Vite, React, TypeScript strict, React Router (loaders), Tailwind 4, Biome, Vitest, Playwright. npm, Node 26. Toujours la dernière version stable.

## Commandes

Depuis `front/` :

- `npm run dev` : développement.
- `npm run lint` : Biome, avec corrections.
- `npm test` : tests unitaires.
- `npm run build && npm run e2e` : tests de bout en bout, sur le build.
- `npm run check` : tout, comme la CI (sauf l'APK).
- `npm run android` : installe la version de développement ("Quinoa dev") sur le téléphone branché.
- `npx cap sync android && (cd android && ./gradlew assembleRelease)` : APK de release, non signé.

## Android

- `android/` est versionné : manifeste, icône et version sont personnalisés. Les fichiers copiés par `cap sync` sont ignorés.
- Tout ce qui est propre à l'APK passe par `src/app/native.ts` et `src/cooking/notifications.ts`.
- Dans l'APK, la sonnerie vient d'une notification Android (`TimersPlugin.java`, `TimerReceiver.java`). Android 16 ne la laisse sonner en mode silencieux que si le canal **et** la notification sont déclarés comme alarme.
- Android fige un canal à sa création : pour changer le son, changer aussi le nom du canal.
- Limite acceptée : si le téléphone redémarre, un minuteur ne sonne qu'une fois l'application rouverte.
- L'APK d'usage vient toujours des releases GitHub (`release-front.yml`), signé avec une seule clé. Une autre clé obligerait à désinstaller, donc à perdre les favoris.
- Claude ne manipule jamais la clé ni son mot de passe : ils sont dans l'environnement GitHub `release`.

## Hors-ligne

- Favoris : recette et photo dans IndexedDB (`src/favorites/favorites.ts`). Ils s'ouvrent sans connexion, dans le navigateur et dans l'APK.
- Navigateur : `src/sw.js` garde l'application, pas les données. Une nouvelle version attend la fermeture des onglets, pour ne jamais recharger la page au milieu d'une recette. Pas de `vite-plugin-pwa` : 270 dépendances pour 40 lignes.

## Conventions

- Code, identifiants et commits en anglais ; textes affichés et commentaires en français.
- Organisation par fonctionnalité : `src/recipe/`, `src/cooking/`, `src/favorites/`, `src/settings/`.
- Couleurs : uniquement les variables de `src/styles.css`. Aucune couleur en dur dans un composant. Les deux thèmes viennent de `light-dark()`.
- Tailles de texte en `rem` : l'application doit rester utilisable à 200 %.
- Cibles tactiles d'au moins 44 px. Jamais une information portée par la couleur seule.
- Logique (calculs, minuteurs, correspondances) dans des fonctions pures, testées par Vitest. Écrans testés par Playwright, avec axe dans les deux thèmes et le format 360 x 640.

## Git

Branches `front/NN-slug` dans un worktree séparé. Une PR par lot, empilées avec `gh stack`. Traiter les commentaires de la revue Claude avant de demander le merge. Vincent merge. Conventional Commits, titre de moins de 60 caractères.

## Revue de code

Revue classique, pas pédagogique : proposer le correctif, suggestions GitHub autorisées.

- Commentaires classés : **bloquant**, **à améliorer**, **remarque**.
- Vérifier : bugs, accessibilité, thème sombre, petit écran, hors-ligne, tests pertinents, simplicité.
- Ne pas signaler ce que Biome ou TypeScript détectent déjà.
