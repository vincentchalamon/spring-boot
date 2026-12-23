# Étape 3.3 - Configuration

[Chapitre 3](README.md) > Étape 3.3

## En bref

- **Objectif** : une configuration typée, validée au démarrage, et surchargeable selon l'environnement sans recompiler.
- **Apport au projet** : aucun code de production (décision du plan, 2026-12-21). Les réflexes acquis ici servent dès la 3.4 (`application.yaml` du projet), puis en 8.3 (clé et durée de vie du JWT), 9.1 (répertoire des images), 8.4 et 10.1 (profils).
- **Durée indicative** : une journée, en deux cycles (A : configuration typée et validée ; B : d'où viennent les valeurs).
- **Où** : exemples dans `sandbox/3.3/shop` (nouveau projet) ; exercices dans `sandbox/3.2/kitchen`, la suite de la 3.2. Ni branche ni PR : je vérifie le sandbox en local, en session.

Avancement :

- [x] Théorie A : exemples 1 à 3
- [x] A1. Passer à `application.yaml`
- [x] A2. Les propriétés des minuteurs
- [x] A3. Le service respecte la durée maximale
- [x] A4. Valider au démarrage
- [x] A5. Tester la configuration
- [x] Théorie B : exemples 4 et 5
- [x] B1. Une durée maximale de démo
- [x] B2. Surcharger par une variable d'environnement
- [x] B3. L'ordre de priorité
- [x] Validation en session

Phase semi-guidée : les exemples portent sur un projet `shop` (un panier d'achat) et montrent les API nouvelles ; les exercices portent sur les minuteurs de `kitchen` et donnent l'objectif, le modèle à adapter et le résultat attendu.

Syntaxe de référence : [mémo Spring](../memo-spring.md) et [mémo tests](../memo-tests.md).

---

## Théorie A : configuration typée et validée

### Ce que vous savez déjà, ce qui change

En Symfony, vous connaissez deux niveaux de configuration :

- les **paramètres** (`parameters:` dans `services.yaml`), injectés avec `#[Autowire('%app.cart_lifetime%')]` ;
- la **configuration d'un bundle** : une classe `Configuration` (`TreeBuilder`) décrit un arbre typé, avec valeurs par défaut et validation, vérifié à la compilation du conteneur.

`@ConfigurationProperties` joue le rôle de la classe `Configuration` d'un bundle, en plus simple :

- un **record** décrit les clés et leurs types ;
- Spring convertit les chaînes (`30m` devient une `Duration`), valide les valeurs, et enregistre le record comme un bean injectable.

Ce qui change :

- **Un seul fichier par défaut** : `src/main/resources/application.yaml`. Pas de dossier `config/packages/`.
- **Aucune clé à déclarer** : on écrit la clé dans le fichier, et le record la lit. En contrepartie, une clé que personne ne lit est ignorée sans erreur (exemple 1).
- **La validation est à demander** : sans elle, une valeur absente devient `null` ou `0` sans prévenir (exemples 1 et 2).

### `application.yaml` ou `application.properties`

Le même réglage, dans les deux formats :

```yaml
shop:
  cart:
    max-items: 50
```

```properties
shop.cart.max-items=50
```

- start.spring.io génère `application.properties`. Ce cours utilise YAML, comme Symfony et comme le projet à partir de la 3.4.
- Les clés s'écrivent en kebab-case (`max-items`), les composants du record en camelCase (`maxItems`) : Spring fait la correspondance. C'est le **relaxed binding**.

### Pourquoi un record

- **Immuable** : la configuration est lue une fois, au démarrage, puis partagée par tous les threads. C'est un singleton (étape 3.2) sans état modifiable : aucun risque de race condition.
- **Le constructeur sert au binding** : Spring appelle le constructeur du record avec les valeurs converties.
- **Testable sans Spring** : `new CartProperties(Duration.ofMinutes(30), 50)` dans un test unitaire.

### Exemple 1 : un record de configuration

Le projet d'exemple inclut dès maintenant le starter de validation (`-d dependencies=validation`), qui servira à l'exemple 2.

```bash
mkdir -p sandbox/3.3
cd sandbox/3.3
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d bootVersion=4.2.1 -d javaVersion=25 \
  -d groupId=com.example -d artifactId=shop -d packageName=com.example.shop \
  -d dependencies=validation \
  -d baseDir=shop | tar xz
cd shop
rm src/main/resources/application.properties
```

`src/main/resources/application.yaml` :

```yaml
spring:
  application:
    name: shop

shop:
  cart:
    lifetime: 30m
    max-items: 50
```

`src/main/java/com/example/shop/CartProperties.java` :

```java
package com.example.shop;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("shop.cart")
public record CartProperties(Duration lifetime, int maxItems) {}
```

`src/main/java/com/example/shop/CartPolicy.java` :

```java
package com.example.shop;

import org.springframework.stereotype.Service;

@Service
public class CartPolicy {

    private final CartProperties properties;

    public CartPolicy(CartProperties properties) {
        this.properties = properties;
    }

    public boolean accepts(int items) {
        return items <= properties.maxItems();
    }
}
```

`ShopApplication.java`, complet :

```java
package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.context.ConfigurableApplicationContext;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ShopApplication {

    public static void main(String[] args) {
        ConfigurableApplicationContext context = SpringApplication.run(ShopApplication.class, args);

        System.out.println(context.getBean(CartProperties.class));

        CartPolicy policy = context.getBean(CartPolicy.class);
        System.out.println("60 items accepted: " + policy.accepts(60));
    }
}
```

Lecture :

- `@ConfigurationProperties("shop.cart")` : le préfixe. Chaque composant du record lit une clé sous `shop.cart`.
- `Duration lifetime` : lit `lifetime: 30m`. Spring convertit `30m` en `Duration` ; on peut aussi écrire `2h`, `45s` ou le format ISO `PT30M`.
- `int maxItems` : lit `max-items`, grâce au relaxed binding.
- `@ConfigurationPropertiesScan` : cherche les classes `@ConfigurationProperties` dans le package de l'application et ses sous-packages, comme le scan des composants (3.1).
- `CartPolicy` reçoit le record par son constructeur, comme n'importe quel bean.
- `System.out.println(...)` sur un record : le `toString` généré affiche tous les composants.

```bash
./mvnw -ntp -q spring-boot:run
```

Sortie réelle, réduite :

```
...INFO ... : Started ShopApplication in 0.614 seconds (process running for 0.789)
CartProperties[lifetime=PT30M, maxItems=50]
60 items accepted: false
```

`PT30M` : le `toString` de `Duration` utilise le format ISO 8601.

Prédire, puis exécuter, deux essais :

1. Supprimez tout le bloc `shop:` du fichier. Sortie réelle :

   ```
   CartProperties[lifetime=null, maxItems=0]
   60 items accepted: false
   ```

2. Remettez le bloc, avec une faute de frappe : `max-item: 50`. Sortie réelle :

   ```
   CartProperties[lifetime=PT30M, maxItems=0]
   60 items accepted: false
   ```

Dans les deux cas, l'application démarre sans un mot. `max-item` n'est lu par personne : il est ignoré. `maxItems` reçoit la valeur par défaut d'un `int`, `0`, et `lifetime` reçoit `null`.

Remettez `max-items: 50`.

### Exemple 2 : valider au démarrage

`CartProperties.java` remplacé :

```java
package com.example.shop;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.Duration;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("shop.cart")
public record CartProperties(
        @NotNull @DurationMin(minutes = 5) Duration lifetime,
        @Positive int maxItems) {}
```

Lecture :

- `@Validated` : demande à Spring de valider le record au moment du binding. Sans elle, les contraintes sont ignorées (voir les pièges).
- `@NotNull`, `@Positive` : contraintes de Jakarta Validation, l'équivalent des `#[Assert\NotNull]` et `#[Assert\Positive]` du Validator de Symfony.
- `@DurationMin(minutes = 5)` : contrainte de Hibernate Validator pour une `Duration`. Sa jumelle : `@DurationMax`.
- Le starter `spring-boot-starter-validation` apporte Hibernate Validator, l'implémentation de référence de Jakarta Validation. C'est l'équivalent de `symfony/validator`.

Prédire, puis exécuter avec `lifetime: 1m` et la faute de frappe `max-item: 50`. Sortie réelle :

```
***************************
APPLICATION FAILED TO START
***************************

Description:

Binding to target com.example.shop.CartProperties failed:

    Property: shop.cart.lifetime
    Value: "PT1M"
    Origin: class path resource [application.yaml] - 7:15
    Reason: doit être plus long ou égal à 5 minutes

    Property: shop.cart.maxItems
    Value: "0"
    Reason: doit être supérieur à 0


Action:

Update your application's configuration
```

Lecture :

- Toutes les erreurs sont listées d'un coup, pas seulement la première.
- `Value` : la valeur après conversion (`PT1M`), pas le texte du fichier (`1m`).
- `Origin` : le fichier, la ligne et la colonne. Au cycle B, ce sera une variable d'environnement.
- `shop.cart.maxItems` n'a pas d'`Origin` : aucune source ne fournit la clé. C'est la faute de frappe, détectée indirectement par `@Positive`.
- `Reason` : le message de la contrainte, dans la langue du système (ici, le français).

Remettez `lifetime: 30m` et `max-items: 50`.

### Exemple 3 : tester la configuration

Ce qu'on veut tester : "la valeur `45m` est chargée", "la valeur `1m` est refusée". Trois options :

- **`new CartProperties(...)`** : ne teste rien de la configuration. `new` contourne la conversion (`45m`) et la validation.
- **`@SpringBootTest`** : démarre toute l'application et lit `application.yaml`. Lent, et le test dépend des valeurs du fichier.
- **`ApplicationContextRunner`** : un petit contexte Spring, qui ne contient que ce que vous déclarez, avec les valeurs que vous fournissez. Spring Boot l'utilise pour tester sa propre configuration.

Équivalent Symfony : tester la classe `Configuration` d'un bundle avec `Processor::processConfiguration()`, sans démarrer de kernel.

`src/test/java/com/example/shop/CartPropertiesTest.java` :

```java
package com.example.shop;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.context.properties.bind.validation.BindValidationException;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class CartPropertiesTest {

    private final ApplicationContextRunner runner =
            new ApplicationContextRunner().withUserConfiguration(PropertiesConfiguration.class);

    @Test
    void loadsValidValues() {
        runner.withPropertyValues("shop.cart.lifetime=45m", "shop.cart.max-items=10")
                .run(context -> {
                    CartProperties properties = context.getBean(CartProperties.class);

                    assertThat(properties.lifetime()).isEqualTo(Duration.ofMinutes(45));
                    assertThat(properties.maxItems()).isEqualTo(10);
                });
    }

    @Test
    void rejectsTooShortLifetime() {
        runner.withPropertyValues("shop.cart.lifetime=1m", "shop.cart.max-items=10")
                .run(context -> assertThat(context)
                        .hasFailed()
                        .getFailure()
                        .rootCause()
                        .isInstanceOf(BindValidationException.class)
                        .hasMessageContaining("on field 'lifetime'"));
    }

    @EnableConfigurationProperties(CartProperties.class)
    static class PropertiesConfiguration {}
}
```

Lecture :

- `new ApplicationContextRunner()` : un contexte vide. Ni scan des composants, ni auto-configuration, ni `application.yaml`.
- `.withUserConfiguration(PropertiesConfiguration.class)` : la configuration à charger dans ce contexte.
- `@EnableConfigurationProperties(CartProperties.class)` : enregistre ce record comme bean. C'est la version "une classe précise" de `@ConfigurationPropertiesScan`.
- `static class PropertiesConfiguration {}` : une classe imbriquée, vide, qui ne sert qu'à porter l'annotation pour ce test.
- `runner` est un champ `final` : chaque `with...` renvoie un nouveau runner, sans modifier l'original. Les tests ne se gênent pas.
- `.withPropertyValues("shop.cart.lifetime=45m", ...)` : les valeurs du test, au format `properties`. Elles remplacent le fichier.
- `.run(context -> ...)` : démarre le contexte, exécute la lambda, puis ferme le contexte.
- `assertThat(context).hasFailed()` : un démarrage raté ne lève pas d'exception ; l'échec est conservé et se vérifie par une assertion.
- `.getFailure().rootCause()` : la cause la plus profonde de l'échec.
- `.isInstanceOf(BindValidationException.class)` : une erreur de validation, et pas une erreur de conversion (comme `lifetime=thirty`).
- `.hasMessageContaining("on field 'lifetime'")` : sur le bon champ. Le message complet commence ainsi :

  ```
  Binding validation errors on shop.cart
     - Field error in object 'shop.cart' on field 'lifetime': rejected value [PT1M]; ...
  ```

```bash
./mvnw -ntp test -Dtest=CartPropertiesTest
```

Sortie réelle :

```
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

Erreur volontaire : dans `rejectsTooShortLifetime`, remplacez `1m` par `45m`. Un test de rejet doit échouer quand la valeur est valide. Sortie réelle, réduite :

```
[ERROR] com.example.shop.CartPropertiesTest.rejectsTooShortLifetime -- Time elapsed: 0.561 s <<< FAILURE!
java.lang.AssertionError:

Expecting:
 <Started application [AnnotationConfigApplicationContext@78365cfa ...]>
to have failed
but context started successfully
```

Remettez `1m`.

### Pièges

- **`@ConfigurationPropertiesScan` oublié** : le record n'est pas un bean. Sortie réelle :

  ```
  Parameter 0 of constructor in com.example.shop.CartPolicy required a bean of type 'com.example.shop.CartProperties' that could not be found.
  ```

- **`@Validated` oubliée** : les contraintes sont ignorées sans un mot. Vérifié : sans elle, `lifetime: 1m` donne `CartProperties[lifetime=PT1M, maxItems=50]` et l'application démarre.
- **Clé mal orthographiée** : ignorée. Seule la validation la détecte, indirectement, par la valeur manquante.
- **`application.properties` et `application.yaml` ensemble** : pour une même clé, `.properties` l'emporte. Vérifié : `shop.cart.max-items=1` dans `application.properties` donne `maxItems=1`, malgré `50` dans le YAML.
- **Fichier supprimé, toujours actif** : supprimer un fichier de `src/main/resources` ne le retire pas de `target/classes`, et `spring-boot:run` le lit encore. Après une suppression : `./mvnw clean`.
- **Vieux tutoriels** : `@Value("${shop.cart.max-items}") int maxItems` sur un paramètre de constructeur, l'équivalent de `#[Autowire('%...%')]`. La clé est répétée en chaîne dans chaque classe. Une clé absente fait bien échouer le démarrage, mais les contraintes sont ignorées : vérifié, `@Value(...) @Positive int count` accepte `0`. Dans ce cours, `@ConfigurationProperties`, même pour une seule valeur : c'est la validation qui décide (pratique A).
- **Dans le projet (`@NullMarked`)** : un composant de record sans `@Nullable` est censé être non nul, mais le binding peut y mettre `null` (exemple 1). NullAway ne voit pas l'exécution : c'est `@NotNull` qui le garantit, au démarrage.

### Vérifiez votre compréhension

1. Pourquoi la faute de frappe `max-item` ne provoque-t-elle aucune erreur sans validation ?
2. Pourquoi un record convient-il à une configuration lue par plusieurs threads ?
3. Que vérifie un test avec `ApplicationContextRunner`, qu'un test avec `new CartProperties(...)` ne vérifie pas ?

---

## Pratique A

Objectif : la durée maximale d'un minuteur devient une configuration typée, validée au démarrage et testée.

Tout se passe dans `sandbox/3.2/kitchen`.

### A1. Passer à `application.yaml`

Remplacez `application.properties` par `application.yaml`, avec le même contenu (`spring.application.name`).

```bash
./mvnw -ntp -q clean spring-boot:run
```

**Piège** : sans `clean`, l'ancien `application.properties` reste dans `target/classes` et continue d'être lu (voir les pièges de la théorie A).

**Résultat attendu** : l'application démarre comme avant, avec `[kitchen]` dans les logs et `Running: 10000`.

### A2. Les propriétés des minuteurs

Un record `TimerProperties`, préfixe `kitchen.timer`, avec un seul composant : la durée maximale d'un minuteur, de type `Duration`. Dans `application.yaml`, la clé `max-duration` vaut `3h`.

Dans `main`, affichez le record avant le reste.

**Modèle** : exemple 1 (`CartProperties`, `@ConfigurationPropertiesScan`).

```bash
./mvnw -ntp -q spring-boot:run
```

**Résultat attendu** : une ligne `TimerProperties[maxDuration=PT3H]`, puis la sortie habituelle.

### A3. Le service respecte la durée maximale

`TimerService` reçoit `TimerProperties` par son constructeur. `start` refuse un minuteur plus long que le maximum, par une `IllegalArgumentException`. Un minuteur d'exactement la durée maximale est accepté.

**Piège** : Java n'a pas d'opérateur `>` sur les objets. `Duration` implémente `Comparable` : `a.compareTo(b)` renvoie un nombre négatif, zéro ou positif, comme `$a <=> $b` en PHP. Javadoc : [Duration.compareTo](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Duration.html#compareTo(java.time.Duration)).

```bash
./mvnw -ntp test -Dtest=TimerServiceTest
```

`TimerServiceTest` ne compile plus. Sortie réelle, réduite (l'ordre des types dépend de votre constructeur) :

```
[ERROR] .../TimerServiceTest.java:[23,17] constructor TimerService in class com.example.kitchen.TimerService cannot be applied to given types;
  required: java.time.Clock,com.example.kitchen.TimerProperties
  found:    java.time.Clock
```

Corrigez le test : un record se construit avec `new`, sans Spring.

Ajoutez au moins deux cas, qui couvrent aussi `start` et `running` (remarque de la revue de la 3.2) :

1. un minuteur d'exactement la durée maximale est accepté ;
2. un minuteur d'une seconde de plus est refusé.

**Modèle** : `assertThatThrownBy` (chapitre 1, [mémo tests](../memo-tests.md#exceptions)).

**Résultat attendu** : la même commande fait passer tous les tests, les 4 existants et les vôtres.

> **Point d'arrêt** : rien à committer, le sandbox reste local.

### A4. Valider au démarrage

1. Ajoutez la dépendance `spring-boot-starter-validation` au `pom.xml` de `kitchen`, sans version : le parent la gère.
2. La durée maximale est obligatoire, d'au moins 1 minute et d'au plus 24 heures.

**Modèle** : le `pom.xml` de `shop` (généré avec la validation) et l'exemple 2. Contraintes de Hibernate Validator : [`@DurationMin`, `@DurationMax`](https://docs.jboss.org/hibernate/validator/9.1/reference/en-US/html_single/#validator-defineconstraints-hv-constraints).

**Piège** : le `pom.xml` de `shop` contient aussi `spring-boot-starter-validation-test`. Spring Boot 4 associe un starter de test à chaque starter ; celui-ci est inutile ici, `kitchen` a déjà `spring-boot-starter-test`.

```bash
./mvnw -ntp -q spring-boot:run
```

Erreur volontaire 1 : `max-duration: 0s`. Sortie réelle, réduite :

```
Binding to target com.example.kitchen.TimerProperties failed:

    Property: kitchen.timer.maxDuration
    Value: "PT0S"
    Origin: class path resource [application.yaml] - 7:19
    Reason: doit être plus long ou égal à 1 minute
```

Erreur volontaire 2 : la faute de frappe `max-durations: 3h`. Sortie réelle, réduite :

```
    Property: kitchen.timer.maxDuration
    Value: "null"
    Reason: ne doit pas être nul
```

**Résultat attendu** : avec `max-duration: 3h`, l'application démarre comme en A2.

### A5. Tester la configuration

`TimerPropertiesTest`, avec `ApplicationContextRunner`. Au moins trois cas :

1. `3h` est chargé ;
2. `0s` est refusé ;
3. une durée absente est refusée.

**Modèle** : exemple 3.

```bash
./mvnw -ntp test
```

**Résultat attendu** : `Tests run: 3, Failures: 0` pour `TimerPropertiesTest` (ou plus), et toute la suite au vert. Puis l'erreur volontaire de l'exemple 3 : une valeur valide dans un test de rejet doit le faire échouer.

> **Point d'arrêt** : cycle A terminé. Une pause ici ne coûte rien.

---

## Théorie B : d'où viennent les valeurs

### Ce que vous savez déjà, ce qui change

En Symfony :

- `.env`, `.env.local`, `.env.$APP_ENV` ; une vraie variable d'environnement l'emporte sur les fichiers ;
- une variable n'est lue que si la configuration la référence : `%env(CART_LIFETIME)%` ;
- la configuration propre à un environnement va dans `config/packages/dev/` ou sous `when@dev:`.

En Spring Boot :

- **Un fichier par profil** : `application-dev.yaml` est lu en plus de `application.yaml`, et ses clés l'emportent. Ce sont les profils de la 3.2.
- **Toute propriété est surchargeable par une variable d'environnement, sans rien déclarer** : `SHOP_CART_MAXITEMS=99` remplace `shop.cart.max-items`. Aucun `%env()%` n'est nécessaire.
- **Pas de fichier `.env`** : Spring Boot ne lit pas `.env` par défaut (voir "Pour aller plus loin").
- **Pas d'environnement intégré** : `dev`, `test`, `prod` ne sont que des noms de profils, par convention. Il n'existe pas d'`APP_ENV` à trois valeurs. Un test Spring active un profil avec `@ActiveProfiles("test")` : vous le croiserez avec les tests d'intégration du chapitre 4.

| Symfony | Spring Boot |
|---|---|
| `config/packages/dev/`, `when@dev:` | `application-dev.yaml` |
| `APP_ENV=dev` | `SPRING_PROFILES_ACTIVE=dev` |
| `%env(CART_LIFETIME)%` | rien à écrire : `SHOP_CART_LIFETIME` suffit |
| `.env`, `.env.local` | pas d'équivalent par défaut |

### Le nom d'une variable d'environnement

Règle, depuis le nom de la propriété :

1. remplacer les points par des `_` ;
2. supprimer les tirets ;
3. tout passer en majuscules.

`shop.cart.max-items` donne `SHOP_CART_MAXITEMS`.

Vérifié en 4.2.1 : `SHOP_CART_MAX_ITEMS` fonctionne aussi, mais la documentation ne décrit que la forme sans tiret. Utilisez celle-là.

### L'ordre de priorité

Quand une même clé vient de plusieurs sources, la plus haute l'emporte. Version simplifiée, de la plus forte à la plus faible :

1. les arguments de la ligne de commande (`--shop.cart.max-items=7`) ;
2. les variables d'environnement ;
3. `application-{profil}.yaml` ;
4. `application.yaml`.

La liste complète compte une quinzaine de niveaux : [Externalized Configuration](https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html).

Même logique qu'en Symfony, où la vraie variable d'environnement l'emporte sur `.env.local`, qui l'emporte sur `.env`.

### Exemple 4 : un fichier par profil

En dev, le panier dure 8 heures, pour ne pas expirer pendant qu'on teste à la main.

`src/main/resources/application-dev.yaml` :

```yaml
shop:
  cart:
    lifetime: 8h
```

`main` remplacé, réduit à l'affichage du record :

```java
public static void main(String[] args) {
    ConfigurableApplicationContext context = SpringApplication.run(ShopApplication.class, args);

    System.out.println(context.getBean(CartProperties.class));
}
```

Sans profil :

```bash
./mvnw -ntp -q spring-boot:run
```

```
...INFO ... : No active profile set, falling back to 1 default profile: "default"
CartProperties[lifetime=PT30M, maxItems=50]
```

Avec le profil `dev` :

```bash
./mvnw -ntp -q spring-boot:run -Dspring-boot.run.profiles=dev
```

```
...INFO ... : The following 1 profile is active: "dev"
CartProperties[lifetime=PT8H, maxItems=50]
```

Lecture :

- `application-dev.yaml` : le suffixe `-dev` est le nom du profil.
- Le fichier ne contient que ce qui change. `max-items` vient toujours de `application.yaml` : les deux fichiers sont fusionnés, clé par clé.
- `SPRING_PROFILES_ACTIVE=dev ./mvnw -ntp -q spring-boot:run` donne le même résultat (vérifié) : c'est l'équivalent d'`APP_ENV=dev`.

### Exemple 5 : variables d'environnement et ligne de commande

Trois lancements, avec leur sortie réelle réduite à la ligne utile.

Une variable d'environnement :

```bash
SHOP_CART_MAXITEMS=99 ./mvnw -ntp -q spring-boot:run
```

```
CartProperties[lifetime=PT30M, maxItems=99]
```

Une variable d'environnement contre le fichier du profil :

```bash
SHOP_CART_LIFETIME=2h ./mvnw -ntp -q spring-boot:run -Dspring-boot.run.profiles=dev
```

```
CartProperties[lifetime=PT2H, maxItems=50]
```

Un argument contre une variable d'environnement :

```bash
SHOP_CART_MAXITEMS=99 ./mvnw -ntp -q spring-boot:run -Dspring-boot.run.arguments=--shop.cart.max-items=7
```

```
CartProperties[lifetime=PT30M, maxItems=7]
```

Lecture :

- `NOM=valeur commande` : syntaxe du shell. La variable n'existe que pour cette commande, comme `APP_ENV=prod bin/console ...`.
- `2h` l'emporte sur le `8h` de `application-dev.yaml` : la variable d'environnement est plus haute que le fichier du profil.
- `-Dspring-boot.run.arguments=--shop.cart.max-items=7` : les arguments passés à l'application (les `args` de `main`). Hors de Maven, ce serait `java -jar shop.jar --shop.cart.max-items=7`.

Erreur volontaire : `SHOP_CART_LIFETIME=1m ./mvnw -ntp -q spring-boot:run`. Sortie réelle, réduite :

```
    Property: shop.cart.lifetime
    Value: "PT1M"
    Origin: System Environment Property "SHOP_CART_LIFETIME"
    Reason: doit être plus long ou égal à 5 minutes
```

`Origin` dit d'où vient la valeur fautive. C'est le premier réflexe quand une valeur surprend.

### L'équivalent de `%env()%`

Quand le nom de la variable est imposé (par un hébergeur, par exemple `PORT` ou `DATABASE_URL`), un placeholder la lit directement :

```yaml
shop:
  cart:
    lifetime: ${CART_LIFETIME:30m}
```

Sorties réelles :

```bash
./mvnw -ntp -q spring-boot:run
```

```
CartProperties[lifetime=PT30M, maxItems=50]
```

```bash
CART_LIFETIME=1h ./mvnw -ntp -q spring-boot:run
```

```
CartProperties[lifetime=PT1H, maxItems=50]
```

- `${CART_LIFETIME:30m}` : la valeur de `CART_LIFETIME`, sinon `30m`. Comme `%env(CART_LIFETIME)%`, avec une valeur par défaut.
- Sans nom imposé, inutile : `SHOP_CART_LIFETIME` fonctionne déjà, sans rien écrire.

Remettez `lifetime: 30m`.

### Pièges

- **`-D` sur la commande Maven** : `./mvnw spring-boot:run -Dshop.cart.max-items=7` règle Maven, pas l'application, qui tourne dans une autre JVM. Vérifié : `maxItems` reste à `50`. Utilisez `-Dspring-boot.run.arguments=--...`.
- **Variable oubliée dans le shell** : un `export SHOP_CART_LIFETIME=...` d'une session précédente surcharge la configuration sans prévenir. En cas de doute, affichez la configuration, ou lisez `Origin` dans l'erreur.
- **Profil fusionné, pas remplacé** : `application-dev.yaml` complète `application.yaml`. Une clé absente du profil garde la valeur de base.

### Vérifiez votre compréhension

1. Avec le profil `dev` (`lifetime: 8h`) et `SHOP_CART_LIFETIME=2h`, quelle durée, et pourquoi ?
2. En Symfony, une variable d'environnement n'est lue que si la configuration la référence. En Spring Boot, toute propriété est surchargeable : un avantage, et un risque ?
3. Pourquoi `./mvnw spring-boot:run -Dshop.cart.max-items=7` ne change-t-il rien ?

---

## Pratique B

Objectif : la durée maximale change selon le profil et l'environnement, sans recompiler.

### B1. Une durée maximale de démo

En profil `demo`, la durée maximale est de 15 minutes. Sans profil, elle reste de 3 heures.

**Modèle** : exemple 4.

```bash
./mvnw -ntp -q spring-boot:run -Dspring-boot.run.profiles=demo
```

**Résultat attendu** :

```
TimerProperties[maxDuration=PT15M]
Remaining: PT10M
```

Sans profil : `TimerProperties[maxDuration=PT3H]`.

### B2. Surcharger par une variable d'environnement

Une durée maximale d'une heure, par une variable d'environnement.

Le nom de la variable se déduit de celui de la propriété : points remplacés par `_`, tirets supprimés, majuscules.

**Modèle** : exemple 5, premier lancement.

```bash
NOM_DE_LA_VARIABLE=1h ./mvnw -ntp -q spring-boot:run
```

**Résultat attendu** : `TimerProperties[maxDuration=PT1H]`, avec et sans le profil `demo`.

Erreur volontaire : la variable à `2d` (deux jours). Sortie réelle, réduite, nom de la variable masqué (c'est celui que vous avez trouvé) :

```
    Property: kitchen.timer.maxDuration
    Value: "PT48H"
    Origin: System Environment Property "..."
    Reason: doit être plus court ou égal à 24 heures
```

### B3. L'ordre de priorité

Combinez trois sources : la variable d'environnement de B2 (`1h`), le profil `demo` (`15m`), et un argument de ligne de commande à `30m`.

Prédisez la valeur avant d'exécuter.

**Modèle** : exemple 5, troisième lancement.

```bash
NOM_DE_LA_VARIABLE=1h ./mvnw -ntp -q spring-boot:run \
  -Dspring-boot.run.profiles=demo \
  -Dspring-boot.run.arguments=--kitchen.timer.max-duration=30m
```

**Résultat attendu** :

```
TimerProperties[maxDuration=PT30M]
Remaining: PT10M
```

> **Point d'arrêt** : cycle B terminé. Prévenez-moi : je vérifie `sandbox/3.2/kitchen` en local, puis on fait la validation.

---

## Validation

- [x] `kitchen` démarre avec la durée maximale de `application.yaml`, du profil `demo`, d'une variable d'environnement et d'un argument, avec les valeurs attendues.
- [x] Une durée absente ou hors limites empêche le démarrage, avec un message qui nomme la propriété.
- [x] `start` refuse un minuteur plus long que le maximum, et c'est testé.
- [x] `./mvnw -ntp test` passe ; `TimerPropertiesTest` utilise `ApplicationContextRunner` et couvre le chargement et le rejet ; `TimerServiceTest` n'utilise toujours pas Spring.

Questions "expliquez" :

1. `TimerService` dépend maintenant de la configuration : pourquoi `TimerServiceTest` peut-il rester sans Spring ?
2. Qu'apporte `@Validated` sur `TimerProperties`, par rapport à une vérification de la durée maximale dans `TimerService` ?
3. En production, la durée maximale doit passer à 2 heures sans recompiler : quelles options avez-vous, et laquelle l'emporte si deux sont utilisées ?

---

## Documentation

- Configuration externalisée (sources et ordre de priorité) : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html
- `@ConfigurationProperties` : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.typesafe-configuration-properties
- Conversion des durées : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.typesafe-configuration-properties.conversion.durations
- Validation : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.typesafe-configuration-properties.validation
- Variables d'environnement (relaxed binding) : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.typesafe-configuration-properties.relaxed-binding.environment-variables
- Fichiers par profil : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.files.profile-specific
- Placeholders `${...}` : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.files.property-placeholders
- `@ConfigurationProperties` contre `@Value` : https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.typesafe-configuration-properties.vs-value-annotation
- `ApplicationContextRunner` : https://docs.spring.io/spring-boot/4.2/reference/features/developing-auto-configuration.html#features.developing-auto-configuration.testing et la [Javadoc](https://docs.spring.io/spring-boot/4.2/api/java/org/springframework/boot/test/context/runner/ApplicationContextRunner.html)
- Contraintes de Hibernate Validator : https://docs.jboss.org/hibernate/validator/9.1/reference/en-US/html_single/#validator-defineconstraints-hv-constraints
- `Duration` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Duration.html
- Symfony, pour comparer : https://symfony.com/doc/current/configuration.html#configuration-based-on-environment-variables et https://symfony.com/doc/current/components/config/definition.html

## Pour aller plus loin (facultatif)

- **Refuser les clés inconnues** : `@ConfigurationProperties(prefix = "shop.cart", ignoreUnknownFields = false)` transforme la faute de frappe en erreur au démarrage. Sortie réelle, réduite, avec `max-item: 50` :

  ```
      Property: shop.cart.max-item
      Value: "50"
      Origin: class path resource [application.yaml] - 9:15
      Reason: The elements [shop.cart.max-item] were left unbound.
  ```

- **Valeur par défaut** : `@DefaultValue("50")` (`org.springframework.boot.context.properties.bind`) sur un composant du record donne une valeur quand la clé est absente, comme `defaultValue()` dans un `TreeBuilder`. Vérifié : sans `max-items` dans le fichier, `maxItems=50`.
- **Fichier `.env`** : Spring Boot ne le lit pas. `spring.config.import: optional:file:.env[.properties]` l'importe comme un fichier de propriétés, mais ses clés ne sont pas des variables d'environnement. Vérifié : `SHOP_CART_MAXITEMS=12` dans `.env` ne change rien, sauf avec `${SHOP_CART_MAXITEMS}` dans le YAML. Documentation : [importing extensionless files](https://docs.spring.io/spring-boot/4.2/reference/features/external-config.html#features.external-config.files.importing-extensionless).
- **Autocomplétion de vos clés** : la dépendance `spring-boot-configuration-processor` génère des métadonnées sur vos `@ConfigurationProperties`, que l'extension Spring Boot de VSCode utilise pour l'autocomplétion dans `application.yaml`. Documentation : [annotation processor](https://docs.spring.io/spring-boot/4.2/specification/configuration-metadata/annotation-processor.html).
- **Une exception que personne ne voit** : lancez `kitchen` avec un argument à `4m`. Les 10 000 minuteurs de 5 minutes sont refusés, et pourtant rien ne s'affiche. Sortie réelle, réduite :

  ```
  TimerProperties[maxDuration=PT4M]
  Remaining: PT9M59.999937945S
  Running: 0
  ```

  `executor.submit` garde l'exception de chaque tâche dans un `Future`, que personne ne lit. Javadoc : [ExecutorService.submit](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ExecutorService.html#submit(java.lang.Runnable)).
- **Voir la configuration d'une application qui tourne** : les endpoints Actuator `configprops` et `env` affichent les valeurs et leur source. Configuration d'Actuator en 3.4.
