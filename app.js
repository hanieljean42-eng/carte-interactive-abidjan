const vueInitiale = { centre: [5.34, -4.03], zoom: 12 };

let tousLesLieux = [];
let marqueursParId = {};

const carte = L.map("carte").setView(vueInitiale.centre, vueInitiale.zoom);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(carte);

const groupeMarqueurs = L.layerGroup().addTo(carte);

const champRecherche = document.getElementById("champ-recherche");
const selectCommune = document.getElementById("select-commune");
const selectCategorie = document.getElementById("select-categorie");
const listeResultats = document.getElementById("liste-resultats");
const compteurResultats = document.getElementById("compteur-resultats");
const messageAucunResultat = document.getElementById("message-aucun-resultat");
const messageErreur = document.getElementById("message-erreur");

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

function remplirListesDeroulantes(lieux) {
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

function ajouterOption(select, texte) {
  const option = document.createElement("option");
  option.value = texte;
  option.textContent = texte;
  select.appendChild(option);
}

function afficherLieux(lieuxAffiches) {
  groupeMarqueurs.clearLayers();
  listeResultats.innerHTML = "";
  marqueursParId = {};
  messageAucunResultat.hidden = lieuxAffiches.length > 0;

  const nombre = lieuxAffiches.length;
  compteurResultats.textContent = nombre + (nombre > 1 ? " lieux" : " lieu");

  lieuxAffiches.forEach(function (lieu, index) {
    creerMarqueur(lieu);
    creerElementListe(lieu, index);
  });
}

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

function creerElementListe(lieu, index) {
  const li = document.createElement("li");
  li.style.animationDelay = index * 50 + "ms";

  const nom = document.createElement("span");
  nom.className = "nom-lieu";
  nom.textContent = lieu.nom;

  const infos = document.createElement("span");
  infos.className = "infos-lieu";
  infos.textContent = lieu.categorie + " — " + lieu.commune;

  li.appendChild(nom);
  li.appendChild(infos);

  li.addEventListener("click", function () {
    carte.flyTo([lieu.latitude, lieu.longitude], 16);
    marqueursParId[lieu.id].openPopup();
  });

  listeResultats.appendChild(li);
}

function appliquerFiltres() {
  const texteRecherche = champRecherche.value.trim().toLowerCase();
  const communeChoisie = selectCommune.value;
  const categorieChoisie = selectCategorie.value;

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

function reinitialiser() {
  champRecherche.value = "";
  selectCommune.value = "";
  selectCategorie.value = "";
  afficherLieux(tousLesLieux);
  carte.flyTo(vueInitiale.centre, vueInitiale.zoom);
}

champRecherche.addEventListener("input", appliquerFiltres);
selectCommune.addEventListener("change", appliquerFiltres);
selectCategorie.addEventListener("change", appliquerFiltres);
document
  .getElementById("btn-reinitialiser")
  .addEventListener("click", reinitialiser);

document
  .getElementById("formulaire-recherche")
  .addEventListener("submit", function (evenement) {
    evenement.preventDefault();
  });
