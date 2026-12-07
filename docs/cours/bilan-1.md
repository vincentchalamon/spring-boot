# Bilan 1 - Étapes de recette

[Plan du cours](PLAN.md) > Bilan 1

## En bref

- **Objectif** : vérifier, sans exemple fourni, ce que vous savez faire seul après les chapitres 1 et 2.
- **Apport au projet** : le record `Step`, une étape de recette. Il rejoindra l'entité `Recipe` au chapitre 4, comme `Ingredient`.
- **Durée indicative** : une demi-journée.
- **Branche** : `bilan-1/step`.
- **Nouveauté à découvrir seul** : `java.time.Duration`, dans la Javadoc. C'est la seule API que vous n'avez pas encore vue.

Avancement :

- [ ] 1. Créer la branche
- [ ] 2. Le record `Step` et ses invariants
- [ ] 3. La durée totale d'une liste d'étapes
- [ ] 4. Ouvrir la PR
- [ ] Revue et grille de compétences

Ce bilan fixe le niveau d'accompagnement du chapitre 3.

- Bloquer, ce n'est pas échouer : un point bloquant signale une notion à reprendre en mode guidé.
- Si vous bloquez plus de 20 min, notez où, puis demandez un indice en session. L'indice sera noté dans la grille.

---

## Règles du bilan

1. Pas d'exemple fourni : vous partez de la Javadoc, des mémos et de votre propre code (`Quantity`, `Ingredient`).
2. Le code et les tests sont les vôtres, du premier au dernier caractère.
3. `./mvnw -ntp clean verify` doit passer en local, puis en CI, sans abaisser aucun seuil.

Mémos utiles :

- [Java pour PHP](memo-java-pour-php.md) ;
- [tests](memo-tests.md) ;
- [Maven](memo-maven.md).

---

## Énoncé

### Le besoin

Une recette contient une liste ordonnée d'étapes (cahier des charges).

- Une étape a un texte : "Préchauffer le four à 180 °C."
- Une étape peut avoir une durée : le front en fait un minuteur.
- Une recette affichera aussi une durée totale : la somme des durées de ses étapes.

### 1. Créer la branche

```bash
git switch main
git pull
git switch -c bilan-1/step
```

### 2. Le record `Step` et ses invariants

Créez le record `Step`, dans le package `recipe`, avec deux composants :

- `text` : le texte de l'étape ;
- `duration` : la durée de l'étape, de type `java.time.Duration`, optionnelle.

Règles :

1. `text` est obligatoire : `null` est refusé par une `NullPointerException` avec un message.
2. `text` ne peut pas être vide ni ne contenir que des espaces : `IllegalArgumentException` avec un message.
3. `text` est enregistré sans les espaces de début et de fin.
4. `duration` peut être absente.
5. Une durée présente est strictement positive : zéro et les durées négatives sont refusés par une `IllegalArgumentException`. Le message contient la durée refusée.

Contraintes :

- Suivez les décisions déjà prises pour `Ingredient` : composant optionnel et nullité (voir le plan, décision du 2026-11-18).
- Le record reste visible dans son package seulement, comme `Quantity` et `Ingredient`.

> **Point d'arrêt** : committez quand les règles 1 à 5 sont testées et que `verify` passe.

### 3. La durée totale d'une liste d'étapes

Ajoutez une méthode statique à `Step`, qui reçoit une liste d'étapes et renvoie leur durée totale.

Règles :

1. Le total est la somme des durées des étapes qui en ont une. Les étapes sans durée sont ignorées.
2. Si aucune étape n'a de durée, y compris pour une liste vide, la méthode le dit sans renvoyer `null` ni une durée nulle. Une recette sans minuteur n'est pas une recette de zéro minute.
3. La liste reçue n'est pas modifiée.

À vous de choisir :

- le nom de la méthode ;
- son type de retour, en accord avec la règle 2 ;
- son écriture : boucle ou stream. Justifiez le choix dans la PR.

> **Point d'arrêt** : committez quand les règles 1 à 3 sont testées et que `verify` passe.

### 4. Ouvrir la PR

1. `./mvnw -ntp spotless:apply`, puis `./mvnw -ntp clean verify`.
2. Relisez `git log origin/main..HEAD` avant d'écrire le titre et le "Quoi".
3. Remplissez le modèle de PR en entier, erreurs volontaires comprises : prouvez qu'une règle refuse ce qu'elle doit refuser.
4. Poussez et ouvrez la PR : la CI et la revue de Claude tournent.

```bash
git push -u origin bilan-1/step
gh pr create
```

**Résultat attendu** : `build` vert, une revue de Claude sur la PR.

---

## Validation

Correction en deux temps :

1. Claude relit la PR, au format revue de code (bloquant, à améliorer, remarque). Vous corrigez.
2. Un corrigé commenté, seulement si vous le demandez.

Points vérifiables :

- [ ] Les 5 règles du record et les 3 règles de la durée totale sont respectées, et chacune a son test.
- [ ] `./mvnw -ntp clean verify` passe en local et en CI, seuils inchangés.
- [ ] Les tests utilisent des tests paramétrés là où plusieurs entrées vérifient la même règle.
- [ ] La description de PR est complète : chaque choix technique a sa raison, les erreurs volontaires sont décrites.

Questions "expliquez" :

1. Le composant `duration` et le retour de la durée totale expriment tous deux une absence possible. Pourquoi pas de la même façon ?
2. Pourquoi refuser une durée de zéro, au lieu de la traiter comme une durée absente ?
3. Quel mutant PIT survivrait si un test ne vérifiait que des durées très positives (par exemple 10 min) ?

Grille de compétences, notée dans le journal (acquis, à consolider, non acquis) :

- syntaxe Java (record, constructeur compact, méthode statique) ;
- nullité (JSpecify, `@Nullable`, `requireNonNull`) ;
- `Optional` (quand l'utiliser) ;
- collections et streams ;
- tests (paramétrés, cas aux bornes, exceptions) ;
- chaîne qualité (Spotless, Error Prone, NullAway, JaCoCo, PIT) ;
- lecture de Javadoc (`Duration`) ;
- description de PR.

---

## Documentation

- `Duration` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Duration.html
- `Optional` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/Optional.html
- Streams, package `java.util.stream` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/stream/package-summary.html
- Tests paramétrés, JUnit : https://docs.junit.org/current/user-guide/#writing-tests-parameterized-tests
