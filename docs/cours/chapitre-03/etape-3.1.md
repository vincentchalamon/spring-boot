# Étape 3.1 - Initialiser l'application

[Chapitre 3](README.md) > Étape 3.1

## En bref

- **Objectif** : le projet Maven pur devient une application Spring Boot qui démarre.
- **Apport au projet** : l'application qui portera l'API ; les types du chapitre 1 (`Quantity`, `Ingredient`, `Step`) restent tels quels, dans le même projet.
- **Durée indicative** : une demi-journée.
- **Branche** : `ch03/01-spring-boot`.

Avancement :

- [x] 1. Créer la branche
- [x] 2. Explorer un projet généré (sandbox)
- [x] 3. Brancher le projet sur Spring Boot
- [x] 4. La classe d'application
- [x] 5. Ouvrir la PR
- [x] Validation en session

Phase semi-guidée : l'exemple porte sur le projet `shop` et s'arrête aux API nouvelles. Les sous-étapes donnent l'objectif et le résultat attendu, pas le pas-à-pas.

---

## Théorie

### Ce que vous savez déjà, ce qui change

Spring Boot joue le rôle de Symfony + Flex : conventions, configuration par défaut, dépendances pré-assemblées.

- Un **starter** ressemble à une recipe Flex : une dépendance qui en tire d'autres, cohérentes entre elles. Mais c'est un simple POM de dépendances : il ne génère aucun fichier.
- L'**auto-configuration** remplace la configuration par défaut des bundles : Spring configure ce qu'il trouve dans le classpath. Un starter web dans le `pom.xml` suffit pour avoir un serveur configuré.
- Le **parent** `spring-boot-starter-parent` reprend ce que vous avez fait à la main en 1.1 et 2.x : un BOM (versions de dépendances) plus les versions et la configuration par défaut des plugins. Pas d'équivalent Composer : c'est de l'héritage de POM.

La vraie rupture avec PHP :

- **Le serveur HTTP est dans l'application.** Pas de nginx + PHP-FPM devant : `java -jar` démarre un Tomcat embarqué dans le même processus. L'application est le serveur.
- **Le processus est long.** Il démarre une fois et sert toutes les requêtes. Conséquences (état partagé, thread-safety) à l'étape 3.2.

### Exemple : le projet `shop` généré par Spring Initializr

Spring Initializr (start.spring.io) génère un squelette. Généré puis exécuté pour cette étape :

```bash
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d bootVersion=4.2.0 -d javaVersion=25 \
  -d groupId=com.example -d artifactId=shop -d packageName=com.example.shop \
  -d dependencies=web,actuator,devtools | tar xz
```

Le `pom.xml` généré, réduit à l'essentiel :

```xml
<parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>4.2.0</version>
    <relativePath/>
</parent>

<properties>
    <java.version>25</java.version>
</properties>

<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-webmvc</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-devtools</artifactId>
        <scope>runtime</scope>
        <optional>true</optional>
    </dependency>
</dependencies>

<build>
    <plugins>
        <plugin>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-maven-plugin</artifactId>
        </plugin>
    </plugins>
</build>
```

Lecture :

- `parent` : le projet hérite du POM de Spring Boot. Aucune dépendance n'a de version : le parent les gère, comme votre `junit-bom` en 1.1, mais pour tout l'écosystème.
- `java.version` : la propriété que le parent branche sur `maven.compiler.release`.
- `spring-boot-starter-webmvc` : Spring MVC + Tomcat embarqué + Jackson.
- `spring-boot-starter-actuator` : les endpoints techniques (`/actuator/health`).
- `spring-boot-devtools` : redémarrage automatique à chaque recompilation, en dev seulement (`optional` : jamais transmis, et désactivé dans un JAR packagé).
- `spring-boot-maven-plugin` : fournit `spring-boot:run` et le packaging en JAR exécutable.

La seule classe générée :

```java
package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}
```

Lecture :

- `@SpringBootApplication` combine trois annotations : configuration, auto-configuration, et scan des composants **dans ce package et ses sous-packages**. L'emplacement de cette classe n'est donc pas un détail.
- `main` : le point d'entrée est un `main` Java ordinaire, comme en 1.0. `SpringApplication.run` construit le conteneur puis démarre Tomcat.

Démarrage, sortie réelle :

