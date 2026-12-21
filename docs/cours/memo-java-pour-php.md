# Mémo : Java pour un développeur PHP

Aide-mémoire de syntaxe, complété au fil des chapitres. Chaque section met en regard PHP et Java ; les exemples sont génériques (sans lien avec le code du projet).

Sections : [Fichier et programme](#fichier-et-programme) - [Variables et types](#variables-et-types) - [Chaînes](#chaînes) - [Opérateurs et comparaisons](#opérateurs-et-comparaisons) - [Contrôle de flux](#contrôle-de-flux) - [Tableaux](#tableaux) - [Méthodes](#méthodes) - [Classes et objets](#classes-et-objets) - [Exceptions](#exceptions) - [Égalité et affichage d'un objet](#égalité-et-affichage-dun-objet) - [Enums](#enums) - [Records](#records) - [BigDecimal](#bigdecimal) - [Nullité](#nullité) - [Collections](#collections) - [Streams](#streams)

Référence officielle : [Learn Java (dev.java)](https://dev.java/learn/) et [The Java Tutorials](https://docs.oracle.com/javase/tutorial/).

---

## Fichier et programme

| PHP | Java |
|---|---|
| `<?php` en tête de fichier | rien |
| `namespace App\Weather;` | `package com.example.weather;` (en minuscules, reflète l'arborescence des répertoires) |
| `use App\Weather\City;` | `import com.example.weather.City;` |
| `use function App\Helper\format;` | `import static com.example.Helper.format;` |
| `fn() => new City('Lille')` | `() -> new City("Lille")` (lambda, voir étape 1.3) |
| `City::class` | `City.class` |
| plusieurs classes par fichier possibles | une classe `public` par fichier, nommée comme le fichier |
| code au niveau racine du script | méthode `main` (voir ci-dessous) |
| `php script.php` | `java Script.java` (direct) ou `javac` puis `java` (voir [étape 0.1](chapitre-00/etape-0.1.md), cycle B) |
| `fwrite(STDERR, "...")` | `System.err.println("...")` |
| `exit(1);` | `System.exit(1);` |

```java
package com.example.weather;

import java.util.List;

public class Weather {

    public static void main(String[] args) {
        System.out.println("Bonjour");
    }
}
```

Forme compacte (Java 25, scripts uniquement, sans `package`) :

```java
void main() {
    IO.println("Bonjour");
}
```

## Variables et types

Java est **statiquement typé** : chaque variable a un type fixé à la compilation.

```java
int count = 3;                 // type avant le nom, pas de $
String city = "Lille";
var temperature = 21.5;        // type déduit (double) ; reste un double pour toujours
final int max = 10;            // non réaffectable (proche d'une constante locale)
```

| PHP | Java | Remarque |
|---|---|---|
| `int` | `int` (32 bits), `long` (64 bits, suffixe `L` : `3L`) | `int` de PHP = 64 bits = `long` Java |
| `float` | `double` | `float` Java existe mais n'est presque jamais utilisé |
| `bool` | `boolean` | `true` / `false` |
| `string` | `String` (objet, majuscule) | |
| caractère = chaîne d'un caractère | `char` : `'a'` (apostrophes) | `'abc'` ne compile pas |
| `null` | `null` | uniquement pour les objets : un `int` ne peut pas être `null` |
| `?int` | `Integer` (type "enveloppe", *wrapper*) | voir chapitre 1 |
| `array` | tableaux, `List`, `Map`, `Set` | voir [Tableaux](#tableaux) et chapitre 1 |

Types **primitifs** (`int`, `long`, `double`, `boolean`, `char`...) : valeur brute, minuscule, jamais `null`. Tout le reste est **objet** (type en majuscule) et peut être `null`.

## Chaînes

```java
String name = "Vincent";
String greeting = "Bonjour " + name + " !";      // concaténation : +
String formatted = "%s a %d ans".formatted(name, 42);   // équivalent de sprintf
int size = name.length();                        // méthode : parenthèses
String upper = name.toUpperCase();
boolean same = name.equals("Vincent");           // comparaison de contenu : equals, jamais ==
String text = """
        Bloc de texte
        sur plusieurs lignes
        """;                                     // équivalent du heredoc (Java 15+)
```

| PHP | Java |
|---|---|
| `"Bonjour $name"` (interpolation) | pas d'interpolation : `+` ou `.formatted(...)` |
| `strlen($s)` | `s.length()` |
| `strtoupper($s)` | `s.toUpperCase()` |
| `str_contains($s, 'x')` | `s.contains("x")` |
| `$a === $b` | `a.equals(b)` |
| `$s === ''` | `s.isEmpty()` (ou `s.isBlank()` pour ignorer les espaces) |
| `explode(' ', $s)` | `s.split(" ")` : renvoie un `String[]` ; l'argument est une **expression régulière** |
| `(float) $s` | `Double.parseDouble(s)` : lance `NumberFormatException` si `s` n'est pas un nombre ; point décimal uniquement |
| `(int) $s` | `Integer.parseInt(s)` : idem |

## Opérateurs et comparaisons

| PHP | Java | Remarque |
|---|---|---|
| `$a . $b` | `a + b` | sur des `String` |
| `$a == $b` (avec conversion) | n'existe pas | Java ne convertit jamais implicitement `"1"` en `1` |
| `$a === $b` sur des scalaires | `a == b` sur des primitifs | `int`, `double`, `boolean`, `char` |
| `$a == $b` sur des objets (mêmes valeurs) | `a.equals(b)` | |
| `$a === $b` sur des objets (même instance) | `a == b` sur des objets | **piège** : `==` sur deux `String` compare les instances |
| `intdiv(7, 2)` | `7 / 2` | entre deux entiers, `/` est une division **entière** (`3`) |
| `7 / 2` | `7 / 2.0` | `3.5` |
| `$x ?? 'défaut'` | pas d'opérateur ; voir `Optional` (chapitre 1) ou `Objects.requireNonNullElse(x, "défaut")` | |
| `$c ? 'a' : 'b'` | `c ? "a" : "b"` | identique |
| `&&`, `\|\|`, `!` | `&&`, `\|\|`, `!` | identique ; pas de `and` / `or` |

## Contrôle de flux

```java
if (count > 10) {
    System.out.println("beaucoup");
} else if (count > 0) {
    System.out.println("un peu");
} else {
    System.out.println("aucun");
}

for (int i = 0; i < 3; i++) {             // for classique, comme en PHP
    System.out.println(i);
}

for (String city : cities) {              // foreach ($cities as $city)
    System.out.println(city);
}

while (count > 0) {
    count--;
}

String label = switch (day) {             // switch expression, proche de match() en PHP 8
    case "samedi", "dimanche" -> "week-end";
    default -> "semaine";
};
```

La condition d'un `if` doit être un `boolean` : `if (count)` ou `if (name)` ne compilent pas (pas de "truthy" comme en PHP). Écrire `if (count > 0)`, `if (name != null && !name.isEmpty())`.

## Tableaux

Taille fixe, rarement utilisés directement (on préfère `List`, chapitre 1), mais `main` en reçoit un.

```java
String[] cities = {"Lille", "Lyon"};
String first = cities[0];                 // indice hors limites : ArrayIndexOutOfBoundsException
int size = cities.length;                 // champ, sans parenthèses
```

| PHP | Java |
|---|---|
| `count($tab)` | `tab.length` (tableau), `list.size()` (collection) |
| `$tab[] = 'x';` | impossible sur un tableau (taille fixe) ; `list.add("x")` sur une `List` |
| `$argv[0]` = nom du script | `args[0]` = **premier argument** |

## Méthodes

```java
public class Calculator {

    public int add(int a, int b) {        // visibilité, type de retour, nom, paramètres typés
        return a + b;
    }

    public static double half(double value) {   // static : appel sans instance
        return value / 2;
    }

    public void log(String message) {     // void : ne renvoie rien
        System.out.println(message);
    }
}
```

| PHP | Java |
|---|---|
| `public function add(int $a, int $b): int` | `public int add(int a, int b)` (le type de retour est **avant** le nom) |
| `$calc->add(1, 2)` | `calc.add(1, 2)` |
| `Calculator::half(3)` | `Calculator.half(3)` |
| paramètre par défaut `int $b = 0` | n'existe pas ; écrire une **surcharge** : deux méthodes de même nom, paramètres différents |
| arguments nommés | n'existent pas |

## Classes et objets

```java
public class City {

    private final String name;            // propriété (champ) ; final = non réaffectable après construction
    private int population;

    public City(String name, int population) {   // constructeur : même nom que la classe, pas de type de retour
        this.name = name;
        this.population = population;
    }

    public String getName() {
        return name;                       // this. facultatif quand il n'y a pas d'ambiguïté
    }
}

City lille = new City("Lille", 236_000);   // _ autorisé dans les nombres pour la lisibilité
String n = lille.getName();
```

| PHP | Java |
|---|---|
| `__construct(...)` | méthode du même nom que la classe |
| promotion de propriétés `public function __construct(private string $name)` | n'existe pas sur une classe ; voir `record` (chapitre 1, étape 1.2) |
| `$this->name` | `this.name` |
| `readonly` | `final` sur le champ |
| `extends`, `implements` | identiques |
| `abstract`, `interface` | identiques |
| `#[\Override]` (PHP 8.3) | `@Override` : le compilateur refuse la méthode si elle ne redéfinit rien |
| `final class` | `final class` |
| visibilité par défaut : `public` | sans mot-clé : visibilité *package* (accessible dans le même package uniquement) |

## Exceptions

```java
try {
    int value = Integer.parseInt("abc");          // équivalent de (int) "abc", mais qui échoue
} catch (NumberFormatException e) {
    System.out.println("Pas un nombre : " + e.getMessage());
} finally {
    System.out.println("toujours exécuté");
}

throw new IllegalArgumentException("La quantité doit être positive");
```

`NumberFormatException` hérite d'`IllegalArgumentException` : un `catch (IllegalArgumentException e)` attrape les deux.

Proche de PHP. Différence majeure : les exceptions **vérifiées** (*checked*, dérivées d'`Exception` hors `RuntimeException`) doivent être soit attrapées, soit déclarées dans la signature (`throws IOException`), sinon le code ne compile pas. Détails au chapitre 1.

## Égalité et affichage d'un objet

En PHP, `==` compare les propriétés de deux objets. En Java, il faut redéfinir les trois méthodes héritées d'`Object` (voir [étape 1.0](chapitre-01/etape-1.0.md), cycle B).

```java
@Override                                   // #[\Override] en PHP 8.3
public boolean equals(Object other) {       // paramètre Object, signature imposée
    if (this == other) {
        return true;
    }
    if (!(other instanceof City city)) {    // instanceof avec variable : city est déjà typée
        return false;
    }

    return population == city.population && name.equals(city.name);
}

@Override
public int hashCode() {
    return Objects.hash(name, population);  // mêmes champs que equals (import java.util.Objects)
}

@Override
public String toString() {                  // __toString()
    return name + " (" + population + ")";
}
```

| Méthode | Par défaut | Règle |
|---|---|---|
| `equals` | identité (`==`) | comparer les champs ; `Double.compare(a, b) == 0` pour un `double` |
| `hashCode` | lié à l'identité | égaux selon `equals` : même `hashCode` |
| `toString` | `City@6379eb` | texte lisible |

À l'étape 1.2, un `record` génère ces trois méthodes.

## Enums

Voir [étape 1.2](chapitre-01/etape-1.2.md), cycle A.

```java
public enum Currency {
    EURO("EUR"),                          // constante construite avec un argument
    US_DOLLAR("USD");                     // ; après la dernière constante

    private final String code;

    Currency(String code) {               // constructeur privé d'office
        this.code = code;
    }

    public String code() {
        return code;
    }
}
```

| PHP 8.1 | Java |
|---|---|
| `case Euro;` | `EURO,` |
| `enum Suit: string` (backed) | un champ + un constructeur |
| `Suit::cases()` | `Suit.values()` |
| `Suit::from('H')` | méthode statique écrite à la main (`fromCode`) |
| `Suit::Hearts->name` | `Suit.HEARTS.name()` |
| `match` incomplet : erreur à l'exécution | expression `switch` incomplète : erreur de compilation (pas une instruction `switch`) |

`valueOf("EURO")` cherche par **nom** de constante. Comparer deux constantes : `==`.

## Records

```java
public record Point(int x, int y) {       // champs private final, constructeur, x(), y(), equals, hashCode, toString

    public Point {                        // constructeur compact : valider, normaliser
        if (x < 0) {
            throw new IllegalArgumentException("x négatif : " + x);
        }
        y = Math.abs(y);                  // réaffecter le paramètre ; jamais this.y = ...
    }
}

Point p = new Point(1, 2);
int x = p.x();                            // accesseur sans get
```

PHP le plus proche : `final readonly class Point { public function __construct(public int $x, public int $y) {} }`.

## BigDecimal

| Opération | Java |
|---|---|
| créer | `new BigDecimal("0.1")` (jamais depuis un `double`) |
| `+`, `-`, `*` | `a.add(b)`, `a.subtract(b)`, `a.multiply(b)` |
| signe | `a.signum()` : `-1`, `0`, `1` |
| comparer la valeur | `a.compareTo(b) == 0` |
| `equals` | valeur **et** échelle : `1.0` différent de `1.00` |
| retirer les zéros | `a.stripTrailingZeros()` (`100` devient `1E+2`) |
| afficher | `a.toPlainString()` |
| fixer l'échelle | `a.setScale(2)` (`ArithmeticException` s'il faut arrondir) |

## Nullité

```java
@NullMarked                               // package-info.java : rien n'est nul par défaut
package com.example.shop.price;

import org.jspecify.annotations.NullMarked;
```

| PHP | Java (JSpecify) |
|---|---|
| `string $x` | `String x` dans un package `@NullMarked` |
| `?string $x` | `@Nullable String x` |
| vérifié par le moteur | annotations seules : vérifiées par l'outillage (NullAway, chapitre 2) |

À l'exécution : `Objects.requireNonNull(x, "x")` lance `NullPointerException("x")`. Convention : `null` interdit donne `NullPointerException`, valeur invalide donne `IllegalArgumentException`.

## Collections

Voir [étape 1.3](chapitre-01/etape-1.3.md), cycle A.

| PHP | Java | Implémentation courante |
|---|---|---|
| `['a', 'b']` | `List<String>` | `ArrayList` |
| `['a' => 1]` | `Map<String, Integer>` | `HashMap` |
| `array_unique(...)` | `Set<String>` | `HashSet` |

Panorama, par interface (`java.util`) :

| Interface | Implémentation | Particularité |
|---|---|---|
| `List` | `ArrayList` | ordonnée, indexée : le choix par défaut |
| `Set` | `HashSet` | sans ordre garanti |
| `Set` | `LinkedHashSet` | garde l'ordre d'insertion |
| `Set` | `TreeSet` | trié (ordre naturel ou `Comparator`) |
| `Set` | `EnumSet` | pour des constantes d'enum, très compact |
| `Map` | `HashMap` | sans ordre garanti |
| `Map` | `LinkedHashMap` | garde l'ordre d'insertion |
| `Map` | `TreeMap` | trié par clé |
| `Map` | `EnumMap` | clés d'enum |
| `Deque` | `ArrayDeque` | pile ou file (rare dans une API) |

`Map` n'est pas une `Collection` : elle se parcourt par `keySet()`, `values()` ou `entrySet()`. `Arrays` et `Collections` ne sont pas des collections, mais des classes utilitaires (`Arrays.asList`, `Collections.sort`...).

| Création | Modifiable ? |
|---|---|
| `List.of("a", "b")` | non, et refuse `null` : le choix par défaut |
| `List.copyOf(other)` | non : copie défensive |
| `new ArrayList<>(other)` | oui |
| `Arrays.asList("a", "b")` | taille fixe : à éviter |
| `Set.of(...)`, `Map.of(...)` | non ; refusent `null` et les doublons |
| `new HashSet<>(other)`, `new HashMap<>(other)` | oui |

```java
List<String> names = new ArrayList<>();   // déclarer avec l'interface, diamant <>
var stock = new HashMap<String, Integer>(); // var : variables locales seulement, type fixé
stock.getOrDefault("café", 0);           // get sur une clé absente : null
```

Valeur optionnelle : `@Nullable` pour un champ, un composant ou un paramètre ; `Optional<T>` seulement comme type de retour.

## Streams

```java
List<String> result = words.stream()
        .filter(w -> w.startsWith("p"))     // array_filter ; lambda = fn($w) => ...
        .map(String::toUpperCase)           // array_map ; référence de méthode
        .toList();                          // opération terminale, liste non modifiable

Map<String, Long> counts = words.stream()
        .collect(Collectors.groupingBy(w -> w.toLowerCase(Locale.ROOT), Collectors.counting()));

Set<String> duplicates = counts.entrySet().stream()
        .filter(e -> e.getValue() > 1)
        .map(Map.Entry::getKey)
        .collect(Collectors.toSet());

String first = words.stream().findFirst().orElse("aucun");  // Optional, orElse = ??
```

- Rien n'est calculé sans opération terminale (`toList`, `collect`, `findFirst`, `count`).
- Un stream ne sert qu'une fois.
- `toLowerCase(Locale.ROOT)` pour comparer des textes destinés à la machine.

Text block (heredoc) :

```java
String menu = """
    Entrée
    Dessert
    """;
```
