# Exercice 1 — Carte interactive des lieux utiles à Abidjan

Projet JavaScript — Licence 2 MIAGE — Institut Universitaire d'Abidjan

Application Web qui affiche sur une carte interactive (Leaflet + OpenStreetMap)
des lieux utiles des communes de **Cocody** et **Yopougon** : établissements
d'enseignement, bibliothèques, centres de santé et gares.

## Comment lancer le projet

Le fichier `lieux.json` est chargé avec `fetch()`, qui **ne fonctionne pas**
en double-cliquant sur `index.html` (protocole `file://` bloqué par les
navigateurs). Il faut un **serveur HTTP local**. Au choix :

### Option A — Python (souvent déjà installé)

```bash
cd exercice1-carte-abidjan
python -m http.server 8000
```

Puis ouvrir dans le navigateur : <http://localhost:8000>

### Option B — Node.js

```bash
cd exercice1-carte-abidjan
npx serve .
```

ou

```bash
npx http-server -p 8000
```

### Option C — VS Code

Installer l'extension **Live Server**, clic droit sur `index.html` →
*Open with Live Server*.

## Fonctionnalités

| Fonctionnalité | Détail |
| --- | --- |
| Carte interactive | centrée sur Abidjan, zoom et déplacement (Leaflet + tuiles OpenStreetMap, attribution visible) |
| Marqueurs | un par lieu, colorés selon la catégorie ; au clic : nom, catégorie et commune |
| Recherche par nom | instantanée, partielle, insensible à la casse |
| Filtres combinés | commune + catégorie + texte libre cumulables |
| Liste des résultats | synchronisée avec les marqueurs ; au clic : la carte se centre sur le lieu et ouvre sa fiche |
| Réinitialisation | restaure tous les marqueurs, vide les filtres, remet la vue initiale |
| Aucun résultat | message explicite + marqueurs retirés |
| **Extension** « Autour de moi » | géolocalisation : lieux dans un rayon de 2 km ; recherche et filtres toujours utilisables si refus |

## Scénario de démonstration (celui du sujet)

1. Choisir la commune **Yopougon**
2. Choisir la catégorie **Santé**
3. Taper `centre` dans la recherche
4. → seul le *Centre Hospitalier Universitaire (CHU) de Yopougon* reste affiché,
   sur la carte **et** dans la liste.
5. Cliquer sur le résultat : la carte se centre sur le lieu et ouvre sa fiche.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | structure de la page (formulaire, conteneur carte, liste) |
| `style.css` | présentation (couleurs, disposition, responsive) |
| `app.js` | toute la logique (fetch, filtrage, événements, synchronisation) |
| `lieux.json` | les 10 lieux : `id`, `nom`, `categorie`, `commune`, `latitude`, `longitude` |

## Données

Les coordonnées GPS ont été relevées sur OpenStreetMap. Pour ajouter ou
corriger un lieu, modifier uniquement `lieux.json` : les listes déroulantes
des filtres (communes et catégories) sont générées automatiquement à partir
des données.
