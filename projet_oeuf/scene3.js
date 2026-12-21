// ===== SCENE 3 : les étoiles (version indépendante pour tester) =====

// Adresse du Feather
let ipFeather = "192.168.0.197";

// --- Les images ---
let nbEtoiles = 20;        // nombre d'images dans texture_etoile (01.png, 02.png...)
let nbImagesMots = 7;     // nombre d'images dans texture_mot (mets 7 quand elles seront prêtes)
let etoiles = [];
let imagesMots = [];
let oeuf;

// L'image qui mélange les textures (elle sert pour l'oeuf ET pour le fond)
let melange;

// --- Réglages du défilement ---
let dureeParImage = 100;  // temps pour chaque image en ms (plus petit = plus rapide)
let partFondu = 0.5;      // 0.5 = le fondu prend la moitié du temps de chaque image

// --- Réglages du secouage ---
let dureeMot = 1800;      // temps pendant lequel la texture "mot" reste affichée (ms)

// Pour chacun des 7 secouages :
// combien de dernières données on regarde, et la moyenne à dépasser
let fenetres = [5, 7, 9, 11, 13, 15, 17];
let seuils = [14, 16, 18, 20, 23, 25, 28];

//son
let nbSons = 7;          // nombre de fichiers dans son_scene3
let sons = [];
let trame;
let trameLancee = false;
let volTrame = 0.4;         // volume normal de la trame (avant : 1)
let volTrameBaisse = 0.2;   // volume de la trame pendant un sample (avant : 0.5)
let volSample = 5;        // volume des samples (1 = normal, plus grand = plus fort)

// --- Variables ---
let force = 0;
let historique = [];      // les dernières valeurs de force reçues
let etape = 0;            // combien de secouages ont déjà réussi
let motActif = false;     // true pendant que la texture "mot" est affichée
let debutMot = 0;
let indexMot = 0;

let tailleMot = 0.4;   // taille du symbole : 1 = toute la texture, 0.4 = 40 %
let decalageX = 0;     // pour déplacer le symbole (en pixels de texture)
let decalageY = 0;

// Pour ne pas faire deux demandes en même temps
let enCours = false;

// Le petit texte d'information (touche D pour le cacher)
let infos;

function preload() {
  oeuf = loadModel("Egg_OBJ.obj", true);

  for (let i = 0; i < nbEtoiles; i++) {
    etoiles[i] = loadImage("texture_etoile/" + nf(i + 1, 2) + ".jpg");
  }

  for (let i = 0; i < nbImagesMots; i++) {
    imagesMots[i] = loadImage("texture_mot/" + nf(i + 1, 2) + ".jpg");

      for (let i = 0; i < nbSons; i++) {
    sons[i] = loadSound("son_scene3/" + nf(i + 1, 2) + ".wav");

    trame = loadSound("son_scene3/trame.wav");
  }
  }
}

function setup() {
  createCanvas(1080, 1080, WEBGL);

  // L'image de mélange a la même taille que les images d'étoiles
  melange = createGraphics(etoiles[0].width, etoiles[0].height);
  melange.pixelDensity(1);

  // Le texte d'information en haut à gauche
  infos = createDiv("");
  infos.position(10, 10);
  infos.style("color", "white");
  infos.style("font-family", "monospace");

  // On demande les données au Feather 10 fois par seconde
  setInterval(lireCapteur, 100);
}

async function lireCapteur() {
  if (enCours == true) {
    return;
  }
  enCours = true;

  try {
    // On demande les données au Feather (timeout de 500 ms)
    let reponse = await fetch("http://" + ipFeather + "/", {
      signal: AbortSignal.timeout(500)
    });
    let texte = await reponse.text();

    // Le Feather envoie : ax,ay,az,gx,gy,gz,force
    let valeurs = texte.split(",");
    let f = parseFloat(valeurs[6]);

    if (!isNaN(f)) {
      force = f;

      // On garde les 30 dernières valeurs
      historique.push(f);
      if (historique.length > 30) {
        historique.shift();
      }
    }
  } catch (erreur) {
    console.log("Pas de données du Feather :", erreur);
  }

  enCours = false;
}

// Moyenne des n dernières valeurs (0 s'il n'y en a pas encore assez)
function moyenneDernieres(n) {
  if (historique.length < n) {
    return 0;
  }

  let somme = 0;
  for (let i = historique.length - n; i < historique.length; i++) {
    somme = somme + historique[i];
  }
  return somme / n;
}

