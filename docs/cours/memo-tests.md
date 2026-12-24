# Mémo : JUnit et AssertJ pour un développeur PHPUnit

Aide-mémoire, complété au fil des chapitres. Détails et exemples : [étape 1.1](chapitre-01/etape-1.1.md).

Références officielles : https://docs.junit.org/current/user-guide/ et https://assertj.github.io/doc/

---

## Structure d'un test

```java
package com.example.shop.price;                      // même package que la classe testée

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class PriceTest {                                    // pas de public, pas d'extends ; nom en ...Test

    @Test
    void createsValidPrice() {                       // nom = comportement attendu
        Price price = new Price(12.5, "EUR");

        assertThat(price.getAmount()).isEqualTo(12.5);
    }
}
```

## Correspondances

| PHPUnit | JUnit + AssertJ |
|---|---|
| `extends TestCase` | rien |
| `#[Test]` ou `testXxx()` | `@Test` |
| `assertSame($expected, $actual)` | `assertThat(actual).isEqualTo(expected)` |
| `assertEquals` sur objets | `isEqualTo` (appelle `equals`) |
| `assertNotEquals` | `isNotEqualTo` |
| `assertTrue($x)` | `assertThat(x).isTrue()` |
| `assertStringContainsString` | `assertThat(s).contains("...")` |
| `expectException(Foo::class)` | `assertThatThrownBy(() -> ...).isInstanceOf(Foo.class)` |
| `expectExceptionMessage` | `.hasMessage("...")` ou `.hasMessageContaining("...")` |
| `phpunit.xml` | rien : Surefire trouve les classes `*Test` |
| `setUp()` | méthode `@BeforeEach` |
| `tearDown()` | méthode `@AfterEach` |
| `setUpBeforeClass()` | méthode `static` `@BeforeAll` |

JUnit crée une instance de la classe de test par méthode, comme PHPUnit. Un champ initialisé à sa déclaration (`private final ... = ...;`) est donc recréé pour chaque test : `@BeforeEach` ne sert que pour une mise en place en plusieurs instructions.

## Exceptions

```java
assertThatThrownBy(() -> new Price(-1, "EUR"))      // lambda : exécutée par AssertJ
        .isInstanceOf(IllegalArgumentException.class)
        .hasMessageContaining("Montant négatif");
```

Sans `() ->`, l'exception part avant l'assertion.

## Tests paramétrés

```java
@ParameterizedTest
@ValueSource(strings = {"-1", "-0.01"})              // un argument par cas
void rejectsNegative(String amount) { ... }

@ParameterizedTest
@CsvSource({"EUR, EURO", "USD, US_DOLLAR"})           // plusieurs arguments ; vide = null, '' = chaîne vide
void findsByCode(String code, Currency expected) { ... }

@ParameterizedTest
@EnumSource(Currency.class)                           // une fois par constante
void roundTrips(Currency currency) { ... }

@ParameterizedTest
@MethodSource("invalidTexts")                         // équivalent du dataProvider
void rejectsInvalid(String text) { ... }

static Stream<Arguments> invalidTexts() {
    return Stream.of(Arguments.of("12.50"), Arguments.of("abc EUR"));
}
```

Imports : `org.junit.jupiter.params.ParameterizedTest`, `org.junit.jupiter.params.provider.*Source`, `org.junit.jupiter.params.provider.Arguments`, `java.util.stream.Stream`.

## Assertions utiles

| Besoin | AssertJ |
|---|---|
| même `hashCode` | `assertThat(a).hasSameHashCodeAs(b)` |
| `toString` | `assertThat(a).hasToString("...")` |
| type de la cause | `.hasCauseInstanceOf(Foo.class)` |
| `BigDecimal` par valeur | `assertThat(a).isEqualByComparingTo("12.50")` |
| liste : contenu et ordre | `assertThat(list).containsExactly("a", "b")` |
| ensemble : contenu sans ordre | `assertThat(set).containsExactlyInAnyOrder("a", "b")` |
| vide | `assertThat(list).isEmpty()` |

Données partagées entre tests : une constante `private static final List<...> CATALOG = List.of(...)`. Elle ne tue aucun mutant PIT : la valeur à vérifier se construit dans le test.

## Tester une configuration

