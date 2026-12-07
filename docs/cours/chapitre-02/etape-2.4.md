# Étape 2.4 - Revue de code par Claude

[Chapitre 2](README.md) > Étape 2.4

## En bref

- **Objectif** : chaque PR reçoit une revue pédagogique automatique, qui explique sans corriger.
- **Apport au projet** : un workflow `claude-review.yml` qui relit chaque PR à son ouverture, et à nouveau sur une mention `@claude`, en appliquant la section "Revue de code" de `CLAUDE.md`.
- **Durée indicative** : environ 1 h 30, en un seul cycle. Vous connaissez GitHub Actions : la théorie porte sur l'action de Claude, son authentification et ses permissions.
- **Branche** : `ch02/04-claude-review`.

Avancement :

- [x] 1. Créer la branche
- [x] 2. Enregistrer le secret
- [x] 3. Écrire le workflow
- [x] 4. Ouvrir la PR et lire la revue
- [x] 5. Une PR de test (erreur volontaire)
- [x] Validation en session

Astuce : `Ctrl+Shift+O` affiche le plan du document.

Note : comme à l'étape 2.3, les exemples n'ont pas été exécutés avant publication : il faudrait un secret sur un dépôt de démonstration. Ils sont vérifiés contre la documentation de l'action et par une lecture YAML ; la première exécution réelle sera celle de votre PR.

---

## Théorie

### Ce que vous savez déjà, ce qui change

Vous savez écrire un workflow, déclarer des permissions et utiliser un secret.

Ce qui change :

- **l'action** `anthropics/claude-code-action@v1` lance Claude Code sur le runner, dans le dépôt cloné ;
- **un prompt** décide de ce que fait Claude. Avec l'entrée `prompt`, l'action exécute la tâche immédiatement (mode "automation"). Sans `prompt`, elle attend une mention `@claude` et répond à son contenu (mode "tag") ;
- **`CLAUDE.md`** est lu automatiquement, comme en local. Le prompt peut donc renvoyer à la section "Revue de code" au lieu de la recopier ;
- **les outils** : par défaut, Claude ne peut ni lancer `gh` ni commenter. On lui autorise une liste précise d'outils, avec `--allowedTools`.

### Deux jetons, deux rôles

Le workflow a besoin de deux jetons. Ne les confondez pas.

1. Le jeton **Claude** : il paie les appels au modèle. C'est un secret que vous créez.
2. Le jeton **GitHub** : il permet de lire la PR et d'y commenter.

Pour le jeton Claude, deux possibilités :

- `CLAUDE_CODE_OAUTH_TOKEN`, créé par `claude setup-token` : il consomme votre abonnement Claude ;
- `ANTHROPIC_API_KEY`, créé dans la Claude Console : il est facturé à l'usage.

Pour un dépôt personnel, le jeton OAuth suffit.

Pour le jeton GitHub, deux possibilités aussi :

- **l'application Claude** (installée par `/install-github-app`) : l'action obtient un jeton de l'application, qui a le droit d'écrire dans le code, les issues et les PR. Les commentaires sont signés `claude[bot]` ;
- **`GITHUB_TOKEN`**, le jeton propre au job : il n'a que les droits déclarés dans `permissions:`. Les commentaires sont signés `github-actions[bot]`.

Ce cours choisit `GITHUB_TOKEN`. Une revue ne fait que lire et commenter : `contents: read` et `pull-requests: write` suffisent. Avec l'application, les `permissions:` du workflow ne limiteraient pas ce que Claude peut faire.

Pourquoi pas `/install-github-app` : la commande écrit le workflow à votre place, et installe l'application. Ici, c'est vous qui écrivez la CI.

### Exemple 1 : une revue à l'ouverture de la PR

Projet `shop`, fichier `.github/workflows/claude-review.yml` :

