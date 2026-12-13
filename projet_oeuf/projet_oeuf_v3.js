const IP_FEATHER = "192.168.0.197";
const NB_TEXTURES = 30;   // nombre d'images de texture
const NB_SONS = 4;        // nombre de fichiers crac_X.wav
const NB_VIE = 11;        // nombre de fichiers lavie_XX.wav
const CHANCE_SAMPLE = 0.35;   // 0.35 = environ 1 coup sur 3 déclenche un sample
const MIN_SANS_SAMPLE = 1;    // minimum de coups "crac seul" entre deux samples

// --- Orientation fixe du modèle (oeuf debout, pointe à midi) --------------
// Appliquée AU MODÈLE, après le mouvement du capteur.
// Si la pointe est à 3h, mets ORIENT_Z = -90. Si elle est à 6h, mets 180.
// Si l'oeuf est couché, essaie ORIENT_X = 0, 90, 180 ou 270.
const ORIENT_X = 270;
const ORIENT_Z = 90;

// --- Correspondance axes capteur -> axes écran --------------------------------
// [indice du capteur (0=x, 1=y, 2=z), signe]
// Écran p5 : x = droite, y = BAS, z = vers toi.
// Appuie sur D pour voir les valeurs et ajuster si l'oeuf penche du mauvais côté.
const MAP_X = [0, 1];
const MAP_Y = [1, 1];
const MAP_Z = [2, 1];
const SENS = 1;               // mets -1 si l'oeuf tourne à l'envers du capteur

// --- Fusion capteur ------------------------------------------------------------
const GRAVITE = 9.81;
const CONFIANCE_ACC = 0.03;   // part de l'accéléromètre à chaque mesure (0.02 à 0.05)
const TOLERANCE_ACC = 2.0;    // accéléromètre ignoré si |a| s'écarte de 9.81 de plus que ça (choc)
const LISSAGE = 0.25;         // lissage à l'affichage (0.1 = très doux, 0.5 = réactif)

// --- Veille ---------------------------------------------------------------------
const DELAI_VEILLE = 60000;   // 1 minute sans activité (ms)
const SEUIL_ACC = 0.6;        // m/s² de variation = activité
const SEUIL_GYRO = 0.1;       // rad/s = activité
const DUREE_FADE_IN = 1500;   // durée du fondu au réveil (ms)

let vie = [];
let coupsSansSample = MIN_SANS_SAMPLE;
let oeuf3D, maFont;
let textures = [];
let sons = [];
let flashrouge = 0;
let numero = 0;
let dernierImpact = 0;
let enCours = false;
let debug = false;

// Données capteur
let force = 0;
let g = [0, 1, 0];          // direction "haut" mesurée dans le repère du capteur (fusionnée)
let gLisse = [0, 1, 0];
let gRef = [0, 1, 0];       // position debout (calibration)
let gInit = false;
let derniereMesure = 0;
let accBrute = [0, 0, 0];
let gyroBrut = [0, 0, 0];

// Suivi de la connexion
let derniereReception = 0;
let dernierMessageErreur = 0;
let derniereErreur = "";

// Veille
let derniereActivite = 0;
let accRef = [0, 0, 0];
let luminosite = 1;

