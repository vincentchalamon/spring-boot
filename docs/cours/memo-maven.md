# Mémo : Maven pour un développeur Composer

Aide-mémoire, complété au fil des chapitres. Détails et exemples : [étape 1.1](chapitre-01/etape-1.1.md).

Référence officielle : https://maven.apache.org/guides/

---

## Correspondances

| Composer | Maven |
|---|---|
| `composer.json` | `pom.xml` |
| `composer.lock` | aucun : versions exactes dans `pom.xml` |
| `vendor/` | `~/.m2/repository/` (partagé par tous les projets) |
| Packagist | Maven Central |
| `require-dev` | `<scope>test</scope>` |
| autoload PSR-4 | `src/main/java/` + ligne `package` |
| `composer.phar` versionné | Maven Wrapper (`mvnw`, `.mvn/`) |

## Commandes

Toujours `./mvnw`, jamais `mvn`.

| Commande | Effet |
|---|---|
| `./mvnw compile` | compile `src/main/java/` |
| `./mvnw test` | compile, puis lance les tests |
| `./mvnw package` | tout, puis produit le `.jar` dans `target/` |
| `./mvnw verify` | tout, puis les vérifications : la commande de référence |
| `./mvnw clean verify` | idem, en repartant de zéro |
| `./mvnw -v` | versions de Maven et du JDK |
| `./mvnw dependency:tree` | arbre des dépendances |
| `./mvnw test -Dtest='FooTest#bar'` | un seul test |
| `./mvnw spotless:apply` | reformate le code (étape 2.1) |
| `./mvnw spotless:check` | vérifie le formatage sans rien modifier |
| `./mvnw test-compile pitest:mutationCoverage` | tests de mutation seuls (étape 2.2) |
| `./mvnw verify -DskipPitest` | build complet sans PIT, plus rapide |

Options :

- `-ntp` : masque la progression des téléchargements ;
- `-q` : n'affiche que les erreurs.

## Phases

Une phase exécute toutes les précédentes :

```text
validate -> compile -> test -> package -> verify -> install
```

`clean` est à part : il supprime `target/`.

## Plugins et phases

Détails : [étape 2.1](chapitre-02/etape-2.1.md).

- **Plugin** : un outil (`maven-compiler-plugin`, `spotless-maven-plugin`).
- **Goal** : une commande d'un plugin, notée `prefixe:goal` (`compiler:compile`, `spotless:check`).
- **Execution** : dans le `pom.xml`, l'attachement d'un goal à une phase. Sans `<phase>`, le goal prend sa phase par défaut.
- `<pluginManagement>` fixe version et configuration ; `<plugins>` active.
- `<configuration>` au niveau du plugin : pour tous ses goals ; dans une `<execution>` : pour celle-ci seulement.

```xml
<plugin>
    <groupId>...</groupId>
    <artifactId>...</artifactId>
    <version>...</version>
    <configuration>...</configuration>      <!-- tous les goals -->
    <executions>
        <execution>
            <id>mon-id</id>                 <!-- libre, affiché dans les logs -->
            <phase>verify</phase>           <!-- facultatif -->
            <goals>
                <goal>check</goal>
            </goals>
        </execution>
    </executions>
</plugin>
```

Intervalles de versions : `[25,)` = 25 ou plus ; `[3.9,4)` = 3.9 inclus à 4 exclu.

Options de la JVM de Maven : `.mvn/jvm.config` (une option par ligne).

Plusieurs executions d'un même plugin : un `<id>` distinct pour chacune. Dans une même phase, elles s'exécutent dans l'ordre de déclaration.

Dépendance d'un plugin (`<dependencies>` dans `<plugin>`) : sert au plugin seul, n'arrive ni dans le code ni dans le `.jar`.

Rapports : `target/site/jacoco/index.html` (couverture), `target/pit-reports/index.html` (mutation).

## Version pilotée par le tag

Détails : [étape 3.5](chapitre-03/etape-3.5.md).

```xml
<version>${revision}</version>

<properties>
    <revision>0.0.0-SNAPSHOT</revision>    <!-- valeur par défaut, en dev -->
</properties>
```

- `./mvnw verify -Drevision=1.4.0` : construit la version 1.4.0, sans modifier de fichier.
- Noms acceptés dans `<version>` : `revision`, `sha1`, `changelist`. Un autre nom provoque un avertissement.
- **Piège** : le tag est `v1.4.0`, la version `1.4.0`.

## Squelette de `pom.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <groupId>com.example</groupId>                     <!-- domaine inversé -->
    <artifactId>shop</artifactId>
    <version>0.1.0-SNAPSHOT</version>                  <!-- SNAPSHOT : en développement -->

    <properties>
        <maven.compiler.release>25</maven.compiler.release>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    </properties>

    <dependencyManagement>                             <!-- fixe des versions, ne télécharge rien -->
        <dependencies>
            <dependency>                               <!-- BOM : liste de versions importée -->
                <groupId>org.junit</groupId>
                <artifactId>junit-bom</artifactId>
                <version>6.1.3</version>
                <type>pom</type>
                <scope>import</scope>
            </dependency>
        </dependencies>
    </dependencyManagement>

    <dependencies>
        <dependency>
            <groupId>org.junit.jupiter</groupId>
            <artifactId>junit-jupiter</artifactId>     <!-- version fournie par le BOM -->
            <scope>test</scope>
        </dependency>
    </dependencies>
</project>
```

## Arborescence

```text
pom.xml
mvnw, mvnw.cmd, .mvn/wrapper/     committés
src/main/java/<package>/          production
src/test/java/<package>/          tests, même package
target/                           produit par Maven, ignoré par git
```