```yaml
name: Claude review

on:
  pull_request:
    types: [opened, ready_for_review]

permissions:
  contents: read
  pull-requests: write

jobs:
  review:
    if: ${{ !github.event.pull_request.draft && github.actor != 'dependabot[bot]' }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 1

      - uses: anthropics/claude-code-action@v1
        with:
          claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          github_token: ${{ secrets.GITHUB_TOKEN }}
          include_fix_links: false
          prompt: |
            Review pull request ${{ github.repository }}#${{ github.event.pull_request.number }}.
            Follow the "Code review" section of CLAUDE.md.
            Post one inline comment per finding, then one summary comment with gh pr comment.
          claude_args: >-
            --allowedTools "mcp__github_inline_comment__create_inline_comment,Bash(gh pr view:*),Bash(gh pr diff:*),Bash(gh pr comment:*)"
```

Lecture :

1. `types: [opened, ready_for_review]`

   Une revue à l'ouverture, ou quand une PR en brouillon devient prête. Pas `synchronize` : chaque push relancerait une revue complète, longue et coûteuse. Pour une nouvelle revue, on la demande (exemple 2).

2. `permissions:`

   Les droits de `GITHUB_TOKEN`, et donc de Claude : lire le code, commenter la PR. Rien d'autre.

3. `if:`

   Pas de revue pour un brouillon. Pas de revue non plus pour Dependabot : GitHub ne transmet pas les secrets Actions aux runs qu'il déclenche, le job échouerait. Le `${{ }}` est obligatoire ici, parce que l'expression commence par `!`.

4. `actions/checkout`

   Claude lit `CLAUDE.md` et le code autour du diff. `fetch-depth: 1` : l'historique est inutile, `gh pr diff` donne les changements.

5. `github_token: ${{ secrets.GITHUB_TOKEN }}`

   L'action utilise le jeton du job au lieu de celui de l'application Claude.

6. `include_fix_links: false`

   Par défaut, l'action ajoute un lien "Fix this" sous chaque remarque. C'est contraire à la règle d'or : on le retire.

7. `prompt:`

   Trois consignes : quelle PR, quelles règles, où écrire. Le `|` garde les retours à la ligne.

8. `claude_args:` et `--allowedTools`

   - `mcp__github_inline_comment__create_inline_comment` : un commentaire sur une ligne du diff. L'action ne démarre ce serveur que s'il est nommé ici ;
   - `Bash(gh pr view:*)`, `Bash(gh pr diff:*)` : lire la PR ;
   - `Bash(gh pr comment:*)` : le commentaire de synthèse ;
   - `>-` replie les lignes en une seule, sans retour à la ligne final.

### Exemple 2 : une nouvelle revue sur mention

On ajoute un déclencheur. Sur GitHub, une PR est aussi une issue : un commentaire sur la PR déclenche l'événement `issue_comment`.

```yaml
on:
  pull_request:
    types: [opened, ready_for_review]
  issue_comment:
    types: [created]

jobs:
  review:
    if: >-
      (github.event_name == 'pull_request'
        && !github.event.pull_request.draft
        && github.actor != 'dependabot[bot]')
      || (github.event_name == 'issue_comment'
        && github.event.issue.pull_request
        && contains(github.event.comment.body, '@claude'))
```

Lecture :

1. `github.event.issue.pull_request` : présent seulement si l'issue commentée est une PR. On ignore les commentaires sur les vraies issues ;
2. `contains(..., '@claude')` : seuls les commentaires qui mentionnent `@claude` lancent une revue ;
3. pas de `${{ }}` : l'expression commence par `(`, GitHub l'évalue quand même ;
4. le numéro de PR change de place selon l'événement. Dans le prompt :

   ```yaml
   ${{ github.event.pull_request.number || github.event.issue.number }}
   ```

Le prompt reste le même : une mention relance une revue complète, elle ne répond pas à une question.

### La sécurité sur un dépôt public

N'importe qui peut commenter `@claude` sur votre dépôt. Ce qui protège le secret :

