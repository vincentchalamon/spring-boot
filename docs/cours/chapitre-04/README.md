# Chapitre 4 - Persistance

[Plan du cours](../PLAN.md) > Chapitre 4

## En bref

- **Objectif** : enregistrer et relire une recette dans PostgreSQL, sans piège de performance.
- **Apport au projet** : le schéma versionné, l'entité `Recipe`, le repository et le service de lecture, testés contre un vrai PostgreSQL.
- **Phase** : semi-guidée. Des exemples pour la syntaxe et les API nouvelles seulement.
- **Durée indicative** : deux jours et demi d'effort.

## Fil rouge : la recette en base

1. étape 4.1 : le schéma, créé par Flyway, et le premier test qui démarre Spring avec une vraie base ;
2. étape 4.2 : l'entité `Recipe`, dont Hibernate vérifie la correspondance avec ce schéma ;
3. étape 4.3 : le repository et le service de lecture, sans requêtes en trop ;
4. étape 4.4 : des données de test lisibles et des tests indépendants.

À la fin du chapitre, aucun endpoint : la lecture par HTTP arrive au chapitre 5.

## Parallèle Symfony

| Symfony | Spring |
|---|---|
| Doctrine Migrations | Flyway |
| Doctrine ORM | JPA, avec Hibernate |
| `KernelTestCase` | `@SpringBootTest` |

L'analogie est bonne, avec deux différences de fond :

- **les migrations s'écrivent à la main**, en SQL : pas de `make:migration` qui les déduit des entités ;
- **le schéma vient en premier** : l'entité doit lui correspondre, et non l'inverse.

## Étapes

1. [Étape 4.1 - Migrations Flyway et premier test d'intégration](etape-4.1.md)
2. Étape 4.2 - Entité `Recipe`
3. Étape 4.3 - Repositories et transactions
4. Étape 4.4 - Données de test et isolation

## Mémo

- [Spring pour Symfony](../memo-spring.md) ;
- [tests](../memo-tests.md) ;
- [Maven](../memo-maven.md) ;
- [Java pour PHP](../memo-java-pour-php.md).
