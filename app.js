/* Exercice 1 - Carte interactive des lieux utiles à Abidjan
   Le JavaScript charge les données, réagit aux actions de l'utilisateur
   (événements) et met à jour la page (manipulation du DOM). */

/*
   1. CONSTANTES ET ÉTAT DE L'APPLICATION
   Une « constante » (const) est une valeur qui ne change jamais.
   Par convention, on écrit son nom en MAJUSCULES. */

/* Vue initiale de la carte : centre approximatif entre Cocody et
   Yopougon, zoom 12 = échelle « ville » chez Leaflet
   (1 = monde entier, 18 = rue). */
const VUE_INITIALE = {
  centre: [5.34, -4.03],
  zoom: 12,
};

/* Zoom utilisé quand on centre la carte sur un lieu précis. */
const ZOOM_LIEU = 16;

/* Rayon de recherche de l'extension « Autour de moi », en mètres. */
const RAYON_AUTOUR_DE_MOI = 2000; // 2 km

/* Une couleur par catégorie : utilisée pour les marqueurs de la
   carte ET les pastilles de la liste, ce qui donne un repère
   visuel cohérent entre les deux. */
const COULEURS_CATEGORIES = {
  "Enseignement": "#2563eb",  // bleu
  "Bibliothèque": "#7c3aed",  // violet
  "Santé": "#dc2626",         // rouge
  "Gare": "#f77f00",          // orange
};
const COULEUR_PAR_DEFAUT = "#0e7a3d";

/* L'ÉTAT de l'application = les données qui évoluent pendant
   l'utilisation. Regrouper ces variables dans un objet « etat »
   permet de voir en un coup d'œil ce dont l'application se souvient. */
const etat = {
  lieux: [],            // tous les lieux chargés depuis lieux.json
  positionUtilisateur: null, // rempli si l'utilisateur accepte la géolocalisation
  filtreProximiteActif: false, // vrai quand « Autour de moi » est appliqué
};

/*
   RACCOURCIS VERS LES ÉLÉMENTS HTML (le « DOM »)
   document.getElementById("...") récupère un élément de la page
   grâce à son attribut id. On stocke chaque élément dans une
   constante pour ne pas le rechercher à chaque fois. */
const champRecherche = document.getElementById("champ-recherche");
const selectCommune = document.getElementById("select-commune");
const selectCategorie = document.getElementById("select-categorie");
const btnReinitialiser = document.getElementById("btn-reinitialiser");
const btnAutourDeMoi = document.getElementById("btn-autour-de-moi");
const listeResultats = document.getElementById("liste-resultats");
const compteurResultats = document.getElementById("compteur-resultats");
const messageAucunResultat = document.getElementById("message-aucun-resultat");
const messageErreur = document.getElementById("message-erreur");

/*
   2. INITIALISATION DE LA CARTE LEAFLET
   Leaflet est une bibliothèque JavaScript : elle met à notre
   disposition l'objet global « L » (chargé dans index.html). */

/* L.map("carte") crée une carte dans le <div id="carte">.
   .setView(centre, zoom) place la vue de départ. */
const carte = L.map("carte").setView(VUE_INITIALE.centre, VUE_INITIALE.zoom);

/* Le « fond de carte » : ce sont les images (tuiles) des rues,
   bâtiments, etc. On utilise les tuiles d'OpenStreetMap, gratuites.
   L'attribution est OBLIGATOIRE : c'est la condition d'utilisation
   d'OpenStreetMap (le sujet la demande explicitement). */
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(carte);

/* Un « groupe de couches » (LayerGroup) contiendra tous nos marqueurs.
   Avantage : on peut effacer TOUS les marqueurs d'un coup avec
   groupeMarqueurs.clearLayers(), puis en ajouter de nouveaux.
   C'est la clé de la synchronisation carte <-> filtres. */
const groupeMarqueurs = L.layerGroup().addTo(carte);

