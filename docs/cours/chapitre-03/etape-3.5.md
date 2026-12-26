# Étape 3.5 - Release GitHub

[Chapitre 3](README.md) > Étape 3.5

> Étape suivie quand ce dépôt publiait aussi l'APK. Depuis le 26 décembre 2026, l'application a son propre dépôt et les releases d'ici ne contiennent que le JAR. Les liens vers `release-front.yml` mènent à la `v0.4.0`.

## En bref

- **Objectif** : publier une release GitHub y ajoute un JAR exécutable, à la bonne version.
- **Apport au projet** : l'API se télécharge et se lance sans cloner le dépôt ni compiler.
- **Durée indicative** : une demi-journée, en deux cycles (A : la version ; B : le workflow).
- **Où** : exemple dans `sandbox/3.5/shop` (nouveau projet) ; pratique dans le projet, sur la branche `ch03/05-release-api`.

Avancement :

- [x] Théorie A : exemple 1
- [x] A1. Créer la branche
- [x] A2. Rendre la version pilotable
- [x] A3. Lancer le JAR versionné
- [x] Théorie B : exemple 2 et lecture de `release-front.yml`
- [x] B1. Construire le JAR
- [x] B2. Attester et publier
- [x] B3. Ouvrir la PR
- [x] B4. Publier une release
- [x] B5. Vérifier comme un utilisateur
- [x] Validation en session

Phase semi-guidée : aucune classe Java à écrire, uniquement du `pom.xml` et du YAML.

