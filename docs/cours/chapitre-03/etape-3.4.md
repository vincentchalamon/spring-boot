# Étape 3.4 - Docker Compose et Actuator

[Chapitre 3](README.md) > Étape 3.4

## En bref

- **Objectif** : `./mvnw spring-boot:run` démarre PostgreSQL et l'API, et `/actuator/health` montre l'état de la base.
- **Apport au projet** : la base de données du chapitre 4, le premier `application.yaml`, un `health` et un `info` utiles.
- **Durée indicative** : une demi-journée, en deux cycles (A : PostgreSQL ; B : Actuator).
- **Où** : exemple dans `sandbox/3.4/shop` (nouveau projet) ; pratique dans le projet, sur la branche `ch03/04-docker-compose`.

Avancement :

- [x] Théorie A : exemple 1
- [x] A1. Créer la branche
- [x] A2. Décrire la base
- [x] A3. Brancher l'application
- [x] A4. Démarrer sans Compose
- [x] Théorie B : exemple 2
- [x] B1. L'état de la base dans `health`
- [x] B2. Couper la base
- [x] B3. La version de l'API dans `info`
- [x] B4. Ouvrir la PR
- [x] Validation en session

Phase semi-guidée : l'exemple porte sur `shop` avec MariaDB ; la pratique porte sur le projet avec PostgreSQL. Aucune classe Java à écrire : uniquement du `pom.xml` et du YAML.

