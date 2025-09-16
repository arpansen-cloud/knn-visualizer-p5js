// --- Data point class (cat/dog + axes style) ----------------------------
const GLYPHS = ['🐱','🐶']; // 0 -> cat, 1 -> dog

class Point {
  constructor(x = null, y = null, klass = null) {
    // Leave padding so points sit inside the axes box
    this.x = x ?? random(40, width - 20);
    this.y = y ?? random(20, height - 40);
    // Ensure class is within glyph range
    this.klass = (klass ?? floor(random(GLYPHS.length))) % GLYPHS.length;
  }
  display() {
    noStroke();
    textSize(20);
    textAlign(CENTER, CENTER);
    text(GLYPHS[this.klass], this.x, this.y);
  }
}

// --- Globals -------------------------------------------------------------
let points = [];
let K = 3;
let showNeighborLines = false;

// UI elements (plain DOM; controlled from p5)
let kSlider, nSlider, kVal, nVal, showLinesChk, hudEl;

function setup() {
  const canvas = createCanvas(900, 600);
  canvas.parent('canvas-holder');
  pixelDensity(1);
  noCursor();

  // Hook up DOM controls
  kSlider = document.getElementById('kSlider');
  nSlider = document.getElementById('nSlider');
  kVal   = document.getElementById('kVal');
  nVal   = document.getElementById('nVal');
  showLinesChk = document.getElementById('showLines');
  hudEl  = document.getElementById('hud');

  kSlider.addEventListener('input', () => { K = parseInt(kSlider.value, 10); kVal.textContent = K; });
  nSlider.addEventListener('input', () => { nVal.textContent = nSlider.value; generatePoints(parseInt(nSlider.value,10)); });
  document.getElementById('regen').addEventListener('click', () => generatePoints(parseInt(nSlider.value,10)) );
  document.getElementById('clear').addEventListener('click', () => { points = []; });
  showLinesChk.addEventListener('change', () => { showNeighborLines = showLinesChk.checked; });

  // Initial data
  generatePoints(parseInt(nSlider.value,10));
  background(255);
}

function draw() {
  background(255);
  drawAxes();

  // Draw dataset
  for (const p of points) p.display();

  // Classify the current mouse position
  const res = classifyMouse(K, showNeighborLines);

  // HUD
  const {count0, count1, prediction} = res;
  const emoji = GLYPHS[prediction] ?? GLYPHS[0];
  hudEl.innerHTML = `
    <div><strong>K</strong>: ${K}</div>
    <div>Nearest votes → 🐱 (0): ${count0} &nbsp; 🐶 (1): ${count1}</div>
    <div>Prediction: <strong>${emoji}</strong></div>
    <div>Points: ${points.length}</div>
  `;
}

// --- Helpers -------------------------------------------------------------
function generatePoints(n = 40) {
  points = [];
  for (let i=0; i<n; i++) points.push(new Point());
}

function classifyMouse(k = 3, drawLines = false) {
  // Build [distance, class, x, y] tuples
  const tuples = points.map(p => [dist(p.x, p.y, mouseX, mouseY), p.klass, p.x, p.y]);
  tuples.sort((a, b) => a[0] - b[0]); // ascending by distance

  // Count classes among first k
  let count0 = 0, count1 = 0;
  const cappedK = Math.min(k, tuples.length);
  for (let i=0; i<cappedK; i++) {
    if (tuples[i][1] === 1) count1++; else count0++;
  }

  // Tie-breaker: nearest neighbor wins
  let prediction = (count1 > count0) ? 1 : (count0 > count1 ? 0 : (tuples[0]?.[1] ?? 0));

  // Draw optional lines to k nearest
  if (drawLines) {
    push();
    stroke(60,120,255,120);
    strokeWeight(1);
    for (let i=0; i<cappedK; i++) line(mouseX, mouseY, tuples[i][2], tuples[i][3]);
    pop();
  }

  // Draw the classified emoji at the pointer
  noStroke();
  textSize(20);
  textAlign(CENTER, CENTER);
  text(GLYPHS[prediction], mouseX, mouseY);

  return {count0, count1, prediction};
}

function drawAxes() {
  stroke(0);
  strokeWeight(1);

  // Axes
  line(40, height - 40, width - 10, height - 40); // x-axis
  line(40, height - 40, 40, 10); // y-axis

  noStroke();
  fill(0);
  textSize(12);
  textAlign(CENTER, CENTER);
  text("health", width / 2, height - 15);

  push();
  translate(15, height / 2);
  rotate(-HALF_PI);
  text("strength", 0, 0);
  pop();

  // Tick marks on X axis
  for (let i = 0; i <= 5; i++) {
    let x = map(i, 0, 5, 40, width - 10);
    stroke(0);
    line(x, height - 40, x, height - 36);
    noStroke();
    textAlign(CENTER, TOP);
    text(i * 20, x, height - 35);
  }

  // Tick marks on Y axis
  for (let i = 0; i <= 5; i++) {
    let y = map(i, 0, 5, height - 40, 10);
    stroke(0);
    line(40, y, 44, y);
    noStroke();
    textAlign(RIGHT, CENTER);
    text(i * 20, 35, y);
  }
}

// Keyboard shortcuts to add/customize points quickly
function keyPressed() {
  if (!mouseInCanvas()) return;
  // New: C/D for cat/dog
  if (key === 'C' || key === 'c') points.push(new Point(mouseX, mouseY, 0));
  if (key === 'D' || key === 'd') points.push(new Point(mouseX, mouseY, 1));
  // Back-compat: R/G still work (R->dog, G->cat)
  if (key === 'R' || key === 'r') points.push(new Point(mouseX, mouseY, 1));
  if (key === 'G' || key === 'g') points.push(new Point(mouseX, mouseY, 0));
  if (key === 'N' || key === 'n') generatePoints(parseInt(nSlider.value,10));
  if (key === 'X' || key === 'x') points = [];
}

function mouseInCanvas(){ return mouseX>=0 && mouseX<=width && mouseY>=0 && mouseY<=height; }

