# Obi-Wan Quinoa

Gestionnaire de recettes : une API REST en Java / Spring Boot, développée dans le cadre d'un parcours d'apprentissage, et une application Android.

- [Cahier des charges](docs/cahier-des-charges.md)
- [Plan du cours et avancement](docs/cours/PLAN.md)

## API

### Démarrer en local

Prérequis :

- [Docker](https://www.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/)
- [JDK](https://sdkman.io/usage)

Lancer la commande suivante pour démarrer l'application en local :

```shell
./mvnw spring-boot:run
```

> Notes : l'application va automatiquement démarrer un conteneur Docker PostgreSQL.

### Installer le jar

Chaque [release](https://github.com/vincentchalamon/spring-boot/releases) contient un jar vérifié, `obi-wan-quinoa-api-X.Y.Z.jar`. Le télécharger depuis GitHub et vérifier son attestation :

```shell
gh attestation verify obi-wan-quinoa-api-X.Y.Z.jar -R vincentchalamon/spring-boot
```

Le téléverser sur le serveur d'API, et le démarrer comme suit :

```shell
SPRING_DATASOURCE_URL=jdbc:postgresql://<host>:<port>/<name> SPRING_DATASOURCE_USERNAME=<username> SPRING_DATASOURCE_PASSWORD=<password> java -jar obi-wan-quinoa-api-X.Y.Z.jar
```

> Notes : il faut adapter les variables avec les accès à la base de données.

## Application Android

Dans `front/`. Les recettes sont embarquées : l'application fonctionne sans connexion et sans l'API.

### Installer

Chaque [release](https://github.com/vincentchalamon/spring-boot/releases) contient un APK signé, `obi-wan-quinoa-X.Y.Z.apk`. Le télécharger depuis le téléphone, puis l'ouvrir : Android demande une fois l'autorisation d'installer des applications depuis le navigateur. Une mise à jour s'installe par-dessus, sans perdre les favoris ni les réglages.

### Développer

Prérequis : Node 26, Java 25 et le SDK Android. Aperçu dans un navigateur :

```shell
cd front
npm ci
npm run dev
```

Version de développement sur un téléphone branché en USB (débogage USB activé) :

```shell
npm run android
```

Elle s'appelle "Quinoa dev" et s'installe à côté de l'autre.