// On affiche la texture "mot"
function declencherMot() {
  motActif = true;
  debutMot = millis();
  indexMot = min(etape, nbImagesMots - 1);

   // Le son du même numéro que le secouage
  let indexSon = min(etape, nbSons - 1);

  // On baisse la trame pendant que le sample joue
  trame.setVolume(volTrameBaisse, 0.2);

  // Quand le sample est terminé, la trame revient à son volume normal
  sons[indexSon].onended(function () {
    trame.setVolume(volTrame, 0.5);
  });

  sons[indexSon].setVolume(volSample);
  sons[indexSon].play();

  if (etape < fenetres.length) {
    etape = etape + 1;
  }

  // On vide l'historique : le prochain secouage doit repartir de zéro
  historique = [];
}

function verifierSecouage() {
  // Pendant que le mot est affiché, on attend la fin des 1,8 seconde
  if (motActif == true) {
    if (millis() - debutMot > dureeMot) {
      motActif = false;
      historique = [];
    }
    return;
  }

  // Les 7 secouages sont déjà faits
  if (etape >= fenetres.length) {
    return;
  }

  // Est-ce que la moyenne des dernières données dépasse le seuil de cette étape ?
  if (moyenneDernieres(fenetres[etape]) > seuils[etape]) {
    declencherMot();
  }
}

// Dessine la texture du moment dans l'image "melange"
function dessinerMelange() {
  let w = melange.width;
  let h = melange.height;

  melange.background(255);

  // Pendant le mot, on affiche juste l'image du mot
   if (motActif == true) {
    
    let img = imagesMots[indexMot];

    // On garde les proportions de l'image du mot
    let largeur = w * tailleMot;
    let hauteur = largeur * img.height / img.width;

melange.push();
    melange.translate(w / 2 + decalageX, h / 2 + decalageY);   // on va au centre du symbole
    melange.rotate(-HALF_PI);                                    // rotation de 90°
    melange.imageMode(CENTER);
    melange.image(img, 0, 0, largeur, hauteur);                 // 0, 0 = le centre où on est
    melange.pop();

    melange.imageMode(CORNER);
    return;
  }

  // Sinon : défilement des étoiles avec fondu enchaîné
  let position = millis() / dureeParImage;
  let i = floor(position) % nbEtoiles;
  let suivante = (i + 1) % nbEtoiles;
  let avancement = position - floor(position);   // va de 0 à 1 pour chaque image

  melange.image(etoiles[i], 0, 0, w, h);

  // À la fin de chaque image, la suivante apparaît peu à peu par-dessus
  let debutFondu = 1 - partFondu;
  if (avancement > debutFondu) {
    let alpha = map(avancement, debutFondu, 1, 0, 255);
    melange.tint(255, alpha);
    melange.image(etoiles[suivante], 0, 0, w, h);
    melange.noTint();
  }
}

function afficherInfos() {
  let texte = "secouages réussis : " + etape + " / " + fenetres.length;
  texte = texte + "<br>force : " + nf(force, 1, 1);

  if (etape < fenetres.length) {
    let n = fenetres[etape];
    texte = texte + "<br>moyenne des " + n + " dernières : " + nf(moyenneDernieres(n), 1, 1);
    texte = texte + "<br>seuil à dépasser : " + seuils[etape];
  } else {
    texte = texte + "<br>terminé (R pour recommencer)";
  }

  infos.html(texte);
}

function draw() {
  background(0);

  verifierSecouage();
  dessinerMelange();
  afficherInfos();

  // --- Le fond : la même texture, avec une opacité basse ---
  noLights();
  push();
  translate(0, 0, -400);
  noStroke();
  tint(255, 70);          // 70 sur 255 = opacité basse
  texture(melange);
  plane(1600, 1600);
 pop();
  tint(255);

  // --- Les lumières de l'oeuf ---
  ambientLight(150);
  directionalLight(255, 255, 255, 0, 0.5, -1);

  translate(0, -40, 0);

  // Ces deux lignes servent à mettre l'oeuf debout
  rotateZ(PI * 2);
  rotateX(PI);

  // --- L'oeuf avec la texture ---
  noStroke();
  texture(melange);
  model(oeuf);
}

function keyPressed() {
  // R : on recommence tout
  if (key == "r") {
    etape = 0;
    motActif = false;
    historique = [];
  }

  // S : simule un secouage (pour tester sans le MPU)
  if (key == "s") {
    declencherMot();
  }

  // D : cache ou montre le texte d'information
  if (key == "d") {
    if (infos.style("display") == "none") {
      infos.show();
    } else {
      infos.hide();
    }
  }
}

// Un clic sur la page débloque le son (obligatoire dans les navigateurs)
function mousePressed() {
  userStartAudio();

  // La trame démarre une seule fois, en boucle, à volume normal
  if (trameLancee == false) {
    trame.setVolume(volTrame);
    trame.loop();
    trameLancee = true;
  }
}