Syntaxe de référence : [mémo Spring](../memo-spring.md#base-de-données-en-dev) et [mémo Maven](../memo-maven.md).

---

## Théorie A : PostgreSQL démarre avec l'application

### Ce que vous savez déjà, ce qui change

Vous connaissez Docker Compose. Trois choses changent :

- **L'application tourne sur votre machine**, pas dans un conteneur. Compose ne contient que la base.
- **Spring Boot lance Compose lui-même** : `up` au démarrage, `stop` à l'arrêt.
- **Aucune `DATABASE_URL` à écrire en dev** : Spring Boot lit l'adresse et les identifiants dans le conteneur.

Le plus proche en Symfony est la CLI : `symfony serve` détecte les conteneurs de Compose et fournit `DATABASE_URL`. Elle peut aussi les démarrer, avec le worker `docker_compose` de `.symfony.local.yaml`.

| Symfony | Spring Boot |
|---|---|
| `doctrine/dbal` | `spring-boot-starter-jdbc` |
| extension `pdo_pgsql` | driver JDBC (`org.postgresql:postgresql`) |
| `DATABASE_URL` | `spring.datasource.url`, `.username`, `.password` |
| intégration Docker de la CLI | `spring-boot-docker-compose` |

### La `DataSource` et son pool

Une **`DataSource`** est le bean qui fournit les connexions à la base. Spring Boot le crée seul dès qu'il trouve un driver et une adresse : c'est l'auto-configuration de la 3.1.

- **PHP-FPM** : une connexion par requête HTTP, ouverte puis fermée.
- **Java** : le processus est long. Les connexions restent ouvertes et sont partagées entre les threads, dans un **pool** (HikariCP, 10 connexions au plus par défaut).

Un thread emprunte une connexion, l'utilise, puis la rend.

Le pool s'ouvre à la première utilisation. Pour l'instant, rien n'utilise la base au démarrage. Conséquence : une application qui démarre ne prouve pas que la base répond. C'est le rôle de `health` (théorie B).

### Exemple 1 : `shop` et MariaDB

```bash
mkdir -p sandbox/3.4
cd sandbox/3.4
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d bootVersion=4.2.1 -d javaVersion=25 \
  -d groupId=com.example -d artifactId=shop -d packageName=com.example.shop \
  -d dependencies=web,actuator,devtools,jdbc,mariadb,docker-compose \
  -d baseDir=shop | tar xz
cd shop
```

Le projet généré contient un `compose.yaml`. Remplacez seulement `latest` par `12.3` :

```yaml
services:
  mariadb:
    image: 'mariadb:12.3'
    environment:
      - 'MARIADB_DATABASE=mydatabase'
      - 'MARIADB_PASSWORD=secret'
      - 'MARIADB_ROOT_PASSWORD=verysecret'
      - 'MARIADB_USER=myuser'
    ports:
      - '3306'
```

Les trois dépendances nouvelles du `pom.xml` :

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-jdbc</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-docker-compose</artifactId>
    <scope>runtime</scope>
    <optional>true</optional>
</dependency>
<dependency>
    <groupId>org.mariadb.jdbc</groupId>
    <artifactId>mariadb-java-client</artifactId>
    <scope>runtime</scope>
</dependency>
```

Lecture :

- `ports: '3306'` : le port du conteneur seul. Docker choisit un port libre sur votre machine : pas de conflit avec vos autres projets.
- `spring-boot-starter-jdbc` : la `DataSource`, le pool HikariCP et l'indicateur `db` de `health`.
- `spring-boot-docker-compose` : lance Compose. Comme DevTools, il ne sert qu'en dev : le plugin Maven de Spring Boot l'exclut du JAR.
- `mariadb-java-client` : le driver. `runtime` : votre code n'y fait jamais référence, il est chargé à l'exécution.

Lancez l'application :

```bash
./mvnw -ntp -q spring-boot:run
```

Sortie réelle, réduite (la première fois, le téléchargement de l'image prend du temps) :

```
...INFO ... : Using Docker Compose file .../sandbox/3.4/shop/compose.yaml
...INFO ... :  Container shop-mariadb-1 Created
...INFO ... :  Container shop-mariadb-1 Started
...INFO ... :  Container shop-mariadb-1 Healthy
...INFO ... : Tomcat started on port 8080 (http) with context path '/'
...INFO ... : Started ShopApplication in 10.124 seconds (process running for 10.487)
```

Aucune ligne ne parle encore de connexion. Dans un second terminal, aussi dans `sandbox/3.4/shop` :

```bash
docker compose ps --format 'table {{.Name}}\t{{.Ports}}'
curl -s localhost:8080/actuator/health
```

```
NAME             PORTS
shop-mariadb-1   0.0.0.0:32785->3306/tcp, [::]:32785->3306/tcp
```

```
{"groups":["liveness","readiness"],"status":"UP"}
```

Et dans les logs de l'application, au moment du `curl` :

```
...INFO ... : HikariPool-1 - Starting...
...INFO ... : HikariPool-1 - Added connection org.mariadb.jdbc.Connection@1037aa1f
...INFO ... : HikariPool-1 - Start completed.
```

Lecture :

- `32785` : le port choisi par Docker. Le vôtre sera différent.
- `HikariPool-1 - Starting...` : `health` est le premier à demander une connexion, donc le pool s'ouvre là.

Arrêtez l'application avec Ctrl+C, puis :

```bash
docker compose ps -a --format 'table {{.Name}}\t{{.Status}}'
```

```
NAME             STATUS
shop-mariadb-1   Exited (0) Less than a second ago
```

Le conteneur est arrêté, pas supprimé : ses données restent.

Prédire, puis exécuter :

1. Lancez `docker compose up -d`, puis l'application, puis Ctrl+C. Le conteneur est-il arrêté ?
2. Pendant que l'application tourne, cherchez dans les logs la ligne qui explique votre réponse.

Réponse, sortie réelle réduite :

```
...INFO ... : There are already Docker Compose services running, skipping startup
```

Spring Boot n'arrête que ce qu'il a démarré. Le conteneur continue de tourner.

Pour finir, `docker compose stop`, puis revenez à la racine du projet du cours.

### Pièges

- **Port fixe déjà pris** : avec `ports: '3306:3306'`, un autre projet qui utilise 3306 empêche le démarrage. Sortie réelle, réduite :

  ```
  Bind for 0.0.0.0:3306 failed: port is already allocated
  ```

- **Mot de passe modifié trop tard** : les variables de l'image (`MARIADB_PASSWORD`, `POSTGRES_PASSWORD`...) ne servent qu'à créer la base, la première fois. Les changer ensuite ne change pas la base, et l'application est refusée. Sortie réelle avec PostgreSQL :

  ```
  FATAL: password authentication failed for user "quinoa"
  ```

  Recréez la base : `docker compose down -v` (toutes ses données sont perdues).

- **`docker compose stop` ou `down`** : `stop` garde les données. `down` supprime le conteneur : sans volume nommé, la base suivante est vide.
- **`spring.datasource.*` ignorées** : tant que Compose est actif, l'adresse du conteneur l'emporte sur vos propriétés. Vérifié avec une URL volontairement fausse : `health` répond `UP`.
- **Avertissement à l'arrêt** : Ctrl+C affiche `Invocation of destroy method failed on bean with name 'inMemoryDatabaseShutdownExecutor'`. Sans conséquence : DevTools cherche une base en mémoire à fermer, et ne trouve rien dans `spring.datasource.*`.
- **`compose.yaml` introuvable** : Spring Boot le cherche dans le dossier depuis lequel l'application est lancée. Sortie réelle, réduite :

  ```
  No Docker Compose file found in directory '.../shop/.'
  ```

- **Application tuée brutalement** (`kill -9`) : le conteneur continue de tourner. `docker compose stop` l'arrête.

### Vérifiez votre compréhension

1. Dans `shop`, aucun fichier ne donne l'adresse de la base à l'application : d'où vient-elle ?
2. Pourquoi une application Java a-t-elle besoin d'un pool, alors que PHP s'en passe ?
3. L'application démarre sans erreur : pourquoi cela ne prouve-t-il pas que la base répond ?

---

## Pratique A

Objectif : la même commande démarre PostgreSQL et l'API.

### A1. Créer la branche

```bash
git fetch origin
git switch -c ch03/04-docker-compose origin/main
```

### A2. Décrire la base

Créez `compose.yaml` à la racine du projet, avec un service `database` :

- l'image `postgres:18` ;
- un nom de base, un utilisateur et un mot de passe, par les variables de l'image ;
- le port du conteneur seul, sans port fixe côté machine ;
- pas de volume : la base de dev est jetable, Flyway recréera le schéma (étape 4.1).

**Modèle** : le `compose.yaml` de l'exemple 1. Noms des variables : [image `postgres`](https://hub.docker.com/_/postgres), section "Environment Variables".

Ce mot de passe sera public, comme le dépôt : il ne sert qu'à cette base locale.

Pourquoi `postgres:18` :

- **Pas la 19**, pourtant sortie : Flyway, qui arrive en 4.1, n'est vérifié que jusqu'à la 18 dans Spring Boot 4.2.1. Sortie réelle avec la 19 :

  ```
  Using PostgreSQL 19.0 which is newer than the version Flyway has been verified with.
  The latest verified version of PostgreSQL is 18.
  ```

- **Pas `18-alpine`** : cette image trie mal les accents et la casse, ce qui se verra sur la liste des recettes (5.2). Sortie réelle du même `ORDER BY`, avec les réglages par défaut :

  ```
  postgres:18         banane < Éclair < Flan < Zeste
  postgres:18-alpine  Flan < Zeste < banane < Éclair
  ```

**Piège** : si vous ajoutez un volume par habitude, `/var/lib/postgresql/data` ne convient plus. Depuis la 18, le conteneur refuse de démarrer avec ce chemin ; le nouveau est `/var/lib/postgresql`.

Vérifiez le fichier sans l'application. Démarrez la base :

```bash
docker compose up -d
```

Attendez quelques secondes, le temps que la base soit créée, puis :

```bash
docker compose exec database psql -U VOTRE_UTILISATEUR VOTRE_BASE -c 'select version()'
```

**Résultat attendu** : une ligne qui commence par `PostgreSQL 18`.

**Piège** : une erreur juste après `up` (`No such file or directory`, `database "..." does not exist`) signifie que la création n'est pas finie. Relancez seulement la commande `psql`. Si l'erreur persiste, repartez de zéro : `docker compose down -v`, puis `up -d`.

Une fois la version affichée : `docker compose stop`.

### A3. Brancher l'application

Ajoutez au `pom.xml` les trois dépendances de l'exemple 1, sans version, avec le driver de PostgreSQL à la place de celui de MariaDB.

**Modèle** : l'extrait de `pom.xml` de l'exemple 1. Pour le driver, le tableau de la théorie donne son `groupId` et son `artifactId`.

```bash
./mvnw -ntp -q spring-boot:run
```

Dans un second terminal :

```bash
curl -s localhost:8080/actuator/health
```

**Résultat attendu** : `"status":"UP"`, et dans les logs :

```
...INFO ... : HikariPool-1 - Added connection org.postgresql.jdbc.PgConnection@510c02c0
```

Erreur volontaire : retirez `spring-boot-docker-compose` du `pom.xml`, puis relancez. Sortie réelle, réduite :

```
***************************
APPLICATION FAILED TO START
***************************

Description:

Failed to configure a DataSource: 'url' attribute is not specified and no embedded datasource could be configured.

Reason: Failed to determine a suitable driver class
```

Le starter demande une `DataSource`, et plus rien n'en donne l'adresse. `suitable driver class` est trompeur : le driver est bien là, c'est l'URL qui manque.

Remettez la dépendance, puis vérifiez que le build n'a pas besoin de la base :

```bash
./mvnw -ntp clean verify
```

**Résultat attendu** : `BUILD SUCCESS`, sans conteneur démarré. Aucun test du projet ne lance Spring : cela changera en 4.1.

> **Point d'arrêt** : committez `compose.yaml` et `pom.xml` ensemble.

### A4. Démarrer sans Compose

En production, pas de Compose : l'adresse vient de l'environnement. Construisez le JAR et lancez-le :

```bash
./mvnw -ntp -q package -DskipTests
java -jar target/obi-wan-quinoa-api-0.1.0-SNAPSHOT.jar
```

**Résultat attendu** : la même erreur qu'en A3. Le plugin Maven de Spring Boot n'a pas mis `spring-boot-docker-compose` dans le JAR.

Démarrez maintenant la base à la main et notez son port :

```bash
docker compose up -d
docker compose port database 5432
```

Sortie réelle : `0.0.0.0:32786` (votre port sera différent).

Relancez le JAR avec trois variables d'environnement, pour ces trois propriétés :

- `spring.datasource.url` : `jdbc:postgresql://localhost:VOTRE_PORT/VOTRE_BASE` ;
- `spring.datasource.username` ;
- `spring.datasource.password`.

**Modèle** : étape 3.3, exemple 5 (nom d'une variable déduit de celui de la propriété).

```bash
VARIABLE_1=... VARIABLE_2=... VARIABLE_3=... java -jar target/obi-wan-quinoa-api-0.1.0-SNAPSHOT.jar
```

**Résultat attendu** : l'application démarre, et `curl -s localhost:8080/actuator/health` renvoie `"status":"UP"`.

Arrêtez l'application, puis la base : `docker compose stop`.

> **Point d'arrêt** : cycle A terminé, rien de plus à committer. Une pause ici ne coûte rien.

---

## Théorie B : ce qu'Actuator montre

### `health` : un état, plusieurs indicateurs

`/actuator/health` rassemble des **indicateurs** : `db`, `diskSpace`, `ping`... Un seul indicateur `DOWN` suffit pour que l'ensemble soit `DOWN`.

- Code HTTP `200` si tout va bien, `503` si l'ensemble est `DOWN`. Un outil de supervision se contente en général du code.
- L'indicateur `db` est apparu avec `spring-boot-starter-jdbc` : encore l'auto-configuration.

Par défaut, `health` ne montre que l'état global. Deux propriétés en montrent plus :

- `management.endpoint.health.show-components` : l'état de chaque indicateur ;
- `management.endpoint.health.show-details` : l'état et les détails de chaque indicateur.

Les valeurs possibles sont les mêmes : `never` (défaut), `when-authorized`, `always`.

### Exposer un endpoint

Actuator contient une vingtaine d'endpoints. Un seul est **exposé** en HTTP par défaut : `health`. Les autres se choisissent un par un, avec `management.endpoints.web.exposure.include`.

`info` décrit l'application. Il est vide par défaut : des **contributeurs** le remplissent (propriétés `info.*`, version du build, commit git...).

### Exemple 2 : `health` détaillé et `info`

Dans `shop`, supprimez `src/main/resources/application.properties` et créez `src/main/resources/application.yaml` :

```yaml
spring:
  application:
    name: shop

management:
  endpoint:
    health:
      show-details: always
  endpoints:
    web:
      exposure:
        include: health,info
  info:
    env:
      enabled: true

info:
  shop:
    contact: support@example.com
```

Lecture :

- `spring.application.name` : le nom affiché dans les logs (`[shop]`).
- `endpoint` au singulier règle un endpoint ; `endpoints` au pluriel règle l'exposition de tous.
- `include: health,info` : la liste remplace la valeur par défaut, donc `health` doit y rester.
- `management.info.env.enabled` : publie dans `info` les propriétés qui commencent par `info.`.

```bash
./mvnw -ntp -q clean spring-boot:run
```

Puis, dans un second terminal :

```bash
curl -s localhost:8080/actuator/health | jq .components.db
curl -s localhost:8080/actuator/info
```

Sorties réelles :

```
{
  "details": {
    "database": "MariaDB",
    "validationQuery": "isValid()"
  },
  "status": "UP"
}
```

```
{"shop":{"contact":"support@example.com"}}
```

Affichez maintenant tout le `health` (`jq .`). Quels détails ne voudriez-vous pas montrer à un inconnu ?

Arrêtez ensuite `shop` (Ctrl+C) : il occupe le port 8080. Il ne servira plus : `docker compose down -v` supprime son conteneur et ses données.

### Pièges

- **`show-details: always` est public** : il montre le type de la base, un chemin du serveur et l'espace disque. Rien ne protège encore l'API : la sécurité arrive au chapitre 8.
- **`include: "*"`** expose tout, dont `beans`, `mappings` et `env` (valeurs masquées par défaut, mais pas les noms) : le plan complet de l'application. Fréquent dans les tutoriels, à éviter.
- **`liveness` et `readiness`** ne tiennent pas compte de la base. C'est voulu : Kubernetes redémarre un conteneur dont la sonde `liveness` échoue, et redémarrer l'API ne répare pas la base.

### Vérifiez votre compréhension

1. À quoi sert le code `503`, puisque le JSON dit déjà `DOWN` ?
2. Pourquoi Spring Boot n'expose-t-il que `health` par défaut ?
3. Que se passerait-il sur Kubernetes si `liveness` dépendait de la base, et que la base tombait ?

---

## Pratique B

Objectif : `health` montre l'état de la base sans rien révéler de plus, et `info` donne la version de l'API.

### B1. L'état de la base dans `health`

Créez `src/main/resources/application.yaml` (le dossier n'existe pas encore) :

1. le nom de l'application, le même que l'`artifactId` du `pom.xml` ;
2. l'état de chaque indicateur de `health`, sans aucun détail.

**Modèle** : exemple 2, et les deux propriétés présentées avant lui.

```bash
./mvnw -ntp -q spring-boot:run
```

Dans un second terminal :

```bash
curl -s localhost:8080/actuator/health
```

**Résultat attendu** : `[obi-wan-quinoa-api]` dans les logs, et :

```
{"components":{"db":{"status":"UP"},"diskSpace":{"status":"UP"},"livenessState":{"status":"UP"},"ping":{"status":"UP"},"readinessState":{"status":"UP"},"ssl":{"status":"UP"}},"groups":["liveness","readiness"],"status":"UP"}
```

### B2. Couper la base

L'application toujours en marche, prédisez d'abord : que renverront `health` et `liveness` sans la base ?

```bash
docker compose port database 5432
docker compose stop
curl -s -w '\n%{http_code}\n' localhost:8080/actuator/health/liveness
curl -s -w '\n%{http_code}\n' localhost:8080/actuator/health
```

**Résultat attendu** : `liveness` répond tout de suite, `health` après 30 secondes.

```
{"status":"UP"}
200
```

```
{"components":{"db":{"status":"DOWN"},...},"groups":["liveness","readiness"],"status":"DOWN"}
503
```

Les 30 secondes : le pool cherche une connexion valide, jusqu'à son délai maximal (`connectionTimeout` de HikariCP, 30 secondes par défaut).

Redémarrez la base, puis redemandez `health` :

```bash
docker compose start
docker compose port database 5432
curl -s -w '\n%{http_code}\n' localhost:8080/actuator/health
```

**Résultat attendu** : encore `DOWN` et `503`, après 30 secondes, alors que la base tourne.

Cherchez la cause avant de lire la suite. Un indice : comparez les deux sorties de `docker compose port`.

Explication :

- Docker a choisi un nouveau port au redémarrage. L'application garde l'adresse lue à son propre démarrage.
- En dev, relancez l'application : elle relit le port.
- En production, l'adresse de la base est fixe : le pool se reconnecte seul. Vérifié avec un port fixe : `health` repasse à `UP` sans relancer l'application.

Arrêtez puis relancez l'application : `health` est de nouveau `UP`.

> **Point d'arrêt** : committez `application.yaml`.

### B3. La version de l'API dans `info`

1. Exposez `info`, en plus de `health`.
2. Attachez le goal `build-info` au `spring-boot-maven-plugin`. Il écrit la version du projet dans un fichier, que `info` publie tout seul : aucune propriété `info.*` à ajouter.

**Modèle** : vos autres plugins (Spotless, Enforcer) ont déjà une `<execution>` avec un `<goal>`. Sans `<phase>`, le goal prend sa phase par défaut. Documentation : [`build-info`](https://docs.spring.io/spring-boot/4.2/maven-plugin/build-info.html).

```bash
./mvnw -ntp -q spring-boot:run
```

Dans un second terminal :

```bash
curl -s localhost:8080/actuator/info
```

Sortie réelle :

```
{"build":{"artifact":"obi-wan-quinoa-api","name":"obi-wan-quinoa-api","time":"1980-02-01T00:00:00Z","version":"0.1.0-SNAPSHOT","group":"io.github.vincentchalamon"}}
```

`1980` n'est pas un bug. Depuis Maven 3.10, les **builds sont reproductibles** par défaut : le même code donne le même JAR, octet pour octet. L'heure du build est donc remplacée par une date fixe.

Une date fausse est pire que pas de date : retirez-la. Le goal a un paramètre `time`, qui accepte la valeur `off`. Il se place dans un bloc `<configuration>` du plugin.

**Résultat attendu** :

```
{"build":{"artifact":"obi-wan-quinoa-api","name":"obi-wan-quinoa-api","version":"0.1.0-SNAPSHOT","group":"io.github.vincentchalamon"}}
```

> **Point d'arrêt** : committez.

### B4. Ouvrir la PR

1. Ajoutez au `README.md` du projet une courte section "Démarrer en local" : les prérequis (Docker, le JDK de `.sdkmanrc`) et la commande.
2. Vérifiez : `./mvnw -ntp clean verify`.
3. Relisez `git log origin/main..HEAD`.
4. Description courte : la sortie réelle de `health`, et la raison de chaque choix non évident.

```bash
git push -u origin ch03/04-docker-compose
gh pr create
```

**Résultat attendu** : `build` vert, revue de Claude.

---

## Validation

- [x] Sans conteneur démarré, `./mvnw -ntp spring-boot:run` démarre PostgreSQL et l'API ; Ctrl+C arrête les deux.
- [x] `curl` sur `health` montre l'état de la base, sans aucun détail (ni type de base, ni chemin).
- [x] `info` donne la version de l'API, sans date fausse ; aucun autre endpoint n'est exposé.
- [x] `application.yaml` ne contient aucune propriété `spring.datasource.*`.
- [x] `./mvnw -ntp clean verify` passe en local et en CI, seuils inchangés.

Questions "expliquez" :

1. `spring-boot:run` trouve la base tout seul, `java -jar` non : pourquoi, et pourquoi est-ce souhaitable ?
2. Après un redémarrage de la base, `health` reste `DOWN` en dev : quelle est la cause, et pourquoi pas en production ?
3. Pourquoi le build passe-t-il en CI sans base de données ?

---

## Documentation

- Docker Compose dans Spring Boot : https://docs.spring.io/spring-boot/4.2/reference/features/dev-services.html#features.dev-services.docker-compose
- Cycle de vie (`up`, `stop`) : https://docs.spring.io/spring-boot/4.2/reference/features/dev-services.html#features.dev-services.docker-compose.lifecycle
- `DataSource` et pool de connexions : https://docs.spring.io/spring-boot/4.2/reference/data/sql.html#data.sql.datasource
- HikariCP (`connectionTimeout`, `maximumPoolSize`) : https://github.com/brettwooldridge/HikariCP
- `health` : https://docs.spring.io/spring-boot/4.2/reference/actuator/endpoints.html#actuator.endpoints.health
- Exposer des endpoints : https://docs.spring.io/spring-boot/4.2/reference/actuator/endpoints.html#actuator.endpoints.exposing
- `info` et la version du build : https://docs.spring.io/spring-boot/4.2/reference/actuator/endpoints.html#actuator.endpoints.info.build-information
- Sondes Kubernetes et systèmes externes : https://docs.spring.io/spring-boot/4.2/reference/actuator/endpoints.html#actuator.endpoints.kubernetes-probes.external-state
- Builds reproductibles, Maven 3.10 : https://maven.apache.org/docs/3.10.0/release-notes.html
- Image `postgres` : https://hub.docker.com/_/postgres
- Symfony, pour comparer : https://symfony.com/doc/current/setup/symfony_cli.html#docker-integration

## Pour aller plus loin (facultatif)

- **Limiter la base à votre machine** : `ports: '5432'` la rend visible sur tout le réseau local. `'127.0.0.1::5432'` garde un port libre, mais local seulement. Vérifié : Spring Boot s'y connecte sans autre réglage.
- **Suivre la version de l'image** : Dependabot connaît l'écosystème `docker-compose`. Il proposera aussi la 19 : à ignorer tant que Flyway ne la vérifie pas.
- **Garder la base allumée entre deux lancements** : `spring.docker.compose.lifecycle-management: start-only`. Le port ne change plus à chaque redémarrage de l'application.
