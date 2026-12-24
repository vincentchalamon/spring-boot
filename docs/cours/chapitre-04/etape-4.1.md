# Étape 4.1 - Migrations Flyway et premier test d'intégration

[Chapitre 4](README.md) > Étape 4.1

## En bref

- **Objectif** : Flyway crée le schéma des recettes, et un test le vérifie contre un vrai PostgreSQL.
- **Apport au projet** : les tables que l'entité `Recipe` utilisera en 4.2, et le premier test qui démarre l'application.
- **Durée indicative** : une demi-journée, en deux cycles (A : la migration ; B : le test).
- **Où** : exemples dans `sandbox/4.1/shop` (nouveau projet) ; pratique dans le projet, sur la branche `ch04/01-flyway`.

Avancement :

- [ ] Théorie A : exemple 1
- [ ] A1. Créer la branche
- [ ] A2. Écrire la migration
- [ ] A3. Brancher Flyway
- [ ] Théorie B : exemple 2
- [ ] B1. Le conteneur de test
- [ ] B2. Le test d'intégration
- [ ] B3. PIT sans les tests d'intégration
- [ ] B4. Ouvrir la PR
- [ ] Validation en session

Phase semi-guidée : l'exemple porte sur des produits et leurs photos ; la pratique porte sur les recettes.

