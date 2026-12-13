// ========================================
// ADRESSE DU FEATHER
// ========================================

let ipFeather = "192.168.1.197";

// 0 = mots et pluie, 1 = espace (terre), 2 = étoiles et mots
let scene = 0;
let police;
let police2;

// ========================================
// MOTS DE LA SCÈNE 1
// ========================================

let mots = ["Quel", "est l'origine", "de la vie ?"];
let nbmots = 0;
let taillemot = [130, 100, 40];

let posX = [-300, 0, 420];
let posY = [-350, 320, 0];

// ========================================
// OBJETS ET IMAGES
// ========================================

let oeuf;
let panorama;
let strokeoeuf = 0;

// ========================================
// PLUIE VERTE
// ========================================

let pluie;
let colonnes = [];

let tailleLettre = 13;
let lettres = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let message = "SECOUEZ L'OEUF";

// ========================================
// ACCÉLÉROMÈTRE
// ========================================

let ax = 0;
let ay = 0;
let az = 0;
let gx = 0;
let force = 0;

let anglePitch = 0;
let angleRoll = 0;

// Détection du seuil GX
let gxDeclenche = false;

// ========================================
// DÉTECTION DES IMPACTS
// ========================================

let dernierImpact = 0;
let impactArme = true;

// ========================================
// COMMUNICATION FEATHER
// ========================================

let enCours = false;

// ========================================
// TEXTURES PROGRESSIVES DE LA TERRE
// ========================================

let texturesTerre = [];
let textureIndex = 0;

// ========================================
// ROTATION DU PANORAMA
// ========================================

let rotationFondY = 0;
let rotationFondYCible = 0;

// Chaque spin = 36 degrés
let angleParSpin = Math.PI / 5;

// ========================================
// FIN DE LA SCÈNE 2 -> DÉBUT DE LA SCÈNE 3
// ========================================

let scene2Terminee = false;
let tempsFinScene2 = 0;
let delaiAvantScene3 = 3000;   // pause (ms) après la dernière rotation, avant la scène 3

// ========================================
// SCÈNE 3 : LES ÉTOILES
// ========================================

// --- Les images ---
let nbEtoiles = 20;       // nombre d'images dans texture_etoile (01.jpg, 02.jpg...)
let nbImagesMots = 7;     // nombre d'images dans texture_mot
let etoiles = [];
let imagesMots = [];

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

// --- Sons ---
let nbSons = 7;           // nombre de fichiers dans son_scene3
let sons = [];
let trame;
let volTrame = 0.4;         // volume normal de la trame
let volTrameBaisse = 0.2;   // volume de la trame pendant un sample
let volSample = 10;          // volume des samples (1 = normal, plus grand = plus fort)

// --- Variables ---
let historique = [];      // les dernières valeurs de force reçues
let etape = 0;            // combien de secouages ont déjà réussi
let motActif = false;     // true pendant que la texture "mot" est affichée
let debutMot = 0;
let indexMot = 0;

let tailleSymbole = 0.4;  // taille du symbole : 1 = toute la texture, 0.4 = 40 %
let decalageX = 0;        // pour déplacer le symbole (en pixels de texture)
let decalageY = 0;

// Le petit texte d'information de la scène 3 (touche D pour le cacher)
let infos;


// ========================================
// CHARGEMENT DES FICHIERS
// ========================================

function preload() {

  oeuf = loadModel("Egg_OBJ.obj", true);

  panorama = loadImage("background/panorama_espace.png");

  police = loadFont("BebasNeue-Regular.ttf");
  police2 = loadFont("Sixtyfour-Regular-VariableFont_BLED,SCAN.ttf");

  // Charger les 8 textures
  for (let i = 1; i <= 8; i++) {

    let numero = nf(i, 2);

    texturesTerre.push(
      loadImage("texture_terre/terre_UV_" + numero + ".png")
    );
  }

  // Scène 3 : les étoiles
  for (let i = 0; i < nbEtoiles; i++) {
    etoiles[i] = loadImage("texture_etoile/" + nf(i + 1, 2) + ".jpg");
  }

  // Scène 3 : les symboles
  for (let i = 0; i < nbImagesMots; i++) {
    imagesMots[i] = loadImage("texture_mot/" + nf(i + 1, 2) + ".jpg");
  }

  // Scène 3 : les sons
  for (let i = 0; i < nbSons; i++) {
    sons[i] = loadSound("son_scene3/" + nf(i + 1, 2) + ".wav");
  }

  trame = loadSound("son_scene3/trame.wav");
}


