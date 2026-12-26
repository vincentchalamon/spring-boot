# Front - instructions Claude

Application Android du gestionnaire de recettes. **Claude écrit ce code** : les règles pédagogiques du `CLAUDE.md` racine ne s'y appliquent pas. Périmètre : section "Front" de `docs/cahier-des-charges.md`.

## Principes

- **Sans API.** L'application vit seule : ne rien prévoir pour une future API, ne pas toucher au code Java du dépôt. Si une API arrive un jour, le front sera modifié à ce moment-là.
- **Android seulement.** Le code est du web emballé par Capacitor ; le navigateur ne sert qu'à développer et à tester. Le natif se limite à ce que la WebView ne sait pas faire.
- Les recettes et les photos sont embarquées (`recipes/` : un JSON et une photo WebP par recette, le nom du fichier est l'identifiant). Aucune connexion nécessaire.
- Un identifiant de recette ne change plus une fois publié : les favoris en dépendent.
- Lecture seule, sans compte. Tout ce qui est personnel (favoris, réglages, progression) reste sur l'appareil, dans `localStorage`.
- Solution la plus simple : pas de bibliothèque d'état, pas d'abstraction pour un seul usage.

## Stack

Vite, React, TypeScript strict, React Router (loaders), Tailwind 4, Biome, Vitest, Playwright. npm, Node 26. Toujours la dernière version stable.

## Recettes

Un fichier par recette dans `recipes/` : `<identifiant>.json` et sa photo `<identifiant>.webp`. `src/api/contract.test.ts` refuse ce qui suit mal ces règles.

- Une action par étape, avec sa durée si elle en a une. "30 à 35 min" : `PT30M`, et le reste dans le texte.
- `duration` : temps de la recette, du premier au dernier geste, épluchage compris. Un repos en cours de recette compte dedans (pâte à crêpes). Ce qui se fait en parallèle ne compte qu'une fois. Une attente avant de commencer (beurre à ramollir) ne compte pas. Arrondie à 5 min.
- `restDuration` : l'attente finale, quand il ne reste qu'à démouler, garnir ou servir. Un gâteau entier en a une, le temps de refroidir, même sans minuteur ni étape. Les petits gâteaux en ont une si la recette dit de les laisser refroidir. Moins de 15 min : la compter dans `duration`. Le total n'est écrit nulle part, l'application le calcule.
- `seasons` : d'après les ingrédients frais principaux et un calendrier de saison français. Oignon, ail, carotte, pomme de terre, agrumes en petite quantité, conserves, surgelés et produits secs ne comptent pas. Deux ingrédients de saisons différentes : le plus abondant décide. Faisable toute l'année : les quatre saisons. Sert au filtre seulement, jamais affiché sur une recette.
- Aucune quantité dans une étape : elle ne suivrait pas les portions. Une température s'écrit "180 °C", l'application la convertit.
- Chaque ingrédient est cité par son nom dans au moins une étape : c'est ce qui affiche les quantités en mode cuisine. Le même ingrédient deux fois : la précision ("pour la pâte") est reprise dans l'étape.
- Parmesan, comté, roquefort... contiennent de la présure animale : dans une recette végétarienne, préciser "végétarien".
- Les tests n'utilisent pas ces recettes, mais celles de `e2e/recipes/` : modifier une vraie recette ne casse aucun test, sauf si elle ne respecte pas ces règles.
- Photo : CC0, domaine public, CC BY ou CC BY-SA, créditée dans `photo`. Ni NC, ni ND.
- La photo montre les ingrédients principaux, et rien qui contredise la recette ou son régime (pas de jambon sur un plat végétarien).

## Commandes

Depuis `front/` :

- `npm run dev` : aperçu dans un navigateur.
- `npm run lint` : Biome, avec corrections.
- `npm test` : tests unitaires.
- `npm run e2e` : tests de bout en bout, sur un build à part.
- `npm run check` : tout, comme la CI (sauf l'APK).
- `npm run android` : installe la version de développement ("Quinoa dev") sur le téléphone branché.
- `npx cap sync android && (cd android && ./gradlew assembleRelease)` : APK de release, non signé.

## Android

- `android/` est versionné : manifeste, icône et version sont personnalisés. Les fichiers copiés par `cap sync` sont ignorés.
- Le code qui appelle Android passe par `src/app/native.ts` et `src/cooking/notifications.ts`.
- Le PDF vient de l'aperçu avant impression d'Android (`PrintPlugin.java`) : `window.print()` ne fait rien dans la WebView.
- La sonnerie vient d'une notification Android (`TimersPlugin.java`, `TimerReceiver.java`). Android 16 ne la laisse sonner en mode silencieux que si le canal **et** la notification sont déclarés comme alarme.
- Android fige un canal à sa création : pour changer le son, changer aussi le nom du canal.
- Limite acceptée : si le téléphone redémarre, un minuteur ne sonne qu'une fois l'application rouverte.
- L'APK d'usage vient toujours des releases GitHub (`release-front.yml`), signé avec une seule clé. Une autre clé obligerait à désinstaller, donc à perdre les favoris.
- Claude ne manipule jamais la clé ni son mot de passe : ils sont dans l'environnement GitHub `release`.

## Conventions

- Code, identifiants et commits en anglais ; textes affichés et commentaires en français.
- Organisation par fonctionnalité : `src/recipe/`, `src/cooking/`, `src/favorites/`, `src/settings/`.
- Couleurs : uniquement les variables de `src/styles.css`. Aucune couleur en dur dans un composant. Les deux thèmes viennent de `light-dark()`.
- Tailles de texte en `rem` : l'application doit rester utilisable à 200 %.
- Cibles tactiles d'au moins 44 px. Jamais une information portée par la couleur seule.
- La recette imprimée (PDF) est la fiche elle-même, avec des variantes `print:` : toujours en clair, peu d'encre, deux pages au plus. Un nouvel élément de la fiche qui ne sert qu'à l'écran porte `print:hidden`.
- Logique (calculs, minuteurs, correspondances) dans des fonctions pures, testées par Vitest. Écrans testés par Playwright, avec axe dans les deux thèmes, sur téléphone, petit téléphone (360 x 640) et tablette.

## Git

Branches `front/NN-slug` dans un worktree séparé. Une PR par lot, empilées avec `gh stack`. Traiter les commentaires de la revue Claude avant de demander le merge. Vincent merge. Conventional Commits, titre de moins de 60 caractères.

## Revue de code

Revue classique, pas pédagogique : proposer le correctif, suggestions GitHub autorisées.

- Commentaires classés : **bloquant**, **à améliorer**, **remarque**.
- Vérifier : bugs, accessibilité, thème sombre, petit écran, tests pertinents, simplicité.
- Ne pas signaler ce que Biome ou TypeScript détectent déjà.
