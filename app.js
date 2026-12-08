// Position de départ de la carte centrée sur abidjan
const vueInitiale = { centre: [5.34, -4.03], zoom: 12 };

// Tableau qui contiendra tous les lieux du fichier json
let tousLesLieux = [];

// Dictionnaire pour retrouver le marqueur de chaque lieu par son id
let marqueursParId = {};

// Crée la carte leaflet dans le div carte
const carte = L.map("carte").setView(vueInitiale.centre, vueInitiale.zoom);

// Ajoute le fond de carte openstreetmap avec son attribution visible
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(carte);

// Groupe qui contient les marqueurs pour pouvoir tous les effacer ensemble
const groupeMarqueurs = L.layerGroup().addTo(carte);

// Raccourcis vers les éléments html de la page
const champRecherche = document.getElementById("champ-recherche");
const selectCommune = document.getElementById("select-commune");
const selectCategorie = document.getElementById("select-categorie");
const listeResultats = document.getElementById("liste-resultats");
const messageAucunResultat = document.getElementById("message-aucun-resultat");
const messageErreur = document.getElementById("message-erreur");

// Charge les lieux du fichier json puis prépare la page
fetch("lieux.json")
  .then(function (reponse) {
    return reponse.json();
  })
  .then(function (lieux) {
    tousLesLieux = lieux;
    remplirListesDeroulantes(lieux);
    afficherLieux(lieux);
  })
  .catch(function () {
    messageErreur.hidden = false;
  });

// Remplit les deux listes déroulantes à partir des données
function remplirListesDeroulantes(lieux) {
  // Set élimine les doublons automatiquement
  const communes = new Set(
    lieux.map(function (lieu) {
      return lieu.commune;
    })
  );
  const categories = new Set(
    lieux.map(function (lieu) {
      return lieu.categorie;
    })
  );

  communes.forEach(function (commune) {
    ajouterOption(selectCommune, commune);
  });
  categories.forEach(function (categorie) {
    ajouterOption(selectCategorie, categorie);
  });
}

// Ajoute une option dans une liste déroulante
function ajouterOption(select, texte) {
  const option = document.createElement("option");
  option.value = texte;
  option.textContent = texte;
  select.appendChild(option);
}

// Affiche les lieux sur la carte et dans la liste en même temps
function afficherLieux(lieuxAffiches) {
  groupeMarqueurs.clearLayers();
  listeResultats.innerHTML = "";
  marqueursParId = {};
  messageAucunResultat.hidden = lieuxAffiches.length > 0;

  lieuxAffiches.forEach(function (lieu) {
    creerMarqueur(lieu);
    creerElementListe(lieu);
  });
}

// Crée le marqueur du lieu avec sa fiche qui s'ouvre au clic
function creerMarqueur(lieu) {
  const marqueur = L.marker([lieu.latitude, lieu.longitude]);

  marqueur.bindPopup(
    "<strong>" + lieu.nom + "</strong><br>" +
    "Catégorie : " + lieu.categorie + "<br>" +
    "Commune : " + lieu.commune
  );

  marqueur.addTo(groupeMarqueurs);
  marqueursParId[lieu.id] = marqueur;
}

// Crée une ligne cliquable dans la liste des résultats
function creerElementListe(lieu) {
  const li = document.createElement("li");

  const nom = document.createElement("span");
  nom.className = "nom-lieu";
  nom.textContent = lieu.nom;

  const infos = document.createElement("span");
  infos.className = "infos-lieu";
  infos.textContent = lieu.categorie + " — " + lieu.commune;

  li.appendChild(nom);
  li.appendChild(infos);

  // Clic sur un résultat centre la carte sur le lieu et ouvre sa fiche
  li.addEventListener("click", function () {
    carte.setView([lieu.latitude, lieu.longitude], 16);
    marqueursParId[lieu.id].openPopup();
  });

  listeResultats.appendChild(li);
}

// Filtre les lieux en combinant la recherche la commune et la catégorie
function appliquerFiltres() {
  // Le texte est nettoyé des espaces et mis en minuscules
  const texteRecherche = champRecherche.value.trim().toLowerCase();
  const communeChoisie = selectCommune.value;
  const categorieChoisie = selectCategorie.value;

  // Le filtre ne garde que les lieux qui passent les trois conditions
  const lieuxVisibles = tousLesLieux.filter(function (lieu) {
    const nomCorrespond = lieu.nom.toLowerCase().includes(texteRecherche);
    const communeCorrespond =
      communeChoisie === "" || lieu.commune === communeChoisie;
    const categorieCorrespond =
      categorieChoisie === "" || lieu.categorie === categorieChoisie;

    return nomCorrespond && communeCorrespond && categorieCorrespond;
  });

  afficherLieux(lieuxVisibles);
}

// Vide les filtres et remet tous les lieux et la vue de départ
function reinitialiser() {
  champRecherche.value = "";
  selectCommune.value = "";
  selectCategorie.value = "";
  afficherLieux(tousLesLieux);
  carte.setView(vueInitiale.centre, vueInitiale.zoom);
}

// L'événement input se déclenche à chaque frappe et change au choix d'une option
champRecherche.addEventListener("input", appliquerFiltres);
selectCommune.addEventListener("change", appliquerFiltres);
selectCategorie.addEventListener("change", appliquerFiltres);
document
  .getElementById("btn-reinitialiser")
  .addEventListener("click", reinitialiser);

// Empêche le rechargement de la page quand on appuie sur entrée
document
  .getElementById("formulaire-recherche")
  .addEventListener("submit", function (evenement) {
    evenement.preventDefault();
  });