// ========================================
// INITIALISATION
// ========================================

function setup() {

  //createCanvas(1080, 1080, WEBGL);
  let toile = createCanvas(1080,1080,WEBGL);

  toile.style("position", "fixed");
  toile.style("left", "50%");
  toile.style("top", "50%");
  toile.style("transform", "translate(-50%, -50%");

  toile.style("width", "min(100vw, 100vh)");
  toile.style("height", "min(100vw, 100vh)");

  document.body.style.margin = "0";
  document.body.background = "black";

  pluie = createGraphics(1080, 1080);

  pluie.pixelDensity(1);
  pluie.background(0);
  pluie.textFont(police2);
  pluie.textSize(tailleLettre);

  for (let i = 0; i < 1080 / tailleLettre; i++) {

    colonnes[i] = floor(random(0, 50));

  }

  // Scène 3 : l'image de mélange a la même taille que les images d'étoiles
  melange = createGraphics(etoiles[0].width, etoiles[0].height);
  melange.pixelDensity(1);

  // Scène 3 : le texte d'information en haut à gauche (caché au départ)
  infos = createDiv("");
  infos.position(10, 10);
  infos.style("color", "white");
  infos.style("font-family", "monospace");
  infos.hide();

  // Lire le Feather 10 fois par seconde
  setInterval(lireCapteur, 100);
}


// ========================================
// LECTURE DU FEATHER
// ========================================

async function lireCapteur() {

  if (enCours == true) {
    return;
  }

  enCours = true;

  try {

    let reponse = await fetch("http://" + ipFeather + "/", {
      signal: AbortSignal.timeout(500)
    });

    let texte = await reponse.text();

    // ax, ay, az, gx, gy, gz, force
    let valeurs = texte.split(",");

    ax = parseFloat(valeurs[0]);
    ay = parseFloat(valeurs[1]);
    az = parseFloat(valeurs[2]);
    gx = parseFloat(valeurs[3]);
    force = parseFloat(valeurs[6]);

    // Pour la scène 3 : on garde les 30 dernières valeurs de force
    if (!isNaN(force)) {
      historique.push(force);
      if (historique.length > 30) {
        historique.shift();
      }
    }

    console.log("GX reçu :", gx);

  } catch (erreur) {

    console.log("Pas de données du Feather :", erreur);

  }

  enCours = false;
}


// ========================================
// CHANGEMENT DE SCÈNE
// ========================================

function changerScene(numero) {

  // On arrête les sons et le texte de la scène 3
  trame.stop();
  for (let i = 0; i < nbSons; i++) {
    sons[i].stop();
  }
  infos.hide();

  scene = numero;

  // Scène 1 (mots et pluie) : tout est remis à zéro
  if (numero == 0) {
    nbmots = 0;
    textureIndex = 0;
    rotationFondY = 0;
    rotationFondYCible = 0;
    scene2Terminee = false;
    impactArme = true;
    gxDeclenche = false;
  }

  // Scène 2 (espace)
  if (numero == 1) {
    textureIndex = 0;
    rotationFondY = 0;
    rotationFondYCible = 0;
    scene2Terminee = false;

    // Attendre que GX redescende avant d'autoriser le premier spin
    gxDeclenche = true;
  }

  // Scène 3 (étoiles)
  if (numero == 2) {
    etape = 0;
    motActif = false;
    historique = [];

    infos.show();

    // La trame démarre en fondu et tourne en boucle
    userStartAudio();
    trame.setVolume(0);
    trame.loop();
    trame.setVolume(volTrame, 2);
  }
}


// ========================================
// ORIENTATION DE L'OEUF
// ========================================