Syntaxe de référence : [mémo Maven](../memo-maven.md#version-pilotée-par-le-tag).

---

## Théorie A : une version donnée de l'extérieur

### Ce que vous savez déjà, ce qui change

- **Composer** : pas de version dans `composer.json`. Packagist la lit dans le tag git.
- **Maven** : la version est **obligatoire** dans le `pom.xml`, et elle est écrite dans le JAR.

Avec une version en dur, chaque release demande un commit pour la changer. Un oubli, et le JAR de la release `v0.2.0` se présente comme `0.1.0-SNAPSHOT`.

La solution : le tag est la seule source, et le build reçoit la version en paramètre.

### `${revision}`

Maven accepte une expression dans `<version>`, avec trois noms réservés : `revision`, `sha1` et `changelist`. `revision` suffit ici.

- La propriété `revision` du `pom.xml` donne la valeur par défaut, pour le dev.
- `-Drevision=1.4.0` la remplace en ligne de commande.

### Exemple 1 : `shop` en version 1.4.0

```bash
mkdir -p sandbox/3.5
cd sandbox/3.5
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d bootVersion=4.2.1 -d javaVersion=25 \
  -d groupId=com.example -d artifactId=shop -d packageName=com.example.shop \
  -d dependencies=web,actuator \
  -d baseDir=shop | tar xz
cd shop
```

Dans le `pom.xml`, remplacez la version du projet (pas celle du parent) et ajoutez la propriété :

```xml
<version>${revision}</version>
```

```xml
<properties>
    <java.version>25</java.version>
    <revision>0.0.0-SNAPSHOT</revision>
</properties>
```

Prédisez le nom du JAR dans chaque cas, puis exécutez :

```bash
./mvnw -ntp -q clean package -DskipTests
ls target/*.jar

./mvnw -ntp -q clean package -DskipTests -Drevision=1.4.0
ls target/*.jar
```

Sortie réelle :

```
target/shop-0.0.0-SNAPSHOT.jar
target/shop-1.4.0.jar
```

Lancez le second :

```bash
java -jar target/shop-1.4.0.jar
```

Sortie réelle, réduite :

```
...INFO ... : Starting ShopApplication v1.4.0 using Java 25.0.5 ...
```

La version est dans le JAR lui-même, pas seulement dans son nom. Arrêtez avec Ctrl+C, puis revenez à la racine du projet du cours.

### Pièges

- **Autre nom de propriété** : avec `${appVersion}`, le build passe, mais Maven avertit. Sortie réelle, réduite :

  ```
  [WARNING] 'version' contains an expression but should be a constant.
  [WARNING] For this reason, future Maven versions might no longer support building such malformed projects.
  ```

- **Le `v` du tag** : le tag est `v1.4.0`, la version Maven est `1.4.0`. Le `v` est à retirer.
- **Oublier `clean`** : les JAR des deux versions restent côte à côte dans `target/`.
- **`${revision}` et bibliothèque** : pour publier sur un dépôt Maven (`install`, `deploy`), il faut en plus le `flatten-maven-plugin`. Une application n'est pas publiée ainsi : inutile ici.

### Vérifiez votre compréhension

1. Pourquoi ne pas écrire simplement `0.2.0` dans le `pom.xml` avant chaque release ?
2. Pourquoi la valeur par défaut se termine-t-elle par `-SNAPSHOT` ?

---

## Pratique A

Objectif : le projet se construit dans n'importe quelle version, sans modifier un fichier.

### A1. Créer la branche

```bash
git fetch origin
git switch -c ch03/05-release-api origin/main
```

### A2. Rendre la version pilotable

Dans le `pom.xml`, remplacez la version en dur. Valeur par défaut conseillée : `0.0.0-SNAPSHOT`, qui ne se confond avec aucune release.

**Modèle** : exemple 1.

```bash
./mvnw -ntp clean verify -Drevision=0.2.0
ls target/*.jar
```

**Résultat attendu** : `BUILD SUCCESS`, aucun avertissement sur `version`, et `target/obi-wan-quinoa-api-0.2.0.jar`.

### A3. Lancer le JAR versionné

Démarrez la base, puis lancez le JAR avec les trois variables d'environnement de l'étape 3.4 (A4) :

```bash
docker compose up -d
docker compose port database 5432
VARIABLE_1=... VARIABLE_2=... VARIABLE_3=... java -jar target/obi-wan-quinoa-api-0.2.0.jar
```

Dans un second terminal :

```bash
curl -s localhost:8080/actuator/info
```

**Résultat attendu** :

```
{"build":{"artifact":"obi-wan-quinoa-api","name":"obi-wan-quinoa-api","version":"0.2.0","group":"io.github.vincentchalamon"}}
```

Vous n'avez rien changé pour `info` : le goal `build-info` de la 3.4 lit la version du projet.

Arrêtez l'application, puis la base : `docker compose stop`.

> **Point d'arrêt** : committez le `pom.xml`.

---

## Théorie B : publier et prouver l'origine

### L'événement `release`

Un workflow peut se déclencher quand une release est publiée :

```yaml
on:
  release:
    types: [published]
```

- `published` couvre les releases et les pre-releases. Un brouillon ne déclenche rien.
- Le workflow est lu **dans le commit du tag**, pas dans `main`. Une release créée avant l'ajout du workflow ne l'exécutera jamais.
- `github.event.release.tag_name` donne le tag.

### Des droits minimaux

`permissions` fixe ce que le jeton du workflow peut faire. Un droit non cité est refusé dès qu'une liste est donnée.

- `permissions: {}` en haut du fichier : aucun droit par défaut.
- Chaque job redonne seulement ce qu'il lui faut.

Pourquoi deux jobs : le build exécute du code tiers (plugins Maven, dépendances). S'il est compromis, il ne doit pas pouvoir écrire sur vos releases ni signer en votre nom.

- **Job de build** : lecture du code seulement.
- **Job de publication** : droit d'écrire, mais aucun code tiers issu du build.

Les deux jobs tournent sur deux machines différentes. Le JAR passe de l'une à l'autre avec `upload-artifact` et `download-artifact`.

### L'attestation de provenance

Un JAR téléchargé ne dit pas d'où il vient. Une **attestation** le prouve : c'est un document signé qui lie l'empreinte SHA-256 du fichier au dépôt et au workflow qui l'ont produit.

- **Pas de clé à gérer** : GitHub prouve l'identité du workflow avec un jeton de courte durée, échangé contre un certificat temporaire.
- **Différence avec l'APK** : Android exige une signature avec votre propre clé, d'où les secrets de `release-front.yml`. Ici, aucun secret.

Il faut deux droits de plus :

- `id-token: write` : prouver l'identité du workflow ;
- `attestations: write` : enregistrer l'attestation sur le dépôt.

L'action, avec un autre fichier :

```yaml
- uses: actions/attest@v4
  with:
    subject-path: 'catalogue.pdf'
```

### Exemple 2 : vérifier un vrai fichier

La CLI de GitHub publie ses propres binaires avec une attestation. Dans `sandbox/3.5` :

```bash
gh release download v2.108.0 -R cli/cli -p '*linux_amd64.tar.gz'
gh attestation verify gh_2.108.0_linux_amd64.tar.gz -R cli/cli
```

Sortie réelle, réduite :

```
✓ Verification succeeded!

- Attestation #1
  - Build repo:..... cli/cli
  - Build workflow:. .github/workflows/deployment.yml@refs/heads/trunk
```

Prédisez l'effet d'un seul octet ajouté, puis exécutez :

```bash
cp gh_2.108.0_linux_amd64.tar.gz modifie.tar.gz
printf x >> modifie.tar.gz
gh attestation verify modifie.tar.gz -R cli/cli
```

Sortie réelle, réduite :

```
✗ No attestations found for subject sha256:5fa7284a...
```

L'empreinte a changé : aucune attestation ne correspond.

### Lecture : `release-front.yml`

[`.github/workflows/release-front.yml`](https://github.com/vincentchalamon/spring-boot/blob/v0.4.0/.github/workflows/release-front.yml) publie déjà l'APK. Lisez-le et trouvez :

1. où le tag est contrôlé, et comment le `v` est retiré ;
2. comment la version passe d'une étape à l'autre, puis d'un job à l'autre ;
3. quel job a `contents: write` ;
4. pourquoi il n'y a pas de cache.

Votre workflow aura la même forme, en plus court.

### Pièges

- **Tag inséré dans `run:`** : `run: echo ${{ github.event.release.tag_name }}` copie le tag dans le script avant son exécution. Un tag bien choisi y ajouterait une commande. Passez toujours par `env:`, puis `"$TAG"`.
- **`needs` oublié** : sans lui, les deux jobs partent en même temps, et le JAR n'existe pas encore.
- **Relancer un workflow en échec** : "Re-run" reprend le fichier du tag, donc la même erreur. Il faut corriger par une PR, puis publier une nouvelle version. On ne déplace pas un tag publié.

### Vérifiez votre compréhension

1. Pourquoi séparer le build et la publication en deux jobs ?
2. Une attestation valide prouve-t-elle que le JAR est sans bug ni faille ?

---

## Pratique B

Objectif : `.github/workflows/release-api.yml`, séparé de celui de l'APK. Un échec de l'un ne bloque pas l'autre.

### B1. Construire le JAR

Créez le workflow avec un premier job, limité à la lecture du code :

1. contrôler le tag (`vX.Y.Z`) et en déduire la version ;
2. récupérer le code et installer Java, sans cache ;
3. lancer la commande de référence avec cette version ;
4. transmettre le JAR au job suivant, avec une erreur si le fichier manque.

**Modèle** : le job `build` de [`release-front.yml`](https://github.com/vincentchalamon/spring-boot/blob/v0.4.0/.github/workflows/release-front.yml) pour la structure, `ci.yml` pour Java et Maven.

Vérifiez la syntaxe avec `actionlint` :

```bash
docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:1.7.12 .github/workflows/release-api.yml
```

**Résultat attendu** : aucune sortie.

> **Point d'arrêt** : committez.

### B2. Attester et publier

Ajoutez le second job :

1. attendre le premier et récupérer le JAR ;
2. attester le JAR ;
3. l'ajouter à la release avec `gh release upload`.

Trois droits sont nécessaires : à vous de les retrouver dans la théorie B.

**Modèle** : l'étape "Ajouter à la release" du job `sign` de [`release-front.yml`](https://github.com/vincentchalamon/spring-boot/blob/v0.4.0/.github/workflows/release-front.yml) pour l'envoi, la théorie B pour l'attestation.

**Piège** : ce job ne récupère pas le code, donc `gh` n'a aucun dépôt git pour deviner où publier. Sortie réelle, hors d'un dépôt :

```
failed to run git: fatal: not a git repository (or any of the parent directories): .git
```

`actionlint` ne voit pas cette erreur : elle n'apparaîtrait qu'à la release. Cherchez dans le modèle comment `gh` reçoit le dépôt et le jeton. Documentation : [variables d'environnement de `gh`](https://cli.github.com/manual/gh_help_environment).

Relancez `actionlint`.

**Résultat attendu** : aucune sortie.

> **Point d'arrêt** : committez.

### B3. Ouvrir la PR

1. Ajoutez au `README.md` une section courte : télécharger le JAR, le vérifier, le lancer avec ses trois variables.
2. Vérifiez : `./mvnw -ntp clean verify`.
3. Dans le "Pourquoi" : une phrase par choix non évident (`${revision}`, deux jobs, attestation).

```bash
git push -u origin ch03/05-release-api
gh pr create
```

**Résultat attendu** : `build` vert, revue de Claude.

La CI ne teste pas ce workflow : il ne s'exécute qu'à la publication d'une release. Sa vraie vérification est en B4.

### B4. Publier une release

Une fois la PR mergée :

```bash
gh release create v0.2.0 --target main --prerelease --generate-notes
gh run list --event release
```

**Résultat attendu** : deux workflows, un pour l'API et un pour l'APK. Suivez celui de l'API :

```bash
gh run watch
```

Puis :

```bash
gh release view v0.2.0 --json assets --jq '.assets[].name'
```

**Résultat attendu** : le JAR et l'APK, tous deux en `0.2.0`.

En cas d'échec : lisez les logs (`gh run view --log-failed`), corrigez par une PR, puis publiez `v0.2.1`.

### B5. Vérifier comme un utilisateur

Dans `sandbox/3.5` :

```bash
gh release download v0.2.0 -p '*.jar'
gh attestation verify obi-wan-quinoa-api-0.2.0.jar -R vincentchalamon/spring-boot
```

**Résultat attendu** : `Verification succeeded!`, avec `release-api.yml` comme workflow.

Lancez ensuite ce JAR avec PostgreSQL, comme en A3, et appelez `info`.

**Piège** : `docker compose` se lance depuis la racine du projet, là où se trouve `compose.yaml`.

**Résultat attendu** : `"version":"0.2.0"`.

---

## Validation

- [x] Sans option, le build produit `0.0.0-SNAPSHOT` ; avec `-Drevision=X.Y.Z`, la version demandée.
- [x] La release `v0.2.0` contient le JAR, ajouté par `release-api.yml`.
- [x] Le JAR téléchargé démarre avec PostgreSQL, et `info` affiche la version du tag.
- [x] `gh attestation verify` réussit sur le JAR téléchargé.
- [x] Le job qui lance Maven n'a que `contents: read`.

Questions "expliquez" :

1. Quel est le trajet de la version, du tag jusqu'à la réponse de `info` ?
2. Que pourrait faire un plugin Maven malveillant si tout était dans un seul job ?
3. Pourquoi l'APK a-t-il besoin d'une clé secrète, et pas le JAR ?

---

## Documentation

- Version pilotée de l'extérieur : https://maven.apache.org/guides/mini/guide-maven-ci-friendly.html
- Événement `release` : https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#release
- Syntaxe de `permissions` : https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions
- Injection dans un script : https://docs.github.com/en/actions/concepts/security/script-injections
- Attestations : https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations
- `actions/attest` : https://github.com/actions/attest
- `gh release upload` : https://cli.github.com/manual/gh_release_upload
- `actionlint` : https://github.com/rhysd/actionlint

## Pour aller plus loin (facultatif)

- **Build reproductible** : construisez `shop` deux fois en `1.4.0` et comparez avec `sha256sum`. Vérifié : les deux JAR sont identiques. N'importe qui peut donc reconstruire un JAR et le comparer à celui de la release.
- **Image de conteneur** : le JAR demande un JDK installé. L'image OCI, qui l'inclut, est prévue en 10.2.
