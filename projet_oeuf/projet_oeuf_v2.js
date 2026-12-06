const IP_FEATHER = "192.168.0.197";
const NB_TEXTURES = 30;   // nombre d'images de texture
const NB_SONS = 4;        // <-- mets ici le nombre de fichiers crac_X.wav

let oeuf3D;
let maFont;

let textures = [];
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

const REPETITION = 3;   // 1 = comme avant, 3 = fissures 3 fois plus petites

function setup() {
  createCanvas(1080, 1080, WEBGL);

  // Textures sans couture
  for (let i = 0; i < NB_TEXTURES; i++) {
    textures[i] = rendreSansCouture(textures[i]);
  }

  // Répétition de la texture sur l'oeuf
  textureWrap(REPEAT);
  for (let i = 0; i < oeuf3D.uvs.length; i++) {
    oeuf3D.uvs[i] = oeuf3D.uvs[i] * REPETITION;
  }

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

    // Texture suivante
    if (numero < NB_TEXTURES - 1) {
      numero = numero + 1;
    }

    // Son au hasard : floor(random(5)) donne 0, 1, 2, 3 ou 4
    let choix = floor(random(NB_SONS));
    sons[choix].play();

    console.log("IMPACT ! force =", force, " -> texture", numero + 1, " son", choix + 1);
  }
// Rend une image "sans couture" : le centre de l'image fond vers
// une copie décalée de moitié, dont les bords se raccordent.
function rendreSansCouture(img) {
  let W = img.width;
  let H = img.height;

  // Copie décalée de moitié (4 quarts remis dans l'autre sens)
  let g = createGraphics(W, H);
  g.pixelDensity(1);
  g.image(img, W / 2, H / 2);
  g.image(img, -W / 2, H / 2);
  g.image(img, W / 2, -H / 2);
  g.image(img, -W / 2, -H / 2);

  // Image originale, transparente sur les bords et opaque au centre
  let m = createGraphics(W, H);
  m.pixelDensity(1);
  m.image(img, 0, 0);
  let ctx = m.drawingContext;
  ctx.globalCompositeOperation = "destination-in";

  let gx = ctx.createLinearGradient(0, 0, W, 0);
  gx.addColorStop(0, "rgba(0,0,0,0)");
  gx.addColorStop(0.5, "rgba(0,0,0,1)");
  gx.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, W, H);

  let gy = ctx.createLinearGradient(0, 0, 0, H);
  gy.addColorStop(0, "rgba(0,0,0,0)");
  gy.addColorStop(0.5, "rgba(0,0,0,1)");
  gy.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";

  // On pose l'original fondu par-dessus la copie décalée
  g.image(m, 0, 0);
  return g;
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