function accOeuf() {

  let roll = atan2(ay, az);

  let pitch = atan2(
    -ax,
    sqrt(ay * ay + az * az)
  );

  angleRoll = lerp(angleRoll, roll, 0.1);
  anglePitch = lerp(anglePitch, pitch, 0.1);
}


// ========================================
// DÉTECTION DES IMPACTS ET GX
// ========================================

function gererImpact() {

  // ------------------------------------
  // IMPACTS : PASSAGE À LA SCÈNE 2
  // ------------------------------------

  if (force < 20) {
    impactArme = true;
  }

  if (
    force > 30 &&
    impactArme &&
    millis() - dernierImpact > 500
  ) {

    impactArme = false;
    dernierImpact = millis();

    if (scene == 0) {

      if (nbmots < 3) {

        nbmots++;

      } else {

        // Passage à la scène 2
        changerScene(1);
      }
    }
  }

  // ------------------------------------
  // INTERACTION GX DANS LA SCÈNE 2
  // ------------------------------------

  if (scene == 1) {

    if (gx >= 8.731 && !gxDeclenche && !scene2Terminee) {

      gxDeclenche = true;

      // Avancer la texture de l'oeuf
      textureIndex = min(textureIndex + 1, texturesTerre.length - 1);

      // Faire tourner le panorama de 36°
      // Sens : droite vers gauche
      rotationFondYCible -= angleParSpin;

      console.log("SPIN !");
      console.log("Texture :", textureIndex + 1);
      console.log("Rotation cible :", degrees(rotationFondYCible));

      // Dernière texture atteinte : c'était la dernière rotation
      if (textureIndex == texturesTerre.length - 1) {
        scene2Terminee = true;
        tempsFinScene2 = millis();
      }
    }

    // Réarmer lorsque GX redescend
    if (gx < 8.731) {

      gxDeclenche = false;

    }

    // Après la dernière rotation et une courte pause : scène 3
    if (scene2Terminee && millis() - tempsFinScene2 > delaiAvantScene3) {
      changerScene(2);
    }
  }
}


// ========================================
// DESSIN DE LA PLUIE
// ========================================

function dessinerPluie() {

  pluie.fill(0, 40);
  pluie.noStroke();
  pluie.rect(0, 0, 1080, 1080);

  pluie.fill(250, 205, 165);

  for (let i = 0; i < colonnes.length; i++) {

    let lettre = lettres.charAt(
      floor(random(lettres.length))
    );

    pluie.text(
      lettre,
      i * tailleLettre,
      colonnes[i] * tailleLettre
    );

    colonnes[i]++;

    if (
      colonnes[i] * tailleLettre > 1080 &&
      random() > 0.95
    ) {

      colonnes[i] = 0;

    }
  }

  pluie.fill(250, 205, 165);
  pluie.textSize(14);
  pluie.text(message, 280, 700);
  pluie.textSize(tailleLettre);
}


// ========================================
// DRAW PRINCIPAL
// ========================================

function draw() {

  accOeuf();

  gererImpact();

  // Rotation progressive du panorama
  rotationFondY = lerp(
    rotationFondY,
    rotationFondYCible,
    0.06
  );

  if (scene == 0) {

    sceneMots();

  } else if (scene == 1) {

    scene2();

  } else if (scene == 2) {

    scene3();

  }
}


// ========================================
// SCÈNE 2 : ENVIRONNEMENT SPATIAL
// ========================================

function scene2() {

  background(0);

  // ------------------------------------
  // ENVIRONNEMENT SPATIAL 360
  // ------------------------------------

  push();

  noLights();
  noStroke();

  // Rotation horizontale du panorama
  rotateY(PI + rotationFondY);

  // Inverser la sphère pour voir l'intérieur
  scale(-1, 1, 1);

  texture(panorama);

  sphere(1200, 64, 48);

  pop();


  // ------------------------------------
  // LUMIÈRES DE L'OEUF
  // ------------------------------------

  ambientLight(150);

  directionalLight(
    255, 255, 255,
    0, 1, 1
  );


  // ------------------------------------
  // OEUF
  // ------------------------------------

  push();

  translate(0, 40, 100);

  scale(0.7);

  rotateZ(PI * 2);
  rotateX(PI);
  rotateZ(HALF_PI);

  // Orientation avec l'accéléromètre
  rotateX(angleRoll);
  rotateZ(anglePitch);

  noStroke();

  texture(texturesTerre[textureIndex]);

  model(oeuf);

  pop();
}