Syntaxe de référence : [mémo Spring](../memo-spring.md#migrations-flyway) et [mémo tests](../memo-tests.md#test-dintégration).

---

## Théorie A : un schéma versionné

### Ce que vous savez déjà, ce qui change

Flyway joue le rôle de Doctrine Migrations : des fichiers ordonnés, et une table qui retient ceux déjà appliqués.

| Doctrine Migrations | Flyway |
|---|---|
| `migrations/Version2026....php` | `src/main/resources/db/migration/V1__....sql` |
| `doctrine_migration_versions` | `flyway_schema_history` |
| `doctrine:migrations:migrate` | automatique, au démarrage |

Trois différences :

- **Du SQL, écrit à la main** : aucune commande ne déduit la migration des entités.
- **Exécution au démarrage** : l'application n'est prête qu'une fois le schéma à jour. Une migration en échec empêche le démarrage.
- **Pas de `down()`** : pour annuler, on écrit une nouvelle migration.

Pourquoi ne pas laisser Hibernate créer les tables ? Il en est capable (`ddl-auto=update`), mais il ne supprime ni ne renomme rien, et personne ne relit ce qu'il fait. C'est le même refus que `doctrine:schema:update --force` en production.

### Le nom du fichier

`V1__create_product.sql` :

- `V` : migration versionnée, exécutée une seule fois ;
- `1` : la version, qui donne l'ordre ;
- `__` : **deux** underscores ;
- `create_product` : la description, affichée dans les logs.

### Exemple 1 : `shop`, produits et photos

```bash
mkdir -p sandbox/4.1
cd sandbox/4.1
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d bootVersion=4.2.1 -d javaVersion=25 \
  -d groupId=com.example -d artifactId=shop -d packageName=com.example.shop \
  -d dependencies=jdbc,postgresql,docker-compose,flyway,testcontainers \
  -d baseDir=shop | tar xz
cd shop
```

Remplacez `postgres:latest` par `postgres:18` dans deux fichiers : `compose.yaml` et `src/test/java/com/example/shop/TestcontainersConfiguration.java`.

Les deux dépendances de Flyway, dans le `pom.xml` généré :

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-flyway</artifactId>
</dependency>
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-database-postgresql</artifactId>
</dependency>
```

- Le starter contient Flyway, son auto-configuration et `spring-boot-starter-jdbc`.
- `flyway-database-postgresql` ajoute la prise en charge de PostgreSQL : un module par base.

Créez `src/main/resources/db/migration/V1__create_product.sql` :

```sql
create table product (
    id uuid primary key,
    name varchar(255) not null,
    price numeric(10, 2) not null check (price > 0),
    discount_rate numeric(5, 2),
    discount_reason varchar(255),
    constraint product_discount_complete check (num_nulls(discount_rate, discount_reason) in (0, 2))
);

create table product_photo (
    product_id uuid not null references product (id) on delete cascade,
    position integer not null check (position >= 0),
    url varchar(255) not null,
    primary key (product_id, position)
);
```

Lecture :

- `numeric(10, 2)` : 10 chiffres au total, dont 2 après la virgule. C'est l'équivalent de `BigDecimal`.
- `check (price > 0)` : la base refuse une ligne invalide, même insérée sans passer par l'application.
- `num_nulls(...) in (0, 2)` : le taux et le motif sont tous deux présents, ou tous deux absents.
- `constraint product_discount_complete` : un nom choisi, qui apparaîtra dans l'erreur.
- `product_photo` : une **liste ordonnée**. Une photo n'existe pas sans son produit, donc pas d'identifiant propre : la clé est le produit et la position.

Lancez l'application :

```bash
./mvnw -ntp -q spring-boot:run
```

Sortie réelle, réduite :

```
...INFO ... : Successfully validated 1 migration (execution time 00:00.031s)
...INFO ... : Current version of schema "public": << Empty Schema >>
...INFO ... : Migrating schema "public" to version "1 - create product"
...INFO ... : Successfully applied 1 migration to schema "public", now at version v1 (execution time 00:00.027s)
...INFO ... : Started ShopApplication in 2.962 seconds (process running for 3.163)
```

L'application s'arrête aussitôt : `shop` n'a pas de serveur web, donc rien à attendre. C'est normal.

Relancez la même commande. Sortie réelle, réduite :

```
...INFO ... : Current version of schema "public": 1
...INFO ... : Schema "public" is up to date. No migration necessary.
```

Regardez la table de suivi :

```bash
docker compose up -d
docker compose exec postgres psql -U myuser mydatabase -c 'select version, script, checksum, success from flyway_schema_history'
```

Sortie réelle :

```
 version |         script         |  checksum   | success 
---------+------------------------+-------------+---------
 1       | V1__create_product.sql | -1683854215 | t
```

`checksum` est l'empreinte du fichier. Elle sert à l'essai suivant.

### Prédire, puis exécuter

**Essai 1 : modifier une migration déjà appliquée.** Dans `V1`, remplacez `name varchar(255)` par `name varchar(100)`, puis relancez l'application.

Sortie réelle, réduite :

```
Migration checksum mismatch for migration version 1
-> Applied to database : -1683854215
-> Resolved locally    : -1183076080
Either revert the changes to the migration, or run repair to update the schema history.
```

Flyway refuse de démarrer : le fichier ne décrit plus ce qui a été exécuté. Remettez `255`.

**Essai 2 : une migration à moitié fausse.** Créez `V2__add_product_brand.sql`, avec une erreur dans la seconde ligne :

```sql
alter table product add column brand varchar(100);
alter table produit add column color varchar(50);
```

La colonne `brand` existera-t-elle après l'échec ? Relancez l'application.

Sortie réelle, réduite :

```
...ERROR ... : Migration of schema "public" to version "2 - add product brand" failed! Changes successfully rolled back.
Message    : ERROR: relation "produit" does not exist
Location   : db/migration/V2__add_product_brand.sql
Line       : 2
```

Non : PostgreSQL annule aussi les `alter table`. Chaque migration s'exécute dans une transaction, tout ou rien. MySQL et MariaDB n'en sont pas capables.

`V2` n'a jamais été appliquée : vous pouvez donc la corriger. Remplacez `produit` par `product`, puis relancez. Sortie réelle, réduite :

```
...INFO ... : Successfully applied 1 migration to schema "public", now at version v2 (...)
```

Arrêtez la base avec `docker compose stop`, puis revenez à la racine du projet du cours.

### Pièges

- **`flyway-core` sans le starter** : fréquent dans les tutoriels écrits pour Spring Boot 3. Avec Spring Boot 4, l'application démarre **sans erreur**, et aucune migration ne s'exécute. Vérifié : aucune ligne de Flyway dans les logs, et la base reste vide.
- **Module de la base oublié** : cette fois, l'erreur est nette. Sortie réelle :

  ```
  Caused by: org.flywaydb.core.api.FlywayException: Unsupported Database: PostgreSQL 18.7
  ```

- **Modifier une migration mergée** : toujours en ajouter une nouvelle. Seule exception : une migration qui n'existe que sur votre machine. Recréez alors la base avec `docker compose down -v`.

### Vérifiez votre compréhension

1. Pourquoi Flyway compare-t-il l'empreinte des fichiers déjà appliqués ?
2. Un collègue a déjà appliqué votre `V1`, et il y manque une colonne : que faites-vous ?
3. `shop` démarre sans erreur, mais les tables n'existent pas : que vérifiez-vous en premier ?

---

## Pratique A

Objectif : `./mvnw spring-boot:run` crée les tables des recettes.

### A1. Créer la branche

```bash
git fetch origin
git switch -c ch04/01-flyway origin/main
```

### A2. Écrire la migration

Créez `src/main/resources/db/migration/V1__create_recipe.sql`, avec quatre tables :

1. **`recipe`** : titre, type, nombre de portions, calories par portion, contenant de cuisson, température du four en °C ;
2. **`recipe_diet`** : les régimes d'une recette (zéro, un ou plusieurs, sans doublon) ;
3. **`recipe_ingredient`** : liste ordonnée ; nom, précision, valeur et unité de la quantité ;
4. **`recipe_step`** : liste ordonnée ; texte, durée.

**Modèle** : `product_photo` pour une liste ordonnée, `product_discount_complete` pour deux colonnes liées.

Hors périmètre : l'image (chapitre 9) et la recette recommandée (5.3, avec une nouvelle migration).

Vos classes Java disent déjà ce qui est obligatoire et ce qui est refusé. Relisez `Ingredient`, `Quantity` et `Step`, et reportez leurs règles dans le SQL quand c'est simple : `not null`, valeur positive, valeur et unité ensemble.

Choix à faire, avec ma recommandation :

- **Identifiant : `uuid`**, créé par l'application. Il apparaîtra dans les URL : un nombre qui augmente révélerait combien de recettes existent.
- **`Unit`, `Diet`, `RecipeType` : `varchar(50)`**, avec le nom de la constante (`GRAM`, `VEGAN`). Pas de `check` sur la liste des valeurs : l'enum Java la porte déjà, et chaque ajout demanderait une migration.
- **Durée : `interval`**, le type de PostgreSQL pour une durée. Il se lit directement (`01:35:00`), et Hibernate sait le relier à `Duration`.
- **Colonnes facultatives** : à vous de décider pour `recipe`. Le [cahier des charges](../../cahier-des-charges.md#recette) ne marque explicitement que le titre comme obligatoire. Une question utile : le front peut-il afficher la recette et adapter ses portions sans cette valeur ?

**Résultat attendu** : un fichier SQL. Il sera exécuté en A3.

### A3. Brancher Flyway

Dans le `pom.xml`, ajoutez les deux dépendances de l'exemple 1. `spring-boot-starter-jdbc` devient inutile : le starter de Flyway l'inclut.

```bash
./mvnw -ntp -q spring-boot:run
```

**Résultat attendu**, dans les logs :

```
...INFO ... : Migrating schema "public" to version "1 - create recipe"
...INFO ... : Successfully applied 1 migration to schema "public", now at version v1 (...)
```

L'application toujours en marche, regardez vos tables dans un second terminal :

```bash
docker compose exec database psql -U quinoa quinoa -c '\dt' -c '\d recipe_ingredient'
```

**Résultat attendu** : vos quatre tables et `flyway_schema_history`, puis les colonnes et les contraintes de `recipe_ingredient`.

Pour corriger la migration tant qu'elle n'est pas mergée :

1. arrêtez l'application ;
2. `docker compose down -v` : supprime la base de dev et ses données ;
3. relancez l'application.

> **Point d'arrêt** : committez la migration et le `pom.xml` ensemble.

---

## Théorie B : un test avec une vraie base

### `@SpringBootTest`

Vos tests actuels créent des objets avec `new` : Spring ne démarre jamais. C'est pour cela que le build passe sans base de données.

`@SpringBootTest` démarre toute l'application avant les tests, comme `KernelTestCase` démarre le noyau. Les beans s'injectent dans la classe de test.

Le contexte démarre une fois, puis il est **gardé** pour les autres classes de test qui ont la même configuration.

### Testcontainers

Il faut donc une base. Docker Compose est désactivé pendant les tests, et c'est voulu : la base de dev contient vos données.

**Testcontainers** démarre un conteneur depuis le code du test, sur un port libre, puis le supprime. Chaque lancement part d'une base vierge.

Pourquoi pas une base en mémoire (H2, SQLite) : `num_nulls`, `interval` et la recherche plein texte de la 5.4 sont propres à PostgreSQL. On teste ce qui tournera en production.

### Surefire et Failsafe

Rappel de la 2.2 :

- **Surefire** : phase `test`, classes `*Test`, rapides ;
- **Failsafe** : phase `integration-test`, classes `*IT`, plus lentes.

`./mvnw test` reste donc rapide et sans Docker. `./mvnw verify` lance tout.

### Exemple 2 : tester le schéma de `shop`

Retournez dans `sandbox/4.1/shop`. Le projet généré contient déjà `TestcontainersConfiguration` :

```java
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(DockerImageName.parse("postgres:18"));
    }
}
```

Lecture :

- `@TestConfiguration` : une classe `@Configuration` réservée aux tests. Le scan l'ignore : il faut l'importer.
- `proxyBeanMethods = false` : ses méthodes `@Bean` ne s'appellent pas entre elles, donc Spring n'a pas besoin de proxy.
- `@Bean` : le conteneur est un bean. Spring le démarre et l'arrête avec le contexte.
- `@ServiceConnection` : Spring Boot lit l'adresse et les identifiants dans le conteneur. C'est le `JdbcConnectionDetails` de la 3.4, avec une autre source.

Ses trois dépendances utiles, en `test` : `spring-boot-testcontainers`, `testcontainers-postgresql`, et un starter de test pour JUnit et AssertJ. Le projet généré en contient d'autres, dont `testcontainers-junit-jupiter` : elle ne sert pas quand le conteneur est un bean.

Supprimez `ShopApplicationTests.java` et `TestShopApplication.java`, puis créez `ShopApplicationIT.java` dans le même dossier :

```java
package com.example.shop;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ShopApplicationIT {

    @Autowired
    private JdbcClient jdbcClient;

    @Test
    void createsTables() {
        assertThat(jdbcClient
                        .sql("select table_name from information_schema.tables where table_schema = 'public'")
                        .query(String.class)
                        .list())
                .contains("product", "product_photo");
    }

    @Test
    void rejectsDiscountRateWithoutReason() {
        assertThatThrownBy(() -> jdbcClient
                        .sql("insert into product (id, name, price, discount_rate) values (uuidv7(), 'Mug', 12.50, 10)")
                        .update())
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("product_discount_complete");
    }
}
```

Lecture :

- `@Import(...)` : ajoute la configuration du conteneur au contexte du test.
- `@Autowired` sur un champ : déconseillé dans le code de production, courant dans un test. JUnit crée la classe de test, pas Spring.
- `JdbcClient` : l'équivalent de la `Connection` de Doctrine DBAL. Spring Boot en fournit un bean.
- `.query(String.class).list()` : une colonne, lue comme une liste de `String`.
- `.update()` : exécute un `insert`, un `update` ou un `delete`.
- `uuidv7()` : une fonction de PostgreSQL 18, pour ce test seulement.
- `DataIntegrityViolationException` : Spring traduit l'erreur du driver en exception commune à toutes les bases.

Dans le `pom.xml`, activez Failsafe, dans `<plugins>` :

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-failsafe-plugin</artifactId>
</plugin>
```

