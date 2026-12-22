# Étape 3.2 - Conteneur IoC et injection de dépendances

[Chapitre 3](README.md) > Étape 3.2

## En bref

- **Objectif** : comprendre ce que Spring fait de vos classes : qui les crée, quand, combien de fois, et ce que cela implique.
- **Apport au projet** : aucun code de production. Rien dans l'API n'a encore besoin d'un service : le premier arrive en 4.3, et vous l'écrirez avec les réflexes acquis ici. Décision du plan, 2026-12-21.
- **Durée indicative** : une journée, en deux cycles (A : beans et injection ; B : état, profils, cycle de vie).
- **Où** : `sandbox/3.2/`. Ni branche ni PR : je vérifie le sandbox en local, en session.

Avancement :

- [ ] Théorie A : exemples 1 à 3
- [ ] A1. Générer le projet `kitchen`
- [ ] A2. L'horloge en bean
- [ ] A3. Le service de minuteurs
- [ ] A4. Le test unitaire sans Spring
- [ ] A5. Erreur volontaire : le bean manquant
- [ ] Théorie B : exemples 4 à 6
- [ ] B1. Des minuteurs partagés entre threads
- [ ] B2. Une horloge de démo par profil
- [ ] B3. L'arrêt de l'application
- [ ] Validation en session

Phase semi-guidée : les exemples portent sur un projet `shop` et montrent les API nouvelles ; les exercices portent sur un autre sujet (des minuteurs de cuisine) et donnent l'objectif, le modèle à adapter et le résultat attendu.

Syntaxe de référence : [mémo Spring](../memo-spring.md).

---

## Théorie A : beans et injection

### Ce que vous savez déjà, ce qui change

Le conteneur de Spring joue le rôle du conteneur de services de Symfony. Vous connaissez déjà l'essentiel :

- un **bean** est un service : un objet créé et câblé par le conteneur ;
- l'**injection par constructeur** fonctionne comme l'autowiring de Symfony : Spring lit les types des paramètres et fournit les objets correspondants ;
- `@Configuration` + `@Bean` remplace la déclaration explicite d'un service dans `services.yaml` (une fabrique, ou une classe que vous ne pouvez pas modifier).

Ce qui change :

- **Rien n'est un bean par défaut.** Symfony enregistre toute classe de `src/` (`resource: '../src/'`). Spring n'enregistre que les classes annotées (`@Service`, `@Component`...) dans le package de la classe d'application et ses sous-packages (vu en 3.1).
- **Les singletons sont créés au démarrage**, tous, une seule fois. Une dépendance manquante empêche l'application de démarrer : vous le saurez avant la première requête.
- **Le singleton vit aussi longtemps que le processus.** C'est la vraie rupture avec PHP-FPM, traitée au cycle B.

### Déclarer un bean

Quatre annotations déclarent une classe comme bean. Elles fonctionnent de la même façon pour le conteneur ; seul le rôle annoncé change :

- `@Component` : bean générique ;
- `@Service` : logique métier (le cas de ce chapitre) ;
- `@Repository` : accès aux données (au chapitre 4, Spring Data écrira la classe pour vous) ;
- `@Controller` / `@RestController` : point d'entrée HTTP (chapitre 5).

### Injecter par constructeur

Avec un seul constructeur, Spring l'utilise sans autre annotation. Vous verrez souvent l'injection par champ dans de vieux tutoriels :

```java
@Service
public class CheckoutService {

    @Autowired
    private PriceCalculator priceCalculator;   // à éviter
}
```

Pourquoi l'éviter :

- le champ ne peut pas être `final` : l'objet n'est pas immuable ;
- impossible de créer l'objet avec `new` dans un test sans passer par Spring ou la réflexion ;
- les dépendances sont cachées : un constructeur à huit paramètres se voit, huit champs annotés beaucoup moins.

C'est le même raisonnement qu'en Symfony, où l'injection par propriété (`#[Required]`) est déconseillée pour les mêmes raisons.

### Pas d'interface pour une seule implémentation

En Symfony, vous avez peut-être pris l'habitude de `PriceCalculatorInterface` + `PriceCalculator`. En Spring, on injecte la classe concrète tant qu'il n'existe qu'une implémentation.

- Une interface se justifie quand il existe plusieurs implémentations réelles (exemple 5).
- Pour un test, on construit la classe réelle, ou on la simule (Mockito, chapitre 5).

C'est aussi une règle du projet : pas d'abstraction pour une seule implémentation.

### Exemple 1 : deux services injectés

