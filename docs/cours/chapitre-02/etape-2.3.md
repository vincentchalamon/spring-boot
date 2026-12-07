# Étape 2.3 - CI GitHub Actions et Dependabot

[Chapitre 2](README.md) > Étape 2.3

## En bref

- **Objectif** : chaque PR est vérifiée automatiquement, et `main` refuse une PR dont la CI échoue.
- **Apport au projet** : un workflow qui lance `./mvnw verify` sur chaque PR, les rapports en artefacts, un statut CI requis sur `main`, et Dependabot pour les dépendances Maven et les actions.
- **Durée indicative** : environ 1 h 30, en un seul cycle. Vous connaissez déjà GitHub Actions : cette étape est une révision, centrée sur ce qui est propre à Java et Maven.
- **Branche** : `ch02/03-ci`.

Avancement :

- [x] 1. Créer la branche
- [x] 2. Écrire le workflow
- [x] 3. Configurer Dependabot
- [x] 4. Ouvrir la PR et lire le premier run
- [x] 5. Une PR rouge (erreur volontaire)
- [x] 6. Exiger le statut CI sur `main`
- [x] Validation en session

Astuce : `Ctrl+Shift+O` affiche le plan du document.

Note : les exemples de cette étape n'ont pas été exécutés avant publication (décision du 2026-12-07, voir le plan). Ils sont vérifiés contre la documentation des actions et par une lecture YAML ; la première exécution réelle sera celle de votre PR.

---

## Théorie

### Ce que vous savez déjà, ce qui change

Vous savez écrire un workflow : déclencheurs, jobs, steps, `uses`, `run`, permissions, artefacts.

Ce qui change pour un projet Java :