Pas d'`<execution>` à écrire : le parent de Spring Boot l'a déjà configurée. Il suffit de l'activer.

```bash
./mvnw -ntp clean verify
```

Sortie réelle, réduite :

```
[INFO] --- failsafe:3.6.1:integration-test (default) @ shop ---
...INFO ... : Container postgres:18 started in PT1.285357869S
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 5.424 s -- in com.example.shop.ShopApplicationIT
[INFO] --- failsafe:3.6.1:verify (default) @ shop ---
[INFO] BUILD SUCCESS
```

Un second conteneur apparaît dans les logs : `testcontainers/ryuk`. Il supprime les autres à la fin, même si la JVM est tuée.

**Prédire, puis exécuter** : retirez `@Import(TestcontainersConfiguration.class)`, puis relancez. Quelle erreur attendez-vous ?

Sortie réelle, réduite :

```
Failed to configure a DataSource: 'url' attribute is not specified and no embedded datasource could be configured.
[ERROR] Tests run: 2, Failures: 0, Errors: 2, Skipped: 0
```

C'est l'erreur de la 3.4 (A3) : plus rien ne donne l'adresse de la base. Remettez l'annotation, puis revenez à la racine du projet du cours.

### Pièges

- **Classe nommée `*Test` au lieu de `*IT`** : Surefire la lance, et `./mvnw test` demande alors Docker.
- **Failsafe non activé** : les classes `*IT` ne sont jamais lancées, et le build reste vert. Vérifiez la ligne `Tests run` après `failsafe`.
- **`./mvnw integration-test`** : un échec des `*IT` n'arrête pas le build à cette phase. Utilisez toujours `verify`.
- **Tutoriels pour Testcontainers 1** : la classe s'appelait `org.testcontainers.containers.PostgreSQLContainer<?>`. En version 2 : `org.testcontainers.postgresql.PostgreSQLContainer`, sans `<?>`.