Détails : [étape 3.3](chapitre-03/etape-3.3.md). Un petit contexte Spring, sans `application.yaml` ni auto-configuration.

```java
class CartPropertiesTest {

    private final ApplicationContextRunner runner =
            new ApplicationContextRunner().withUserConfiguration(PropertiesConfiguration.class);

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

- Le contexte est vide : ni scan, ni auto-configuration, ni `application.yaml`.
- `PropertiesConfiguration` : porte l'annotation qui enregistre le record. Elle joue le rôle de la classe `*Application`, pour ce seul record.
- **Piège** : `withUserConfiguration(CartProperties.class)` échoue (`No qualifying bean of type 'java.time.Duration'`). Spring y cherche des beans au lieu de lire la configuration.
- Ajouter un service : `withUserConfiguration(PropertiesConfiguration.class, CartPolicy.class)`.
- Pourquoi pas `@SpringBootTest` pour un refus : le contexte échoue avant la méthode de test, qui n'est jamais exécutée.
- Valeur chargée : `.run(context -> assertThat(context.getBean(CartProperties.class).lifetime())...)`.
- Un démarrage raté ne lève pas d'exception : `assertThat(context).hasFailed()`.
- Imports : `org.springframework.boot.test.context.runner.ApplicationContextRunner`, `org.springframework.boot.context.properties.EnableConfigurationProperties`, `org.springframework.boot.context.properties.bind.validation.BindValidationException`.

## Test d'intégration

Détails : [étape 4.1](chapitre-04/etape-4.1.md). Toute l'application démarre, avec un vrai PostgreSQL.

```java
@SpringBootTest                                       // équivalent de KernelTestCase
@Import(TestcontainersConfiguration.class)            // fournit la base
class ShopApplicationIT {                             // nom en ...IT : lancé par Failsafe

    @Autowired
    private JdbcClient jdbcClient;                    // équivalent de la Connection de DBAL
}
```

```java
@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

    @Bean
    @ServiceConnection                                // donne l'adresse à Spring Boot
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(DockerImageName.parse("postgres:18"));
    }
}
```

- Dépendances, en `test` : `spring-boot-testcontainers`, `testcontainers-postgresql`.
- `jdbcClient.sql("...").query(String.class).list()` : lire une colonne. `.update()` : écrire.
- Contrainte violée : `DataIntegrityViolationException`.
- `*Test` : Surefire, `./mvnw test`, sans Docker. `*IT` : Failsafe, `./mvnw verify`, avec Docker.
- Un seul test d'intégration : `./mvnw verify -Dit.test='ShopApplicationIT#createsTables' -DskipPitest`.
- **Piège** : `Failed to configure a DataSource` dans un test signifie souvent que `@Import` manque.

## Couverture et mutation

Détails : [étape 2.2](chapitre-02/etape-2.2.md).

- **Couvert** (JaCoCo) : exécuté par au moins un test. Une branche : une issue (vraie ou fausse) d'une condition ; `a || b` en compte 4.
- **Tué** (PIT) : la modification du code fait échouer au moins un test.
- Rapports : `target/site/jacoco/index.html`, `target/pit-reports/index.html`.
- PIT seul : `./mvnw test-compile pitest:mutationCoverage` ; build sans PIT : `./mvnw verify -DskipPitest`.

Lexique PIT : ce que le code fait maintenant, et le test qui manque.

- `changed conditional boundary` : `<` devient `<=` (ou l'inverse). Il manque un test à la borne exacte.
- `replaced equality check with false` : une condition ne refuse plus rien. Il manque un cas refusé par elle seule.
- `replaced equality check with true` : une condition refuse tout. Il manque un cas valide qui passe par là.
- `replaced return value with ""` (ou `true`, `null`, `0`) : la méthode renvoie une valeur fixe. Son résultat n'est vérifié par aucune assertion.
- `removed call to ...` : un appel est supprimé. Son effet n'est vérifié par aucun test.

Une condition `a || b || c` n'est vraiment testée que si, pour chacune, un cas est refusé par elle seule.

## Lancer les tests

- tous : `./mvnw test` ;
- un seul : `./mvnw test -Dtest='PriceTest#parsesText'` (comme `--filter`) ;
- VSCode : triangle vert dans la marge, ou vue "Testing" (icône de fiole).
