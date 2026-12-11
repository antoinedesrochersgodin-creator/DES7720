// Adresse du Feather
let ipFeather = "192.168.0.197";

let police;
let mots = ["Quel", "est le sens", "de la vie ?"];
let nbmots = 0;
let taillemot = [130, 100, 40];
let oeuf;
let strokeoeuf = 0;

// La pluie verte (style Matrix)
let pluie;            // l'image de la pluie verte
let colonnes = [];    // la position actuelle de chaque colonne
let tailleLettre = 13;
let lettres = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let message = "SECOUEZ L'OEUF";

// Les valeurs de l'accéléromètre
let ax = 0;
let ay = 0;
let az = 0;

// Les angles de l'oeuf
let anglePitch = 0;
let angleRoll = 0;
let force = 0;
let dernierImpact = 0;

// Pour ne pas faire deux demandes en même temps
let enCours = false;

//position des mots
let posX = [-300, 0, 420];
let posY = [-350, 320, 0];

function preload() {
  oeuf = loadModel("Egg_OBJ.obj", true);
  police = loadFont("BebasNeue-Regular.ttf");
  police2 = loadFont("Sixtyfour-Regular-VariableFont_BLED,SCAN.ttf");
}

function setup() {
  createCanvas(1080, 1080, WEBGL);

  // L'image où on dessine la pluie verte
  pluie = createGraphics(1080, 1080);
  pluie.pixelDensity(1);
  pluie.background(0);
  pluie.textFont(police2);
  pluie.textSize(tailleLettre);



  // Chaque colonne commence à une hauteur différente
  for (let i = 0; i < 1080 / tailleLettre; i++) {
    colonnes[i] = floor(random(0, 50));
  }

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

    ax = parseFloat(valeurs[0]);
    ay = parseFloat(valeurs[1]);
    az = parseFloat(valeurs[2]);
    force = parseFloat(valeurs[6]);
  } catch (erreur) {
    console.log("Pas de données du Feather :", erreur);
  }

  enCours = false;
}

// Dessine la pluie verte dans l'image "pluie"
function dessinerPluie() {
  // Un voile noir transparent qui fait disparaître doucement les lettres
  pluie.fill(0, 40);
  pluie.noStroke();
  pluie.rect(0, 0, 1080, 1080);

  // Les lettres vertes qui tombent
  pluie.fill(250, 205, 165);
  for (let i = 0; i < colonnes.length; i++) {
    let lettre = lettres.charAt(floor(random(lettres.length)));
    pluie.text(lettre, i * tailleLettre, colonnes[i] * tailleLettre);

    colonnes[i] = colonnes[i] + 1;

    // En bas de l'image, on recommence en haut (pas toutes en même temps)
    if (colonnes[i] * tailleLettre > 1080 && random() > 0.95) {
      colonnes[i] = 0;
    }
  }

  // Le message caché, dans un vert un peu plus sombre
  pluie.fill(250, 205, 165);
  pluie.textSize(14);
  pluie.text(message, 280, 700);
  pluie.textSize(tailleLettre);
}

function draw() {
  background(0);

  // On transforme l'angle (-90° à +90°) en valeur de 0 à 750
let cible = map(anglePitch, -HALF_PI, HALF_PI, 0, 255);
cible = constrain(cible, 0, 255);

// On adoucit le changement
strokeoeuf = lerp(strokeoeuf, cible, 0.1);

  let roll = atan2(ay, az);
  let pitch = atan2(-ax, sqrt(ay * ay + az * az));

  angleRoll = lerp(angleRoll, roll, 0.1);
  anglePitch = lerp(anglePitch, pitch, 0.1);

  let deviation = anglePitch * 2;
  let anglelumiere = millis() * 0.001;
  let lumY = -cos(anglelumiere);
  let lumZ = sin(anglelumiere);

  //detecter les impacts
  if (force > 25 && millis() - dernierImpact > 500) {
    dernierImpact = millis();

    if (nbmots < 3) {
      nbmots = nbmots + 1;
    }
  }

  // --- Le fond : la pluie verte éclairée par la lampe de poche ---
  dessinerPluie();

  // La lampe de poche suit l'angle de l'oeuf
  let dirX = -anglePitch * 0.5;
  let dirY = angleRoll * 0.5;

  ambientLight(10);   // presque noir quand la lampe n'éclaire pas
  spotLight(255, 255, 255, 0, 0, 400, dirX, dirY, -1, PI / 8, 8);

  // Le plan derrière l'oeuf, avec la pluie dessus
  push();
  translate(0, 0, -400);
  noStroke();
  texture(pluie);
  plane(1600, 1600);
  pop();

  // On efface la lampe de poche : elle n'éclaire que le fond
  noLights();

  // --- Les mots ---
  textFont(police);
  textAlign(CENTER, CENTER);
  fill(255);

  for (let i = 0; i < nbmots; i++) {
    textSize(taillemot[i]);
    text(mots[i], posX[i], posY[i]);
  }

  // --- Les lumières de l'oeuf ---
  ambientLight(150);
  directionalLight(255, 255, 255, lumY, deviation, lumZ);

  // On tourne l'oeuf
  // rotateX(angleRoll);
  // rotateZ(anglePitch);

  translate(0, -40, 0);

  // Ces deux lignes servent à mettre l'oeuf debout au départ
  rotateZ(PI * 2);
  rotateX(PI);

  // On dessine l'oeuf
  //noStroke();
  stroke(strokeoeuf);
  fill(240, 220, 180);
  model(oeuf);
}