const IP_FEATHER = "192.168.0.197"; // l'IP de ton Feather

let oeuf3D;
let textureOeuf;

let pitch = 0;
let roll = 0;

function preload() {
  oeuf3D = loadModel("Egg_OBJ.obj", true);
  textureOeuf = loadImage("egg_texture.png");
}

function setup() {
  createCanvas(1080, 1080, WEBGL);
  setInterval(lireCapteur, 50); // demande les données 20 fois par seconde
}

async function lireCapteur() {
  try {
    let reponse = await fetch("http://" + IP_FEATHER + "/");
    let texte = await reponse.text();
    let valeurs = texte.trim().split(",");
    pitch = Number(valeurs[0]);
    roll = Number(valeurs[1]);
  } catch (erreur) {}
}

function draw() {
  background(255);
  ambientLight(90);
  directionalLight(255, 255, 255, 1, 0.5, -1);

  rotateX(radians(roll));
  rotateZ(radians(pitch));
rotateX(PI);
  noStroke();
 
  texture(textureOeuf);
  scale(1);

  model(oeuf3D);
}