### Vérifiez votre compréhension

1. Pourquoi ne pas utiliser la base de Docker Compose pour les tests ?
2. D'où vient l'adresse de la base pendant le test ?
3. Pourquoi séparer `*Test` et `*IT`, au lieu de tout lancer avec Surefire ?

---

## Pratique B

Objectif : le build prouve que la migration s'applique sur une base vierge.

### B1. Le conteneur de test

1. Ajoutez au `pom.xml` les deux dépendances de Testcontainers utiles, en `test` : `org.springframework.boot:spring-boot-testcontainers` et `org.testcontainers:testcontainers-postgresql`. Le projet a déjà ses starters de test.
2. Créez `TestcontainersConfiguration` dans `src/test/java`, dans le package racine `io.github.vincentchalamon.quinoa`.
3. Utilisez la même version de PostgreSQL que `compose.yaml`.

**Modèle** : exemple 2.

```bash
./mvnw -ntp test-compile
```

**Résultat attendu** : `BUILD SUCCESS`.

### B2. Le test d'intégration

1. Activez Failsafe dans le `pom.xml`, avec la même version que Surefire (`3.7.0`) : les deux plugins sont publiés ensemble.
2. Créez `QuinoaApplicationIT`, à côté de `TestcontainersConfiguration`, avec deux tests :
   - les quatre tables existent ;
   - la base refuse une quantité sans unité.

