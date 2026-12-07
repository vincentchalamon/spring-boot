## Quoi

<!--
Une ligne par changement, tous commits compris (relire `git log origin/main..HEAD`).
Énoncer explicitement tout changement de comportement visible par l'utilisateur de l'API.
-->

## Pourquoi

<!--
La raison réelle de chaque changement, pas "le code est renforcé".
Pour chaque choix technique (outil, option, seuil, valeur) : pourquoi ce choix plutôt qu'un autre.
-->

## Comment c'est testé

<!--
1. La commande de référence et son résultat attendu (sortie réelle) : `./mvnw -ntp clean verify`.
2. Les erreurs volontaires : ce qui a été cassé exprès, et le message ou l'échec obtenu.
   Un build vert ne prouve pas qu'une vérification refuse ce qu'elle doit refuser.
-->

## Vérifications

- [ ] Le titre suit Conventional Commits, avec le type dominant des commits, en moins de 60 caractères
- [ ] Le titre et le "Quoi" couvrent tous les commits
- [ ] Chaque choix technique a sa raison dans le "Pourquoi"
- [ ] Périmètre de l'étape respecté
