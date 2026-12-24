# Chapitre 3 - Fondamentaux Spring Boot

[Plan du cours](../PLAN.md) > Chapitre 3

## En bref

- **Objectif** : transformer le projet Maven pur en application Spring Boot, et comprendre ce que Spring fait de vos classes (conteneur, configuration, environnement local).
- **Apport au projet** : l'application qui portera l'API et PostgreSQL démarré en une commande. Le conteneur et la configuration typée s'apprennent en sandbox : rien dans l'API n'en a encore besoin.
- **Phase** : semi-guidée. Des exemples pour la syntaxe et les API nouvelles seulement ; le travail sur le projet se fait sans modèle complet.
- **Durée indicative** : deux jours d'effort.

## Ce qui change avec la phase semi-guidée

- La théorie reste, mais les exemples ne couvrent plus chaque exercice : ils montrent une API nouvelle, à vous de la transposer.
- Les sous-étapes donnent l'objectif et le résultat attendu, plus le pas-à-pas.
- La documentation officielle devient votre premier réflexe ; les liens sont fournis.
- Si une sous-étape bloque plus de 20 min : demandez un indice en session, c'est prévu.

## Fil rouge : l'application

Chaque étape apporte une brique, au projet ou en sandbox :

1. étape 3.1 : l'application démarre, `GET /actuator/health` renvoie `UP` ;
2. étape 3.2, en sandbox : une mini-application de minuteurs de cuisine, ses beans injectés par constructeur et un test unitaire sans Spring ;
3. étape 3.3, dans le même sandbox : la configuration est typée et validée au démarrage ;
4. étape 3.4 : PostgreSQL démarre avec l'application (Docker Compose), `health` inclut l'état de la base. La 3.1 se contente du endpoint par défaut ; la configuration d'Actuator (exposition, contenu de `health`) se fait ici.
5. étape 3.5 : chaque release GitHub contient un JAR exécutable à la bonne version.

Pourquoi un sandbox en 3.2 et 3.3 : l'adaptation aux portions est faite par le front (cahier des charges), et l'API n'a besoin d'un service qu'avec la persistance (4.3). Le premier `@SpringBootTest` du projet arrive en 4.1, avec la base de test (Testcontainers) ; la 3.3 teste sa configuration avec `ApplicationContextRunner`, dans le sandbox.

## Parallèle Symfony

Spring Boot joue le rôle de Symfony + Flex : conteneur, auto-configuration, conventions. Deux différences de fond, détaillées en 3.1 et 3.2 :

- le serveur HTTP est **dans** l'application (Tomcat embarqué), pas devant (nginx + PHP-FPM) ;
- le processus est **long** : les beans vivent entre les requêtes, contrairement au cycle requête-réponse isolé de PHP.

## Étapes

1. [Étape 3.1 - Initialiser l'application](etape-3.1.md)
2. [Étape 3.2 - Conteneur IoC et injection de dépendances](etape-3.2.md)
3. [Étape 3.3 - Configuration](etape-3.3.md)
4. [Étape 3.4 - Docker Compose et Actuator](etape-3.4.md)
5. Étape 3.5 - Release GitHub (rédigée après la 3.4)

## Mémo

- [Java pour PHP](../memo-java-pour-php.md) ;
- [Spring pour Symfony](../memo-spring.md) ;
- [Maven](../memo-maven.md) ;
- [tests](../memo-tests.md).
