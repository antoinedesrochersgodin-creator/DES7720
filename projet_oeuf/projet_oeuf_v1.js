
// Adresse du Feather
let ipFeather = "192.168.0.197";

let scene = 0;
let police;
let police2;

let mots = ["Quel", "est l'origine", "de la vie ?"];
let nbmots = 0;
let taillemot = [130, 100, 40];

let oeuf;
let bg;
let strokeoeuf = 0;

// La pluie verte
let pluie;
let colonnes = [];
let tailleLettre = 13;
let lettres = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let message = "SECOUEZ L'OEUF";

// Accéléromètre
let ax = 0;
let ay = 0;
let az = 0;
let gx = 0;
let force = 0;

let gxDeclenche = false;

let anglePitch = 0;
let angleRoll = 0;

// Détection des impacts
let dernierImpact = 0;
let impactArme = true;

// Communication Feather
let enCours = false;

// Position des mots
let posX = [-300, 0, 420];
let posY = [-350, 320, 0];

// Textures de la Terre
let texturesTerre = [];
let textureIndex = 0;

let rotationTerre = 0;


// -------------------------
// CHARGEMENT DES FICHIERS
// -------------------------

function preload() {

  oeuf = loadModel("Egg_OBJ.obj", true);

  bg = loadImage("background/scene2_background.png");

  police = loadFont("BebasNeue-Regular.ttf");
  police2 = loadFont("Sixtyfour-Regular-VariableFont_BLED,SCAN.ttf");

  // Charger les 8 textures
  for (let i = 1; i <= 8; i++) {
    let numero = nf(i, 2);
    texturesTerre.push(
      loadImage("texture_terre/terre_UV_" + numero + ".png")
    );
  }
}


// -------------------------
// INITIALISATION
// -------------------------

function setup() {

  createCanvas(1080, 1080, WEBGL);

  pluie = createGraphics(1080, 1080);
  pluie.pixelDensity(1);
  pluie.background(0);
  pluie.textFont(police2);
  pluie.textSize(tailleLettre);

  for (let i = 0; i < 1080 / tailleLettre; i++) {
    colonnes[i] = floor(random(0, 50));
  }

  // Lire le Feather 10 fois par seconde
  setInterval(lireCapteur, 100);
}


// -------------------------
// LECTURE DU FEATHER
// -------------------------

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
    console.log("GX reçu :", gx);
    force = parseFloat(valeurs[6]);

  } catch (erreur) {

    console.log("Pas de données du Feather :", erreur);

  }

  enCours = false;
}


// -------------------------
// ORIENTATION DE L'OEUF
// -------------------------

function accOeuf() {

  let roll = atan2(ay, az);
  let pitch = atan2(-ax, sqrt(ay * ay + az * az));

  angleRoll = lerp(angleRoll, roll, 0.1);
  anglePitch = lerp(anglePitch, pitch, 0.1);
}


// -------------------------
// DÉTECTION DES IMPACTS
// -------------------------

function gererImpact() {

  // Détection des impacts : transition scène 1 vers scène 2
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
        scene = 1;
        textureIndex = 0;
      }
    }
  }

  // Interaction indépendante dans la scène 2
  if (scene == 1) {

    if (gx >= 8.731 && !gxDeclenche) {

      gxDeclenche = true;

      textureIndex = min(textureIndex + 1, 7);
      rotationTerre += TWO_PI;
    }

    if (gx < 8.731) {
      gxDeclenche = false;
    }
  }
}

// -------------------------
// DESSIN DE LA PLUIE
// -------------------------

function dessinerPluie() {

  pluie.fill(0, 40);
  pluie.noStroke();
  pluie.rect(0, 0, 1080, 1080);

  pluie.fill(250, 205, 165);

  for (let i = 0; i < colonnes.length; i++) {

    let lettre = lettres.charAt(floor(random(lettres.length)));

    pluie.text(lettre, i * tailleLettre, colonnes[i] * tailleLettre);

    colonnes[i]++;

    if (colonnes[i] * tailleLettre > 1080 && random() > 0.95) {
      colonnes[i] = 0;
    }
  }

  pluie.fill(250, 205, 165);
  pluie.textSize(14);
  pluie.text(message, 280, 700);
  pluie.textSize(tailleLettre);
}


// -------------------------
// DRAW PRINCIPAL
// -------------------------

function draw() {

  accOeuf();

  gererImpact();

  if (scene == 0) {
    sceneMots();
  } else if (scene == 1) {
    scene2();
  }
}


// -------------------------
// SCÈNE 2 : TERRE
// -------------------------

function scene2() {

  // Background
  imageMode(CORNER);
  image(bg, -width / 2, -height / 2, width, height);

  // Lumières
  ambientLight(150);
  directionalLight(255, 255, 255, 0, 1, 1);

  // Oeuf
  push();

  translate(-45, -40, 100);
  scale(0.7);

rotateZ(PI * 2);
rotateX(PI);
rotateZ(HALF_PI);

  // Rotation avec l'accéléromètre
  rotateX(angleRoll);
  rotateZ(anglePitch);

  noStroke();

  // Texture terrestre progressive
rotateY(rotationTerre);
texture(texturesTerre[textureIndex]);
model(oeuf);

  pop();
}


// -------------------------
// SCÈNE 1 : PLUIE ET MOTS
// -------------------------

function sceneMots() {

  background(0);

  // Intensité du contour de l'oeuf
  let cible = map(anglePitch, -HALF_PI, HALF_PI, 0, 255);
  cible = constrain(cible, 0, 255);

  strokeoeuf = lerp(strokeoeuf, cible, 0.1);

  let deviation = anglePitch * 2;

  let anglelumiere = millis() * 0.001;
  let lumY = -cos(anglelumiere);
  let lumZ = sin(anglelumiere);

  dessinerPluie();

  // Lampe de poche
  let dirX = -anglePitch * 0.5;
  let dirY = angleRoll * 0.5;

  ambientLight(10);

  spotLight(
    255, 255, 255,
    0, 0, 400,
    dirX, dirY, -1,
    PI / 8, 8
  );

  // Fond avec pluie
  push();

  translate(0, 0, -400);

  noStroke();
  texture(pluie);
  plane(1600, 1600);

  pop();

  noLights();

  // Les mots
  textFont(police);
  textAlign(CENTER, CENTER);
  fill(255);

  for (let i = 0; i < nbmots; i++) {

    textSize(taillemot[i]);
    text(mots[i], posX[i], posY[i]);

  }

  // Lumières de l'oeuf
  ambientLight(150);

  directionalLight(
    255, 255, 255,
    lumY, deviation, lumZ
  );

  push();

  translate(0, -40, 0);

  rotateZ(PI * 2);
  rotateX(PI);

  // Oeuf original : aucune texture terrestre ici
  stroke(strokeoeuf);
  fill(240, 220, 180);

  model(oeuf);

  pop();
}
