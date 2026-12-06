const IP_FEATHER = "192.168.0.197";
const NB_TEXTURES = 30;   // nombre d'images de texture
const NB_SONS = 4;        // <-- mets ici le nombre de fichiers crac_X.wav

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