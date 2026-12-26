# Cahier des charges - Obi-Wan Quinoa

Source : [document Google](https://docs.google.com/document/d/1irAff33tif4fMpIenng3vgoz9uUJfL7yQraFD3tQe1E/edit?usp=sharing). Cette page en est le résumé de référence pour le cours, avec le périmètre retenu.

## Vision

Gestionnaire de recettes sur Android, à terme adossé à une API. L'ajout et la modification des recettes passeront par l'API, réservés aux administrateurs authentifiés.

**Périmètre du cours : l'API REST uniquement.** L'application Android est développée à part par Claude, dans `front/`. Elle s'adapte à l'API, jamais l'inverse.

### Feuille de route

1. Application Android autonome : recettes et photos embarquées, aucune connexion nécessaire.
2. API déployée : l'application y lit les recettes. Les recettes embarquées restent, en secours.
3. Administration : ajout, modification et suppression des recettes dans l'API. À rapprocher de l'étape 2 : c'est elle qui évite de publier une nouvelle version pour chaque recette.

## Recette

| Champ | Notes |
|---|---|
| Titre | obligatoire |
| Type de repas | dessert, plat, accompagnement, etc. (liste fermée) |
| Régimes | zéro, un ou plusieurs : vegan, sans gluten, etc. (liste fermée, valeurs combinables) |
| Rendement | nombre de portions |
| Calories par portion | |
| Contenant de cuisson | ex. moule à cake, cocotte |
| Température du four | optionnelle, en °C |
| Ingrédients | liste ordonnée ; nom + précision optionnelle ("bien mûres", "pour le décor") + quantité optionnelle ("sel, poivre"). Quantité = valeur numérique + unité (liste fermée ci-dessous) |
| Étapes | liste ordonnée ; une étape peut avoir une durée (minuteur côté front). Le texte ne contient pas de quantité (voir ci-dessous) |
| Conseils | optionnels, texte libre : conservation, variantes, préparation à l'avance |
| Image | une image par recette, avec son crédit (auteur, licence, source) quand elle vient d'ailleurs |
| Recommandée | choisie par l'administrateur ; mise en avant dans la liste |

Pourquoi pas de quantité dans le texte d'une étape : le texte est libre, elle ne suivrait pas les portions. Le front affiche les quantités à côté du texte.

Une température est permise dans une étape (certaines recettes en ont deux). Elle s'écrit "180 °C" : le front la reconnaît et la convertit en °F.

### Unités

- **Mesurables** : gramme, millilitre, cuillère à café (5 ml), cuillère à soupe (15 ml). Les multiples (kg, l, cl) et les unités US (cup, oz, lb) sont des formats d'affichage du front.
- **Non convertibles** : pièce, pincée, gousse, brin, branche, feuille, tranche, botte, sachet, pot.
- **Exclues** (imprécises ou variables) : verre, tasse, poignée, filet, noix, trait, boîte. Utiliser une mesure, ou une quantité absente avec une précision.

Liste définitive fixée à l'étape 1.2 du cours ; elle peut s'enrichir (ajout de valeur non cassant).

## Fonctionnalités

### Liste des recettes - API
- Paginée.
- Filtrable par type, régime, calories, recettes recommandées.
- Recherche libre : titre, ingrédients, contenant, etc.

### Consultation d'une recette - API
- Toutes les informations de la recette, quantités structurées en unités canoniques.
- L'adaptation au **nombre de portions** et la conversion **métrique / US** (cups, oz, °F pour la température du four) sont faites par le **front**, car elles doivent fonctionner hors-ligne.

### "Dans mon frigo" - API
- Filtrer les recettes réalisables avec une liste d'ingrédients disponibles.
- Planifié comme bilan final du cours (bilan 3) ; règles précises (correspondance des noms, ingrédients sans quantité comme "sel, poivre") définies au démarrage du bilan.

### Administration - API
- Réservée aux administrateurs authentifiés.
- Ajout, modification, suppression d'une recette (formulaire unique côté front).
- Autocomplétion de certains champs (type, régime, contenant de cuisson déjà utilisé).
- Suppression avec confirmation (côté front).

## Front (hors du cours)

Application Android, en lecture seule et sans compte. Pas de version web ni ordinateur.

### Inclus
- Recettes et photos embarquées dans l'application (`front/recipes/`) : tout fonctionne sans connexion.
- Liste : défilement infini, retour en haut, recherche, filtres (recommandées, type, régime, saison, durée, calories).
- Recette : toutes ses informations, dont sa durée, adaptation aux portions.
- Recette en PDF ou imprimée, par l'aperçu d'Android.
- Mode cuisine : une étape à la fois avec ses quantités, liste des étapes, écran allumé.
- Minuteurs simultanés, sonores et visuels, visibles dans toute l'application.
- Favoris, gardés sur l'appareil.
- Réglages, gardés sur l'appareil : unités (métrique ou US) et thème (automatique, clair, sombre).

### Règles d'affichage
- En US : g vers oz ou lb, ml vers cup, °C vers °F. Pas de conversion de g vers cup : elle dépend de la densité de chaque ingrédient.
- Changer les portions ne change ni le contenant ni les durées : la fiche le signale.
- Durée : le temps de recette va jusqu'au dernier geste, repos en cours de recette compris. L'attente finale (refroidir, prendre au frais) est affichée à part, avec le total. Dans le filtre, l'utilisateur choisit de la compter (par défaut) ou non.
- La saison ne sert qu'au filtre : elle n'est pas affichée sur la recette.

### Exclu
- Version web ou ordinateur, administration, "Dans mon frigo", traduction, publication sur les stores, iOS.

### Diffusion
- APK Android signé, ajouté à chaque release GitHub et installé à la main.

## Idées futures

- **MCP** : un agent IA accède à l'application pour proposer des améliorations de recettes ou en ajouter. Chapitre bonus du cours.
