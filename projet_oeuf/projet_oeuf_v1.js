// Adresse du Feather
let ipFeather = "192.168.0.197";

let police;
let mots = ["Quel", "est le sens", "de la vie ?"];
let nbmots = 0; 
let oeuf;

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
let posX = [-300, 0, 300];
let posY = [-350, 300, -350];

function preload() {
  oeuf = loadModel("Egg_OBJ.obj", true);
  police = loadFont("BebasNeue-Regular.ttf")
}

function setup() {
  createCanvas(1080, 1080, WEBGL);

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

function draw() {
  background(0);
  let roll = atan2(ay, az);
  let pitch = atan2(-ax, sqrt(ay * ay + az * az));

  angleRoll = lerp(angleRoll, roll, 0.1);
  anglePitch = lerp(anglePitch, pitch, 0.1);

  let deviation = anglePitch *2;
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

textFont(police);
textSize(130);
textAlign(CENTER, CENTER);
fill(255);

for (let i = 0; i < nbmots; i++) {
  text(mots[i], posX[i], posY[i]);
}

  // Lumières
  ambientLight(150);
  directionalLight(255, 255, 255, lumY, deviation, lumZ);

  //texte

  

  // On tourne l'oeuf
  // rotateX(angleRoll);
  // rotateZ(anglePitch);

  // Ces deux lignes servent à mettre l'oeuf debout au départ
  rotateZ(PI * 2);
  rotateX(PI);

  // On dessine l'oeuf
  //noStroke();
  stroke(750);
  fill(240, 220, 180);
  model(oeuf);
}