**Modèle** : exemple 2.

**Piège** : un ingrédient référence une recette. Insérez d'abord une recette valide, sinon l'erreur viendra peut-être d'une autre contrainte. Le nom de la contrainte dans l'assertion évite ce faux succès.

Pour ne lancer que ce test d'intégration, sans PIT :

```bash
./mvnw -ntp verify -Dit.test=QuinoaApplicationIT -DskipPitest
```

**Résultat attendu** : après la ligne `failsafe`, `Tests run: 2, Failures: 0, Errors: 0`, puis `BUILD SUCCESS`.

Erreur volontaire : renommez une table dans la migration, relancez, lisez l'échec, puis annulez. Pas besoin de `docker compose down -v` : pourquoi ?

> **Point d'arrêt** : committez.

### B3. PIT sans les tests d'intégration

```bash
./mvnw -ntp clean verify
```

Tout passe, mais PIT lance aussi `QuinoaApplicationIT` pour mesurer la couverture : il démarre Spring et un conteneur de plus. Mesuré sur une copie du projet :

```
avec les IT :  > coverage and dependency analysis : 11 seconds
sans les IT :  > coverage and dependency analysis : 1 seconds
```

L'écart grandira à chaque test d'intégration. Excluez les classes `*IT` de la configuration de PIT.

