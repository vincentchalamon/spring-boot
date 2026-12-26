# Plan du cours Java / Spring Boot

Construire, étape par étape, l'API REST du gestionnaire de recettes décrit dans le [cahier des charges](../cahier-des-charges.md), pour apprendre **Java moderne** puis **Spring Boot**, avec tests, qualité et CI dès le départ.

- **Public** : développeur Symfony / API Platform expert, débutant en Java.
- **Rythme** : temps plein, avec des interruptions. Les durées sont des estimations d'effort, pas un calendrier : une étape peut s'étaler sur plusieurs sessions et plusieurs jours.
- **Durée estimée** : environ 22,5 jours d'effort, plus le bonus. Repère : une journée d'effort vaut environ 7 h, une étape environ une demi-journée.
- **Où reprendre** : le [journal](JOURNAL.md), entrée la plus récente en haut.
- **Détail** : un dossier par chapitre (`chapitre-XX/README.md`) et un fichier par étape (`etape-X.Y.md`), rédigés par Claude au démarrage.

## Comment travailler

1. Ouvrir une session Claude dans le dépôt : `cd ~/Sites/spring-boot && claude`.
2. Demander "On reprend" ou "On attaque l'étape X.Y". Claude fait le point de reprise (journal), pose 2 ou 3 questions de rappel, puis fixe l'objectif de la session.
3. Lire la théorie de l'étape en exécutant les exemples, puis faire la pratique.
4. Exercices temporaires dans `sandbox/` : jamais committés, vérifiés par Claude en local.
5. Code du projet sur la branche `chXX/YY-slug`, créée depuis `origin/main`. Committer souvent (Conventional Commits).
6. Ouvrir la PR : la CI et la revue Claude (à partir du chapitre 2) tournent. Corriger, faire valider, merger.
7. Fin de session : Claude pose les questions "expliquez", puis note dans le journal ce qui est fait, appris, flou, et la prochaine action.

Modèle d'une étape :

- **En bref** : objectif, apport au projet, durée, avancement ;
- **Théorie** : ce qui change par rapport à PHP / Symfony, concepts, exemples complets exécutés, pièges, questions ;
- **Pratique** : sous-étapes courtes sur le code du projet, avec modèle, résultat attendu et points d'arrêt ;
- **Validation** : critères vérifiables et questions "expliquez".

Une étape chargée enchaîne deux cycles théorie puis pratique.

Accompagnement dégressif (détail dans `CLAUDE.md`) :

- **Guidé** (chapitres 0 à 2) : un exemple complet à adapter pour chaque exercice ;
- **Semi-guidé** (chapitres 3 à 6) : exemples pour la syntaxe et les API nouvelles seulement ;
- **Autonome** (chapitres 7 à 10) : objectifs, notions, pièges, documentation.

Chaque phase se termine par un **bilan** : une vraie fonctionnalité du projet, réalisée sans exemple, qui fixe le niveau d'accompagnement de la suite.

Syntaxe de référence : [mémo Java pour un développeur PHP](memo-java-pour-php.md), complété au fil des chapitres.

## Avancement

| Chapitre | Phase | Jours | Statut |
|---|---|---|---|
| 0. Environnement et dépôt | guidée | 0,5 | terminé |
| 1. Java moderne, sans framework | guidée | 2 | terminé |
| 2. Qualité et CI | guidée | 1,5 | terminé |
| Bilan 1. Étapes de recette | bilan | 0,5 | terminé |
| 3. Fondamentaux Spring Boot | semi-guidée | 2,5 | terminé |
| 4. Persistance | semi-guidée | 2,5 | en cours |
| 5. API REST : lecture | semi-guidée | 2 | à faire |
| 6. Contrat OpenAPI | semi-guidée | 1 | à faire |
| Bilan 2. Autocomplétion | bilan | 1 | à faire |
| 7. API REST : écriture | autonome | 2 | à faire |
| 8. Sécurité | autonome | 2 | à faire |
| 9. Images | autonome | 1,5 | à faire |
| 10. Observabilité et packaging | autonome | 2 | à faire |
| Bilan 3. "Dans mon frigo" | bilan | 1,5 | à faire |
| Bonus. Serveur MCP | autonome | 1,5 | optionnel |

---

## Chapitre 0 - Environnement et dépôt

Apport au projet : configuration VSCode partagée, `.gitignore`, modèle de PR, protection de `main`. Détail : [chapitre-00](chapitre-00/README.md).

