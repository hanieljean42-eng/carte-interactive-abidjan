# Exercice 1 — Carte interactive des lieux utiles à Abidjan

Projet JavaScript — Licence 2 MIAGE — Institut Universitaire d'Abidjan

Application Web qui affiche sur une carte interactive (Leaflet + OpenStreetMap)
des lieux utiles des communes de Cocody et Yopougon : établissements
d'enseignement, bibliothèques, centres de santé et gares.


COMMENT LANCER LE PROJET

Le fichier lieux.json est chargé avec fetch() qui ne fonctionne pas en
double-cliquant sur index.html. Il faut un serveur HTTP local au choix :

Avec Python :

    python -m http.server 8000

puis ouvrir http://localhost:8000 dans le navigateur

Avec Node.js :

    npx serve .

Avec VS Code :

installer l'extension Live Server puis clic droit sur index.html
et choisir Open with Live Server


FONCTIONNALITÉS

- Carte interactive centrée sur Abidjan avec zoom et déplacement
- Un marqueur par lieu avec nom catégorie et commune affichés au clic
- Recherche par nom instantanée partielle et insensible à la casse
- Filtres par commune et par catégorie combinables avec la recherche
- Liste des résultats synchronisée avec les marqueurs de la carte
- Clic sur un résultat qui centre la carte sur le lieu et ouvre sa fiche
- Bouton réinitialiser qui vide les filtres et remet la vue initiale
- Message explicite quand la recherche ne renvoie aucun lieu
- Itinéraire en voiture depuis la position de l'utilisateur vers n'importe quel lieu
- Géolocalisation avec marqueur de position et tracé du chemin sur la carte
- Distance et durée du trajet affichées avec possibilité d'effacer l'itinéraire
- Interface moderne avec panneaux flottants translucides et marqueurs colorés par catégorie


SCÉNARIO DE DÉMONSTRATION

1. Choisir la commune Yopougon
2. Choisir la catégorie Santé
3. Taper centre dans la recherche
4. Seul le CHU de Yopougon reste affiché sur la carte et dans la liste
5. Cliquer sur le résultat pour centrer la carte et ouvrir la fiche du lieu


FICHIERS

- index.html : la structure de la page et toute la logique javascript
- style.css : la présentation
- lieux.json : les 10 lieux avec id nom categorie commune latitude longitude


NOTE SUR LA STRUCTURE

Le javascript est intégré directement dans la page html car les
messageries bloquent les fichiers js envoyés en pièce jointe pour des
raisons de sécurité. Cette intégration ne change rien au fonctionnement
de l'application.


DONNÉES

Les coordonnées GPS ont été relevées sur OpenStreetMap. Pour ajouter ou
corriger un lieu il suffit de modifier lieux.json car les listes déroulantes
des filtres sont générées automatiquement à partir des données.
