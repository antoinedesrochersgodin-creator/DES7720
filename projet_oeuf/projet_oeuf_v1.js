const IP_FEATHER = "192.168.0.197";
const NB_TEXTURES = 30;   // nombre d'images de texture
const NB_SONS = 4;        // <-- mets ici le nombre de fichiers crac_X.wav

const NB_VIE = 11;            // nombre de fichiers lavie_XX.wav
const CHANCE_SAMPLE = 0.35;   // 0.35 = environ 1 coup sur 3 déclenche un sample
const MIN_SANS_SAMPLE = 1;    // minimum de coups "crac seul" entre deux samples

let vie = [];                 // la liste des samples
let coupsSansSample = MIN_SANS_SAMPLE;  // à 1 au départ : le 1er coup peut déjà avoir un sample

let oeuf3D;
let maFont;

let textures = [];
let flashrouge = 0;
let sons = [];            // la liste des sons de craquement
let numero = 0;
let dernierImpact = 0;

let pitch = 0;
let roll = 0;
let force = 0;
let pitchLisse = 0;
let rollLisse = 0;
let enCours = false;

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
  boucleCapteur();
}

async function boucleCapteur() {
  if (!enCours) {
    enCours = true;
    try {
      const reponse = await fetch("http://" + IP_FEATHER + "/", {
        cache: "no-store",
        signal: AbortSignal.timeout(500)
      });
      const texte = await reponse.text();
      const valeurs = texte.trim().split(",");

      if (valeurs.length === 3) {
        const p = parseFloat(valeurs[0]);
        const r = parseFloat(valeurs[1]);
        const f = parseFloat(valeurs[2]);
        if (isFinite(p) && isFinite(r) && isFinite(f)) {
          pitch = p;
          roll = r;
          force = f;
        }
      }
    } catch (erreur) {}
    enCours = false;
  }
  setTimeout(boucleCapteur, 30);
}

function draw() {
 flashrouge = flashrouge * 0.92;

let g = lerp(255, 40, flashrouge);
background(255, g, g);

  // --- Détection d'impact ---
  if (force > 25 && millis() - dernierImpact > 500) {
    dernierImpact = millis();

    flashrouge = 1;

    // Texture suivante
    if (numero < NB_TEXTURES - 1) {
      numero = numero + 1;
    }

    // Son au hasard : floor(random(5)) donne 0, 1, 2, 3 ou 4
    let choix = floor(random(NB_SONS));
    sons[choix].play();

        // Sample "vie" : seulement si assez de coups sans sample ET si le hasard le veut
    if (coupsSansSample >= MIN_SANS_SAMPLE && random() < CHANCE_SAMPLE) {
      let choixVie = floor(random(NB_VIE));
      vie[choixVie].play();
      coupsSansSample = 0;               // on repart de zéro
      console.log("  + sample vie", choixVie + 1);
    } else {
      coupsSansSample = coupsSansSample + 1;   // un coup "crac seul" de plus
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

  pitchLisse = lerp(pitchLisse, pitch, 0.15);
  rollLisse = lerp(rollLisse, roll, 0.15);

  rotateX(radians(rollLisse));
  rotateZ(radians(pitchLisse));
  rotateX(PI);

  noStroke();
  texture(textures[numero]);
  scale(1);
  model(oeuf3D);
}

// Un clic sur la page débloque le son (obligatoire dans les navigateurs)
function mousePressed() {
  userStartAudio();
}

function keyPressed() {
  if (key === "r") {
    numero = 0;
  }
}