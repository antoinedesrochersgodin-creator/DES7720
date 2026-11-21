// DES7720 — EXERCICE 3 — Conditions, animations et sons
let ellipsePosX;
let ellipsePosY;

let distanceMouseEllipse;
let vitesse;

let osc; 
let enveloppe; 
let reverb;
let frequency; 

// roule 1 fois au début du script         
function setup() {

  createCanvas(640, 640); 
  ellipsePosX = width / 2;
  ellipsePosY = height / 2;

  // SETUP SYNTHÉTISEUR
  enveloppe = new p5.Envelope();
  enveloppe.setADSR(0.05, 0.5, 0.2, 0.5);

  reverb = new p5.Reverb();
  reverb.wet(0.5);

  osc = new p5.Oscillator('sawtooth');
  osc.amp(0.3);
  osc.disconnect(); // Coupe le son direct
  osc.connect(enveloppe); // Envoie l'oscillateur DANS l'enveloppe
  enveloppe.connect(reverb); // Envoie l'enveloppe DANS la reverb
  osc.start();
}



// Dessiner en boucle.
function draw() {
  background(37, 0, 74);

  distanceMouseEllipse = dist(mouseX, mouseY, ellipsePosX, ellipsePosY);
  vitesse = map(distanceMouseEllipse, 0, width, 5, 0.001);

  if (mouseX > ellipsePosX) {
    ellipsePosX = ellipsePosX - vitesse;
  } else if (mouseX < ellipsePosX) {
    ellipsePosX = ellipsePosX + vitesse;
  }

  if (mouseY > ellipsePosY) {
    ellipsePosY = ellipsePosY - vitesse;
  } else if (mouseY < ellipsePosY) {
    ellipsePosY = ellipsePosY + vitesse;
  }

  if (mouseIsPressed) {
    ellipsePosX = lerp(ellipsePosX, mouseX, 0.2);
    ellipsePosY = lerp(ellipsePosY, mouseY, 0.2);

    push();
    fill(255, 0, 0);
    rect(0, 0, width, height);
    pop();
  }

  noStroke();
  ellipse(ellipsePosX, ellipsePosY, 200);
}

function mousePressed() {
   frequency = map(distanceMouseEllipse, 0, width, 820, 60); 
   osc.freq(frequency);
  userStartAudio();
  enveloppe.play();
}

function mouseReleased() {
    osc.freq(820);
    enveloppe.play();
}