// ---------- Petits outils vectoriels ----------
function mag3(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm3(v) {
  let m = mag3(v);
  return m > 1e-9 ? [v[0] / m, v[1] / m, v[2] / m] : [0, 1, 0];
}

function preload() {
  oeuf3D = loadModel("Egg_OBJ.obj", true);

  for (let i = 0; i < NB_TEXTURES; i++) {
    textures[i] = loadImage("texture/texture_oeuf_" + nf(i + 1, 2) + ".png");
  }
  for (let i = 0; i < NB_VIE; i++) {
    vie[i] = loadSound("vie/lavie_" + nf(i + 1, 2) + ".wav");
  }
  // Les sons s'appellent crac_1.wav, crac_2.wav... (sans zéro devant)
  for (let i = 0; i < NB_SONS; i++) {
    sons[i] = loadSound("son/crac_" + (i + 1) + ".wav");
  }

  maFont = loadFont("Sixtyfour-Regular-VariableFont_BLED,SCAN.ttf");
}

function setup() {
  createCanvas(1080, 1080, WEBGL);
  derniereActivite = millis();
  boucleCapteur();
}

// Format attendu : ax,ay,az,gx,gy,gz,force  (virgules ou espaces)
async function boucleCapteur() {
  if (!enCours) {
    enCours = true;
    try {
      const reponse = await fetch("http://" + IP_FEATHER + "/", {
        cache: "no-store",
        signal: AbortSignal.timeout(500)
      });
      const texte = await reponse.text();
      const v = texte.trim().split(/[\s,]+/).map(parseFloat);

      if (v.length === 7 && v.every(isFinite)) {
        derniereReception = millis();
        traiterMesure(v[0], v[1], v[2], v[3], v[4], v[5], v[6]);
      } else {
        signalerErreur("Format inattendu (" + v.length + " valeurs, 7 attendues) : " + texte);
      }
    } catch (erreur) {
      signalerErreur("Connexion impossible : " + erreur.message);
    }
    enCours = false;
  }
  setTimeout(boucleCapteur, 20);
}

// Affiche l'erreur dans la console (au plus une fois toutes les 2 secondes)
function signalerErreur(message) {
  derniereErreur = message;
  if (millis() - dernierMessageErreur > 2000) {
    dernierMessageErreur = millis();
    console.warn(message);
  }
}

// Fusion complémentaire : le gyroscope donne le mouvement rapide et lisse,
// l'accéléromètre corrige la dérive lentement.
function traiterMesure(ax, ay, az, gx, gy, gz, f) {
  let maintenant = millis();
  let dt = derniereMesure ? (maintenant - derniereMesure) / 1000 : 0;
  derniereMesure = maintenant;
  dt = Math.min(dt, 0.2);

  accBrute = [ax, ay, az];
  gyroBrut = [gx, gy, gz];
  force = f;

  let aMag = mag3(accBrute);

  if (!gInit) {
    if (aMag < 1) return;
    g = norm3(accBrute);
    gLisse = g.slice();
    gRef = g.slice();       // le capteur est supposé debout au démarrage
    accRef = accBrute.slice();
    gInit = true;
    return;
  }

  // 1) Intégration du gyroscope : un vecteur fixe vu depuis le capteur tourne à -ω
  let wxg = cross3(gyroBrut, g);
  g = norm3([g[0] - wxg[0] * dt, g[1] - wxg[1] * dt, g[2] - wxg[2] * dt]);

  // 2) Correction par l'accéléromètre, seulement quand il mesure surtout la gravité
  if (Math.abs(aMag - GRAVITE) < TOLERANCE_ACC) {
    let an = norm3(accBrute);
    g = norm3([
      g[0] * (1 - CONFIANCE_ACC) + an[0] * CONFIANCE_ACC,
      g[1] * (1 - CONFIANCE_ACC) + an[1] * CONFIANCE_ACC,
      g[2] * (1 - CONFIANCE_ACC) + an[2] * CONFIANCE_ACC
    ]);
  }

  // 3) Activité (pour la veille)
  let dAcc = mag3([ax - accRef[0], ay - accRef[1], az - accRef[2]]);
  if (dAcc > SEUIL_ACC || mag3(gyroBrut) > SEUIL_GYRO) {
    derniereActivite = maintenant;
    accRef = accBrute.slice();
  }
}

function dessinerVoileNoir() {
  let alpha = (1 - luminosite) * 255;
  if (alpha < 1) return;

  push();
  resetMatrix();
  noLights();
  noStroke();
  fill(0, alpha);
  drawingContext.disable(drawingContext.DEPTH_TEST);
  rect(-width / 2, -height / 2, width, height);
  drawingContext.enable(drawingContext.DEPTH_TEST);
  pop();
}

function draw() {
  // --- Veille / réveil ---
  let enVeille = millis() - derniereActivite > DELAI_VEILLE;
  if (enVeille) {
    luminosite = 0;
  } else {
    luminosite = min(1, luminosite + deltaTime / DUREE_FADE_IN);
  }

  // --- Fond ---
  flashrouge = flashrouge * 0.92;
  let fond = lerp(255, 40, flashrouge);
  background(255, fond, fond);

  // --- Détection d'impact ---
  if (force > 25 && millis() - dernierImpact > 500) {
    dernierImpact = millis();
    flashrouge = 1;

    // Texture suivante
    if (numero < NB_TEXTURES - 1) {
      numero = numero + 1;
    }

    // Son de craquement au hasard
    let choix = floor(random(NB_SONS));
    sons[choix].play();

    // Sample "vie" : seulement si assez de coups sans sample ET si le hasard le veut
    if (coupsSansSample >= MIN_SANS_SAMPLE && random() < CHANCE_SAMPLE) {
      let choixVie = floor(random(NB_VIE));
      vie[choixVie].play();
      coupsSansSample = 0;
      console.log("  + sample vie", choixVie + 1);
    } else {
      coupsSansSample = coupsSansSample + 1;
    }

    console.log("IMPACT ! force =", force, " -> texture", numero + 1, " son", choix + 1);
  }

  // --- Le texte ---
  push();
  fill(0);
  noStroke();
  textFont(maFont);
  textAlign(CENTER, CENTER);
  textSize(30);
  text("Découvrez le sens de la vie.", 0, -420);
  pop();

  // --- L'oeuf ---
  ambientLight(150);
  directionalLight(255, 255, 255, 1, 0.5, -1);

  // Lissage vectoriel (pas d'angle -> pas de saut à ±180°)
  gLisse = norm3([
    lerp(gLisse[0], g[0], LISSAGE),
    lerp(gLisse[1], g[1], LISSAGE),
    lerp(gLisse[2], g[2], LISSAGE)
  ]);

  // Rotation la plus courte qui amène gLisse vers gRef = inclinaison actuelle du capteur
  let axe = cross3(gLisse, gRef);
  let s = mag3(axe);
  let angle = Math.atan2(s, dot3(gLisse, gRef));

  push();
  if (s > 1e-4) {
    axe = [axe[0] / s, axe[1] / s, axe[2] / s];
    // Conversion repère capteur -> repère écran
    let axeEcran = [
      MAP_X[1] * axe[MAP_X[0]],
      MAP_Y[1] * axe[MAP_Y[0]],
      MAP_Z[1] * axe[MAP_Z[0]]
    ];
    rotate(angle * SENS, axeEcran);
  }
  // Orientation fixe du modèle : oeuf debout au repos
  rotateZ(radians(ORIENT_Z));
  rotateX(radians(ORIENT_X));

  noStroke();
  texture(textures[numero]);
  scale(1);
  model(oeuf3D);
  pop();

  dessinerVoileNoir();

  // --- Debug (touche D) ---
  if (debug) {
    let connecte = derniereReception > 0 && millis() - derniereReception < 1000;
    push();
    resetMatrix();
    noLights();
    fill(connecte ? color(0, 120, 0) : color(200, 0, 0));
    textFont(maFont);
    textSize(14);
    textAlign(LEFT, TOP);
    text((connecte ? "Capteur : OK" : "Capteur : AUCUNE DONNEE") +
         (connecte ? "" : "\n" + derniereErreur) +
         "\nacc " + accBrute.map(v => nf(v, 1, 2)).join(" ") +
         "\ngyro " + gyroBrut.map(v => nf(v, 1, 2)).join(" ") +
         "\ng " + g.map(v => nf(v, 1, 2)).join(" ") +
         "\nangle " + nf(degrees(angle), 1, 1) +
         "\nforce " + nf(force, 1, 1), -width / 2 + 20, -height / 2 + 20);
    pop();
  }
}

// Un clic sur la page débloque le son (obligatoire dans les navigateurs)
function mousePressed() {
  userStartAudio();
}

function keyPressed() {
  if (key === "r") {
    numero = 0;
  }
  // C : le capteur est actuellement dans la position "debout" -> on enregistre ce zéro
  if (key === "c" || key === "C") {
    gRef = g.slice();
    console.log("Calibré, gRef =", gRef);
  }
  // D : affiche / cache les valeurs du capteur et l'état de la connexion
  if (key === "d" || key === "D") {
    debug = !debug;
  }
}