1. l'action vérifie que l'auteur du commentaire a le droit d'écriture sur le dépôt. Sinon, elle s'arrête avant de lancer Claude ;
2. pour une PR, l'action reprend `CLAUDE.md` et `.claude/` depuis la branche de base. Une PR ne peut pas réécrire les règles de sa propre revue ;
3. les PR venant de forks sont ignorées par défaut.

### Pièges

- **Mention sans effet dans la PR qui crée le workflow** : GitHub lance les workflows `issue_comment` depuis la branche par défaut. Tant que `claude-review.yml` n'est pas sur `main`, une mention ne déclenche rien.
- **Revue en statut requis** : ne l'ajoutez pas à la ruleset. Une revue est un avis, pas un critère binaire, et un quota épuisé bloquerait tous les merges.
- **`CLAUDE.md` modifié dans une PR** : la revue de cette PR applique encore la version de `main` (point 2 ci-dessus).
- **Jeton dans l'historique du shell** : `gh secret set` sans `--body` demande la valeur de façon interactive. Ne la collez jamais dans une commande ni dans un fichier.
- **Commentaires signés `github-actions[bot]`** : c'est attendu avec `GITHUB_TOKEN`, ce n'est pas une erreur.
- **Run de la mention absent de la PR** : un run `issue_comment` tourne sur le commit de `main`, pas sur celui de la PR. L'onglet Checks de la PR ne l'affiche donc pas. Suivez-le depuis l'onglet Actions, ou en ligne de commande :

  ```bash
  gh run watch $(gh run list --workflow "Claude review" --limit 1 --json databaseId --jq '.[0].databaseId')
  ```

- **Workflow modifié dans une PR** : sur `pull_request`, GitHub exécute la version du workflow qui est dans la PR, pas celle de `main`. Seuls `CLAUDE.md` et `.claude/` sont repris de `main`, par l'action. Ce qui protège le secret : seul un auteur avec droit d'écriture peut pousser une branche du dépôt, et les runs des PR venant de forks ne reçoivent pas les secrets.

### Vérifiez votre compréhension

1. Pourquoi passer `GITHUB_TOKEN` à l'action plutôt que d'installer l'application Claude ?
2. Pourquoi une mention `@claude` dans la PR qui crée le workflow ne déclenche-t-elle rien ?
3. Pourquoi ne pas déclencher la revue sur `synchronize` ?

---

## Pratique

### 1. Créer la branche

Durée : 2 min.

```bash
cd ~/Sites/spring-boot
git switch main
git pull
git switch -c ch02/04-claude-review
```

### 2. Enregistrer le secret

Durée : 10 min.

1. Créez le jeton. La commande ouvre le navigateur, puis affiche un jeton qui commence par `sk-ant-oat` :

   ```bash
   claude setup-token
   ```

2. Enregistrez-le comme secret du dépôt. Collez le jeton quand la commande le demande :

   ```bash
   gh secret set CLAUDE_CODE_OAUTH_TOKEN
   ```

3. Vérifiez :

   ```bash
   gh secret list
   ```

**Résultat attendu** : `CLAUDE_CODE_OAUTH_TOKEN` apparaît dans la liste. La valeur n'est jamais réaffichée.

### 3. Écrire le workflow

Durée : 20 min. Modèle : exemples 1 et 2.

Créez `.github/workflows/claude-review.yml`, avec les deux déclencheurs.

Pour le prompt : la section de votre `CLAUDE.md` s'appelle "Revue de code (PR et session)".

