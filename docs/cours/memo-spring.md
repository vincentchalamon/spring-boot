# Mémo : Spring pour un développeur Symfony

Aide-mémoire, complété au fil des chapitres. Exemples génériques, sans lien avec le code du projet.

Sections : [Beans](#beans) - [Injection](#injection) - [Plusieurs candidats](#plusieurs-candidats) - [Nom d'un bean](#nom-dun-bean) - [Portée et état](#portée-et-état) - [Cycle de vie](#cycle-de-vie) - [Profils](#profils) - [Configuration](#configuration) - [Sources et priorité](#sources-et-priorité) - [Base de données en dev](#base-de-données-en-dev) - [Actuator](#actuator)

Référence officielle : [Spring Framework, le conteneur](https://docs.spring.io/spring-framework/reference/core/beans.html) et [Spring Boot](https://docs.spring.io/spring-boot/4.2/reference/index.html).

---

## Beans

| Spring | Symfony |
|---|---|
| bean | service |
| `@Component`, `@Service`, `@Repository`, `@RestController` | classe de `src/` enregistrée par `resource: '../src/'` |
| `@Configuration` + méthode `@Bean` | service déclaré dans `services.yaml`, ou fabrique |
| scan du package de `@SpringBootApplication` | `resource:` de `services.yaml` |

- Rien n'est un bean sans annotation.
- Une classe du JDK ou d'une bibliothèque (`Clock`) se déclare par une méthode `@Bean`.

```java
@Configuration
public class AppConfiguration {

    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }
}
```

## Injection

Par constructeur, toujours. Avec un seul constructeur, aucune annotation n'est nécessaire.

```java
@Service
public class Greeter {

    private final Clock clock;

    public Greeter(Clock clock) {
        this.clock = clock;
    }
}
```

- À éviter : `@Autowired` sur un champ (pas de `final`, pas de `new` en test).
- `context.getBean(Greeter.class)` : seulement pour explorer dans `main`.
- Test unitaire : `new Greeter(Clock.fixed(instant, ZoneOffset.UTC))`, sans Spring.

## Plusieurs candidats

Deux beans du même type pour un paramètre : `required a single bean, but 2 were found`.

| Spring | Qui décide | Symfony |
|---|---|---|
| `@Primary` sur le bean | le bean | `#[AsAlias]` |
| `@Qualifier("nom")` sur le paramètre | le consommateur | `#[Autowire(service: '...')]` |
| `@Profile("dev")` sur le bean | l'environnement | `when@dev:` |

```java
@Service
@Primary
public class EmailMailer implements Mailer { ... }

@Service
public class Alerts {

    private final Mailer mailer;

    public Alerts(@Qualifier("consoleMailer") Mailer mailer) {
        this.mailer = mailer;
    }
}
```

- Sans `@Qualifier`, un consommateur reçoit le bean `@Primary`.
- `@Qualifier` l'emporte sur `@Primary`.
- Imports : `org.springframework.context.annotation.Primary`, `org.springframework.beans.factory.annotation.Qualifier`.

## Nom d'un bean

1. Nom explicite : `@Service("console")`, ou `@Bean("systemClock")` sur une méthode.
2. Sinon, nom de la classe sans package, minuscule au début : `ConsoleMailer` donne `consoleMailer`.
3. Exception : deux majuscules au début, nom inchangé. `SMSMailer` donne `SMSMailer`.
4. Méthode `@Bean` sans nom : le nom de la méthode (`clock()` donne `clock`).

- Symfony : identifiant par défaut = nom complet de la classe, donc unique. Spring : pas de package dans le nom, deux classes homonymes donnent une `ConflictingBeanDefinitionException` au démarrage.
- Le nom dans `@Qualifier` est une chaîne : une faute de frappe ou un renommage de classe casse l'injection au démarrage. Un nom explicite protège des renommages.

## Portée et état

| Portée | Instances | Symfony |
|---|---|---|
| `singleton` (défaut) | une par conteneur, toute la vie du processus | `shared: true`, mais sous PHP-FPM le conteneur meurt à chaque requête |
| `prototype` | une par injection | `shared: false` |

- Un singleton est utilisé par plusieurs threads en même temps : pas d'état modifiable, ou un état prévu pour (`AtomicInteger`, `ConcurrentHashMap`).
- Même problème que le mode worker de FrankenPHP.

## Cycle de vie

1. constructeur (injection) ;
2. `@PostConstruct` (`jakarta.annotation`, pas `javax.annotation`) ;
3. application prête (`Started ...`) ;
4. `@PreDestroy` à la fermeture du conteneur, non garanti en cas de crash.

## Profils

```java
@Service
@Profile("dev")
public class ConsoleMailer implements Mailer { ... }
```

- `@Profile("!dev")` : actif quand `dev` ne l'est pas.
- `@Profile` se place sur une classe ou sur une méthode `@Bean`.
- Plusieurs profils peuvent être actifs en même temps (`dev,demo`) : ce n'est pas un `APP_ENV` unique.
- Au lancement : `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`.
- Un fichier par profil : `application-dev.yaml`, lu en plus de `application.yaml` (fusion clé par clé, le profil l'emporte).
- Par variable d'environnement : `SPRING_PROFILES_ACTIVE=dev`.

## Configuration

Détails : [étape 3.3](chapitre-03/etape-3.3.md).

| Spring | Symfony |
|---|---|
| `application.yaml` | `config/packages/*.yaml`, `parameters:` |
| record `@ConfigurationProperties` | classe `Configuration` d'un bundle (`TreeBuilder`) |
| `@Value("${...}")` | `#[Autowire('%...%')]` |
| `${CART_LIFETIME:30m}` | `%env(CART_LIFETIME)%` |

**À retenir** : préférer un record `@ConfigurationProperties`, car ses valeurs sont validées au démarrage. `@Value` reste possible pour injecter un paramètre isolé, sans validation.

### `*Properties` ou `*Configuration`

- **`*Properties`** : porte et valide des **valeurs**. En Symfony : la classe `Configuration` d'un bundle (`TreeBuilder`).
- **`*Configuration`** : déclare des **beans**. En Symfony : `services.yaml`, ou la classe `Extension` d'un bundle.
- **Piège** : le mot "Configuration" n'a pas le même sens dans les deux mondes.
- La classe `*Application` est aussi une classe de configuration : `@SpringBootApplication` inclut `@Configuration`.

### Un record validé (à préférer)

```yaml
shop:
  cart:
    lifetime: 30m          # Duration : 30m, 2h, 45s, PT30M
    max-items: 50          # kebab-case dans le fichier
```

```java
@Validated
@ConfigurationProperties("shop.cart")
public record CartProperties(
        @NotNull @DurationMin(minutes = 5) Duration lifetime,
        @Positive int maxItems) {}       // camelCase dans le record
```

- Validation : `spring-boot-starter-validation` et `@Validated` ; sans `@Validated`, les contraintes sont ignorées.
- Une clé inconnue ou mal orthographiée est ignorée ; une clé absente donne `null` ou `0`. D'où `@NotNull`.
- Après la suppression d'un fichier de `src/main/resources` : `./mvnw clean`, sinon il reste dans `target/classes`.

### Enregistrer le record

`@ConfigurationProperties` décrit comment remplir le record. Elle n'en fait pas un bean : il faut une seconde annotation, sur une classe de configuration.

- `@ConfigurationPropertiesScan` : tous les records du package et de ses sous-packages. Le choix habituel, sur la classe `*Application`.
- `@EnableConfigurationProperties(CartProperties.class)` : ce record seulement. Utile dans un test ou une bibliothèque.
- **Piège** : ne pas déclarer le record par une méthode `@Bean`. Le `new` fixe les valeurs, et celles du fichier sont ignorées sans erreur.

### Une classe unique, en sections

Un record imbriqué par section du YAML, comme l'arbre d'une classe `Configuration` de bundle :

```java
@Validated
@ConfigurationProperties("shop")
public record ShopProperties(
        @NotNull @Valid Cart cart,
        @NotNull @Valid Shipping shipping) {

    public record Cart(@Positive int maxItems) {}

    public record Shipping(@Positive int maxWeight) {}
}
```

- Lecture d'une valeur : `properties.cart().maxItems()`.
- `@Valid` : valide aussi le record imbriqué, comme `#[Assert\Valid]`. Sans elle, `max-items: 0` est accepté.
- `@NotNull` : refuse une section absente. Sans elle, `shipping` vaut `null` et l'application démarre.
- Petite application : une classe unique suffit. Application qui grossit : une classe par fonctionnalité, pour qu'un service ne dépende que de sa configuration.

### Un paramètre isolé, sans record

`@Value` se mélange avec l'injection de beans, comme `#[Autowire(param: '...')]` :

```java
@Service
public class CartPolicy {

    private final Clock clock;
    private final int maxItems;

    public CartPolicy(Clock clock, @Value("${shop.cart.max-items}") int maxItems) {
        this.clock = clock;
        this.maxItems = maxItems;
    }
}
```

- Une clé absente fait échouer le démarrage.
- **Piège** : les contraintes (`@Positive`...) sont ignorées sur ce paramètre.
- La clé est répétée en chaîne dans chaque classe qui l'utilise.

## Sources et priorité

De la plus forte à la plus faible :

1. arguments : `./mvnw spring-boot:run -Dspring-boot.run.arguments=--shop.cart.max-items=7` ;
2. variables d'environnement : `SHOP_CART_MAXITEMS=7` ;
3. `application-{profil}.yaml` ;
4. `application.yaml`.

- Nom d'une variable : points en `_`, tirets supprimés, majuscules. `shop.cart.max-items` donne `SHOP_CART_MAXITEMS`.
- Toute propriété est surchargeable par une variable, sans `%env()%`.
- `./mvnw spring-boot:run -Dshop.cart.max-items=7` règle Maven, pas l'application.
- Pas de lecture de `.env` par défaut.
- En cas d'erreur, la ligne `Origin` donne la source de la valeur.

## Base de données en dev

Détails : [étape 3.4](chapitre-03/etape-3.4.md).

| Spring | Symfony |
|---|---|
| `spring-boot-starter-jdbc` | `doctrine/dbal` |
| driver JDBC, en `runtime` | extension `pdo_pgsql` |
| `spring.datasource.url`, `.username`, `.password` | `DATABASE_URL` |
| `spring-boot-docker-compose` | intégration Docker de la CLI |

- **`DataSource`** : le bean qui fournit les connexions, créé par l'auto-configuration.
- **Pool** (HikariCP) : 10 connexions au plus par défaut, ouvertes à la première utilisation, partagées entre les threads.
- `spring-boot:run` lance `docker compose up`, puis `stop` à l'arrêt. Si les conteneurs tournaient déjà, Spring Boot ne les arrête pas.
- L'adresse est lue dans le conteneur : pas de `spring.datasource.*` en dev, elles seraient ignorées.
- Hors dev (`java -jar`), Compose est absent du JAR : les propriétés `spring.datasource.*` viennent de variables d'environnement. Format de l'URL : `jdbc:postgresql://hote:5432/base`.
- **Piège** : avec un port libre (`ports: '5432'`), redémarrer la base change son port. Il faut relancer l'application.

| Commande | Effet |
|---|---|
| `docker compose port database 5432` | le port choisi sur la machine |
| `docker compose stop` | arrête la base, garde les données |
| `docker compose down -v` | supprime la base et ses données |

## Migrations (Flyway)

Détails : [étape 4.1](chapitre-04/etape-4.1.md).

| Doctrine Migrations | Flyway |
|---|---|
| `migrations/Version....php` | `src/main/resources/db/migration/V1__create_product.sql` |
| `doctrine_migration_versions` | `flyway_schema_history` |
| `doctrine:migrations:migrate` | automatique, au démarrage |

- Dépendances : `spring-boot-starter-flyway` et `flyway-database-postgresql`.
- Nom : `V`, version, **deux** underscores, description.
- Avec PostgreSQL, une migration en échec est entièrement annulée.
- Une migration mergée ne se modifie jamais : son empreinte est vérifiée à chaque démarrage. Ajoutez-en une nouvelle.
- Migration encore locale à corriger : `docker compose down -v`, puis relancez.
- **Piège** : `flyway-core` sans le starter ne fait rien, et sans erreur (Spring Boot 4).

## Actuator

Détails : [étape 3.4](chapitre-03/etape-3.4.md).

```yaml
management:
  endpoint:
    health:
      show-details: when-authorized    # never (défaut), when-authorized, always
  endpoints:
    web:
      exposure:
        include: health,info           # remplace la liste par défaut (health)
```

- `health` : `200` si tout est `UP`, `503` si un indicateur est `DOWN`.
- `show-components` : l'état de chaque indicateur. `show-details` : l'état et les détails.
- `/actuator/health/liveness` et `/readiness` : pour Kubernetes, sans tenir compte de la base.
- `info` : vide par défaut. Le goal `build-info` du `spring-boot-maven-plugin` y ajoute la version du projet.
- **Piège** : `include: "*"` expose tout. À éviter sur une API publique.