Documentation : [plugin Maven de PIT](https://pitest.org/quickstart/maven/), cherchez le paramètre qui exclut des **classes de test**. `excludedClasses` existe aussi, mais il exclut du code à muter.

**Résultat attendu** : `coverage and dependency analysis` proche de 1 seconde, et toujours 100 % de mutants tués.

> **Point d'arrêt** : committez.

### B4. Ouvrir la PR

1. Dans `ci.yml`, ajoutez `target/failsafe-reports/` aux rapports envoyés : sans lui, un échec d'intégration n'aurait pas de rapport à télécharger.
2. Vérifiez : `./mvnw -ntp clean verify`.
3. Dans le "Pourquoi" : une phrase par choix non évident (type de l'identifiant, durée, enums, colonnes facultatives, exclusion de PIT).
4. Relisez les cases du modèle de PR avant de les cocher.

```bash
git push -u origin ch04/01-flyway
gh pr create
```

**Résultat attendu** : `build` vert, revue de Claude. Rien à installer dans la CI : Docker est déjà présent sur les machines de GitHub.

---

## Validation

- [ ] Sur une base vierge, `./mvnw -ntp spring-boot:run` crée les quatre tables ; un second lancement n'applique rien.
- [ ] `QuinoaApplicationIT` vérifie les tables et une contrainte.
- [ ] `./mvnw -ntp test` ne démarre aucun conteneur ; `verify` lance les tests `*IT`.
- [ ] PIT n'exécute pas les tests `*IT` ; seuils inchangés.
- [ ] CI verte.

Questions "expliquez" :

1. Pourquoi ne modifie-t-on jamais une migration déjà mergée ?
2. L'adresse de la base a maintenant trois sources possibles : en dev, en test, en production. Lesquelles ?
3. Pourquoi une contrainte en base, alors que `Quantity` refuse déjà une unité absente ?

---

## Documentation

- Flyway dans Spring Boot : https://docs.spring.io/spring-boot/4.2/how-to/data-initialization.html#howto.data-initialization.migration-tool.flyway
- Nommage des migrations : https://documentation.red-gate.com/fd/versioned-migrations-273973333.html
- Contraintes PostgreSQL : https://www.postgresql.org/docs/18/ddl-constraints.html
- Type `interval` : https://www.postgresql.org/docs/18/datatype-datetime.html
- `@SpringBootTest` : https://docs.spring.io/spring-boot/4.2/reference/testing/spring-boot-applications.html
- Testcontainers dans Spring Boot : https://docs.spring.io/spring-boot/4.2/reference/testing/testcontainers.html
- Module PostgreSQL de Testcontainers : https://java.testcontainers.org/modules/databases/postgres/
- `JdbcClient` : https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html#jdbc-JdbcClient
- Failsafe : https://maven.apache.org/surefire/maven-failsafe-plugin/
- PIT et Maven : https://pitest.org/quickstart/maven/

## Pour aller plus loin (facultatif)

- **Plusieurs instances au démarrage** : Flyway pose un verrou dans la base. Une seule instance migre, les autres attendent.
- **Migrations répétables** : `R__nom.sql` est rejouée à chaque changement de son contenu. Utile pour une vue ou une fonction.