// ========================================
// SCÈNE 1 : PLUIE ET MOTS
// ========================================

function sceneMots() {

  background(0);

  // Intensité du contour de l'oeuf
  let cible = map(
    anglePitch,
    -HALF_PI,
    HALF_PI,
    0,
    255
  );

  cible = constrain(cible, 0, 255);

  strokeoeuf = lerp(strokeoeuf, cible, 0.1);

  let deviation = anglePitch * 2;

  let anglelumiere = millis() * 0.001;

  let lumY = -cos(anglelumiere);
  let lumZ = sin(anglelumiere);

  dessinerPluie();


  // ------------------------------------
  // LAMPE DE POCHE
  // ------------------------------------

  let dirX = -anglePitch * 0.5;
  let dirY = angleRoll * 0.5;

  ambientLight(10);

  spotLight(
    255, 255, 255,
    0, 0, 400,
    dirX, dirY, -1,
    PI / 8, 8
  );


  // ------------------------------------
  // FOND AVEC PLUIE
  // ------------------------------------

  push();

  translate(0, 0, -400);

  noStroke();

  texture(pluie);

  plane(1600, 1600);

  pop();


  // ------------------------------------
  // LES MOTS
  // ------------------------------------

  noLights();

  textFont(police);
  textAlign(CENTER, CENTER);
  fill(255);

  for (let i = 0; i < nbmots; i++) {

    textSize(taillemot[i]);

    text(
      mots[i],
      posX[i],
      posY[i]
    );

  }


  // ------------------------------------
  // LUMIÈRES DE L'OEUF
  // ------------------------------------

  ambientLight(150);

  directionalLight(
    255, 255, 255,
    lumY, deviation, lumZ
  );

  push();

  translate(0, -40, 0);

  rotateZ(PI * 2);
  rotateX(PI);

  // Oeuf original sans texture terrestre
  stroke(strokeoeuf);

  fill(240, 220, 180);

  model(oeuf);

  pop();
}


// ========================================
// SCÈNE 3 : LES ÉTOILES
// ========================================

function scene3() {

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

  // --- L'oeuf avec la texture ---
  push();

  translate(0, -40, 0);

  // Ces deux lignes servent à mettre l'oeuf debout
  rotateZ(PI * 2);
  rotateX(PI);

  noStroke();
  texture(melange);
  model(oeuf);

  pop();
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

// On affiche la texture "mot" et on joue le sample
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
    let largeur = w * tailleSymbole;
    let hauteur = largeur * img.height / img.width;

    melange.push();
    melange.translate(w / 2 + decalageX, h / 2 + decalageY);   // on va au centre du symbole
    melange.rotate(-HALF_PI);                                  // rotation de 90°
    melange.imageMode(CENTER);
    melange.image(img, 0, 0, largeur, hauteur);                // 0, 0 = le centre où on est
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
  let texte = "origines de la : "  + " vie ";
  //texte = texte + "<br>force : " ;

  if (etape < fenetres.length) {
    let n = fenetres[etape];
    texte = texte + "<br>quelle " +  " est-elle  " ;
    texte = texte + "<br>pourquoi ? " ;
  } else {
    texte = texte + "<br>???";
  }

  infos.html(texte);
}


// ========================================
// CLAVIER ET SOURIS
// ========================================

function keyPressed() {

  // R ou 1 : on recommence tout depuis la scène 1
  if (key == "r" || key == "1") {
    changerScene(0);
  }

  // 2 : saute directement à la scène 2 (espace)
  if (key == "2") {
    changerScene(1);
  }

  // 3 : saute directement à la scène 3 (étoiles)
  if (key == "3") {
    changerScene(2);
  }

  // S : simule un secouage dans la scène 3 (pour tester sans le MPU)
  if (key == "s" && scene == 2) {
    declencherMot();
  }

  // D : cache ou montre le texte d'information de la scène 3
  if (key == "d" && scene == 2) {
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
}