Le projet d'exemple n'a aucune dépendance : ni serveur web ni Actuator. L'application s'arrête donc à la fin de `main`, ce qui suffit pour observer le conteneur.

```bash
mkdir -p sandbox/3.2
cd sandbox/3.2
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d bootVersion=4.2.1 -d javaVersion=25 \
  -d groupId=com.example -d artifactId=shop -d packageName=com.example.shop \
  -d baseDir=shop | tar xz
cd shop
```

Les avertissements de `tar` sur `LIBARCHIVE.creationtime` sont sans effet.

`src/main/java/com/example/shop/PriceCalculator.java` :

```java
package com.example.shop;

import java.math.BigDecimal;
import org.springframework.stereotype.Service;

@Service
public class PriceCalculator {

    private static final BigDecimal VAT = new BigDecimal("1.2");

    public BigDecimal withVat(BigDecimal price) {
        return price.multiply(VAT);
    }
}
```

`src/main/java/com/example/shop/CheckoutService.java` :

```java
package com.example.shop;

import java.math.BigDecimal;
import org.springframework.stereotype.Service;

@Service
public class CheckoutService {

    private final PriceCalculator priceCalculator;

    public CheckoutService(PriceCalculator priceCalculator) {
        this.priceCalculator = priceCalculator;
    }

    public String checkout(BigDecimal price) {
        return "To pay: " + priceCalculator.withVat(price);
    }
}
```

`ShopApplication.java`, `main` remplacé :

```java
public static void main(String[] args) {
    ConfigurableApplicationContext context = SpringApplication.run(ShopApplication.class, args);

    CheckoutService checkout = context.getBean(CheckoutService.class);
    System.out.println(checkout.checkout(new BigDecimal("10")));
}
```

Lecture :

- `@Service` : la classe devient un bean, trouvée par le scan des composants.
- `private final PriceCalculator priceCalculator` : la dépendance, immuable une fois l'objet construit.
- `public CheckoutService(PriceCalculator priceCalculator)` : l'unique constructeur. Spring crée d'abord un `PriceCalculator`, puis le passe ici.
- `SpringApplication.run(...)` renvoie le conteneur (`ConfigurableApplicationContext`).
- `context.getBean(CheckoutService.class)` : l'équivalent de `$container->get()`. Uniquement pour explorer dans `main` : dans le code applicatif, on injecte.

Imports à ajouter dans `ShopApplication` : `java.math.BigDecimal` et `org.springframework.context.ConfigurableApplicationContext` (`Shift+Alt+O` dans VSCode).

Prédire, puis exécuter :

```bash
./mvnw -ntp -q spring-boot:run
```

Sortie réelle, réduite à la fin :

```
...INFO ... : No active profile set, falling back to 1 default profile: "default"
...INFO ... : Started ShopApplication in 0.709 seconds (process running for 0.868)
To pay: 12.0
```

Pas de ligne `Tomcat started` : sans starter web, pas de serveur.

### Exemple 2 : un bean que vous ne pouvez pas annoter

`CartExpiration` doit savoir l'heure. Appeler `Instant.now()` dans le service le rendrait intestable : impossible de simuler "31 minutes plus tard". On injecte donc une horloge, `java.time.Clock`.

C'est l'équivalent du composant Clock de Symfony (`ClockInterface`, et `MockClock` en test).

Mais `Clock` est une classe du JDK : impossible d'y ajouter `@Service`. On la déclare dans une classe de configuration.

`ShopConfiguration.java` :

```java
package com.example.shop;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ShopConfiguration {

    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }
}
```

`CartExpiration.java` :

```java
package com.example.shop;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
public class CartExpiration {

    private static final Duration LIFETIME = Duration.ofMinutes(30);

    private final Clock clock;

    public CartExpiration(Clock clock) {
        this.clock = clock;
    }

    public boolean isExpired(Instant createdAt) {
        return clock.instant().isAfter(createdAt.plus(LIFETIME));
    }
}
```

Lecture :

- `@Configuration` : une classe qui déclare des beans. Elle est elle-même trouvée par le scan.
- `@Bean` sur une méthode : la valeur renvoyée devient un bean, de type `Clock`. Le nom de la méthode devient le nom du bean (`clock`).
- `Clock.systemDefaultZone()` : l'horloge réelle du système.
- `clock.instant()` : "maintenant", selon l'horloge injectée.

Le test, sans Spring, `src/test/java/com/example/shop/CartExpirationTest.java` :

