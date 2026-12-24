# Journal du cours

[Plan du cours](PLAN.md) > Journal

Claude complète ce journal en fin de session. L'entrée la plus récente est en haut.

## Reprise

- **Étape en cours** : 4.1 (Migrations Flyway et premier test d'intégration), rédigée.
- **Prochaine action** : lire la théorie A de [l'étape 4.1](chapitre-04/etape-4.1.md) en exécutant l'exemple dans `sandbox/4.1/shop`, puis la pratique A sur la branche `ch04/01-flyway`.
- **À faire** : recaler les durées des chapitres suivants (reporté depuis la fin du chapitre 2).
- **Questions en attente** : traduction du contenu des recettes (plusieurs langues par recette), à décider en fin de projet.

---

## 2026-12-24 - Étape 3.5 validée

- **Fait** : théorie A et B, pratique A et B. Version pilotée par `${revision}` (`0.0.0-SNAPSHOT` par défaut) ; `release-api.yml` en deux jobs (`build` en lecture seule, `attest` pour l'attestation et l'envoi) ; section "Installer le jar" du `README.md`. PR #65, release `v0.2.0`. Vérifié : les deux workflows de release réussissent, le JAR et l'APK sont en `0.2.0`, l'attestation du JAR est valide et désigne `release-api.yml` sur le tag `v0.2.0`.
- **Initiatives** : avantage des deux jobs trouvé seul (rejouer la publication sans refaire le build).
- **Corrigé en revue** : `working-directory: front` repris du modèle ; `$JAR` dans une entrée `with:` ; `-DskipTests`, puis `package` au lieu de `verify` ; `environment: release`, qui donnait accès aux secrets de l'APK ; version insérée directement dans `run:` ; mot de passe en argument et chemin `target/` dans le `README.md`.
- **Corrigé par Claude, à la demande de Vincent** : l'étape Maven du workflow. `-Drevision="$TAG"` était vide (`env:` déclaré dans une autre étape) et aurait gardé le `v`.
- **Appris** : trajet de la version, du tag à `info` ; portée de `env:` limitée à son étape ; un workflow de release n'est testé ni par `actionlint` ni par la CI ; une attestation prouve l'origine et l'intégrité, pas l'absence de faille ; on ne republie pas une version, on en publie une nouvelle.
- **Flou** : raison des deux jobs (le code tiers du build, qui pourrait attester un faux JAR) ; clé durable de l'APK contre certificat temporaire de l'attestation ("je ne sais pas", expliqué) ; `build-info` écrit `META-INF/build-info.properties`, qu'Actuator lit (fichier oublié).
- **Acquis au rappel** : moment de l'erreur en Symfony (compilation du conteneur) et en Spring (démarrage) ; rôle de `spring-boot-dependencies` (versions seulement).
- **À consolider** : "Pourquoi" d'une PR avec les choix non évidents (déjà noté aux étapes 2.3, 2.4, 3.1 et 3.4) : raison des deux jobs absente, case cochée quand même.

## 2026-12-24 - Étape 3.4 validée

- **Fait** : théorie A et B, pratique A et B. `compose.yaml` (PostgreSQL 18, port libre, sans volume) ; `spring-boot-starter-jdbc`, `spring-boot-docker-compose` et driver PostgreSQL ; premier `application.yaml` (nom, `show-components`, exposition de `health` et `info`) ; goal `build-info` sans date ; section "Démarrer en local" du `README.md`. PR #62. Vérifié en local : 74 tests verts, `health` à `UP` avec `db`, `env`, `beans` et `metrics` en 404. Sessions du 2026-12-23 et du 2026-12-24.
- **Initiatives** : question sur le lien entre `spring-boot-docker-compose` et la `DataSource`, avec reformulation presque juste ; essai de `<goal time="off">` (date du jour observée par Vincent, non reproduite : 1980 en ligne de commande ; hypothèse non vérifiée : VSCode).
- **Corrigé en revue** : `POSTGRES_ROOT_PASSWORD`, qui n'existe pas dans l'image (reprise de MariaDB) ; `spring-boot-starter-jdbc-test` inutilisé ; titre de PR trop long ; lien du JDK vers OpenJDK au lieu de SDKMAN ; "Pourquoi" sans la base de données, puis PostgreSQL 18 et 19 inversés.
- **Appris** : `JdbcConnectionDetails` (informations de connexion) et `DataSource` (connexions) sont deux beans ; il vient du conteneur avec Compose, sinon de `spring.datasource.*` (`@ConditionalOnMissingBean`) ; le pool s'ouvre à la première utilisation ; Spring Boot n'arrête que les conteneurs qu'il a démarrés ; `503` pour la supervision ; `liveness` ne doit pas dépendre de la base.
- **Flou** : pourquoi le build passe sans base (aucun test ne démarre Spring : à redemander en 4.1) ; `java -jar` sans Compose : raison donnée, mécanisme oublié (module exclu du JAR) ; indicateur de `health` et endpoint d'Actuator confondus. Rappel : moment de l'erreur en Symfony (compilation du conteneur) et rôle de `spring-boot-dependencies` (versions seulement), toujours flous.
- **À consolider** : "Pourquoi" d'une PR avec les choix non évidents (déjà noté aux étapes 2.3, 2.4 et 3.1).

## 2026-12-23 - Étape 3.3 validée

- **Fait** : théorie A et B, pratique A et B. Sandbox `kitchen`, sans branche ni PR : `application.yaml` ; record `TimerProperties` (`kitchen.timer`, `@NotNull`, 1 minute à 24 heures) ; `TimerService.start` refuse une durée supérieure au maximum ; `TimerPropertiesTest` avec `ApplicationContextRunner` (8 cas) ; `application-demo.yaml`. Vérifié en local : 15 tests verts (Java en français et en anglais) ; `PT3H` sans profil, `PT15M` en `demo`, `PT1H` par variable d'environnement, `PT30M` par argument. Sessions du 2026-12-22 et du 2026-12-23.
- **Initiatives** : tests paramétrés avec `@CsvSource`, conversion en `Duration` comprise ; bornes testées à une unité près ; ligne de configuration entière en paramètre du test, pour couvrir la clé absente ; comparaison juste entre `*Properties` et la classe `Configuration` d'un bundle.
- **Corrigé en revue** : tests de rejet comparant des messages en français (3 échecs sur 9 avec Java en anglais), d'abord réglés par des `message = "..."` dans le record, puis par les codes d'erreur (`DurationMin.kitchen.timer.maxDuration`) ; clé absente et borne basse acceptée non testées ; classe de test nommée `KitchenPropertiesTest` ; imports inutilisés.
- **Appris** : `@ConfigurationProperties` décrit le binding, `@ConfigurationPropertiesScan` ou `@EnableConfigurationProperties` enregistre le bean, `@Validated` déclenche les contraintes ; `*Properties` (valeurs) contre `*Configuration` (beans) ; `@Value` pour un paramètre isolé, sans validation ; pas de record `*Properties` par `@Bean` ; ordre de priorité des sources ; un test ne doit pas dépendre de la langue de la machine.
- **Flou** : un `import static` n'importe qu'un nom (blocage sur `assertThatThrownBy`) ; répondre par la solution au lieu de la cause (théorie A, question 1 : clé inconnue ignorée et `0` par défaut ; théorie B, question 3 : deux JVM) ; validation, question 1 : manquent le record construit par `new` et l'injection par constructeur ; rappel : `spring-boot-dependencies` vu comme fournissant les dépendances, au lieu de leurs versions.
- **Acquis au rappel** : le mutant (flou au bilan 1).
- **Avis de Vincent** : un record intermédiaire pour une seule valeur est lourd dans un projet simple (RAD) ; une classe unique par application a plus de sens.
- **Cours** : mémo Spring (classe unique en sections, `@Value`, `*Properties` ou `*Configuration`, enregistrement du record) et mémo tests (`ApplicationContextRunner`) complétés (PR #50 et #51).

## 2026-12-22 - Étape 3.2 validée

- **Fait** : théorie A et B, exemples exécutés. Sandbox `kitchen`, sans branche ni PR : `TimerService` (horloge injectée par constructeur, `endOf`, `remaining`, minuteurs nommés dans une `ConcurrentHashMap`, bilan en `@PreDestroy`) ; `KitchenConfiguration` (deux `@Bean` `Clock` avec `@Profile("!demo")` et `@Profile("demo")`) ; `TimerServiceTest` sans Spring (4 cas). Vérifié en local : 10 000 minuteurs sur 10 000 à chaque exécution, `PT10M` en profil `demo`, 5 tests verts. Sessions du 2026-12-21 et du 2026-12-22.
- **Initiatives** : `@ParameterizedTest` et `@ValueSource` découverts seuls ; cas limite (fin = maintenant) ajouté au test ; questions hors étape sur `@Primary`, `@Qualifier`, le nom d'un bean et les combinaisons de profils, qui ont complété le cours ; question de théorie ambiguë signalée ; équivalents Symfony justes proposés (`#[AsAlias]`, `#[Autowire(service: ...)]`).
- **Corrigé en revue** : classe nommée `TimeService` au lieu de `TimerService` ; nom complet `java.time.Duration` au lieu d'un import ; tests de `remaining` construits via `endOf` (deux bugs peuvent se compenser) ; minuteur de durée négative pour simuler une fin dépassée ; constante `CREATED_AT` reprise de l'exemple.
- **Non corrigé (sandbox)** : `start` et `running` sans test ; `close()` recalcule `timers.size()` au lieu d'appeler `running()`.
- **Appris** : rien n'est un bean sans annotation ; dépendance manquante = échec au démarrage ; `@Configuration` est un `@Component`, et `@Bean` n'est lu que dans un bean ; injection par constructeur et `Clock.fixed` pour tester sans Spring ni attente ; JUnit crée une instance de la classe de test par méthode, `@BeforeEach` ; singleton partagé entre threads, `count++` non atomique (race condition), `AtomicInteger`, `ConcurrentHashMap` ; `@Profile` retire des candidats, `@Primary` en préfère un, `@Qualifier` en désigne un ; nom d'un bean (explicite, classe avec minuscule, exception JavaBeans, méthode `@Bean`) et conflit entre classes homonymes ; profil `default`.
- **Flou** : moment de l'erreur en Symfony (vue "à la première requête", au lieu de la compilation du conteneur ; et la classe y serait enregistrée de toute façon par `resource`) ; théorie B, question 3 : erreur "au build" au lieu de "au démarrage" ; validation, question 2 : raisonnement juste, mais temps relevés (1,8 s et 3 s) loin du `Time elapsed` par classe (0,07 s et 1,3 s) ; validation, question 3 incomplète (seulement "classe du JDK" ; manquent la construction avec logique ou paramètres, et plusieurs beans d'une même classe, comme en B2).
- **Question de Vincent** : "pas d'abstraction pour une seule implémentation" et SOLID : compatibles (la DIP ne demande pas une interface Java ; Mockito et les proxies CGLIB n'en ont pas besoin).
- **Cours** : exemple 5 bis (`@Primary`, `@Qualifier`), section "Le nom d'un bean", deux pièges et mémo Spring complétés (PR #46) ; question 3 de la théorie B précisée (PR #47).

## 2026-12-21 - Étape 3.1 validée

- **Fait** : parent `spring-boot-starter-parent` 4.2.0 ; starters webmvc, actuator, devtools (`runtime`, `optional`) et starters de test ; `spring-boot-maven-plugin` ; ménage du POM (`junit-bom`, versions d'AssertJ, JSpecify et du compiler retirées, `java.version` au lieu de `maven.compiler.release`) ; `QuinoaApplication` dans le package racine. PR #39. Vérifié sur `main` : `spring-boot:run` démarre, `/actuator/health` renvoie `UP`.
- **Initiatives** : starters de test repris du sandbox (ils fournissent JUnit, AssertJ et Mockito) ; question posée avant de committer sur le package de la classe d'application (`recipe` ou racine) ; conflit avec Dependabot (#37) bien résolu : surefire garde 3.7.0, plus récent que la 3.6.1 du parent (même raisonnement qu'Enforcer).
- **Corrigé en revue** : première vérification avec le parent seul ; JSpecify laissée en dépendance transitive alors qu'elle est importée dans le code ; versions du compiler et de surefire identiques au parent ; `ShopApplication` (nom de l'exemple) dans `recipe` ; commit `fix:` pour un renommage (`refactor:`) ; description de PR : "Pourquoi" général sans les choix techniques, sortie de `spring-boot:run` absente, message Arcmutate présenté comme un résultat.
- **Appris** : serveur HTTP embarqué (l'application est le serveur) ; parent = BOM + versions et configuration des plugins ; auto-configuration selon le classpath ; `repackage` exige une classe `main` (d'où l'échec de `verify` sans elle) ; `help:evaluate` pour lire la version gérée par le parent (`effective-pom` montre la version fusionnée) ; le scan part du package de la classe d'application ; Arcmutate (extensions payantes de PIT) ; GitHub ne lance aucun workflow `pull_request` sur une PR en conflit.
- **Flou** : théorie, question 2 (le parent réduit à la version de Java, au lieu des versions de dépendances et de plugins) ; théorie, question 3 (Actuator vu comme "intégré à Spring Boot", au lieu du starter + auto-configuration) ; validation, question 2 (`optional` de devtools, "je ne sais pas"), expliquée ; validation, question 3 : "le parent : spring-boot" au lieu de `spring-boot-dependencies` (le grand-parent) et sa propriété `junit-jupiter.version`.
- **À consolider** : "Pourquoi" d'une PR avec les choix non évidents (déjà noté aux étapes 2.3 et 2.4).
- **Incident** : la revue de Claude ne s'est pas lancée sur la PR #39 (ouverte en conflit, `opened` perdu ; le workflow n'écoute pas `synchronize`). Relance possible par un commentaire `@claude`. Revue faite en session.
- **Cours** : étape 3.1 corrigée en cours de route (PR #38) : `help:evaluate`, échec `repackage` en erreur volontaire, un seul commit pour le POM et la classe, piège JaCoCo/PIT retiré (il ne se déclenche pas).

## 2026-12-08 - Bilan 1 validé, phase guidée terminée

- **Fait** : record `Step` (texte obligatoire strippé, durée `@Nullable` strictement positive) ; `Step.totalDuration` en stream (`map` / `filter` / `reduce`) renvoyant `Optional<Duration>` ; `toString` au format humain ("1h 35m") ; tests paramétrés, 100 % de couverture, tous les mutants tués. PR #34, sans exemple fourni, `Duration` découverte seul dans la Javadoc.
- **Initiatives** : `toString` lisible (hors énoncé, accepté : l'affichage final reste au front) ; `parse("Préchauffer... 10 minutes")` envisagée puis écartée seul (KISS, hors périmètre) ; question métier posée sur les recettes sans durée, qui a mené à `Optional`.
- **Corrigé en revue** : `totalDuration` levait une `IllegalArgumentException` pour une liste vide ou sans durée (cas métier normal, pas une erreur) : passage à `Optional<Duration>` (bloquant) ; méthode `public` dans un record package-private ; `toString` non testé sur plusieurs unités (la regex n'était pas exercée, et PIT ne mute pas les regex) ; branche `steps.isEmpty()` redondante avec le test du total à zéro (code mort, source de mutant équivalent) ; `equals(Duration.ZERO)` remplacé par `isZero()` ; description de PR (appel statique écrit comme un appel d'instance, justifications absentes, sortie Maven recopiée de tête, liens Javadoc Java 8).
- **Appris** : `Optional` est un type de retour, pas un type de composant ni de paramètre (convention des auteurs ; JPA et Jackson mappent `null`, pas `Optional`) ; `isPresent()` + `get()` est un null-check déguisé, préférer `map` / `orElse` / `ifPresentOrElse` ; un mutant PIT est une modification du code compilé, pas une entrée de test ; un mutant survivant signale un test manquant ou du code mort (mutant équivalent).
- **Flou** : mutant confondu avec une entrée de test (répondu "une liste contenant null") ; relire un rapport PIT ensemble au chapitre 3.
- **Ressenti de Vincent** : les descriptions de PR demandées semblent parfois trop longues ("le code est plus explicite", "une longue description = faux signal de complexité"). Accord trouvé : viser court, sans paraphraser le code ; l'exigence porte sur la fidélité et la raison de chaque choix non évident, pas sur le volume (décision dans le plan).
- **Grille de compétences** :
  - acquis : record, constructeur compact, méthode statique ; nullité (JSpecify, `requireNonNull`) ; collections et streams ; tests (paramétrés, bornes, exceptions) ; chaîne qualité (seuils inchangés, CI verte) ; lecture de Javadoc (`Duration`) ;
  - à consolider : `Optional` (premier réflexe exception, puis `isPresent()` + `get()`) ; description de PR (trois itérations) ; mutation testing (mutant vs entrée de test).
- **Décision** : la phase guidée est terminée ; le chapitre 3 démarre en semi-guidé, comme prévu au plan.

## 2026-12-07 - Étape 2.4 validée, chapitre 2 terminé

- **Fait** : `.github/workflows/claude-review.yml` (mode automation, `GITHUB_TOKEN`, `contents: read` et `pull-requests: write`, `--allowedTools` restreint, `include_fix_links: false`) ; secret `CLAUDE_CODE_OAUTH_TOKEN`. PR #30. PR de test #31 : test sans assertion signalé en bloquant sans le correctif, aucune revue au push, nouvelle revue sur `@claude` qui ne le signale plus (et repère un test redondant).
- **Initiatives** : filtre `author_association == 'OWNER'` sur les deux déclencheurs, condition `dependabot` devenue inutile supprimée ; essai de `synchronize` et `reopened`, retirés après discussion.
- **Corrigé en revue** : numéro de PR vide sur `issue_comment` (signalé par la revue de Claude) ; "bloquant" de la revue sur l'auteur du commentaire surclassé (l'action vérifie déjà le droit d'écriture).
- **Appris** : modes automation et tag ; deux jetons (Claude, GitHub) ; `issue_comment` lancé depuis `main`, d'où une mention sans effet avant le merge et un run absent de l'onglet Checks de la PR (suivi via Actions ou `gh run watch`) ; `CLAUDE.md` repris de la branche de base.
- **Flou** : question 1 de validation, seul le filtre du workflow cité, pas le contrôle du droit d'écriture fait par l'action ; question 3, "idem pour le workflow" : faux sur `pull_request`, où GitHub exécute la version du workflow de la PR (vu en direct : `synchronize` a tourné depuis la branche).
- **À consolider** : description de PR, "Pourquoi" sans les choix techniques (`GITHUB_TOKEN`, pas de `synchronize`) alors que la case était cochée.
- **Revue de Claude** : un écart à la règle d'or (expression exacte donnée dans une direction de correction) sur la première revue, non répété ensuite. `CLAUDE.md` inchangé, à surveiller.
- **Cours** : pièges "run de la mention absent de la PR" et "workflow modifié dans une PR" ajoutés à l'étape 2.4.

## 2026-12-07 - Étape 2.3 validée

- **Fait** : `.github/workflows/ci.yml` (`./mvnw -B -ntp verify`, JDK lu dans `.sdkmanrc`, cache Maven, rapports en artefact avec `!cancelled()`) ; `.github/dependabot.yml` (`build` avec scope pour Maven, `ci` pour les actions) ; statut `build` requis dans la ruleset `main`. PR #26. Cache vérifié au second run (27 s contre 33 s) ; PR rouge volontaire : merge bloqué, rapport Surefire du test cassé dans l'artefact, puis `git revert`.
- **Corrigé en revue** : la description de la PR annonçait la ruleset renforcée alors que la règle manquait ; sous-étapes 4 et 5 pas encore faites à l'ouverture de la PR.
- **Appris** : `verify` exécute toutes les phases précédentes, donc pas d'étapes séparées dans le YAML ; statut requis = nom du job ; un renommage du job bloque toutes les PR.
- **Flou** : `always()` contre `!cancelled()` (pensait que `!cancelled()` ne tournait pas sur un build vert ; la seule différence est l'annulation) ; ce qui garantit l'équivalence CI / local (répondu "dépôt vierge" au lieu de "même commande, Maven Wrapper et `pom.xml`").
- **À consolider** : description de PR fidèle à ce qui est réellement fait (quatrième PR de suite avec une remarque sur la description).

## 2026-12-07 - Étape 2.2 validée

- **Fait** : JaCoCo (agent, rapport, seuils `LINE` 0.75 et `BRANCH` 0.90) ; PIT dans `verify` (mutateurs `STRONGER`, seuil 85) ; cas `" g"` et `"250 "` ajoutés à `rejectsInvalidInputFormat`, 32 mutants tués sur 32. PR #23. Cycle A et théorie B entre le 2026-12-03 et le 2026-12-07.
- **Initiatives** : configuration de PIT écrite dès la théorie (comme en 2.1) ; retour sur la lisibilité des messages de PIT, d'où le lexique du mémo tests.
- **Corrigé en revue** : seuil `LINE` égal à la valeur actuelle et `BRANCH` très bas (remontés avec une marge, sur recommandation de Claude) ; titre de PR `chore:` puis trop long ; description : `STRONGER` sans raison, entrées ajoutées non nommées, erreurs volontaires absentes, JaCoCo décrit comme mesurant "un seuil de tests écrit".
- **Appris** : agent Java et propriété `argLine` ; lignes et branches ; mutants tués, survivants, équivalents ; test strength ; groupes de mutateurs ; tests aux bornes ; une condition d'un `||` testée seulement si un cas est refusé par elle seule ; JaCoCo (chaque condition vraie et fausse) contre PIT (chaque condition indispensable).
- **Flou** : nombre de branches de `a || b` (répondu 2 au lieu de 4) ; tests aux bornes (question non comprise, acquise après le calcul pas à pas de `signum`, puis bonne réponse sur `1.25`) ; B2 bloqué : solution montrée à la demande, mais raisonnement retrouvé seul à partir du tableau des conditions ; question 2 de validation ("je ne sais pas"), expliquée.
- **À consolider** : description de PR, troisième PR de suite (mergée avec des manques assumés) ; le modèle de PR est enrichi pour guider (invites "choix technique et raison", "erreurs volontaires") ; conception des cas de test (bornes, conditions combinées) : à reprendre dans le rituel de rappel, et à surveiller au bilan 1.
- **Cours** : lexique PIT dans le mémo tests, piège "messages de PIT peu parlants", modèle de PR enrichi à la demande de Vincent ; section "Commandes" de `CLAUDE.md` complétée.

## 2026-11-25 - Préparation de l'étape 2.2

- **Cours** : `etape-2.2.md` ; mémo Maven complété (executions multiples, dépendances de plugin, rapports, `-DskipPitest`). Exemples exécutés sur `shop` (JaCoCo 0.8.16, PIT 1.30.2, pitest-junit5-plugin 1.2.3, compatible JUnit 6).
- **Constaté sur une copie du projet** : couverture des lignes 80 % (`RecipeType` et `Diet` jamais exécutés), branches 96 % ; PIT `DEFAULTS` 100 %, `STRONGER` 94 % avec deux survivants sur la condition de `Quantity.parse` (exercice B2).
- **Décisions** : voir le plan (`STRONGER`, PIT dans `verify`).

## 2026-11-25 - Étape 2.1 validée

- **Fait** : Maven Enforcer (Java `[25,)`, Maven `[3.9,4)`) ; Spotless + palantir-java-format, 4 fichiers reformatés ; VSCode sans formatage Java à l'enregistrement ; Error Prone et NullAway (`ERROR`, `OnlyNullMarked`) avec `.mvn/jvm.config` ; `failOnWarning` ; 3 tests annotés `@SuppressWarnings("NullAway")` ; `Quantity.parse` passé à `split(" ", -1)` avec refus des parties vides, `"250 g "` désormais refusé et testé. 8 commits séparés par sujet, PR #20.
- **Initiatives** : configuration de la théorie essayée sur le projet avant les exercices ; ordre des commits choisi pour que chacun passe `verify` (le `fix:` avant `failOnWarning`) ; `--fixup` pour corriger un commit non poussé.
- **Corrigé en revue** : `-Xplugin:ErrorProne` en double (`plug-in not found: ErrorProne`) ; bloc `"[java]": {}` vide, sans effet sur le formatage à l'enregistrement ; `<plugins>` avant `<pluginManagement>` (corrigé seul) ; idée de remplacer la condition de `parse` par un stream (ne compile pas, `map` ne retire rien, moins lisible) ; titre et description de PR, réécrits par Claude à la demande de Vincent.
- **Appris** : plugins, goals, executions, phases par défaut (`enforce` à `validate`, `check` à `verify`) ; `<configuration>` au niveau plugin pour les goals lancés en ligne de commande (`spotless:apply`) ; intervalles de versions ; réglages VSCode par langage ; Error Prone tourne dans `javac`, pas dans VSCode ; `ReturnValueIgnored` (immuabilité de `BigDecimal`), `StringSplitter` (`split` supprime les chaînes vides finales) ; NullAway et `@SuppressWarnings` ciblé ; `failOnWarning`.
- **Flou** : phase d'Enforcer, d'abord placée à `verify` (corrigé en validation) ; B2 d'abord "sans erreur" avec `./mvnw compile` : probablement lancé avant que l'enregistrement soit effectif. À surveiller.
- **À consolider** : description de PR, toujours le point faible (titre partiel, `feat:` pour de l'outillage, changement de comportement non énoncé, "Comment c'est testé" sans les erreurs volontaires). Exemple de référence : la description de la PR #20. Le `return null` de B3 n'a pas été fait par Vincent (démontré par Claude dans la PR).
- **Cours** : étape 2.1 précisée (réglage `editor.formatOnSave` nommé en A4, pièges `-Xplugin` en double et `Shift+Alt+F`) ; section "Commandes" de `CLAUDE.md` complétée.

## 2026-11-23 - Préparation de l'étape 2.1

- **Cours** : `chapitre-02/README.md`, `etape-2.1.md`, section "Plugins et phases" du mémo Maven. Exemples exécutés sur le projet `shop` (Spotless 3.12.0, palantir-java-format 2.103.0, Error Prone 2.53.0, NullAway 0.14.4, Enforcer 3.7.0).
- **Constaté sur une copie du projet** : palantir reformate 5 fichiers ; NullAway signale 3 tests qui passent `null` exprès ; Error Prone signale `StringSplitter` dans `Quantity.parse` (exercice B4).
- **Décisions** : voir le plan (palantir, NullAway inclus, `failOnWarning`).

## 2026-11-23 - Étape 1.3 validée, chapitre 1 terminé

- **Fait** : record `Ingredient` (nom, précision et quantité `@Nullable`, `strip`, `toString` à quatre cas) et ses tests (`@CsvSource` avec `nullValues` et apostrophes) ; règle `Ingredient.duplicateNames` (streams, `groupingBy` + `counting`, `Function.identity()`, `Locale.ROOT`) testée par `@MethodSource` ; messages de `Quantity` avec la valeur refusée ; VSCode : commentaires non reformatés, analyse de nullité automatique. PR #17. Cycle A le 2026-11-18, cycle B le 2026-11-23 après quelques jours de pause.
- **Initiatives** : messages d'erreur de `Quantity` enrichis ; commits séparés par sujet ; `java.compile.nullAnalysis.mode` pour exploiter JSpecify dans l'IDE.
- **Corrigé en revue** : tests de `strip()` inopérants (`@CsvSource` retire les espaces) ; "vide" testé seulement avec `""` ; message attendu recalculé dans `QuantityTest` ; `duplicateNames` d'abord non compilable (référence de méthode avec argument, `filter` sur une `Map`, `Set` d'entrées) ; trois règles dans un seul cas de test ; source `@MethodSource` homonyme de la méthode testée.
- **Appris** : `List` / `Set` / `Map` et leurs implémentations, `List.of` / `Arrays.asList` / `ArrayList` / `List.copyOf` (copie superficielle, éléments partagés), génériques, `var`, `int` / `long` et suffixe `L`, `Integer` différent de `Long` pour `equals`, `@Nullable` contre `Optional` (rôle de la valeur), streams paresseux et à usage unique (comparaison avec un générateur PHP), lambdas et références de méthode, `groupingBy`, `entrySet()`, `Locale.ROOT` ("langue machine" ; la locale porte sur les opérations, pas sur les chaînes), text blocks (marge fixée par le `"""` fermant), `@MethodSource` pour des listes, `Set.of` refuse les doublons, `Alt+Haut/Bas`, `Alt+Z`, zoom VSCode.
- **Flou** : la `Map` de `groupingBy` (clé = valeur calculée, pas l'élément), revenue trois fois avant d'être acquise en validation.
- **À consolider** : titre et "Quoi" des PR couvrant tous les commits (relire `git log origin/main..HEAD` avant d'ouvrir la PR) ; "Pourquoi" fidèle à l'usage réel ; commande de test vérifiée avant de la publier.
- **Décisions** : traduction des messages de l'API ajoutée à l'étape 7.1, traduction du contenu en attente (PR #16) ; durées recalées (PR #14) ; panorama des collections dans le mémo (PR #15).

## 2026-11-18 - Étape 1.2 validée

- **Fait** : enums `RecipeType`, `Diet`, `Unit` (symbole + `fromSymbol`, sensible à la casse) et `UnitTest` (`@CsvSource`, `@EnumSource`) ; JSpecify 1.0.1 et `package-info.java` `@NullMarked` ; `Quantity` en record (`BigDecimal` normalisé par `stripTrailingZeros`, `Unit`, `requireNonNull` avec message), `parse` simplifié ; 41 tests. PR #11.
- **Initiatives** : suppression du `try` / `catch` de `parse` (proposée par Vincent, `NumberFormatException` étant une `IllegalArgumentException`) ; réglage `java.completion.favoriteStaticMembers` pour AssertJ.
- **Corrigé en revue** : `Unit` avec kg, l, cup, oz, lb (contraire au cahier des charges) ; `equalsIgnoreCase` non testé ; `@CsvSource` recopiant toute l'énumération ; `equals` / `hashCode` réécrits dans le record ; égalité `1.0` / `1.00` non testée ; test d'arithmétique portant sur `BigDecimal` au lieu de `Quantity` ; visibilité incohérente ; noms de tests (`ignoresSymbolCase` qui vérifiait l'inverse, `symfonyRoundTrips`) ; titre et "Quoi" de PR incomplets.
- **Appris** : enums Java (champ, constructeur privé, `values`, `valueOf` par nom, `switch` expression exhaustif) ; conversion implicite de JUnit (texte vers enum, `BigDecimal`) ; records (accesseurs sans `get`, constructeur compact, immuabilité superficielle, record et Value Object) ; `BigDecimal` (construction depuis `String`, `equals` et échelle, `compareTo`, `stripTrailingZeros`, `toPlainString`, `signum`) ; JSpecify (`@NullMarked` par défaut non nul, `@Nullable`, contrat vérifié par l'outillage et non par `javac`) ; visibilités (`protected` élargi au package) ; `Shift+Alt+O`.
- **Flou** : la normalisation, d'abord vue comme une protection contre les approximations (c'est l'échelle de `BigDecimal.equals` qu'elle traite) ; pourquoi un `catch (IllegalArgumentException)` reçoit une `NumberFormatException` (hiérarchie des exceptions, déjà vue en 1.0).
- **À consolider** : "Pourquoi" d'une PR (la vraie raison technique) ; titres de PR plus courts.
- **Cours** : exemple 4 précisé (les trois fichiers, dont `package-info.java`), question 2 du cycle B reformulée, tableau des symboles aligné sur les choix de Vincent.
- **Durées** : recalées sur le réel à la demande de Vincent (détail dans les décisions du plan) : une étape vaut environ une demi-journée, pas une journée.

## 2026-11-17 - Étape 1.1 validée

- **Fait** : Maven Wrapper (Maven 3.9.16), `pom.xml` (`io.github.vincentchalamon:obi-wan-quinoa-api`, JUnit 6.1.3 via BOM, AssertJ 3.27.7, compiler et Surefire épinglés), `Quantity` dans `io.github.vincentchalamon.quinoa.recipe`, `QuantityTest` (19 tests, dont des tests paramétrés en avance sur la 1.2). PR #8.
- **Initiatives** : `@ParameterizedTest` / `@ValueSource` utilisés dès la 1.1 ; `hasToString`.
- **Corrigé en revue** : règle de l'unité non testée (atteignable seulement par le constructeur) ; `assertThat(...)` au lieu de `assertThatThrownBy` (erreur de compilation) ; `hasCause` (type et message) au lieu de `hasCauseInstanceOf` ; message attendu recalculé dans le test ; noms de tests (`parsesText` qui testait `toString`) ; `isTrue()` sur `equals` ; type de commit `tests:` ; titre et description de PR. Test des `double` corrigé par Claude à la demande de Vincent (limite énoncée par `isNotEqualTo(0.3)`).
- **Incidents** : `pom.xml` vide car non enregistré (`input contained no data`, pris pour un problème de droits) ; VSCode gardait le dépôt en "projet invisible" : nettoyage du workspace Java puis "Reload Window". Les deux ajoutés aux pièges de l'étape.
- **Appris** : GAV, `-SNAPSHOT`, phases du cycle de vie, plugins vs dépendances, `pluginManagement`, scope `test`, BOM (liste de versions importée), médiation des versions "la plus proche gagne" (pas de résolution de contraintes comme Composer), Wrapper (`mvnw`), pas d'alias d'import en Java, JUnit / AssertJ face à PHPUnit, `@CsvSource` (vide = `null`, `''` = chaîne vide).
- **Flou** : le BOM (compris après une explication en trois temps) ; la correspondance par `groupId:artifactId` exact, pas par préfixe.
- **À consolider** : description de PR (incomplète deux PR de suite : "Quoi" partiel, "Comment c'est testé" sans résultat attendu) ; choix du type Conventional Commits (`test:` puis `chore:` avant `build:`) ; un test qui documente une limite doit l'énoncer.

## 2026-11-17 - Étape 1.0 validée

- **Fait** : `ReadQuantity.java` (cycle A) ; `Quantity.java` (classe `final`, champs `private final`, validation dans le constructeur, `parse`, `equals` / `hashCode` / `toString`) et `QuantityDemo.java` (cycle B), dans `sandbox/1.0/`. Toutes les entrées invalides donnent un message et le code `1`.
- **Initiatives** : messages distincts pour "argument manquant" et "trop d'arguments" ; `parse` enveloppe la `NumberFormatException` dans un message plus clair, en conservant la cause.
- **Corrigé en revue** : règle "exactement deux parties" écrite `> 2` (pile d'exception sur `"250 "`) ; `%.1f` arrondissait `0.25` en `0,3` (locale) ; `Double` au lieu de `double` ; `isNaN || isInfinite` au lieu de `isFinite` ; `trim().isEmpty()` puis `isEmpty() || isBlank()` au lieu de `isBlank()` ; cause d'exception perdue ; classe non `final`.
- **Appris** : `instanceof` simple vs avec variable (test + cast) ; constructeur vs méthode statique vs méthode d'instance ; méthode de fabrique (`parse`) ; `this` implicite, obligatoire seulement en cas de masquage ; `hashCode` par défaut lié à l'identité, collisions normales, contrat à sens unique ; buckets d'un `HashSet` ; `List` / `Map` / `Set` face au tableau PHP ; `Math.round` renvoie un `long` et arrondit les moitiés vers plus l'infini.
- **Flou** : correspondance des collections avec le tableau PHP (`HashSet` d'abord pris pour un tableau associatif, qui est une `Map`) ; méthode de fabrique d'abord vue comme l'outil par défaut, puis comme le moyen de l'injection de dépendances (c'est le constructeur classique) ; `final` sur la classe ne rend pas les champs `final`.
- **Javadoc** : `isFinite` trouvée par l'autocomplétion ; `Math.round` trouvée dans la Javadoc, type de retour lu dans "Returns".

## 2026-11-17 - Étape 0.3 validée, chapitre 0 terminé

- **Fait** : `.gitignore` (contenu de `.vscode/` sauf les deux fichiers partagés, `target/`, `sandbox/`, négations de `*.sql` et `*.http` contre le `.gitignore` global) ; `.sdkmanrc` committé ; modèle de PR ; merge en squash seul, titre de PR comme message ; ruleset `main` sans exception. Push direct refusé (`GH013`, règle citée : "merges must occur on the web"). PR #2 (0.3) et #3 (0.2) mergées.
- **Corrigé en revue** : négation sous `.vscode/` (dossier exclu) laissée en l'état après l'erreur volontaire ; `target/` et négations `*.sql` / `*.http` oubliées ; modèle de PR recopié de l'exemple (`composer ci`) ; description de PR : `gh check-ignore` au lieu de `git check-ignore`, "Quoi" incomplet, test limité au cas simple.
- **Incident** : B6 fait avant B5. La branche `ch00/02-vscode`, jamais poussée, a été supprimée par `git branch -D` ; commit retrouvé via le reflog et branche recréée.
- **Appris** : trois niveaux d'ignore (global, projet, `.git/info/exclude`) et leur priorité ; pas de ré-inclusion sous un dossier exclu ; modèle de PR lu sur la branche par défaut ; squash et titre de PR ; `check-ignore` n'affiche pas les fichiers suivis (`--no-index`).
- **Rappel 0.1** : `java Weather.class` presque juste (attribué à tort au mot-clé `class` : c'est la classe `class` du package `Weather`) ; valeur exacte de `compareTo` (`0`) non donnée.
- **Flou** : le squash "réécrit" les commits (non : il en crée un nouveau sur `main`, la branche reste intacte) ; reflog vu en passant seulement.
- **Cours** : relecture du chapitre 0 (PR #1 : B1 en une commande `gh repo edit`, `==` Java vs `===` PHP, quatre réglages en 0.2) ; documents du cours désormais via PR `docs/...`.

## 2026-11-16 - Étape 0.2 validée

- **Fait** : extensions installées ; `.vscode/extensions.json` (9 extensions), `.vscode/settings.json`, `.editorconfig` committés sur `ch00/02-vscode` (`c550ae1`) ; police et confort de lecture ; erreur vue pendant la frappe ; premier débogage avec point d'arrêt et Debug Console.
- **Corrigé en revue** : réglage de portée projet placé dans un bloc `[java]` (ignoré) ; réglage imbriqué `"editor": {...}` ; `files.insertFinalNewline` d'abord mis dans les réglages utilisateur au lieu du dépôt.
- **Appris** : réglages utilisateur (machine, préférences) vs workspace (projet, partagé) vs `.editorconfig` (tous éditeurs) ; le formateur JSON de VSCode ignore `.editorconfig` ; JDT LS compile en continu avec le compilateur d'Eclipse (messages différents de `javac`).
- **Flou** : qui garantit le formatage (le build et la CI au chapitre 2, pas l'IDE) ; comment l'indentation de `.editorconfig` arrive jusqu'au formateur Java (via les réglages de l'éditeur).
- **Cours** : REST Client remplacé par httpYac ; pièges ajoutés à l'étape 0.2. Côté Claude : committer les documents via un worktree, sans changer la branche de Vincent.

## 2026-11-16 - Étape 0.1 validée

- **Fait** : JDK 25 via SDKMAN, httpie, Docker vérifié ; `HelloWorld.java`, `Hello.java`, `Weather.java` (forme compacte) dans `sandbox/0.1/` ; prédictions jshell.
- **Initiatives** : message d'erreur sur `System.err` quand l'argument manque.
- **Appris** : `==` compare les références, `equals` le contenu ; `BigDecimal.equals` tient compte de l'échelle (`1.0` différent de `1.00`), `compareTo` non.
- **Flou** : pourquoi `java Weather.class` échoue (nom de classe interprété comme package `Weather` + classe `class`) ; `compareTo` renvoie un signe (-1, 0, 1, comme `<=>` en PHP), pas une différence.
- **Pour aller plus loin** : code de sortie non nul en cas d'erreur (`System.exit`).
- **Cours** : méthode pédagogique définie (théorie puis pratique, accompagnement dégressif, bilans, rituels, mise en forme) ; plan et chapitre 0 restructurés. Étape 0.1 jugée "OK à 75 %", à peaufiner à l'usage.

## 2026-11-16 - Mise en place

- Création du dépôt, du plan et de `CLAUDE.md`.