- **une seule commande** : `./mvnw verify` fait déjà tout (Enforcer, compilation, Error Prone, tests, Spotless, JaCoCo, PIT). Pas de `composer install`, puis `phpunit`, puis `phpstan` : la CI ne fait que lancer le build local ;
- **le JDK** s'installe avec `actions/setup-java`, qui lit directement votre `.sdkmanrc` : une seule source de vérité pour la version, en local et en CI ;
- **le cache** porte sur `~/.m2/repository` (l'équivalent du cache Composer), géré par `setup-java` lui-même ;
- **le Wrapper** télécharge Maven : rien à installer sur le runner.

### Exemple 1 : le workflow

Projet `shop`, fichier `.github/workflows/ci.yml` :

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-java@v6
        with:
          java-version-file: .sdkmanrc
          cache: maven

      - run: ./mvnw -B -ntp verify

      - uses: actions/upload-artifact@v7
        if: ${{ !cancelled() }}
        with:
          name: reports
          path: |
            target/surefire-reports/
            target/site/jacoco/
            target/pit-reports/
```

Lecture, seulement ce qui est propre à Java :

1. `java-version-file: .sdkmanrc`

   `setup-java` lit la version dans le fichier de SDKMAN, et en déduit la distribution grâce au suffixe `-tem` (Temurin). Pas besoin de `distribution:`.

2. `cache: maven`

   Met en cache `~/.m2/repository`, avec une clé calculée sur les `pom.xml`. Le deuxième run ne retélécharge pas les dépendances ni les plugins.

3. `./mvnw -B -ntp verify`

   - `-B` (batch) : mode non interactif, sans couleurs ANSI dans les logs ;
   - `-ntp` : pas de progression des téléchargements, qui noierait les logs ;
   - `verify` et non `clean verify` : le runner part toujours d'un dépôt vierge.

4. `if: ${{ !cancelled() }}`

   Envoie les rapports **même si le build échoue** : c'est justement là qu'on en a besoin. `always()` les enverrait aussi après une annulation manuelle.

5. `path:` sur plusieurs lignes

   Les rapports des tests (Surefire), de la couverture et de la mutation, dans un seul artefact `reports`.

Le nom du job, `build`, est celui du **statut** affiché sur la PR. C'est ce nom qu'on exigera dans la ruleset de `main`.

### Exemple 2 : Dependabot

Fichier `.github/dependabot.yml` :

```yaml
version: 2

updates:
  - package-ecosystem: maven
    directory: /
    schedule:
      interval: weekly
    commit-message:
      prefix: build
      include: scope

  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
    commit-message:
      prefix: ci
```

Lecture :

1. `maven` : Dependabot lit le `pom.xml`. Il propose aussi les nouvelles versions des **plugins** (Spotless, PIT, Error Prone...), qui sont tous épinglés à la main dans ce projet ;
2. `github-actions` : il lit `.github/workflows/` et propose les nouvelles versions majeures des actions (`@v7`...) ;
3. `commit-message.prefix` : le préfixe du titre des PR de Dependabot. Avec le merge en squash, ce titre devient le commit sur `main` : il doit suivre Conventional Commits ;
4. `include: scope` : ajoute `deps` (ou `deps-dev` pour une dépendance de scope `test`) après le préfixe.

En PHP, l'équivalent est le même fichier avec `package-ecosystem: composer`.

### Le statut requis

La ruleset `main` exige déjà une PR et le squash. On y ajoute la règle "Require status checks to pass", avec le statut `build`.

Conséquence : le bouton de merge reste grisé tant que le job `build` n'est pas vert, y compris pour les PR de Dependabot.

### Pièges

- **`mvnw: Permission denied`** : le bit exécutable de `mvnw` doit être dans git. C'est déjà le cas dans ce projet (`git ls-files -s mvnw` affiche `100755`).
- **Statut introuvable dans la ruleset** : GitHub ne propose un statut qu'après l'avoir vu passer au moins une fois. Ouvrez la PR et laissez la CI tourner avant de configurer la règle.
- **Nom du statut** : c'est le nom du **job** (`build`), pas celui du workflow (`CI`). Renommer le job plus tard casse la règle.
- **`.sdkmanrc` non reconnu** : si `setup-java` ne comprend pas la version écrite par SDKMAN, le step échoue dès le début. Repli : `java-version: '25'` et `distribution: temurin`, en perdant la source unique.
- **PIT en CI** : il rallonge le build de quelques secondes aujourd'hui. Avec les tests Spring, il faudra le restreindre aux tests unitaires (étape 2.2).

### Vérifiez votre compréhension

1. Pourquoi `verify` suffit-il en CI, sans `clean` ni étapes séparées pour les tests et l'analyse ?
2. Pourquoi `!cancelled()` plutôt que rien, ou `always()`, pour l'envoi des rapports ?
3. Pourquoi le préfixe des commits de Dependabot compte-t-il dans ce dépôt ?

---

## Pratique

### 1. Créer la branche

Durée : 2 min.

```bash
cd ~/Sites/spring-boot
git switch main
git pull
git switch -c ch02/03-ci
```

### 2. Écrire le workflow

Durée : 15 min. Modèle : exemple 1.

Créez `.github/workflows/ci.yml`.

**Résultat attendu** : le fichier est un YAML valide. L'extension YAML de VSCode souligne les erreurs de syntaxe et complète les clés des workflows.

```bash
git add .github/workflows/ci.yml
git commit -m "ci: run Maven build on pull requests"
```

### 3. Configurer Dependabot

Durée : 10 min. Modèle : exemple 2.

Créez `.github/dependabot.yml`, avec les préfixes de votre choix pour Maven et pour les actions.

```bash
git add .github/dependabot.yml
git commit -m "ci: configure Dependabot for Maven and GitHub Actions"
```

> **Point d'arrêt** : la configuration est prête. Rien n'a encore tourné.

### 4. Ouvrir la PR et lire le premier run

Durée : 20 min.

```bash
git push -u origin ch02/03-ci
gh pr create
gh pr checks --watch
```

**Résultat attendu** : le statut `build` passe au vert.

Dans l'onglet "Actions" du run, vérifiez :

1. le step `setup-java` a installé la version de `.sdkmanrc` ;
2. le build va jusqu'à PIT (ligne `pitest:...:mutationCoverage`) ;
3. l'artefact `reports` est téléchargeable, et contient les trois rapports.

Puis relancez le job ("Re-run jobs") : le step `setup-java` doit annoncer que le cache a été restauré. Comparez la durée des deux runs.

### 5. Une PR rouge (erreur volontaire)

Durée : 15 min.

1. Sur la branche, cassez un test exprès (une valeur attendue fausse dans `QuantityTest`).
2. Committez et poussez.
3. Observez le statut `build`, puis téléchargez l'artefact `reports` : le rapport Surefire du test cassé doit y être.
4. Annulez avec `git revert` et poussez.

**Résultat attendu** : un statut rouge, puis vert. Les rapports sont envoyés même pour le run rouge.

### 6. Exiger le statut CI sur `main`

Durée : 10 min.

Le statut `build` a maintenant tourné au moins une fois : GitHub peut le proposer.

1. Settings du dépôt, puis Rules, puis Rulesets, puis la ruleset `main`.
2. Ajoutez la règle "Require status checks to pass", avec le statut `build`.
3. Enregistrez.

**Résultat attendu** : sur la PR, le statut `build` apparaît comme "Required".

Vérification de la règle : refaites brièvement l'étape 5. Le bouton de merge doit rester bloqué tant que le statut est rouge.

> **Point d'arrêt** : la pratique est terminée. Il reste la validation, en session.

---

## Validation

En session, Claude :

- relit la PR et le run ;
- vérifie les points ci-dessous ;
- vous pose les questions "expliquez".

Points vérifiables :

- [ ] Le workflow lance `./mvnw verify` sur chaque PR et sur `main`, avec le JDK lu dans `.sdkmanrc`.
- [ ] Le cache Maven est restauré au second run.
- [ ] Les rapports sont envoyés en artefact, y compris pour un run rouge.
- [ ] La ruleset `main` exige le statut `build` : une PR rouge ne peut pas être mergée.
- [ ] Dependabot est configuré pour Maven et les actions, avec des titres Conventional Commits.

Questions "expliquez" :

1. Qu'est-ce qui garantit que la CI vérifie exactement ce que vous vérifiez en local ?
2. Que se passe-t-il si vous renommez le job `build` ?
3. Pourquoi les PR de Dependabot doivent-elles, elles aussi, passer par le statut requis ?

---

## Documentation

- `actions/setup-java` (`java-version-file`, `cache`) : https://github.com/actions/setup-java
- `actions/upload-artifact` : https://github.com/actions/upload-artifact
- Expressions et fonctions de statut (`cancelled()`, `always()`) : https://docs.github.com/en/actions/reference/workflows-and-actions/expressions
- Rulesets, statuts requis : https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets
- Dependabot, options : https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference

## Pour aller plus loin (facultatif)

- `concurrency` avec `cancel-in-progress: true` : annuler le run précédent d'une PR quand on pousse à nouveau.
- `groups` dans Dependabot : regrouper les mises à jour mineures en une seule PR hebdomadaire.
- Publier le résumé des tests dans la page du run (`$GITHUB_STEP_SUMMARY`).
