# Obi-Wan Quinoa

Gestionnaire de recettes : une API REST en Java / Spring Boot, développée dans le cadre d'un parcours d'apprentissage, et un front web et Android.

- [Cahier des charges](docs/cahier-des-charges.md)
- [Plan du cours et avancement](docs/cours/PLAN.md)

## API

`./mvnw spring-boot:run`

## Front

Dans `front/`, avec Node 26. Il utilise pour l'instant des recettes de démonstration : il sera branché sur l'API quand elle exposera les recettes.

```
cd front
npm ci
npm run dev
```

### Application Android

Chaque [release](https://github.com/vincentchalamon/spring-boot/releases) contient un APK signé, `obi-wan-quinoa-X.Y.Z.apk`. Le télécharger depuis le téléphone, puis l'ouvrir : Android demande une fois l'autorisation d'installer des applications depuis le navigateur. Une mise à jour s'installe par-dessus, sans perdre les favoris ni les réglages.

Version de développement, téléphone branché en USB (débogage USB activé), avec le SDK Android et Java 25 :

```
npm run android
```

Elle s'appelle "Quinoa dev" et s'installe à côté de l'autre.