```java
package com.example.shop;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class CartExpirationTest {

    private static final Instant CREATED_AT = Instant.parse("2026-12-21T12:00:00Z");

    @Test
    void cartIsValidBeforeThirtyMinutes() {
        Clock clock = Clock.fixed(CREATED_AT.plus(Duration.ofMinutes(29)), ZoneOffset.UTC);
        CartExpiration expiration = new CartExpiration(clock);

        assertThat(expiration.isExpired(CREATED_AT)).isFalse();
    }

    @Test
    void cartExpiresAfterThirtyMinutes() {
        Clock clock = Clock.fixed(CREATED_AT.plus(Duration.ofMinutes(31)), ZoneOffset.UTC);
        CartExpiration expiration = new CartExpiration(clock);

        assertThat(expiration.isExpired(CREATED_AT)).isTrue();
    }
}
```

Lecture :

- `Clock.fixed(instant, zone)` : une horloge arrêtée, qui renvoie toujours le même instant.
- `new CartExpiration(clock)` : aucun conteneur. L'injection par constructeur rend Spring inutile dans ce test.
- Aucune annotation Spring dans la classe de test : c'est un test unitaire pur, comme un `TestCase` PHPUnit sans `KernelTestCase`.

```bash
./mvnw -ntp test -Dtest=CartExpirationTest
```

Sortie réelle :

```
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

Le projet généré contient aussi `ShopApplicationTests` : un `@SpringBootTest` qui démarre tout le conteneur (`contextLoads`). Comparez les deux classes : c'est toute la différence entre un test unitaire et un test Spring.

### Exemple 3 : erreur volontaire, le bean manquant

Commentez `@Service` sur `PriceCalculator`, puis relancez `spring-boot:run`. Sortie réelle :

```
***************************
APPLICATION FAILED TO START
***************************

Description:

Parameter 0 of constructor in com.example.shop.CheckoutService required a bean of type 'com.example.shop.PriceCalculator' that could not be found.

Action:

Consider defining a bean of type 'com.example.shop.PriceCalculator' in your configuration.
```

Lecture :

- Spring Boot traduit l'exception en bloc lisible (le bloc `APPLICATION FAILED TO START` évoqué en 3.1, produit par un `FailureAnalyzer`) : ici, pas besoin de lire la pile.
- `Parameter 0 of constructor` : le premier paramètre du constructeur de `CheckoutService`.
- L'application ne démarre pas du tout : l'erreur arrive au démarrage, pas au premier appel de `checkout`.

Remettez `@Service`.

### Pièges

- **Classe hors du package de l'application** : jamais trouvée par le scan, et l'erreur ressemble à l'exemple 3 (vu en 3.1).
- **`new` dans le code applicatif** : `new CheckoutService(new PriceCalculator())` fonctionne, mais l'objet n'est pas un bean. Il échappe au conteneur et à tout ce que Spring ajoutera plus tard (transactions au chapitre 4). `new` est réservé aux tests unitaires.
- **`getBean` hors de `main`** : c'est le pattern service locator, déconseillé en Symfony comme en Spring. On injecte.
- **Vieux tutoriels** : `@Autowired` sur un champ ou sur l'unique constructeur. Le second est inutile depuis Spring 4.3.

### Vérifiez votre compréhension

1. Pourquoi `Clock` est-il déclaré par une méthode `@Bean`, et pas par une annotation sur la classe ?
2. `PriceCalculator` sans `@Service` : l'erreur arrive-t-elle au démarrage ou au premier appel de `checkout` ? Et en Symfony ?
3. Qu'est-ce qui permet à `CartExpirationTest` de se passer de Spring ?

---

## Pratique A

Objectif : une mini-application de minuteurs de cuisine, avec une horloge injectée et un test unitaire sans Spring.

### A1. Générer le projet `kitchen`

Depuis `sandbox/3.2/`, la commande de l'exemple 1, avec `artifactId=kitchen`, `packageName=com.example.kitchen` et `baseDir=kitchen`.

**Résultat attendu** : `./mvnw -ntp -q spring-boot:run` dans `kitchen/` démarre et s'arrête aussitôt (`Started KitchenApplication`).

### A2. L'horloge en bean

Une classe `KitchenConfiguration` qui déclare un bean `Clock`, l'horloge du système.

**Modèle** : exemple 2 (`ShopConfiguration`).

**Résultat attendu** : l'application démarre toujours. Rien de visible : aucun bean ne demande encore l'horloge.

### A3. Le service de minuteurs

Un service `TimerService`, qui reçoit l'horloge par son constructeur, avec deux méthodes :

- `Instant endOf(Duration duration)` : l'instant où un minuteur lancé maintenant sonnera ;
- `Duration remaining(Instant end)` : le temps restant avant `end`, et `Duration.ZERO` s'il est dépassé.

Dans `main`, affichez le temps restant d'un minuteur de 10 minutes qui vient d'être lancé.

**Modèle** : exemples 1 (injection, `getBean`) et 2 (`Clock`). Pour le calcul : `Duration.between`, `isNegative` (vus au bilan 1, Javadoc de [Duration](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Duration.html)).

**Résultat attendu** : une ligne proche de `Remaining: PT9M59.99994176S`.

Prédisez avant d'exécuter : pourquoi pas exactement `PT10M` ? La réponse sert en B2.

> **Point d'arrêt** : rien à committer, le sandbox reste local.

### A4. Le test unitaire sans Spring

`TimerServiceTest`, sans aucune annotation Spring, avec une horloge arrêtée. Au moins trois cas :

1. `endOf` renvoie l'instant de l'horloge plus la durée ;
2. `remaining` avant la fin ;
3. `remaining` après la fin renvoie zéro.

**Modèle** : `CartExpirationTest` (exemple 2).

```bash
./mvnw -ntp test -Dtest=TimerServiceTest
```

**Résultat attendu** : `Tests run: 3, Failures: 0` (ou plus, si vous ajoutez des cas), en une fraction de seconde, sans attendre 10 minutes.

### A5. Erreur volontaire : le bean manquant

Commentez `@Configuration` sur `KitchenConfiguration`, relancez l'application, lisez le message.

**Modèle** : exemple 3.

**Résultat attendu**, sortie réelle :

```
Parameter 0 of constructor in com.example.kitchen.TimerService required a bean of type 'java.time.Clock' that could not be found.
```

Expliquez pourquoi retirer `@Configuration` supprime le bean `Clock`, puis remettez l'annotation.

> **Point d'arrêt** : cycle A terminé. Une pause ici ne coûte rien.

---

## Théorie B : état, profils, cycle de vie

### Ce que vous savez déjà, ce qui change

En Symfony, les services sont partagés par défaut (`shared: true`) : une seule instance dans le conteneur. Mais sous PHP-FPM, le conteneur meurt à la fin de chaque requête. Un état laissé dans un service disparaît avec lui.

En Spring, le conteneur vit aussi longtemps que le processus. Un bean singleton est créé une fois au démarrage, puis utilisé par toutes les requêtes, en même temps, depuis plusieurs threads.

Vous connaissez peut-être déjà ce problème : c'est celui du [mode worker de FrankenPHP](https://frankenphp.dev/docs/worker/), où le kernel survit entre les requêtes (d'où `ResetInterface` en Symfony).

Règle qui en découle : **un singleton ne garde pas d'état modifiable**, ou alors un état prévu pour plusieurs threads.

### Portées (scopes)

- `singleton` (par défaut) : une instance par conteneur. C'est le cas de la quasi-totalité des beans.
- `prototype` : une nouvelle instance à chaque injection, l'équivalent de `shared: false`.
- `request`, `session` : une instance par requête ou par session HTTP. Rares dans une API sans état.

### Exemple 4 : un compteur partagé entre threads

Les threads virtuels de Java 21+ permettent d'en lancer des milliers à peu de frais. Ici, ils simulent 10 000 requêtes simultanées.

`VisitCounter.java` :

```java
package com.example.shop;

import org.springframework.stereotype.Service;

@Service
public class VisitCounter {

    private int count;

    public void visit() {
        count++;
    }

    public int count() {
        return count;
    }
}
```

`main` remplacé :

```java
public static void main(String[] args) {
    ConfigurableApplicationContext context = SpringApplication.run(ShopApplication.class, args);

    VisitCounter counter = context.getBean(VisitCounter.class);
    System.out.println("Same instance: " + (counter == context.getBean(VisitCounter.class)));

    try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
        for (int i = 0; i < 10_000; i++) {
            executor.submit(counter::visit);
        }
    }

    System.out.println("Visits: " + counter.count());
}
```

Lecture :

- `counter == context.getBean(...)` : `==` compare les références (vu en 1.2). `true` prouve que le conteneur renvoie toujours la même instance.
- `Executors.newVirtualThreadPerTaskExecutor()` : un thread virtuel par tâche soumise.
- `try (...) { }` : le `try`-with-resources ferme l'exécuteur à la sortie du bloc, et la fermeture attend la fin de toutes les tâches.
- `executor.submit(counter::visit)` : 10 000 appels à `visit`, en parallèle.

Imports : `java.util.concurrent.ExecutorService` et `java.util.concurrent.Executors`.

Prédisez le nombre de visites, puis exécutez trois fois. Sortie réelle :

```
Same instance: true
Visits: 9365
Same instance: true
Visits: 9245
Same instance: true
Visits: 9843
```

Des visites sont perdues, et pas les mêmes à chaque fois. `count++` n'est pas une opération, mais trois : lire `count`, ajouter 1, écrire. Deux threads lisent la même valeur, ajoutent 1 chacun, écrivent tous les deux : une visite disparaît.

La correction, un compteur prévu pour plusieurs threads :

```java
package com.example.shop;