/* Marqueur spécial pour la position de l'utilisateur (extension) */
let marqueurUtilisateur = null;

/* Dictionnaire id -> marqueur Leaflet : permet de retrouver le
   marqueur d'un lieu quand on clique sur son nom dans la liste. */
const marqueursParId = {};

/*
   3. CHARGEMENT DES DONNÉES AVEC fetch()
   fetch() demande un fichier au serveur. C'est une opération
   ASYNCHRONE : le navigateur n'attend pas la réponse pour continuer.
   fetch() renvoie une « promesse » : on utilise .then() pour dire
   « quand la réponse arrive, fais ceci » et .catch() pour les erreurs.

   ATTENTION : fetch() ne fonctionne PAS en ouvrant index.html avec
   un double-clic (protocole file://). Il faut un serveur HTTP local
   (voir README.md). */

fetch("lieux.json")
  .then(function (reponse) {
    /* reponse.ok est faux si le serveur répond 404, 500... */
    if (!reponse.ok) {
      throw new Error("HTTP " + reponse.status);
    }
    /* .json() lit le corps de la réponse et le transforme
       directement en tableau/objet JavaScript. Lui aussi est
       asynchrone, d'où le deuxième .then(). */
    return reponse.json();
  })
  .then(function (lieux) {
    etat.lieux = lieux;
    /* Une fois les données arrivées, on prépare l'interface : */
    remplirListesDeroulantes(lieux); // options des <select>
    afficherLieux(lieux);            // marqueurs + liste
  })
  .catch(function (erreur) {
    /* .catch() capture TOUTE erreur survenue dans les .then()
       (fichier introuvable, JSON mal formé, pas de serveur...) */
    console.error("Erreur de chargement :", erreur);
    messageErreur.textContent =
      "Impossible de charger le fichier lieux.json. " +
      "Vérifiez que le projet est lancé avec un serveur HTTP local " +
      "(voir README.md).";
    messageErreur.hidden = false;
  });

/*
   REMPLISSAGE DES LISTES DÉROULANTES
   Plutôt que d'écrire les communes et catégories « en dur » dans
   le HTML, on les déduit des données : si on ajoute un lieu dans
   lieux.json, les filtres se mettent à jour tout seuls. */
function remplirListesDeroulantes(lieux) {
  /* new Set(...) élimine les doublons automatiquement.
     lieux.map(...) extrait la propriété de chaque objet. */
  const communes = new Set(lieux.map((lieu) => lieu.commune));
  const categories = new Set(lieux.map((lieu) => lieu.categorie));

  /* forEach parcourt chaque valeur du Set. */
  communes.forEach(function (commune) {
    /* document.createElement crée un élément HTML en mémoire ;
       appendChild l'ajoute réellement dans la page. */
    const option = document.createElement("option");
    option.value = commune;       // valeur envoyée au filtre
    option.textContent = commune; // texte visible par l'utilisateur
    selectCommune.appendChild(option);
  });

  categories.forEach(function (categorie) {
    const option = document.createElement("option");
    option.value = categorie;
    option.textContent = categorie;
    selectCategorie.appendChild(option);
  });
}

/*
   4. AFFICHAGE : MARQUEURS + LISTE
   C'est la fonction centrale de synchronisation : elle prend
   une liste de lieux (déjà filtrée) et met à jour EN MÊME TEMPS
   la carte et la liste. Ainsi les deux affichent toujours
   exactement les mêmes lieux. */