```
$ ./mvnw -ntp spring-boot:run
 :: Spring Boot ::                (v4.2.0)

...INFO ... : Starting ShopApplication using Java 25.0.5 with PID 3351293 ...
...INFO ... : Tomcat initialized with port 8080 (http)
...INFO ... : Exposing 1 endpoint beneath base path '/actuator'
...INFO ... : Tomcat started on port 8080 (http) with context path '/'
...INFO ... : Started ShopApplication in 1.91 seconds (process running for 2.252)
```

Le processus ne rend pas la main : il sert. Dans un autre terminal :

```
$ curl -s localhost:8080/actuator/health
{"groups":["liveness","readiness"],"status":"UP"}
```

Personne n'a écrit ce endpoint : l'auto-configuration d'Actuator l'a exposé parce que le starter est dans le classpath.

### Pièges

- **Starters renommés en Boot 4** : la plupart des tutoriels écrivent `spring-boot-starter-web` ; depuis Spring Boot 4, c'est `spring-boot-starter-webmvc`, et les starters de test sont découpés (`spring-boot-starter-webmvc-test`...). Fiez-vous à start.spring.io et aux [notes de version](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes), pas aux blogs.
- **Deux propriétés pour la version de Java** : votre `pom.xml` fixe `maven.compiler.release`, le parent attend `java.version`. Gardez-en une seule.
- **Ctrl+C ne tue pas toujours tout** : si le port 8080 reste occupé, un processus a survécu (voir l'erreur volontaire en pratique).

### Vérifiez votre compréhension

1. Où est le serveur HTTP, par rapport à une application Symfony derrière nginx + PHP-FPM ?
2. Que gérait votre `pom.xml` à la main que le parent va gérer à sa place ?
3. Pourquoi `/actuator/health` répond-il alors que vous n'avez écrit aucun contrôleur ?

---

## Pratique

Objectif : le projet du cours démarre comme l'exemple, `verify` et les seuils inchangés.

### 1. Créer la branche

```bash
git fetch origin
git switch -c ch03/01-spring-boot origin/main
```

### 2. Explorer un projet généré (sandbox)

Générez le projet de référence dans `sandbox/3.1/` (commande de la théorie), lancez-le, appelez `/actuator/health` depuis un second terminal.

Gardez-le sous la main : c'est votre référence pour la sous-étape 3.

**Résultat attendu** : `{"groups":["liveness","readiness"],"status":"UP"}`.

**Erreur volontaire** : le premier terminal toujours ouvert, relancez `spring-boot:run` dans le second. Pas de message aimable : une pile d'exceptions. Sortie réelle, réduite aux lignes `Caused by` :

```
ERROR 3355179 --- [shop] [  restartedMain] o.s.boot.SpringApplication : Application run failed
Caused by: org.springframework.boot.web.server.WebServerException: Unable to start embedded Tomcat server
Caused by: java.lang.IllegalArgumentException: Connector [Connector["http-nio-8080"]] failed to start
Caused by: org.apache.catalina.LifecycleException: Protocol handler start failed
Caused by: java.net.BindException: Adresse déjà utilisée
```

Lisez-la de bas en haut, comme appris en 1.0 : la cause racine est le dernier `Caused by` (le message `Adresse déjà utilisée` suit la locale du système), les intermédiaires racontent la propagation. Spring Boot sait afficher un bloc `APPLICATION FAILED TO START` plus lisible pour certaines erreurs, mais pas ici : la pile reste votre outil.

Arrêtez ensuite la première application (Ctrl+C dans le premier terminal).

> **Point d'arrêt** : rien à committer, le sandbox reste local.

### 3. Brancher le projet sur Spring Boot

Adaptez le `pom.xml` du projet en comparant avec celui du sandbox :

- le parent `spring-boot-starter-parent` 4.2.0 ;
- les trois dépendances Spring Boot de l'exemple et le `spring-boot-maven-plugin` ;
- faites le ménage : tout ce que le parent gère désormais (versions de dépendances, `junit-bom`, versions de plugins) sort de votre POM. Vos configurations (Error Prone, seuils JaCoCo et PIT, Spotless, Enforcer) restent.

Pour savoir si le parent gère un artefact, et à quelle version, interrogez la propriété `<artifactId>.version` qu'il définit :

```bash
./mvnw -ntp -q help:evaluate -Dexpression=maven-enforcer-plugin.version -DforceStdout
```

Sortie réelle, pour quatre plugins du projet :

```
maven-compiler-plugin.version = 3.16.0
maven-surefire-plugin.version = 3.6.1
maven-enforcer-plugin.version = 3.6.3
jacoco-maven-plugin.version = null object or invalid expression
```

- Une version affichée : le parent gère l'artefact. Comparez-la à la vôtre.
- `null object` : le parent ne le gère pas. Gardez votre version.

`help:effective-pom` ne suffit pas ici : il montre le résultat de la fusion, où votre version écrase toujours celle du parent. La source des propriétés est le POM [spring-boot-dependencies](https://repo1.maven.org/maven2/org/springframework/boot/spring-boot-dependencies/4.2.0/spring-boot-dependencies-4.2.0.pom) (section `<properties>`).

**Piège** : ne retirez une version que si celle du parent est au moins égale à la vôtre, sinon vous rétrogradez en silence. Un cas concret dans ce POM : le parent gère Enforcer en 3.6.3, plus ancien que votre 3.7.0.

**Erreur volontaire** : lancez `./mvnw -ntp clean verify`. Il échoue, sortie réelle :

```
Failed to execute goal org.springframework.boot:spring-boot-maven-plugin:4.2.0:repackage (repackage)
... failed: Unable to find main class
```

C'est normal. Le parent branche l'objectif `repackage` du plugin sur la phase `package` : il fabrique le JAR exécutable, et pour cela il lui faut une classe avec un `main`. Elle arrive à la sous-étape 4. Doc : [Packaging Executable Archives](https://docs.spring.io/spring-boot/4.2/maven-plugin/packaging.html).

**Résultat attendu** : `./mvnw -ntp clean test` passe, sans aucune balise `<version>` devenue inutile ; `verify` échoue seulement sur `repackage`.

> **Point d'arrêt** : rien à committer encore. Un commit ici casserait le build : le POM part avec la classe d'application, dans le commit de la sous-étape 4.

### 4. La classe d'application

Créez la classe d'application du projet, sur le modèle de `ShopApplication`.

- Choisissez son package en pensant au scan des composants : `recipe` doit être couvert.
- `./mvnw -ntp spotless:apply` avant de committer.

**Résultat attendu** : `./mvnw -ntp spring-boot:run` démarre, `curl -s localhost:8080/actuator/health` renvoie `UP`, et `clean verify` passe, seuils inchangés.

Cette classe n'a pas de test, mais les seuils JaCoCo et PIT sont globaux et restent atteints. Le premier test Spring du projet arrive en 4.1.

> **Point d'arrêt** : committez le POM et la classe ensemble (`feat:`).

### 5. Ouvrir la PR

1. Relisez `git log origin/main..HEAD`.
2. Description courte : chaque choix non évident a sa raison (décision du 2026-12-08), sortie réelle des commandes.

```bash
git push -u origin ch03/01-spring-boot
gh pr create
```

**Résultat attendu** : `build` vert, revue de Claude.

---

## Validation

- [x] L'application démarre ; `GET /actuator/health` renvoie `UP`.
- [x] `./mvnw -ntp clean verify` passe en local et en CI, seuils inchangés.
- [x] Le `pom.xml` ne fixe plus aucune version que le parent gère déjà.
- [x] Les types du chapitre 1 sont intacts (aucun fichier de `recipe/` modifié).

Questions "expliquez" :

1. Que se passerait-il si la classe d'application était dans le package `recipe` ? Et dans un package voisin de `recipe` ?
2. Pourquoi `spring-boot-devtools` est-il `optional`, et que se passerait-il sans ?
3. Votre `junit-bom` a disparu du POM : qui fixe la version de JUnit maintenant, et comment la connaître ?

---

## Documentation

- Spring Initializr : https://start.spring.io
- Notes de version Spring Boot 4 : https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Release-Notes
- Le parent et la gestion des dépendances : https://docs.spring.io/spring-boot/4.2/maven-plugin/using.html
- Auto-configuration : https://docs.spring.io/spring-boot/4.2/reference/using/auto-configuration.html
- `@SpringBootApplication` et la structuration du code : https://docs.spring.io/spring-boot/4.2/reference/using/structuring-your-code.html
- DevTools : https://docs.spring.io/spring-boot/4.2/reference/using/devtools.html
- Actuator : https://docs.spring.io/spring-boot/4.2/reference/actuator/endpoints.html

## Pour aller plus loin (facultatif)

- Le JAR exécutable (`./mvnw package` puis `java -jar target/*.jar`) : c'est le livrable de production, vu au chapitre 10.
- Spring Boot Dashboard dans VSCode (extension déjà installée en 0.2) : démarrer et arrêter l'application depuis l'IDE.