- [x] **0.1 JDK et outils en ligne de commande**
  - Objectif : disposer d'un JDK et des CLI du projet.
  - Notions : JDK vs JRE, distributions (Temurin), SDKMAN (équivalent de phpenv / asdf), `JAVA_HOME`, `java`, `javac`, `jshell` (REPL, équivalent `php -a`).
  - Livrable : JDK 25 Temurin installé via SDKMAN ; `docker`, `gh`, `httpie` disponibles.
  - Validation : `java -version` et `javac -version` affichent 25 ; un premier `HelloWorld.java` exécuté avec `java HelloWorld.java` (lancement direct d'un fichier source) ; un essai dans `jshell`.

- [x] **0.2 VSCode pour Java**
  - Objectif : un IDE productif et une configuration partagée via le dépôt.
  - Notions : Language Server Java (Eclipse JDT LS), extensions, réglages de workspace.
  - Extensions : Extension Pack for Java (Red Hat, Microsoft), Spring Boot Extension Pack, Container Tools, httpYac (fichiers `.http` versionnés), SonarQube for IDE, EditorConfig, GitLens, XML (Red Hat, pour `pom.xml`), YAML.
  - Livrable : `.vscode/extensions.json` (recommandations), `.vscode/settings.json` (formatage et organisation des imports à l'enregistrement ; le JDK reste dans les réglages utilisateur), `.editorconfig`.
  - Validation : VSCode propose les extensions à l'ouverture ; le `HelloWorld` se lance et se débogue depuis l'IDE (point d'arrêt atteint).

- [x] **0.3 Conventions du dépôt**
  - Objectif : poser le cadre GitHub Flow avant d'écrire du code.
  - Notions : protection de branche, modèle de PR, `.gitignore` Java/Maven/VSCode.
  - Livrable : `.gitignore` (dont `sandbox/`), `.sdkmanrc` (créé en 0.1), `.github/pull_request_template.md`, protection de `main` (PR obligatoire ; le statut CI requis sera ajouté au chapitre 2).
  - Validation : un push direct sur `main` est refusé ; première PR mergée.

## Chapitre 1 - Java moderne, sans framework

Apport au projet : le projet Maven et les types de valeur de la recette (type, régime, unité, quantité, ingrédient), en Java pur et testés, réutilisés tels quels au chapitre 4 (`@Embeddable`, enums JPA). La mise à l'échelle des portions et la conversion métrique/US sont à la charge du front (hors-ligne) : l'API stocke et expose des quantités structurées en unités canoniques. Détail : [chapitre-01](chapitre-01/README.md).

Fil rouge `Quantity` : la même valeur est réécrite à chaque étape avec un meilleur outil (classe classique en 1.0, projet Maven et tests en 1.1, record avec `BigDecimal` et enum `Unit` en 1.2). Elle devient ensuite un composant de `Ingredient` (1.3), un `@Embeddable` (4.2), un champ des DTO JSON (5.1, 7.1) et un schéma du contrat OpenAPI (6.1).

- [x] **1.0 Syntaxe de base**
  - Objectif : écrire de petits programmes Java avant d'aborder Maven.
  - Notions : types primitifs et objets, `String`, opérateurs, conditions, boucles, tableaux, méthodes, classes (champs, constructeur, `this`, visibilité), `equals` / `hashCode` / `toString` écrits à la main, exceptions (`throw`, `try` / `catch`), conversion texte vers nombre ; lire une Javadoc.
  - Livrable : `Quantity` en classe classique (valeur `double`, unité `String`, validation dans le constructeur) et un `main` de démonstration qui lit `250 g` en argument ; dans `sandbox/1.0/`, vérifié en session.
  - Validation : programme fonctionnel, y compris sur une entrée invalide ; Vincent retrouve seul dans la Javadoc la méthode adaptée à un besoin donné.

- [x] **1.1 Projet Maven à la main**
  - Objectif : comprendre Maven avant que Spring ne le cache.
  - Notions : `pom.xml` (équivalent de `composer.json`), coordonnées `groupId:artifactId:version`, cycle de vie (`compile`, `test`, `package`, `verify`), arborescence `src/main/java` / `src/test/java`, packages (équivalent des namespaces PSR-4), Maven Wrapper (`mvnw`, équivalent d'un binaire Composer versionné), `maven-compiler-plugin` et `release`.
  - Notions complémentaires : packaging `jar` (`./mvnw package`).
  - Livrable : projet Maven avec Wrapper, JUnit 6 et AssertJ ; la classe `Quantity` de l'étape 1.0 déplacée dans son package, avec ses premiers tests (dont un qui révèle le problème des `double`).
  - Validation : `./mvnw verify` passe ; les tests sont exécutés depuis VSCode (Test Runner).

- [x] **1.2 Enums et records : type, régime, unité, quantité**
  - Objectif : modéliser des valeurs immuables et sûres.
  - Notions : `enum` avec attributs et méthodes ; `record` et constructeur compact (invariants) ; `equals` / `hashCode` / `toString` ; `==` vs `equals` ; `BigDecimal` vs `double` (précision, échelle, `compareTo` vs `equals`) ; exceptions non vérifiées (`IllegalArgumentException`) ; nullité (JSpecify `@NullMarked`, `@Nullable`, utilisés par Spring 7) ; tests paramétrés `@ParameterizedTest` / `@CsvSource` (équivalent des `dataProvider` PHPUnit), `assertThatThrownBy`.
  - Livrable : enums `RecipeType` et `Diet` ; enum `Unit` (`GRAM`, `MILLILITER`, `TEASPOON`, `TABLESPOON` et unités non convertibles : pièce, pincée, etc.) ; `Quantity` réécrite en record (`BigDecimal` + `Unit`, invariants validés), en comparant avec la classe de l'étape 1.0.
  - Validation : tests unitaires des invariants (valeur nulle ou négative refusée, égalité de `1.0` et `1.00`).

- [x] **1.3 Ingrédients, collections et streams**
  - Objectif : manipuler des listes de valeurs à la manière idiomatique de Java.
  - Notions : `List`, `Map`, `Set`, `List.of` / `List.copyOf` (immutabilité, copie défensive), génériques, Streams API (`map`, `filter`, `toList`, `Collectors.groupingBy`), `Optional` (quand l'utiliser, quand l'éviter), `var`, text blocks ; quantité optionnelle ("sel, poivre").
  - Livrable : record `Ingredient` (nom + précision optionnelle + quantité optionnelle) ; une règle de validation écrite avec les streams (ingrédient en double dans une liste).
  - Validation : tests ; Vincent explique en revue la différence entre `List.of`, `Arrays.asList` et `new ArrayList<>()`.

## Chapitre 2 - Qualité et CI

Apport au projet : formatage, analyse statique, couverture, tests de mutation, CI et revue automatique sur chaque PR. Détail : [chapitre-02](chapitre-02/README.md).

- [x] **2.1 Formatage et analyse statique**
  - Objectif : faire porter le style et les erreurs courantes par l'outillage.
  - Notions : plugins Maven, goals, executions et phases ; Maven Enforcer (version de Java et de Maven, intervalles de versions) ; Spotless + palantir-java-format (équivalent de PHP-CS-Fixer) ; Error Prone et NullAway (équivalent de PHPStan, vérification du contrat JSpecify), `failOnWarning`, `@SuppressWarnings` ciblé.
  - Livrable : configuration dans le `pom.xml` et `.mvn/jvm.config` ; projet reformaté ; avertissement `StringSplitter` de `Quantity.parse` traité ; `./mvnw verify` échoue sur un code mal formaté ou une erreur détectée.
  - Validation : démonstration d'un échec puis d'un succès.

- [x] **2.2 Couverture et tests de mutation**
  - Objectif : mesurer la qualité des tests, pas seulement leur présence.
  - Notions : JaCoCo (agent, `argLine`, lignes et branches, rapport, seuil minimal) ; PIT (équivalent d'Infection) : mutants tués ou survivants, score de mutation, test strength, groupes de mutateurs ; Surefire vs Failsafe (tests unitaires vs tests d'intégration, théorie seulement).
  - Livrable : rapport JaCoCo avec seuil ; PIT dans `verify` avec seuil (mutateurs `STRONGER`) ; cas de test ajoutés à `Quantity.parse` pour tuer les survivants.
  - Validation : score de mutation analysé ; au moins un test ajouté pour tuer un mutant survivant.

- [x] **2.3 CI GitHub Actions et Dependabot**
  - Objectif : chaque PR est vérifiée automatiquement.
  - Notions : workflow, `actions/setup-java` (version lue dans `.sdkmanrc`, cache Maven), `./mvnw verify`, statut requis dans la ruleset de `main`, rapports en artefacts (`!cancelled()`) ; Dependabot (`maven` + `github-actions`, préfixes Conventional Commits).
  - Livrable : `.github/workflows/ci.yml`, `.github/dependabot.yml`, statut CI requis sur `main`.
  - Validation : une PR rouge est bloquée, une PR verte est mergeable.

- [x] **2.4 Revue de code par Claude**
  - Objectif : une revue pédagogique automatique sur chaque PR.
  - Notions : `anthropics/claude-code-action` (mode automation avec `prompt`), secret GitHub (jeton `claude setup-token`), `GITHUB_TOKEN` plutôt que l'application Claude, déclencheurs (`pull_request` : `opened`, `ready_for_review` ; mention `@claude` via `issue_comment`), permissions minimales (`contents: read`, `pull-requests: write`), `--allowedTools`, prompt qui renvoie aux règles de revue de `CLAUDE.md` (expliquer sans corriger), `include_fix_links: false`.
  - Livrable : `.github/workflows/claude-review.yml`.
  - Validation : une PR de test reçoit une revue conforme (pas de code corrigé) ; une mention `@claude` déclenche une nouvelle revue.

## Bilan 1 - Étapes de recette (fin de la phase guidée)

Détail : [bilan-1](bilan-1.md).

- [x] **Bilan 1 Record `Step`**
  - Objectif : vérifier, sans exemple fourni, les acquis des chapitres 1 et 2 ; fixer le niveau d'accompagnement du chapitre 3.
  - Notions mobilisées : record et invariants, `Optional`, collections, streams, tests paramétrés, chaîne qualité complète. Petite nouveauté à découvrir seul dans la Javadoc : `java.time.Duration`.
  - Livrable : record `Step` (texte + durée optionnelle) et ses règles de validation, avec tests.
  - Validation : CI verte (formatage, Error Prone, seuil de couverture, score de mutation) ; revue au format PR ; grille de compétences (acquis, à consolider, non acquis) notée dans le journal.

## Chapitre 3 - Fondamentaux Spring Boot

Apport au projet : l'application Spring Boot et PostgreSQL en local via Compose. Le conteneur et la configuration typée s'apprennent en sandbox (3.2, 3.3) : rien dans l'API n'en a encore besoin. Détail : [chapitre-03](chapitre-03/README.md).

- [x] **3.1 Initialiser l'application**
  - Objectif : passer du projet Maven pur à une application Spring Boot.
  - Notions : Spring Initializr (start.spring.io ou l'extension VSCode) ; `spring-boot-starter-parent` et BOM ; starters (équivalent des recipes Flex) ; `@SpringBootApplication` ; auto-configuration (équivalent de la configuration par défaut des bundles) ; `./mvnw spring-boot:run`, Spring Boot Dashboard, DevTools.
  - Livrable : application Spring Boot 4.2 qui démarre et intègre la bibliothèque du chapitre 1.
  - Validation : l'application démarre ; `GET /actuator/health` renvoie `UP`.

- [x] **3.2 Conteneur IoC et injection de dépendances**
  - Objectif : comprendre ce que Spring fait de vos classes.
  - Notions : beans, `@Component` / `@Service` / `@Repository`, injection par constructeur (pourquoi pas par champ), `@Configuration` / `@Bean`, interfaces (et pourquoi ne pas en créer pour une seule implémentation), plusieurs candidats pour une injection (`@Primary`, `@Profile` sur un bean), scopes (singleton par défaut : conséquences sur l'état, thread-safety), cycle de vie ; parallèle avec l'autowiring de `services.yaml`.
  - Livrable : dans `sandbox/3.2/`, une mini-application (minuteurs de cuisine) : un service injecté par constructeur, un `@Bean` (`Clock`), un test unitaire sans Spring. Pas de code de production : rien dans l'API n'en a encore besoin, le premier service du projet arrive en 4.3.
  - Validation : Vincent explique pourquoi l'injection par constructeur permet de tester sans Spring, et ce que coûte un état dans un singleton.

- [x] **3.3 Configuration**
  - Objectif : une configuration typée, validée et surchargeable.
  - Notions : `application.yaml`, profils (`dev`, `test`), `@ConfigurationProperties` avec records et validation, test de la configuration avec `ApplicationContextRunner` (sans démarrer toute l'application), variables d'environnement, ordre de priorité des sources (équivalent de `%env()%` et des `.env`).
  - Livrable : dans le sandbox de la 3.2, une configuration typée et validée (ex. durée maximale d'un minuteur) utilisée par le service. Dans le projet : `application.yaml` en 3.4, profils en 8.4 et 10.1, configuration typée en 8.3 (clé et durée de vie du JWT) et 9.1 (répertoire des images).
  - Validation : test qui vérifie le chargement et le rejet d'une valeur invalide.

- [x] **3.4 Docker Compose et Actuator**
  - Objectif : environnement local reproductible en une commande.
  - Notions : `compose.yaml` (PostgreSQL), `spring-boot-docker-compose` (démarrage automatique en dev), pilote PostgreSQL, `DataSource` auto-configurée et pool de connexions (HikariCP), `application.yaml` du projet (vu en 3.3), configuration d'Actuator (`health` enrichi par la base, `info`, exposition des endpoints ; la 3.1 n'utilise que le endpoint par défaut).
  - Livrable : `./mvnw spring-boot:run` démarre PostgreSQL et l'API.
  - Validation : `curl` sur `health` montre l'état de la base de données. Pas encore de `@SpringBootTest` dans le projet : il lui faudrait une base de test, il arrive en 4.1 avec Testcontainers.

- [x] **3.5 Release GitHub**
  - Objectif : à chaque release GitHub, un JAR exécutable à la bonne version.
  - Notions : version Maven pilotée par le tag (`${revision}`), JAR exécutable (`repackage`, vu en 3.1) et `java -jar`, `build-info` et endpoint `info` d'Actuator, workflow déclenché par une release, droits minimaux (`permissions`), `gh release upload`, attestation de provenance (`actions/attest`, l'équivalent d'une signature, sans clé à gérer). Piège : le support Docker Compose n'est pas dans le JAR, il faut lui fournir une base.
  - Livrable : `.github/workflows/release-api.yml`.
  - Validation : le JAR téléchargé depuis une release démarre avec PostgreSQL ; `info` affiche la version du tag ; `gh attestation verify` réussit.

## Chapitre 4 - Persistance

Apport au projet : le schéma versionné, l'entité `Recipe`, le repository et le service de lecture, testés contre un vrai PostgreSQL. Détail : [chapitre-04](chapitre-04/README.md).

- [ ] **4.1 Migrations Flyway et premier test d'intégration**
  - Objectif : schéma versionné, jamais généré par Hibernate, vérifié contre un vrai PostgreSQL.
  - Notions : Flyway (équivalent de Doctrine Migrations), nommage `V1__...sql` ; Testcontainers 2 avec `@ServiceConnection` ; premier `@SpringBootTest` du projet (équivalent de `KernelTestCase`) ; Failsafe et tests `*IT` ; PIT limité aux tests unitaires (décision du 2026-11-25).
  - Livrable : migration du schéma des recettes (recette, régimes, ingrédients ordonnés, étapes ordonnées) ; un test d'intégration qui démarre l'application contre PostgreSQL.
  - Validation : Flyway crée tout le schéma sur une base vierge (conteneur de test, ou base de dev recréée : par défaut, la base de Docker Compose survit entre deux lancements) ; CI verte (Docker disponible sur les runners).

- [ ] **4.2 Entité Recipe**
  - Objectif : mapper le modèle avec JPA.
  - Notions : `@Entity`, identifiant (UUID vs séquence), `spring.jpa.hibernate.ddl-auto=validate`, `@DataJpaTest` (premier test de slice), `@Enumerated(STRING)` (type, régimes), régimes multiples (`Set<Diet>` en `@ElementCollection`), `@Embeddable` (réutiliser `Quantity` / `Ingredient`), `@ElementCollection` + `@OrderColumn` pour les listes ordonnées, durée optionnelle d'une étape (`Duration`), température du four optionnelle (°C) ; contraintes JPA (constructeur sans argument, mutabilité) et pourquoi un record ne peut pas être une entité ; invariants de l'entité, dont le refus des ingrédients en double (`Ingredient.duplicateNames`, décision du 2026-11-18) ; `equals` / `hashCode` d'une entité.
  - Livrable : entité `Recipe` complète (sauf image).
  - Validation : test de persistance aller-retour ; Hibernate valide le mapping contre le schéma de Flyway.

- [ ] **4.3 Repositories et transactions**
  - Objectif : accéder aux données sans piège de performance.
  - Notions : `JpaRepository`, requêtes dérivées, `@Query` JPQL, projections ; problème N+1, `@EntityGraph`, `spring.jpa.open-in-view=false` ; `@Transactional` (service, `readOnly`, propagation de base, proxy et appel interne) ; parallèle avec l'EntityManager et l'UnitOfWork de Doctrine.
  - Livrable : `RecipeRepository` et `RecipeService` (lecture par id, liste).
  - Validation : test qui compte les requêtes SQL et prouve l'absence de N+1.

- [ ] **4.4 Données de test et isolation**
  - Objectif : des tests de persistance lisibles, indépendants et rapides.
  - Notions : données de test (builder de test, équivalent de Foundry), isolation transactionnelle (rollback, et ses limites), réutilisation du conteneur entre classes de test.
  - Livrable : builder de test ; tests du repository réécrits avec lui.
  - Validation : tests indépendants de leur ordre ; durée du build comparée avant et après la réutilisation du conteneur.

## Chapitre 5 - API REST : lecture

Apport au projet : `GET /recipes/{id}` et `GET /recipes` (pagination, filtres, recherche).

- [ ] **5.1 Premier endpoint**
  - Objectif : `GET /recipes/{id}`.
  - Notions : `@RestController`, `@GetMapping`, `@PathVariable`, DTO de réponse (record) et mapping manuel entité vers DTO (pourquoi ne pas exposer l'entité), Jackson 3, erreurs RFC 9457 `ProblemDetail` (`spring.mvc.problemdetails`, `@RestControllerAdvice`), 404 ; `@MockitoBean` pour simuler le service dans le test de slice (Mockito, `@MockBean` n'existe plus en Boot 4).
  - Livrable : endpoint et gestion d'erreur.
  - Validation : test `@WebMvcTest` avec `MockMvcTester` ; fichier `.http` exécutable depuis VSCode ; Vincent explique la différence entre un test unitaire pur, `@SpringBootTest` et un test de slice.

- [ ] **5.2 Liste paginée et tri**
  - Objectif : `GET /recipes?page=&size=&sort=`.
  - Notions : `Pageable`, `Page` vs `Slice` (à trancher en début d'étape : le front a seulement besoin de savoir s'il reste une page), `PagedModel` (sérialisation stable via la propriété `spring.data.web.pageable.serialization-mode=via-dto`), taille maximale (`spring.data.web.pageable.max-page-size`, propriété de Spring Boot : pas de configuration maison), piège : déclarer soi-même `@EnableSpringDataWebSupport` désactive ces propriétés, tri autorisé (liste blanche) et stable (départager par l'identifiant, sinon des doublons apparaissent d'une page à l'autre) ; comparaison avec la pagination d'API Platform.
  - Livrable : endpoint paginé.
  - Validation : tests des bornes (taille max, tri inconnu refusé).

- [ ] **5.3 Filtres**
  - Objectif : filtrer par type, régime, calories min / max, recettes recommandées (une recette a plusieurs régimes : sens d'un filtre sur plusieurs régimes à fixer en début d'étape).
  - Notions : évolution d'un schéma existant (nouvelle migration pour la recette recommandée, puis entité et DTO de lecture), binding des paramètres dans un record de critères, validation, `Specification` JPA (`JpaSpecificationExecutor`) composables ; comparaison avec les filtres d'API Platform.
  - Livrable : filtres combinables.
  - Validation : tests d'intégration sur un jeu de données.

- [ ] **5.4 Recherche libre**
  - Objectif : rechercher dans le titre, les ingrédients et le contenant.
  - Notions : recherche plein texte PostgreSQL (`tsvector`, configuration `french`, `unaccent`, index GIN, colonne générée par migration) vs `ILIKE` ; intégration à la `Specification` ; pertinence et tri.
  - Livrable : paramètre `q` combinable avec les filtres.
  - Validation : tests avec accents, pluriels et plusieurs mots ; premier test HTTP de bout en bout (`@SpringBootTest(webEnvironment = RANDOM_PORT)` + `RestTestClient`).

## Chapitre 6 - Contrat OpenAPI

Apport au projet : la documentation de l'API et son contrat versionné, contrôlé en CI.

- [ ] **6.1 Documentation springdoc**
  - Objectif : une spécification OpenAPI fidèle et utile.
  - Notions : springdoc-openapi 3 (`/v3/api-docs`, Swagger UI), ce qui est inféré automatiquement et ce qu'il faut annoter (`@Operation`, `@Schema`, `@Tag`, `@ApiResponse`), documenter les `ProblemDetail` et la pagination ; comparaison avec la génération par API Platform.
  - Livrable : spécification complète pour les endpoints de lecture.
  - Validation : Swagger UI utilisable ; la spécification passe un linter (Spectral ou Redocly).

- [ ] **6.2 Contrat versionné**
  - Objectif : aucune modification du contrat sans le vouloir.
  - Notions : export de la spécification dans le dépôt (`openapi.yaml`), test ou étape de CI qui échoue si la spécification générée diffère de la version committée, détection des changements cassants (`oasdiff`).
  - Livrable : `openapi.yaml` versionné + contrôle en CI.
  - Validation : une modification d'un DTO sans mise à jour du contrat fait échouer la CI.

## Bilan 2 - Autocomplétion (fin de la phase semi-guidée)

- [ ] **Bilan 2 Endpoints d'autocomplétion**
  - Objectif : vérifier, sans exemple fourni, les acquis des chapitres 3 à 6 ; fixer le niveau d'accompagnement de la phase autonome.
  - Notions mobilisées : requête de repository et projection, service, contrôleur, DTO, `ProblemDetail`, tests de slice et d'intégration, contrat OpenAPI. Petite nouveauté à découvrir seul dans la documentation : l'en-tête `Cache-Control`.
  - Livrable : endpoints de référentiel pour le formulaire (types, régimes, contenants déjà utilisés).
  - Validation : CI verte (dont le contrôle du contrat) ; revue au format PR ; grille de compétences notée dans le journal.

## Chapitre 7 - API REST : écriture

Apport au projet : création, modification et suppression des recettes, avec validation.

- [ ] **7.1 Création**
  - Objectif : `POST /recipes`.
  - Notions : DTO de requête (record) distinct du DTO de réponse, Bean Validation (`@NotBlank`, `@Positive`, `@Size`, `@Valid` imbriqué), réponse `201 Created` + `Location`, erreurs 400 détaillées par champ en `ProblemDetail` (équivalent des violations du Validator Symfony) ; messages d'erreur traduits selon `Accept-Language` (`MessageSource`, `messages_fr.properties`, équivalent du composant Translation de Symfony).
  - Livrable : création d'une recette complète (dont le champ "recommandée" de la 5.3, ici et en 7.2).
  - Validation : tests des cas valides et invalides.

- [ ] **7.2 Modification et suppression**
  - Objectif : `PUT /recipes/{id}` et `DELETE /recipes/{id}`.
  - Notions : sémantique PUT (remplacement complet, adapté au formulaire unique) ; pourquoi pas de PATCH ici ; `204 No Content` ; verrouillage optimiste (`@Version`) exposé via `ETag` / `If-Match` (`412 Precondition Failed`).
  - Livrable : modification et suppression.
  - Validation : test de modification concurrente.

- [ ] **7.3 Validation personnalisée**
  - Objectif : exprimer une règle métier comme contrainte de validation réutilisable.
  - Notions : contrainte personnalisée (annotation + `ConstraintValidator`, équivalent d'une Constraint Symfony), réutilisation de la règle "ingrédient en double" de l'étape 1.3.
  - Livrable : contrainte appliquée au DTO de création et de modification.
  - Validation : tests ; contrat OpenAPI mis à jour.

- [ ] **7.4 Tests bout en bout du cycle de vie**
  - Objectif : sécuriser l'ensemble du CRUD.
  - Notions : `@SpringBootTest(webEnvironment = RANDOM_PORT)`, `RestTestClient`, isolation des données entre tests, lisibilité des tests (given / when / then).
  - Livrable : scénarios création, consultation, modification, suppression.
  - Validation : CI verte ; score de mutation maintenu.

## Chapitre 8 - Sécurité

Apport au projet : lecture publique, écriture réservée aux administrateurs authentifiés par JWT.

- [ ] **8.1 Spring Security : les bases**
  - Objectif : lecture publique ; écriture et autocomplétion protégées.
  - Notions : chaîne de filtres (`SecurityFilterChain`), règles d'autorisation par méthode HTTP et chemin (l'autocomplétion du bilan 2 relève de l'administration : réservée aux admins, cahier des charges), API stateless (pas de session, CSRF désactivé et pourquoi), `401` vs `403` en `ProblemDetail` ; parallèle avec le firewall et l'`access_control` Symfony.
  - Livrable : configuration de sécurité.
  - Validation : tests avec `@WithMockUser`.

- [ ] **8.2 Administrateurs**
  - Objectif : stocker et vérifier les identifiants admin.
  - Notions : `UserDetailsService`, `PasswordEncoder` (`DelegatingPasswordEncoder`, BCrypt / Argon2), création du premier admin (commande au démarrage ou script ; choix discuté), aucun secret dans le dépôt.
  - Livrable : table des admins + création de l'admin initial.
  - Validation : tests du chargement et de la vérification du mot de passe.

- [ ] **8.3 Authentification JWT**
  - Objectif : `POST /auth/token` renvoie un JWT ; les endpoints d'écriture l'exigent.
  - Notions : `spring-boot-starter-oauth2-resource-server`, `JwtEncoder` / `JwtDecoder` (Nimbus), clé RSA et durée de vie fournies par configuration (`@ConfigurationProperties`, vu en 3.3), claims (sujet, rôles, expiration), conversion des claims en autorités ; pourquoi pas de refresh token pour l'instant ; parallèle avec LexikJWTAuthenticationBundle.
  - Livrable : émission et vérification du JWT.
  - Validation : tests (jeton valide, expiré, signature invalide, rôle insuffisant).

- [ ] **8.4 CORS et documentation de la sécurité**
  - Objectif : API prête à être consommée par un front.
  - Notions : CORS (origines configurées par profil), schéma `bearer` dans OpenAPI, `.http` authentifié.
  - Livrable : configuration CORS + contrat à jour.
  - Validation : test de requête préliminaire (preflight) ; Swagger UI avec "Authorize".

## Chapitre 9 - Images

Apport au projet : une image par recette, envoyée, servie et supprimée avec la recette.

- [ ] **9.1 Upload**
  - Objectif : `PUT /recipes/{id}/image`.
  - Notions : `MultipartFile`, limites `spring.servlet.multipart.*`, validation du type réel (pas seulement l'extension) et de la taille, nom de fichier généré (traversée de répertoire), stockage sur le système de fichiers local dans un répertoire configuré (`@ConfigurationProperties` validé au démarrage ; service simple, sans abstraction) ; parallèle avec VichUploader.
  - Livrable : upload sécurisé (admin).
  - Validation : tests avec `@TempDir` (fichier valide, trop gros, faux type).

- [ ] **9.2 Diffusion et cycle de vie**
  - Objectif : servir l'image et la supprimer avec la recette.
  - Notions : `ResponseEntity<Resource>`, `Content-Type`, cache HTTP (`ETag`, `Cache-Control`), suppression transactionnelle et cohérence fichier / base (ce qui peut échouer et comment l'accepter simplement).
  - Livrable : `GET /recipes/{id}/image`, suppression.
  - Validation : tests ; contrat OpenAPI (multipart et binaire) à jour.

## Chapitre 10 - Observabilité et packaging

Apport au projet : logs structurés, métriques, image OCI et CI complète.

- [ ] **10.1 Logs et métriques**
  - Objectif : une API diagnostiquable.
  - Notions : SLF4J / Logback, logs structurés natifs de Spring Boot (JSON, ECS / logfmt), niveaux par package, Actuator (`metrics`, groupes de health, exposition par profil), Micrometer.
  - Livrable : configuration de logs et d'Actuator par profil.
  - Validation : logs JSON en profil `prod` ; métriques HTTP consultables.

- [ ] **10.2 Image OCI**
  - Objectif : une image exécutable, sans déploiement.
  - Notions : `./mvnw spring-boot:build-image` (Buildpacks) vs Dockerfile multi-étapes (jar en couches) : comparaison et choix ; utilisateur non root ; `compose.yaml` complet (API + base de données) ; healthcheck.
  - Livrable : image construite et démarrée via Compose.
  - Validation : l'API répond dans le conteneur.

- [ ] **10.3 CI finale**
  - Objectif : une CI complète avant le bilan final.
  - Notions : construction de l'image en CI (sans push), scan de vulnérabilités (Trivy), pyramide de tests, revue globale du code.
  - Livrable : CI complète ; liste des améliorations possibles.
  - Validation : CI verte de bout en bout.

## Bilan 3 - "Dans mon frigo" (bilan final)

- [ ] **Bilan 3 Filtre par ingrédients disponibles**
  - Objectif : vérifier ce qui est resté de tout le cours, sur une fonctionnalité complète, sans accompagnement.
  - Notions mobilisées : migration et index, `Specification`, paramètres de requête et validation, performance (N+1), contrat OpenAPI, tests à tous les niveaux, observabilité. Petite nouveauté choisie selon ce qui sera alors flou.
  - Livrable : filtre des recettes réalisables avec une liste d'ingrédients disponibles ; règles précises (correspondance des noms, ingrédients sans quantité comme "sel, poivre") définies au démarrage du bilan.
  - Validation : CI verte ; revue globale du code ; liste des améliorations possibles ; grille de compétences finale.

## Bonus - Serveur MCP (optionnel)

- [ ] **Bonus 1 Exposer l'API comme serveur MCP**
  - Objectif : permettre à un agent IA de consulter et proposer des recettes.
  - Notions : Spring AI (starter MCP server), outils (`@Tool` / `@McpTool`) qui s'appuient sur les services existants, transport HTTP.
  - Livrable : outils de recherche et de consultation.
  - Validation : Claude Code connecté au serveur MCP local répond à "trouve-moi un dessert vegan".

- [ ] **Bonus 2 Écriture et sécurité**
  - Objectif : ajouter une recette via l'agent, de manière sécurisée.
  - Notions : outil d'écriture, réutilisation de la validation, authentification du client MCP (JWT existant ; évolution possible vers OAuth, prévue par la spécification MCP).
  - Livrable : outil d'ajout de recette protégé.
  - Validation : ajout réussi avec jeton, refusé sans jeton.

---

## Décisions

| Date | Décision |
|---|---|
| 2026-11-16 | API REST seule ; front hors périmètre ; pas de reprise du projet `obi-wan-quinoa` ni de ses recettes. |
| 2026-11-16 | Java seul d'abord (chapitre 1), puis Spring Boot. |
| 2026-11-16 | Architecture en couches simple, organisée par fonctionnalité ; pas de DDD ni d'hexagonal. |
| 2026-11-16 | Java 25 LTS ; Spring Boot 4.2.x (GA prévue le 2026-11-19, sinon 4.1.x puis montée de version) ; Maven 3.9 via Wrapper. |
| 2026-11-16 | Authentification JWT signée par l'API, sans serveur OAuth/OIDC (évolution possible au bonus MCP). |
| 2026-11-16 | GitHub Flow : une PR par étape, revue par une GitHub Action Claude qui explique sans corriger. |
| 2026-11-16 | IDE : VSCode. |
| 2026-11-16 | Mise à l'échelle des portions et conversion métrique/US (quantités et température du four en °C/°F) à la charge du front (exigence hors-ligne). Ingrédient : nom + précision optionnelle + quantité optionnelle. L'API stocke les quantités en g, ml, c. à café, c. à soupe ou en unités non convertibles (pièce, pincée...), liste fermée fixée à l'étape 1.2 ; pas d'endpoint de référentiel des unités, la liste des codes est documentée par le contrat OpenAPI. |
| 2026-11-16 | Version du JDK fixée par projet via `.sdkmanrc` (créé en 0.1, committé en 0.3). |
| 2026-11-16 | Accompagnement dégressif et mémos de syntaxe `memo-*.md`. |
| 2026-11-16 | Étape modèle : théorie (exemples complets exécutés, sur un autre sujet) puis pratique (code du projet). Phases : guidée ch. 0-2, semi-guidée ch. 3-6, autonome ch. 7-10. |
| 2026-11-16 | Ajout de l'étape 1.0 (syntaxe de base) ; fil rouge `Quantity` réécrite de 1.0 à 1.2 ; suppression de l'étape 1.4, remplacée par le bilan 1. |
| 2026-11-16 | Trois bilans en fin de phase, chacun une vraie fonctionnalité : bilan 1 (record `Step`), bilan 2 (autocomplétion, retirée de l'étape 7.3), bilan 3 ("Dans mon frigo", jusque-là idée future du cahier des charges). |
| 2026-11-16 | Exercices temporaires dans `sandbox/`, jamais committés, vérifiés en local ; le résultat de chaque chapitre sert le projet. |
| 2026-11-16 | Durées indicatives (effort, pas calendrier) ; reprise via le journal (`JOURNAL.md`), rituels de début et de fin de session. |
| 2026-11-16 | VSCode : httpYac plutôt que REST Client (non maintenu depuis 2022). Aucun chemin de machine dans `.vscode/settings.json` : le JDK du projet est détecté par l'extension Java (SDKMAN) ou fixé dans les réglages utilisateur. |
| 2026-11-16 | Documents du cours : un dossier par chapitre, un fichier par étape, mise en forme aérée et régulière (règles dans `CLAUDE.md`). |
| 2026-11-17 | `main` protégée par une ruleset sans exception (bypass list vide) ; merge en squash seul, titre de PR = commit sur `main`. Les documents du cours passent aussi par une PR `docs/...`, mergée par Claude après validation. |
| 2026-11-17 | Étape 1.2 : `Unit` porte un symbole utilisé par `Quantity.parse` et `toString` ; noms des constantes en anglais = futurs codes de l'API ; `Quantity.value` normalisée par `stripTrailingZeros` ; `null` refusé par `NullPointerException` (`requireNonNull`), valeur invalide par `IllegalArgumentException` ; packages `@NullMarked` (JSpecify). |
| 2026-11-18 | Listes fermées fixées par Vincent : `RecipeType` (`STARTER`, `MAIN_COURSE`, `SIDE_DISH`, `DESSERT`, `BREAKFAST`, `SNACK`, `DRINK`, `SAUCE`) ; `Diet` (`VEGETARIAN`, `VEGAN`, `GLUTEN_FREE`, `LOW_FAT`, `LACTOSE_FREE`) ; symboles de `Unit` en anglais, sensibles à la casse (`g`, `ml`, `tsp`, `tbsp`, `piece`, `pinch`, `clove`, `sprig`, `branch`, `leaf`, `slice`, `bunch`, `sachet`, `jar`). `Quantity.parse` laisse passer la `NumberFormatException` de `BigDecimal` (sous-classe d'`IllegalArgumentException`) ; les messages destinés au client seront traités au chapitre 7. |
| 2026-11-17 | Notions de l'étape 1.2 recentrées : classes, visibilité, `final` et `static` déjà vus en 1.0 ; les interfaces passent à l'étape 3.2 (injection de dépendances). |
| 2026-11-18 | Étape 1.3 : composants optionnels d'`Ingredient` en `@Nullable` (pas d'`Optional`, réservé aux types de retour) ; précision vide refusée (`null` = absente) ; règle des doublons en méthode statique `Ingredient.duplicateNames`, insensible à la casse (`Locale.ROOT`), appelée par la recette au chapitre 4. |
| 2026-11-18 | Durées recalées sur le réel (temps de session, pauses comprises) : 0.1 environ 1 h 20, 0.2 et 0.3 environ 50 min chacune (estimées une demi-journée chacune) ; 1.0 environ 2 h 45, 1.1 environ 3 h 45, 1.2 environ 3 h (estimées une journée chacune). Le chapitre 0 passe de 1 à 0,5 jour ; l'estimation du chapitre 1 (2 jours) tient, seules les étapes étaient surestimées : une étape vaut environ une demi-journée. Chapitres suivants inchangés, à recaler à la fin du chapitre 2. |
| 2026-11-23 | Étape 2.1 : palantir-java-format (4 espaces comme `.editorconfig`, adapté aux streams) plutôt que google-java-format ; formatage à l'enregistrement de VSCode désactivé pour Java, `./mvnw spotless:apply` avant commit, `spotless:check` dans `verify`. NullAway inclus (et non optionnel) en `ERROR`, mode `OnlyNullMarked` ; tests qui passent `null` exprès annotés `@SuppressWarnings("NullAway")` méthode par méthode. Avertissements de compilation traités comme des erreurs (`failOnWarning`). |
| 2026-11-25 | Étape 2.2 : PIT avec le groupe de mutateurs `STRONGER` (`DEFAULTS` tue 100 % des mutants du projet sans rien révéler, `ALL` produit des mutants équivalents) ; PIT dans `verify` avec un seuil, `-DskipPitest` pour un build local rapide ; restriction aux tests unitaires à prévoir quand les tests Spring arriveront. Seuils JaCoCo et PIT fixés par Vincent comme planchers. Failsafe vu en théorie seulement, configuré au premier test `*IT` (chapitre 4). |
| 2026-12-07 | Étape 2.3 en révision (Vincent connaît GitHub Actions) : un seul cycle, théorie limitée à ce qui est propre à Java et Maven. Exemples non exécutés avant publication, à la demande de Vincent : vérifiés contre la documentation des actions et par lecture YAML, la PR de Vincent sert de première exécution. |
| 2026-12-07 | Étape 2.4 : pas de `/install-github-app` ni d'application Claude. La commande écrirait le workflow à la place de Vincent, et le jeton de l'application peut écrire dans le code. L'action reçoit `GITHUB_TOKEN`, limité à `contents: read` et `pull-requests: write` (commentaires signés `github-actions[bot]`). Jeton Claude : `CLAUDE_CODE_OAUTH_TOKEN`. Revue non requise dans la ruleset. Exemples non exécutés avant publication (même raison qu'en 2.3). |
| 2026-12-07 | Étape 2.4, choix de Vincent : le `if` du workflow n'accepte que l'auteur `OWNER` (PR et commentaire), en plus du contrôle du droit d'écriture fait par l'action ; il évite de démarrer un runner pour un tiers et exclut Dependabot. `synchronize` essayé puis retiré (revue complète et doublons à chaque push) : une nouvelle revue se demande par `@claude`. |
| 2026-12-07 | Maven 3.10.x accepté (PR Dependabot #28, mergée par Vincent) : l'Enforcer `[3.9,4)` l'autorise, Maven 4 reste hors périmètre. |
| 2026-11-18 | Traduction des messages de l'API (erreurs de validation selon `Accept-Language`) ajoutée à l'étape 7.1. Traduction du contenu des recettes : en attente, à décider en fin de projet. |
| 2026-12-08 | Bilan 1 : `Step.totalDuration` renvoie `Optional<Duration>` (une recette sans minuteur est un cas normal, pas une erreur) ; `toString` au format humain accepté (initiative de Vincent ; l'affichage final reste au front) ; pas de `Step.parse` sur texte libre (hors périmètre, à rediscuter si le besoin apparaît). |
| 2026-12-08 | Descriptions de PR, à la demande de Vincent : courtes, sans paraphraser le code. L'exigence porte sur la fidélité (sortie réelle des commandes) et sur la raison de chaque choix non évident, pas sur le volume. |
| 2026-12-08 | Étape 3.1 : Spring Boot 4.2.0 (GA vérifiée sur Maven Central) via le parent `spring-boot-starter-parent` plutôt qu'un import de BOM (le projet n'a pas d'autre parent ; le parent apporte aussi les versions de plugins et la configuration par défaut). Boot 4 renomme les starters web : `spring-boot-starter-webmvc`, tests découpés (`-webmvc-test`, `-actuator-test`). |
| 2026-12-21 | Étapes 3.2 et 3.3 en sandbox, sans code de production (choix de Vincent pour la 3.2, étendu à la 3.3) : l'adaptation aux portions prévue en 3.2 est à la charge du front (cahier des charges), et aucun service ni configuration typée n'a de raison d'exister dans l'API avant le chapitre 4. Premier service du projet en 4.3 ; `application.yaml` dès la 3.4, configuration typée en 8.3 et 9.1. La taille de page maximale (ex-3.3) est une propriété de Spring Boot, vue en 5.2. Ni branche ni PR pour ces deux étapes : Claude vérifie le sandbox en local, comme en 1.0. |
| 2026-12-21 | Premier `@SpringBootTest` du projet et Testcontainers déplacés de 3.4 et 4.4 vers 4.1 : dès qu'une `DataSource` existe, un `@SpringBootTest` exige une base (le support Docker Compose est désactivé en test : `spring.docker.compose.skip.in-tests`, vrai par défaut), et les validations de 4.2 et 4.3 testent déjà contre PostgreSQL. Failsafe et la restriction de PIT aux tests unitaires arrivent avec lui. La 3.4 se vérifie par `curl` ; la validation du mapping par Hibernate passe de 4.1 à 4.2 (pas d'entité en 4.1) ; la question "test unitaire, `@SpringBootTest`, slice" passe de 3.2 à 5.1, quand Vincent aura écrit les trois, dont deux slices différentes (`@DataJpaTest` en 4.2, `@WebMvcTest` en 5.1). Le sandbox de la 3.3 teste sa configuration avec `ApplicationContextRunner` (signalé par la revue de Claude). |
| 2026-12-21 | Pagination (5.2) : sérialisation par la propriété `spring.data.web.pageable.serialization-mode`, plutôt que `@EnableSpringDataWebSupport`. L'auto-configuration de Spring Boot est `@ConditionalOnMissingBean(PageableHandlerMethodArgumentResolver)` : l'annotation déclarée à la main la désactive, avec toutes les propriétés `spring.data.web.pageable.*` (vérifié dans `spring-boot-data-commons` 4.2.1). |
| 2026-12-21 | Cohérence des chapitres suivants avec le cahier des charges et la stack : l'autocomplétion est une fonction d'administration, donc réservée aux admins (8.1) ; les invariants de l'entité, dont les doublons promis par la décision du 2026-11-18, sont placés en 4.2 ; Mockito (dans la stack, sans étape jusqu'ici) arrive en 5.1 avec `@MockitoBean`. |
| 2026-12-21 | Choix de Vincent : une recette a zéro, un ou plusieurs régimes (valeurs combinables, `Set<Diet>`), ce qui touche la migration (4.1), l'entité (4.2) et le filtre (5.3) ; l'autocomplétion couvre aussi les contenants déjà utilisés (bilan 2). Cahier des charges mis à jour. |
| 2026-12-23 | Étape 3.4 : PostgreSQL 18 et non 19, pourtant sortie. Le Flyway de Spring Boot 4.2.1 (12.11.0) n'est vérifié que jusqu'à la 18 (avertissement constaté au démarrage avec la 19) ; à revoir quand Spring Boot fournira un Flyway vérifié avec la 19. Image Debian et non Alpine : le tri par défaut d'Alpine ignore les règles de la langue (accents et casse), ce qui fausserait la liste triée de 5.2. |
| 2026-12-23 | Étape 3.4 : port libre choisi par Docker (pas de conflit entre projets) et pas de volume nommé (base de dev jetable, schéma recréé par Flyway dès 4.1). `spring-boot-starter-jdbc` suffit pour la `DataSource` ; il sera remplacé par `spring-boot-starter-data-jpa` en 4.2. `health` public : état des indicateurs sans détails (`show-components`), à revoir avec la sécurité (chapitre 8). |
| 2026-12-24 | Un front (web et Android) est développé par Claude dans `front/`, en lecture seule et d'abord sur des données de démonstration, pour voir l'application finale avant la fin du cours. Le cours reste 100 % Java, et le front s'adapte à l'API : il ne fixe ni noms ni formats. Il remplace la décision "front hors périmètre" du 2026-11-16, sauf pour le cours. |
| 2026-12-24 | Recettes recommandées (choix de Vincent) : champ ajouté en 5.3 par une nouvelle migration, et non dès la 4.1. C'est l'occasion de faire évoluer un schéma existant, ce qu'aucune étape ne montrait. Les favoris restent sur l'appareil : rien côté API. |
| 2026-12-24 | Étape 3.5 ajoutée (choix de Vincent) : le JAR est attaché à chaque release GitHub, par un workflow séparé de celui de l'APK (un échec de l'un ne bloque pas l'autre). Toujours pas de déploiement ; l'image OCI reste en 10.2. |
| 2026-12-24 | Étape 3.5 : version par défaut `0.0.0-SNAPSHOT`, la vraie version vient du tag. Deux jobs, comme pour l'APK : celui qui lance Maven (code tiers) n'a que la lecture, l'autre atteste et publie. Le workflow ne s'exécute qu'à la publication d'une release : il est vérifié après le merge, avec la pre-release `v0.2.0`. |
| 2026-12-24 | Étape 4.1 : types des colonnes recommandés à Vincent, qui tranche : identifiant `uuid` (le choix, prévu en 4.2, se fait dès la migration), enums en `varchar` sans liste de valeurs en base, durée en `interval`. Correspondance vérifiée d'avance avec Hibernate (`ddl-auto=validate` et aller-retour) pour ne pas devoir refaire le schéma en 4.2. |
| 2026-12-24 | Le front devient une application Android seule (choix de Vincent) : plus de version web ni ordinateur, recettes et photos embarquées, aucune connexion. Suite prévue : API déployée et application branchée, puis administration. Le cours ne change pas. |
| 2026-12-24 | Champ facultatif "Conseils" ajouté à la recette (choix de Vincent). Côté API, il peut arriver à la 5.3, dans la même migration que "recommandée". Une température est désormais permise dans le texte d'une étape, sous la forme "180 °C" : l'application la convertit. |
| 2026-12-26 | L'application quitte ce dépôt pour `obi-wan-quinoa` (choix de Vincent), où elle remplace l'ancienne application web. Elle existe en APK et en application web, avec le même code. Ce dépôt ne contient plus que l'API et le cours ; ses releases ne contiennent plus que le JAR. |
