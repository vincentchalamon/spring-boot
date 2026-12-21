# Mémo : Spring pour un développeur Symfony

Aide-mémoire, complété au fil des chapitres. Exemples génériques, sans lien avec le code du projet.

Sections : [Beans](#beans) - [Injection](#injection) - [Plusieurs candidats](#plusieurs-candidats) - [Portée et état](#portée-et-état) - [Cycle de vie](#cycle-de-vie) - [Profils](#profils)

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

| Spring | Symfony |
|---|---|
| `@Primary` | alias de l'interface |
| `@Qualifier("nom")` | `#[Target]`, argument nommé |
| `@Profile("dev")` | `when@dev:` |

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