import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.stereotype.Service;

@Service
public class VisitCounter {

    private final AtomicInteger count = new AtomicInteger();

    public void visit() {
        count.incrementAndGet();
    }

    public int count() {
        return count.get();
    }
}
```

Lecture :

- `AtomicInteger` : un entier dont l'incrément est indivisible ("atomique"), même entre threads.
- `incrementAndGet()` : lit, ajoute 1 et écrit en une seule opération.
- `final` : la référence ne change pas ; c'est la valeur à l'intérieur qui évolue.

Sortie réelle, trois exécutions :

```
Visits: 10000
Visits: 10000
Visits: 10000
```

Même famille pour les collections : `HashMap` n'est pas prévue pour plusieurs threads, `ConcurrentHashMap` l'est.

Dans le projet, l'état vivra en base de données, pas dans les beans. Cet exemple montre pourquoi.

### Exemple 5 : deux implémentations, puis un profil

Une interface Java s'écrit comme en PHP. `Notifier.java` :

```java
package com.example.shop;

public interface Notifier {

    void send(String message);
}
```

Deux implémentations, `ConsoleNotifier.java` :

```java
package com.example.shop;

import org.springframework.stereotype.Service;

@Service
public class ConsoleNotifier implements Notifier {

    @Override
    public void send(String message) {
        System.out.println("[console] " + message);
    }
}
```

Et `EmailNotifier.java`, identique, qui affiche `[email]` (un vrai envoi sortirait du sujet).

Un service qui demande l'interface, `OrderService.java` :

```java
package com.example.shop;

import org.springframework.stereotype.Service;

@Service
public class OrderService {

    private final Notifier notifier;

    public OrderService(Notifier notifier) {
        this.notifier = notifier;
    }

    public void place(String orderId) {
        notifier.send("Order " + orderId + " placed");
    }
}
```

Lecture :

- `implements Notifier` : comme en PHP.
- `@Override` : l'équivalent de `#[\Override]` (PHP 8.3). Le compilateur refuse la méthode si elle ne redéfinit rien.
- `OrderService(Notifier notifier)` : le constructeur demande l'interface ; Spring cherche un bean de ce type.

`main` remplacé : `context.getBean(OrderService.class).place("42");`.

Exécutez. Sortie réelle :

```
Description:

Parameter 0 of constructor in com.example.shop.OrderService required a single bean, but 2 were found:
	- consoleNotifier: defined in file [.../ConsoleNotifier.class]
	- emailNotifier: defined in file [.../EmailNotifier.class]

This may be due to missing parameter name information

Action:

Consider marking one of the beans as @Primary, updating the consumer to accept multiple beans, or using @Qualifier to identify the bean that should be consumed
```

Chemins raccourcis. La ligne `missing parameter name information` vient d'un dernier recours de Spring : il compare le nom du paramètre aux noms des beans. Un paramètre nommé `emailNotifier` aurait suffi, mais c'est fragile : un renommage casse l'injection.

Trois sorties propres, comme en Symfony quand deux services implémentent la même interface :

| Spring | Symfony |
|---|---|
| `@Primary` sur un bean | `#[AsAlias]`, ou alias de l'interface |
| `@Qualifier("emailNotifier")` sur le paramètre | `#[Autowire(service: '...')]` |
| `@Profile` | `when@dev:` dans la configuration |

Ici, le choix dépend de l'environnement : la console en dev, l'e-mail ailleurs. Ajoutez `@Profile("dev")` sur `ConsoleNotifier` et `@Profile("!dev")` sur `EmailNotifier` (import `org.springframework.context.annotation.Profile`).

Sans profil, sortie réelle réduite :

```
...INFO ... : No active profile set, falling back to 1 default profile: "default"
[email] Order 42 placed
```

Avec le profil `dev` :

```bash
./mvnw -ntp -q spring-boot:run -Dspring-boot.run.profiles=dev
```

```
...INFO ... : The following 1 profile is active: "dev"
[console] Order 42 placed
```

Lecture :