**Résultat attendu** : le fichier est un YAML valide (l'extension YAML de VSCode ne souligne rien).

```bash
git add .github/workflows/claude-review.yml
git commit -m "ci: add Claude review on pull requests"
```

> **Point d'arrêt** : le workflow est prêt. Rien n'a encore tourné.

### 4. Ouvrir la PR et lire la revue

Durée : 15 min.

```bash
git push -u origin ch02/04-claude-review
gh pr create
gh pr checks --watch
```

**Résultat attendu** : les statuts `build` et `review` passent au vert, puis des commentaires de `github-actions[bot]` apparaissent sur la PR.

Vérifiez que la revue respecte les règles de `CLAUDE.md` :

1. chaque remarque est classée : bloquant, à améliorer, remarque ;
2. chaque remarque donne un constat, une explication, une direction et un lien de documentation ;
3. aucune remarque ne contient de code corrigé ni de suggestion GitHub applicable ;
4. pas de lien "Fix this".

Si la revue ne respecte pas ces règles, le problème vient du prompt ou de `CLAUDE.md` : notez-le pour la validation.

Puis mergez la PR, une fois `build` vert : l'étape 5 a besoin du workflow sur `main`.

> **Point d'arrêt** : la revue automatique fonctionne. L'étape 5 se fait depuis `main`.

### 5. Une PR de test (erreur volontaire)

Durée : 20 min.

1. Créez une branche de test depuis `main` à jour :

   ```bash
   git switch main
   git pull
   git switch -c test/claude-review
   ```

2. Dans `QuantityTest`, ajoutez un test qui appelle `Quantity.parse("250 g")` sans aucune assertion.
3. Committez, poussez, ouvrez la PR :

   ```bash
   git commit -am "test: add a test without assertion"
   git push -u origin test/claude-review
   gh pr create --fill
   ```

4. Attendez la revue : le test sans assertion doit être signalé, sans le code de l'assertion.
5. Ajoutez l'assertion, committez, poussez. Constatez qu'aucune nouvelle revue ne démarre.
6. Demandez une nouvelle revue :

   ```bash
   gh pr comment --body "@claude"
   ```

7. Fermez la PR sans la merger, et supprimez la branche :

   ```bash
   gh pr close --delete-branch
   git switch main
   ```

**Résultat attendu** : une première revue qui signale le test sans assertion ; aucune revue au push ; une seconde revue après la mention, qui ne signale plus le problème.

> **Point d'arrêt** : la pratique est terminée. Il reste la validation, en session.

---

## Validation

En session, Claude :

- relit la PR, le run et les deux revues de la PR de test ;
- vérifie les points ci-dessous ;
- vous pose les questions "expliquez".

Points vérifiables :

- [x] Le workflow lance une revue à l'ouverture d'une PR et sur une mention `@claude`, ni sur un brouillon ni pour Dependabot.
- [x] Les permissions se limitent à `contents: read` et `pull-requests: write`, avec `GITHUB_TOKEN`.
- [x] Le jeton Claude est un secret du dépôt, absent du code et de l'historique.
- [x] Les revues sont conformes à `CLAUDE.md` : classées, sans code corrigé, sans lien "Fix this".
- [x] La revue n'est pas un statut requis dans la ruleset.

Questions "expliquez" :

1. Que se passe-t-il si quelqu'un sans droit d'écriture commente `@claude` sur votre dépôt public ?
2. Pourquoi la revue de Claude n'est-elle pas un statut requis, alors que `build` l'est ?
3. Pourquoi une PR qui modifie `CLAUDE.md` est-elle encore relue avec les anciennes règles ?

---

## Documentation

- `anthropics/claude-code-action`, entrées et modes : https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md
- Sécurité de l'action (droit d'écriture, forks, `CLAUDE.md` de la branche de base) : https://github.com/anthropics/claude-code-action/blob/main/docs/security.md
- Claude Code GitHub Actions, installation et authentification : https://code.claude.com/docs/en/github-actions
- `GITHUB_TOKEN` et ses permissions : https://docs.github.com/en/actions/tutorials/authenticate-with-github_token
- Événement `issue_comment` (lancé depuis la branche par défaut) : https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#issue_comment

## Pour aller plus loin (facultatif)

- `--model` dans `claude_args` : choisir le modèle de la revue.
- `concurrency` : éviter deux revues simultanées sur la même PR (deux mentions rapprochées).
- Le plugin `code-review` (entrées `plugins` et `plugin_marketplaces`) : une revue toute faite, mais avec ses propres règles, pas celles de `CLAUDE.md`.
