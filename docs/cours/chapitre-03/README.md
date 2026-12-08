# Chapitre 3 - Fondamentaux Spring Boot

[Plan du cours](../PLAN.md) > Chapitre 3

## En bref

- **Objectif** : transformer le projet Maven pur en application Spring Boot, et comprendre ce que Spring fait de vos classes (conteneur, configuration, environnement local).
- **Apport au projet** : l'application qui portera l'API, sa configuration typée, PostgreSQL démarré en une commande.
- **Phase** : semi-guidée. Des exemples pour la syntaxe et les API nouvelles seulement ; le travail sur le projet se fait sans modèle complet.
- **Durée indicative** : deux jours d'effort.

## Ce qui change avec la phase semi-guidée

- La théorie reste, mais les exemples ne couvrent plus chaque exercice : ils montrent une API nouvelle, à vous de la transposer.
- Les sous-étapes donnent l'objectif et le résultat attendu, plus le pas-à-pas.
- La documentation officielle devient votre premier réflexe ; les liens sont fournis.
- Si une sous-étape bloque plus de 20 min : demandez un indice en session, c'est prévu.

## Fil rouge : l'application

Chaque étape rapproche le projet d'une vraie application :

1. étape 3.1 : l'application démarre, `GET /actuator/health` renvoie `UP` ;
2. étape 3.2 : vos classes deviennent des beans, injectés par constructeur ;
3. étape 3.3 : la configuration est typée et validée au démarrage ;
4. étape 3.4 : PostgreSQL démarre avec l'application (Docker Compose), `health` inclut l'état de la base, premier test `@SpringBootTest`. La 3.1 se contente du endpoint par défaut ; la configuration d'Actuator (exposition, contenu de `health`) se fait ici.

## Parallèle Symfony

Spring Boot joue le rôle de Symfony + Flex : conteneur, auto-configuration, conventions. Deux différences de fond, détaillées en 3.1 et 3.2 :

- le serveur HTTP est **dans** l'application (Tomcat embarqué), pas devant (nginx + PHP-FPM) ;
- le processus est **long** : les beans vivent entre les requêtes, contrairement au cycle requête-réponse isolé de PHP.

## Étapes

1. [Étape 3.1 - Initialiser l'application](etape-3.1.md)
2. Étape 3.2 - Conteneur IoC et injection de dépendances (à rédiger)
3. Étape 3.3 - Configuration (à rédiger)
4. Étape 3.4 - Docker Compose et Actuator (à rédiger)

## Mémo

- [Java pour PHP](../memo-java-pour-php.md) ;
- [Maven](../memo-maven.md) ;
- [tests](../memo-tests.md).