- `@Profile("dev")` : le bean n'existe que si le profil `dev` est actif.
- `@Profile("!dev")` : le bean existe si `dev` n'est pas actif.
- `-Dspring-boot.run.profiles=dev` : option du plugin Maven pour activer un profil (la configuration des profils par fichier arrive en 3.3).

### Exemple 5 bis : `@Primary` et `@Qualifier`

Cette fois, le choix ne dépend plus de l'environnement : les deux `Notifier` existent en même temps. Retirez les deux `@Profile` de l'exemple 5.

`EmailNotifier` devient le choix par défaut :

```java
package com.example.shop;

import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

@Service
@Primary
public class EmailNotifier implements Notifier {

    @Override
    public void send(String message) {
        System.out.println("[email] " + message);
    }
}
```

`OrderService` reste inchangé : il demande un `Notifier`, sans préciser lequel.

Un second consommateur, `StockMonitor.java`, veut la console :

```java
package com.example.shop;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class StockMonitor {

    private final Notifier notifier;

    public StockMonitor(@Qualifier("consoleNotifier") Notifier notifier) {
        this.notifier = notifier;
    }

    public void lowStock(String product) {
        notifier.send("Low stock: " + product);
    }
}
```

`main` remplacé :

```java
public static void main(String[] args) {
    ConfigurableApplicationContext context = SpringApplication.run(ShopApplication.class, args);

    context.getBean(OrderService.class).place("42");
    context.getBean(StockMonitor.class).lowStock("flour");
}
```

Sortie réelle, réduite :

```
...INFO ... : Started ShopApplication in 0.455 seconds (process running for 0.707)
[email] Order 42 placed
[console] Low stock: flour
```

Lecture :

- `@Primary` : quand plusieurs beans conviennent, celui-ci est injecté par défaut. Import : `org.springframework.context.annotation.Primary`.
- `OrderService` ne précise rien : il reçoit le bean `@Primary`, l'e-mail.
- `@Qualifier("consoleNotifier")` sur le paramètre : le consommateur demande un bean précis, par son nom. Import : `org.springframework.beans.factory.annotation.Qualifier`.
- `@Qualifier` l'emporte sur `@Primary` : le consommateur qui précise un nom obtient ce qu'il demande.

Qui décide, selon l'outil :

| Outil | Qui décide | Équivalent Symfony |
|---|---|---|
| `@Primary` | le bean | `#[AsAlias]` |
| `@Qualifier` | le consommateur | `#[Autowire(service: '...')]` |
| `@Profile` | l'environnement | `when@dev:` |

En pratique : `@Primary` sur l'implémentation qui sert presque partout, `@Qualifier` aux rares endroits qui en veulent une autre.

### Le nom d'un bean

`@Qualifier` désigne un bean par son nom. D'où vient `consoleNotifier` ? Quatre règles, dans l'ordre :