function afficherLieux(lieuxAffiches) {
  /* A. On repart de zéro */
  groupeMarqueurs.clearLayers(); // retire tous les marqueurs de la carte
  listeResultats.innerHTML = ""; // vide la liste HTML
  /* On vide aussi le dictionnaire des marqueurs.
     (Object.keys + delete, car on ne peut pas réassigner une const) */
  Object.keys(marqueursParId).forEach((cle) => delete marqueursParId[cle]);

  /* B. Message « aucun résultat » */
  /* La propriété .hidden ajoute/retire l'attribut HTML hidden :
     true = caché, false = visible. */
  messageAucunResultat.hidden = lieuxAffiches.length > 0;

  /* C. Compteur de résultats */
  const nombre = lieuxAffiches.length;
  compteurResultats.textContent =
    nombre + (nombre > 1 ? " lieux" : " lieu");

  /* D. Pour chaque lieu : un marqueur + un élément de liste */
  lieuxAffiches.forEach(function (lieu) {
    creerMarqueur(lieu);
    creerElementListe(lieu);
  });
}

/* Crée le marqueur Leaflet d'un lieu et l'ajoute à la carte. */
function creerMarqueur(lieu) {
  const couleur = COULEURS_CATEGORIES[lieu.categorie] || COULEUR_PAR_DEFAUT;

  /* L.divIcon permet de dessiner un marqueur en HTML/CSS plutôt
     que d'utiliser l'image par défaut : on peut ainsi colorer
     chaque marqueur selon la catégorie du lieu. */
  const icone = L.divIcon({
    className: "marqueur-personnalise",
    html: '<span class="epingle" style="background-color:' + couleur + '"></span>',
    iconSize: [22, 22],
    iconAnchor: [11, 11], // pointe de l'épingle = centre du cercle
    popupAnchor: [0, -12], // la popup s'ouvre au-dessus du marqueur
  });

  /* L.marker([latitude, longitude]) crée le marqueur.
     .bindPopup(...) attache la fiche qui s'ouvre au clic :
     le sujet demande le nom, la catégorie et la commune. */
  const marqueur = L.marker([lieu.latitude, lieu.longitude], { icon: icone })
    .bindPopup(
      "<strong>" + lieu.nom + "</strong><br>" +
      "Catégorie : " + lieu.categorie + "<br>" +
      "Commune : " + lieu.commune
    );

  /* Quand on clique sur le MARQUEUR, on surligne aussi l'élément
     correspondant dans la liste (synchronisation carte -> liste). */
  marqueur.on("click", function () {
    surlignerElementListe(lieu.id);
  });

  marqueur.addTo(groupeMarqueurs);
  marqueursParId[lieu.id] = marqueur;
}

/* Crée un <li> cliquable dans la liste des résultats. */
function creerElementListe(lieu) {
  const li = document.createElement("li");
  /* dataset permet de stocker l'id du lieu dans l'élément HTML
     (attribut data-id="..." visible dans le code de la page). */
  li.dataset.id = lieu.id;

  const couleur = COULEURS_CATEGORIES[lieu.categorie] || COULEUR_PAR_DEFAUT;

  /* On construit le contenu du <li> : nom en gras, puis la
     catégorie (avec pastille colorée) et la commune. */
  const nom = document.createElement("span");
  nom.className = "nom-lieu";
  nom.textContent = lieu.nom;

  const infos = document.createElement("span");
  infos.className = "infos-lieu";

  const pastille = document.createElement("span");
  pastille.className = "pastille-categorie";
  pastille.style.backgroundColor = couleur;

  /* textContent insère le texte SANS l'interpréter comme du HTML :
     c'est plus sûr que innerHTML (protection contre les injections). */
  infos.appendChild(pastille);
  infos.appendChild(
    document.createTextNode(lieu.categorie + " — " + lieu.commune)
  );

  li.appendChild(nom);
  li.appendChild(infos);

  /* Quand on clique sur un RÉSULTAT de la liste, le sujet demande :
     « centrer la carte sur le lieu et ouvrir sa fiche ». */
  li.addEventListener("click", function () {
    centrerSurLieu(lieu.id);
  });

  listeResultats.appendChild(li);
}

