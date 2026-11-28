const IP_FEATHER = "192.168.0.197";

let oeuf3D;
let textureOeuf;
let maFont;

let pitch = 0;
let roll = 0;
let pitchLisse = 0;
let rollLisse = 0;
let enCours = false;

const LISSAGE = 0.15;

function preload() {
  oeuf3D = loadModel("Egg_OBJ.obj", true);
  textureOeuf = loadImage("egg_texture.png");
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
      const p = Number(valeurs[0]);
      const r = Number(valeurs[1]);
      if (isFinite(p) && isFinite(r)) {
        pitch = p;
        roll = r;
      }
    } catch (erreur) {}
    enCours = false;
  }
  setTimeout(boucleCapteur, 30);
}

function draw() {
  background(255);

  // --- 1. Le texte (dessiné en premier, sans rotation ni lumière) ---
  push();
  fill(1);
  noStroke();
  textFont(maFont);
  textAlign(CENTER, CENTER);
  textSize(22);
  text("Découvrez l'origine de la vie", 0, -300); // y négatif = vers le haut
  pop();

  // --- 2. L'oeuf ---
  ambientLight(150);
  directionalLight(255, 255, 255, 1, 0.5, -1);

  pitchLisse = lerp(pitchLisse, pitch, LISSAGE);
  rollLisse = lerp(rollLisse, roll, LISSAGE);

  rotateX(radians(rollLisse));
  rotateZ(radians(pitchLisse));
  rotateX(PI);

  noStroke();
  texture(textureOeuf);
  scale(1);
  model(oeuf3D);
}