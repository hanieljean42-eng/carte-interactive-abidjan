const vueInitiale = { centre: [5.34, -4.03], zoom: 12 };

const stylesCategories = {
  "Enseignement": { couleur: "#2563eb", icone: "🎓" },
  "Bibliothèque": { couleur: "#7c3aed", icone: "📚" },
  "Santé": { couleur: "#dc2626", icone: "🏥" },
  "Gare": { couleur: "#ea580c", icone: "🚉" },
};
const styleParDefaut = { couleur: "#0e7a3d", icone: "📍" };

let tousLesLieux = [];
let marqueursParId = {};

let positionUtilisateur = null;
let marqueurUtilisateur = null;
let controleItineraire = null;

const carte = L.map("carte", { zoomControl: false }).setView(vueInitiale.centre, vueInitiale.zoom);

L.control.zoom({ position: "bottomright" }).addTo(carte);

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
const infoItineraire = document.getElementById("info-itineraire");
const texteItineraire = document.getElementById("texte-itineraire");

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
  const style = stylesCategories[lieu.categorie] || styleParDefaut;

  const icone = L.divIcon({
    className: "marqueur-lieu",
    html:
      '<div class="pin" style="--couleur-pin:' + style.couleur + '">' +
      "<span>" + style.icone + "</span></div>",
    iconSize: [36, 36],
    iconAnchor: [18, 34],
    popupAnchor: [0, -32],
  });

  const marqueur = L.marker([lieu.latitude, lieu.longitude], { icon: icone });

  marqueur.bindPopup(
    '<div class="popup-lieu">' +
    "<strong>" + lieu.nom + "</strong>" +
    "<span>" + style.icone + " " + lieu.categorie + " — " + lieu.commune + "</span>" +
    '<button type="button" class="btn-popup-itineraire" data-id="' + lieu.id + '">' +
    "Itinéraire depuis ma position</button>" +
    "</div>"
  );

  marqueur.addTo(groupeMarqueurs);
  marqueursParId[lieu.id] = marqueur;
}

function creerElementListe(lieu, index) {
  const style = stylesCategories[lieu.categorie] || styleParDefaut;
  const li = document.createElement("li");
  li.style.animationDelay = index * 50 + "ms";

  const pastille = document.createElement("span");
  pastille.className = "pastille";
  pastille.style.backgroundColor = style.couleur;
  pastille.textContent = style.icone;

  const texte = document.createElement("span");
  texte.className = "texte-lieu";

  const nom = document.createElement("span");
  nom.className = "nom-lieu";
  nom.textContent = lieu.nom;

  const infos = document.createElement("span");
  infos.className = "infos-lieu";
  infos.textContent = lieu.categorie + " — " + lieu.commune;

  texte.appendChild(nom);
  texte.appendChild(infos);
  li.appendChild(pastille);
  li.appendChild(texte);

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
  effacerItineraire();
  afficherLieux(tousLesLieux);
  carte.flyTo(vueInitiale.centre, vueInitiale.zoom);
}

function obtenirPosition(apresSucces) {
  if (positionUtilisateur) {
    apresSucces(positionUtilisateur);
    return;
  }

  if (!navigator.geolocation) {
    afficherMessageTemporaire("La géolocalisation n'est pas disponible sur ce navigateur.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    function (position) {
      positionUtilisateur = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      afficherMarqueurUtilisateur();
      apresSucces(positionUtilisateur);
    },
    function () {
      afficherMessageTemporaire(
        "Position indisponible : autorisez la géolocalisation pour utiliser l'itinéraire."
      );
    }
  );
}

function afficherMarqueurUtilisateur() {
  if (marqueurUtilisateur) {
    carte.removeLayer(marqueurUtilisateur);
  }

  const iconePosition = L.divIcon({
    className: "marqueur-utilisateur",
    html: '<div class="point-position"><span></span></div>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

  marqueurUtilisateur = L.marker([positionUtilisateur.lat, positionUtilisateur.lng], {
    icon: iconePosition,
  })
    .addTo(carte)
    .bindPopup("Vous êtes ici");
}

function centrerSurMaPosition() {
  obtenirPosition(function (position) {
    carte.flyTo([position.lat, position.lng], 15);
    if (marqueurUtilisateur) {
      marqueurUtilisateur.openPopup();
    }
  });
}

function afficherItineraire(idLieu) {
  const lieu = tousLesLieux.find(function (l) {
    return l.id === idLieu;
  });
  if (!lieu) return;

  obtenirPosition(function (position) {
    if (!controleItineraire) {
      controleItineraire = L.Routing.control({
        createMarker: function () {
          return null;
        },
        addWaypoints: false,
        draggableWaypoints: false,
        fitSelectedRoutes: true,
        show: false,
        lineOptions: {
          styles: [
            { color: "#ffffff", opacity: 0.9, weight: 9 },
            { color: "#2563eb", opacity: 0.95, weight: 5 },
          ],
        },
        router: L.Routing.osrmv1({
          serviceUrl: "https://router.project-osrm.org/route/v1",
          language: "fr",
        }),
      });

      controleItineraire.on("routesfound", function (evenement) {
        const resume = evenement.routes[0].summary;
        const kilometres = (resume.totalDistance / 1000).toFixed(1).replace(".", ",");
        const minutes = Math.round(resume.totalTime / 60);
        texteItineraire.textContent =
          kilometres + " km — environ " + minutes + " min en voiture";
        infoItineraire.hidden = false;
      });

      controleItineraire.on("routingerror", function () {
        afficherMessageTemporaire("Impossible de calculer l'itinéraire pour le moment.");
      });

      controleItineraire.addTo(carte);
    }

    controleItineraire.setWaypoints([
      L.latLng(position.lat, position.lng),
      L.latLng(lieu.latitude, lieu.longitude),
    ]);

    carte.closePopup();
  });
}

function effacerItineraire() {
  if (controleItineraire) {
    carte.removeControl(controleItineraire);
    controleItineraire = null;
  }
  infoItineraire.hidden = true;
}

function afficherMessageTemporaire(texte) {
  messageErreur.textContent = texte;
  messageErreur.hidden = false;
  setTimeout(function () {
    messageErreur.hidden = true;
  }, 5000);
}

champRecherche.addEventListener("input", appliquerFiltres);
selectCommune.addEventListener("change", appliquerFiltres);
selectCategorie.addEventListener("change", appliquerFiltres);

document
  .getElementById("btn-reinitialiser")
  .addEventListener("click", reinitialiser);

document
  .getElementById("btn-ma-position")
  .addEventListener("click", centrerSurMaPosition);

document
  .getElementById("btn-effacer-itineraire")
  .addEventListener("click", effacerItineraire);

document
  .getElementById("formulaire-recherche")
  .addEventListener("submit", function (evenement) {
    evenement.preventDefault();
  });

document.addEventListener("click", function (evenement) {
  const bouton = evenement.target.closest(".btn-popup-itineraire");
  if (bouton) {
    afficherItineraire(Number(bouton.dataset.id));
  }
});