/* Centre la carte sur un lieu et ouvre sa fiche (popup). */
function centrerSurLieu(idLieu) {
  const lieu = etat.lieux.find((l) => l.id === idLieu);
  if (!lieu) return;

  /* carte.setView déplace (anime) la vue vers le lieu. */
  carte.setView([lieu.latitude, lieu.longitude], ZOOM_LIEU);

  /* On ouvre la popup du marqueur correspondant. */
  const marqueur = marqueursParId[idLieu];
  if (marqueur) {
    marqueur.openPopup();
  }

  surlignerElementListe(idLieu);
}

/* Surligne un élément de la liste et le rend visible. */
function surlignerElementListe(idLieu) {
  /* querySelectorAll + forEach : on retire la classe « actif »
     de tous les <li>, puis on la remet uniquement sur le bon. */
  listeResultats
    .querySelectorAll("li")
    .forEach((li) => li.classList.remove("actif"));

  /* Le sélecteur [data-id="..."] retrouve le <li> du lieu
     grâce à l'attribut data-id stocké par dataset. */
  const li = listeResultats.querySelector('[data-id="' + idLieu + '"]');
  if (li) {
    li.classList.add("actif");
    /* scrollIntoView fait défiler la liste pour que l'élément
       soit visible s'il est en dehors de la zone affichée. */
    li.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

/*
   5. FILTRAGE COMBINÉ (recherche + commune + catégorie)
   Cette fonction lit les trois contrôles et ne garde que les lieux
   qui satisfont TOUTES les conditions en même temps (les filtres
   se combinent, comme demandé dans le sujet). */
function appliquerFiltres() {
  /* .value = le texte ou l'option choisie.
     .trim() enlève les espaces au début et à la fin.
     .toLowerCase() pour ignorer la différence majuscules/minuscules. */
  const texteRecherche = champRecherche.value.trim().toLowerCase();
  const communeChoisie = selectCommune.value;
  const categorieChoisie = selectCategorie.value;

  /* .filter() parcourt le tableau et ne garde que les éléments
     pour lesquels la fonction renvoie true. */
  const resultats = etat.lieux.filter(function (lieu) {
    /* Condition 1 : le nom contient le texte recherché.
       Si le champ est vide (""), includes("") vaut toujours true :
       le filtre est donc automatiquement inactif. */
    const correspondAuNom = lieu.nom
      .toLowerCase()
      .includes(texteRecherche);

    /* Condition 2 : la commune correspond, OU aucune commune choisie. */
    const correspondALaCommune =
      communeChoisie === "" || lieu.commune === communeChoisie;

    /* Condition 3 : la catégorie correspond, OU aucune choisie. */
    const correspondALaCategorie =
      categorieChoisie === "" || lieu.categorie === categorieChoisie;

    /* Extension « Autour de moi » : si actif, on ne garde que les
       lieux à moins de 2 km de la position de l'utilisateur. */
    let correspondALaProximite = true;
    if (etat.filtreProximiteActif && etat.positionUtilisateur) {
      const distance = carte.distance(
        [lieu.latitude, lieu.longitude],
        [etat.positionUtilisateur.lat, etat.positionUtilisateur.lng]
      );
      correspondALaProximite = distance <= RAYON_AUTOUR_DE_MOI;
    }

    /* Le lieu n'est gardé que s'il passe TOUTES les conditions. */
    return (
      correspondAuNom &&
      correspondALaCommune &&
      correspondALaCategorie &&
      correspondALaProximite
    );
  });

  afficherLieux(resultats);
}

/*
   6. RÉINITIALISATION
   Remet l'interface dans son état de départ, comme demandé :
   « Rétablir tous les marqueurs, vider les filtres et remettre
   la carte dans sa vue initiale. » */
function reinitialiser() {
  champRecherche.value = "";
  selectCommune.value = "";
  selectCategorie.value = "";

  /* On désactive aussi le filtre de proximité et le marqueur
     de l'utilisateur (extension). */
  etat.filtreProximiteActif = false;
  if (marqueurUtilisateur) {
    carte.removeLayer(marqueurUtilisateur);
    marqueurUtilisateur = null;
  }

  afficherLieux(etat.lieux); // tous les lieux, sans filtre
  carte.setView(VUE_INITIALE.centre, VUE_INITIALE.zoom); // vue de départ
}

/*
   7. EXTENSION FACULTATIVE : « AUTOUR DE MOI »
   Utilise l'API de géolocalisation du navigateur. L'utilisateur
   doit donner son autorisation (le navigateur affiche une boîte
   de dialogue). Si l'autorisation est refusée, on affiche un
   message mais la recherche et les filtres restent utilisables. */
function activerRechercheProximite() {
  /* Certains navigateurs (vieux) ne connaissent pas la géolocalisation. */
  if (!navigator.geolocation) {
    afficherMessageTemporaire(
      "La géolocalisation n'est pas disponible sur ce navigateur."
    );
    return;
  }

  /* getCurrentPosition demande la position. Elle prend DEUX fonctions
     en paramètre : une en cas de succès, une en cas d'erreur. */
  navigator.geolocation.getCurrentPosition(
    function (position) {
      /* Succès : on mémorise la position et on active le filtre. */
      etat.positionUtilisateur = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      etat.filtreProximiteActif = true;

      /* Marqueur bleu rond pour la position de l'utilisateur. */
      if (marqueurUtilisateur) {
        carte.removeLayer(marqueurUtilisateur);
      }
      marqueurUtilisateur = L.circleMarker(
        [etat.positionUtilisateur.lat, etat.positionUtilisateur.lng],
        {
          radius: 9,
          color: "#ffffff",
          weight: 2,
          fillColor: "#0284c7",
          fillOpacity: 0.9,
        }
      )
        .addTo(carte)
        .bindPopup("Vous êtes ici")
        .openPopup();

      /* On ré-applique les filtres : la proximité s'ajoute
         aux autres filtres sans les supprimer. */
      appliquerFiltres();
    },
    function (erreur) {
      /* Erreur : autorisation refusée ou position introuvable.
         On prévient l'utilisateur, mais TOUT le reste de
         l'application continue de fonctionner normalement. */
      console.warn("Géolocalisation impossible :", erreur.message);
      afficherMessageTemporaire(
        "Position indisponible (autorisation refusée ?). " +
          "La recherche et les filtres restent utilisables."
      );
    }
  );
}

/* Affiche un message d'information temporaire (réutilise la zone
   d'erreur, en la masquant automatiquement après 5 secondes). */
function afficherMessageTemporaire(texte) {
  messageErreur.textContent = texte;
  messageErreur.hidden = false;
  /* setTimeout exécute la fonction une seule fois, après un délai
     en millisecondes (ici 5000 ms = 5 secondes). */
  setTimeout(function () {
    messageErreur.hidden = true;
  }, 5000);
}

/*
   8. BRANCHEMENT DES ÉVÉNEMENTS
   addEventListener("événement", fonction) signifie :
   « quand cet événement arrive sur cet élément, exécute la fonction ».

   - "input"  : se déclenche à CHAQUE frappe dans le champ texte
                => la recherche est instantanée, pas besoin de bouton
   - "change" : se déclenche quand on choisit une option du <select>
   - "click"  : se déclenche au clic sur un bouton */
champRecherche.addEventListener("input", appliquerFiltres);
selectCommune.addEventListener("change", appliquerFiltres);
selectCategorie.addEventListener("change", appliquerFiltres);
btnReinitialiser.addEventListener("click", reinitialiser);
btnAutourDeMoi.addEventListener("click", activerRechercheProximite);

/* Empêche la soumission classique du formulaire (qui rechargerait
   la page) si l'utilisateur appuie sur Entrée dans le champ texte. */
document
  .getElementById("formulaire-recherche")
  .addEventListener("submit", function (evenement) {
    evenement.preventDefault(); // annule le comportement par défaut
  });
