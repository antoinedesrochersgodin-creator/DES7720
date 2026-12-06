const IP_FEATHER = "192.168.0.197";
const NB_TEXTURES = 30;   // nombre total d'images

let oeuf3D;
let maFont;

let textures = [];      // la liste des 30 images
let numero = 0;         // image affichée : 0 = texture_oeuf_01 ... 29 = texture_oeuf_30
let dernierImpact = 0;

let pitch = 0;
let roll = 0;
let force = 0;
let pitchLisse = 0;
let rollLisse = 0;
let enCours = false;

function preload() {
  oeuf3D = loadModel("Egg_OBJ.obj", true);

  // Boucle : i va de 0 à 29, et le fichier est i + 1 (de 1 à 30)
  for (let i = 0; i < NB_TEXTURES; i++) {
    textures[i] = loadImage("texture/texture_oeuf_" + nf(i + 1, 2) + ".png");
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
  background(255);

  // --- Détection d'impact ---
  if (force > 25 && millis() - dernierImpact > 500) {
    dernierImpact = millis();

    // On avance d'une image, sans dépasser la dernière
    if (numero < NB_TEXTURES - 1) {
      numero = numero + 1;
    }
    console.log("IMPACT ! force =", force, " -> texture", numero + 1);
  }

  // --- Le texte (fixe, en haut) ---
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

// Touche "r" : revient à la première image
function keyPressed() {
  if (key === "r") {
    numero = 0;
  }
}