1. **Nom explicite** : `@Service("push")` donne le nom `push`. Il l'emporte sur les règles suivantes.
2. **Nom par défaut** : le nom de la classe sans son package, avec une minuscule au début. `ConsoleNotifier` donne `consoleNotifier`.
3. **Exception** : si les deux premières lettres sont des majuscules, le nom reste tel quel. `SMSNotifier` donne `SMSNotifier`. C'est la convention JavaBeans, celle des noms de propriétés.
4. **Méthode `@Bean`** : le nom de la méthode (`clock` à l'exemple 2), ou le nom donné par `@Bean("systemClock")`.

Pour l'observer, ajoutez deux implémentations, identiques à `ConsoleNotifier` :

- `PushNotifier`, annotée `@Service("push")`, qui affiche `[push]` ;
- `SMSNotifier`, annotée `@Service`, qui affiche `[sms]`.

Dans `ShopConfiguration`, remplacez `@Bean` par `@Bean("systemClock")`.

`main` remplacé :

```java
public static void main(String[] args) {
    ConfigurableApplicationContext context = SpringApplication.run(ShopApplication.class, args);

    System.out.println("Notifiers: " + context.getBeansOfType(Notifier.class).keySet());
    System.out.println("Clocks: " + context.getBeansOfType(Clock.class).keySet());
}
```

Import à ajouter dans `ShopApplication` : `java.time.Clock`.

Sortie réelle, réduite :

```
Notifiers: [consoleNotifier, emailNotifier, push, SMSNotifier]
Clocks: [systemClock]
```

Lecture :

- `getBeansOfType(Notifier.class)` : tous les beans de ce type, sous forme de `Map` (nom du bean, bean). Uniquement pour explorer, comme `getBean`.
- `.keySet()` : les clés de la `Map`, donc les noms.
- `push` : le nom explicite remplace `pushNotifier`.
- `systemClock` : le nom de `@Bean` remplace le nom de la méthode, `clock`.

Ce qui change par rapport à Symfony : l'identifiant d'un service y est par défaut le nom complet de la classe (`App\Notifier\ConsoleNotifier`), donc unique. En Spring, le nom par défaut ne contient pas le package : deux classes de même nom entrent en conflit (voir les pièges).

### Exemple 6 : le cycle de vie d'un bean

`Warehouse.java` :

```java
package com.example.shop;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class Warehouse {

    private final Map<String, Integer> stock = new ConcurrentHashMap<>();

    public Warehouse() {
        System.out.println("1. constructor");
    }

    @PostConstruct
    void load() {
        stock.put("apple", 12);
        System.out.println("2. @PostConstruct: stock loaded " + stock);
    }

    @PreDestroy
    void close() {
        System.out.println("4. @PreDestroy: stock saved " + stock);
    }
}
```

`main` remplacé :

```java
public static void main(String[] args) {
    SpringApplication.run(ShopApplication.class, args);

    System.out.println("3. application ready");
}
```

Sortie réelle, réduite :

```
1. constructor
2. @PostConstruct: stock loaded {apple=12}
...INFO ... : Started ShopApplication in 0.544 seconds (process running for 0.81)
3. application ready
4. @PreDestroy: stock saved {apple=12}
```

Lecture :

- Le constructeur, puis `@PostConstruct` : appelée une fois, après l'injection. Utile pour une initialisation qui a besoin des dépendances.
- `Started ShopApplication` : tous les singletons sont prêts avant ce message.
- `@PreDestroy` : appelée à la fermeture du conteneur. Ici, à la fin de la JVM, qui ferme le conteneur proprement.
- PHP n'a pas d'équivalent direct : le processus meurt après chaque requête.

### Pièges

- **État modifiable dans un singleton** : l'exemple 4. Le bug n'apparaît que sous charge, jamais dans un test simple.
- **`javax.annotation`** : les vieux tutoriels importent `javax.annotation.PostConstruct`. Depuis Spring 6, c'est `jakarta.annotation`.
- **Faute de frappe dans `@Qualifier`** : le nom est une simple chaîne, le compilateur ne la vérifie pas. L'erreur arrive au démarrage, sortie réelle avec `"consolNotifier"` :

  ```
  Parameter 0 of constructor in com.example.shop.StockMonitor required a bean of type 'com.example.shop.Notifier' that could not be found.

  The injection point has the following annotations:
  	- @org.springframework.beans.factory.annotation.Qualifier("consolNotifier")
  ```

  Même effet si vous renommez la classe `ConsoleNotifier` : son nom de bean change. Un nom explicite (`@Service("console")`) protège des renommages.
- **Deux classes de même nom** : `com.example.shop.ConsoleNotifier` et `com.example.shop.legacy.ConsoleNotifier` donnent toutes les deux `consoleNotifier`. L'application refuse de démarrer, sortie réelle :

  ```
  ConflictingBeanDefinitionException: Annotation-specified bean name 'consoleNotifier' for bean class [com.example.shop.legacy.ConsoleNotifier] conflicts with existing, non-compatible bean definition of same name and class [com.example.shop.ConsoleNotifier]
  ```

  Correction : un nom explicite sur l'une des deux classes.
- **Profils multiples** : plusieurs profils peuvent être actifs en même temps (`dev,demo`). Ce n'est pas un `APP_ENV` unique.
- **`@PreDestroy` n'est pas garanti** : un `kill -9` ou un crash l'empêchent. Rien de critique ne doit en dépendre.

### Vérifiez votre compréhension

1. Combien d'instances de `VisitCounter` pendant toute la vie de l'application ? Et sous PHP-FPM, pour 10 000 requêtes ?
2. Pourquoi `count++` perd-il des visites, alors que le code semble juste ?
3. Sans profil actif, quel `Notifier` `OrderService` reçoit-il à l'exemple 5 (avec les `@Profile`), puis à l'exemple 5 bis (avec `@Primary`) ? Pourquoi ?

---

## Pratique B

Objectif : des minuteurs nommés, partagés entre threads ; une horloge de démo ; un arrêt qui fait le bilan.

### B1. Des minuteurs partagés entre threads

`TimerService` garde maintenant les minuteurs lancés, dans une `Map` (nom du minuteur, instant de fin) :

- `void start(String label, Duration duration)` : lance un minuteur nommé ;
- `int running()` : le nombre de minuteurs lancés.

Commencez volontairement avec une `HashMap`. Dans `main`, lancez 10 000 minuteurs (`"timer-" + i`, 5 minutes) depuis des threads virtuels, puis affichez `running()`.

**Modèle** : exemple 4.

**Résultat attendu**, avec `HashMap` : moins de 10 000, et un nombre différent à chaque exécution. Mes trois essais : 9405, 9758, 9606.

Puis corrigez avec la collection adaptée.

**Résultat attendu** : `Running: 10000` à chaque exécution, et `TimerServiceTest` passe toujours.

**Piège** : la variable utilisée dans une lambda doit être finale ou "effectivement finale". `i` change à chaque tour de boucle : copiez le nom dans une variable locale du tour avant de le passer à la lambda.

### B2. Une horloge de démo par profil

En profil `demo`, l'horloge est arrêtée sur un instant fixe : le temps restant affiché devient exact. Sans profil, l'horloge reste celle du système.

Deux méthodes `@Bean` de type `Clock` dans `KitchenConfiguration`, chacune avec son `@Profile`. `@Profile` se place sur une méthode `@Bean` comme sur une classe.

**Modèle** : exemple 5 (profils) et `CartExpirationTest` (`Clock.fixed`).

```bash
./mvnw -ntp -q spring-boot:run -Dspring-boot.run.profiles=demo
```

**Résultat attendu** : `Remaining: PT10M` en profil `demo` ; sans profil, toujours `PT9M59.99...S`. Vous avez maintenant la réponse à la question de A3.

**Piège** : si l'une des deux méthodes n'a pas de `@Profile`, les deux beans coexistent en profil `demo` : c'est l'erreur de l'exemple 5.

### B3. L'arrêt de l'application

À l'arrêt, `TimerService` affiche le nombre de minuteurs encore en cours.

**Modèle** : exemple 6.

**Résultat attendu**, en dernière ligne : `Timers still running: 10000`.

> **Point d'arrêt** : cycle B terminé. Prévenez-moi : je vérifie `sandbox/3.2/kitchen` en local, puis on fait la validation.

---

## Validation

- [ ] `kitchen` démarre, avec et sans le profil `demo`, et affiche les résultats attendus.
- [ ] `./mvnw -ntp test` passe dans `kitchen/` ; `TimerServiceTest` n'utilise pas Spring.
- [ ] 10 000 minuteurs sur 10 000, à chaque exécution.
- [ ] Aucune injection par champ, aucun `getBean` hors de `main`.

Questions "expliquez" :

1. Pourquoi `TimerServiceTest` n'a-t-il besoin ni de Spring ni d'attendre 10 minutes ?
2. Comparez `TimerServiceTest` et `KitchenApplicationTests` (généré) : que démarre chacun, et lequel est le plus rapide ?
3. Quand déclarer un bean par `@Bean` dans une `@Configuration` plutôt que par `@Service` sur la classe ?

---

## Documentation

- Spring Boot, beans et injection : https://docs.spring.io/spring-boot/4.2/reference/using/spring-beans-and-dependency-injection.html
- Injection par constructeur : https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html
- Scan des composants et annotations : https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html
- `@Bean` : https://docs.spring.io/spring-framework/reference/core/beans/java/bean-annotation.html
- Portées : https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html
- `@PostConstruct` et `@PreDestroy` : https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/postconstruct-and-predestroy-annotations.html
- `@Primary` : https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-primary.html
- `@Qualifier` : https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-qualifiers.html
- Nom d'un bean : https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html#beans-scanning-name-generator
- Profils : https://docs.spring.io/spring-boot/4.2/reference/features/profiles.html
- Profils au lancement (`spring-boot:run`) : https://docs.spring.io/spring-boot/4.2/maven-plugin/run.html
- `Clock` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/time/Clock.html
- `AtomicInteger` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html
- `ConcurrentHashMap` : https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html
- Threads virtuels : https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html
- Interfaces : https://dev.java/learn/interfaces/
- Autowiring Symfony, pour comparer : https://symfony.com/doc/current/service_container/autowiring.html

## Pour aller plus loin (facultatif)

- Un constructeur qui demande `List<Notifier>` reçoit tous les beans de ce type, dans un ordre réglable par `@Order`. C'est l'équivalent des services taggés (`!tagged_iterator`) de Symfony.
- Lancez l'application en débogage depuis le Spring Boot Dashboard, avec un point d'arrêt dans le constructeur de `CartExpiration` : la pile d'appels montre le conteneur qui crée le bean.
