/* Stellar Drift — Deep Space Expedition
   Original game built for the make.fun bounty "Make the best space exploration game".
   No network requests, no external assets: all art and sound are generated in code. */
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const WORLD = 4200; // world is WORLD x WORLD, ship starts near Aurelia

// ---------- helpers ----------
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const $ = id => document.getElementById(id);

// ---------- audio (WebAudio, generated, no files) ----------
let audioCtx = null, soundOn = true;
function beep(freq, dur, type, vol) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio unavailable: play silently */ }
}

// ---------- world ----------
const PLANETS = [
  { name: 'Aurelia', x: 600, y: 600, r: 130, color: '#3a9bdc', color2: '#1c5a8a', desc: 'Home colony — safe harbour' },
  { name: 'Vermilion', x: 3400, y: 900, r: 100, color: '#e07840', color2: '#8a3a10', desc: 'Desert world, rich in alloy' },
  { name: 'Thalassa', x: 900, y: 3400, r: 115, color: '#35c4a8', color2: '#0f6a58', desc: 'Ocean world, crystal reefs' },
  { name: 'Kryos', x: 3500, y: 3500, r: 90, color: '#bcd6ff', color2: '#5a7aa8', desc: 'Frozen world, energy cells' },
  { name: 'Ember', x: 2100, y: 1900, r: 70, color: '#ff5a3c', color2: '#7a1a08', desc: 'Volcanic world — keep your distance' },
];
const STATION = { name: 'Helios Station', x: 2100, y: 700, r: 90 };
const RES_TYPES = [
  { key: 'crystal', name: 'Crystal', color: '#7df9ff', price: 12 },
  { key: 'alloy', name: 'Alloy', color: '#ffb020', price: 10 },
  { key: 'cells', name: 'Energy Cell', color: '#7dffb0', price: 15 },
];
const UPGRADES = [
  { key: 'engine', name: '⚙️ Ion Engine', desc: '+thrust & top speed', max: 3, costs: [60, 130, 220] },
  { key: 'shield', name: '🛡️ Shield Plating', desc: '+25 max hull & repair', max: 3, costs: [70, 140, 240] },
  { key: 'cargo', name: '📦 Cargo Hold', desc: '+20 cargo space', max: 3, costs: [50, 110, 190] },
  { key: 'tank', name: '⛽ Fuel Tank', desc: '+40 max fuel', max: 3, costs: [55, 120, 200] },
];

let state;
function newGame() {
  state = {
    mode: 'start', // start | playing | docked | event | over | win
    time: 0, score: 0, credits: 0, kills: 0, collected: 0, eventsSeen: 0,
    ship: { x: 760, y: 760, vx: 0, vy: 0, angle: -Math.PI / 2, hull: 100, maxHull: 100,
            fuel: 100, maxFuel: 100, cargo: { crystal: 0, alloy: 0, cells: 0 }, cargoCap: 20 },
    upgrades: { engine: 0, shield: 0, cargo: 0, tank: 0 },
    crystals: [], asteroids: [], bullets: [], particles: [], stars: [],
    keys: {}, eventTimer: rand(22, 30), fireCooldown: 0, dockCooldown: 0, paused: false,
    cam: { x: 760, y: 760 }, shake: 0, msg: '',
  };
  for (let i = 0; i < 260; i++) state.stars.push({ x: rand(0, WORLD), y: rand(0, WORLD), r: rand(0.5, 2), tw: rand(0, TAU) });
  spawnCrystals(34);
  for (let i = 0; i < 14; i++) spawnAsteroid(true);
  log('Welcome aboard, Captain. Aurelia Control wishes you a safe flight.', 'info');
  log('Mission: earn 500 credits. Sell resources at Helios Station.', 'info');
}
function spawnCrystals(n) {
  for (let i = 0; i < n; i++) {
    const t = RES_TYPES[Math.floor(Math.random() * RES_TYPES.length)];
    state.crystals.push({ x: rand(250, WORLD - 250), y: rand(250, WORLD - 250),
      type: t.key, color: t.color, r: 11, bob: rand(0, TAU), taken: false });
  }
}
function spawnAsteroid(anywhere) {
  let x, y;
  do { x = rand(200, WORLD - 200); y = rand(200, WORLD - 200); }
  while (!anywhere || dist({ x, y }, state.ship) < 500);
  state.asteroids.push({ x, y, vx: rand(-25, 25), vy: rand(-25, 25), r: rand(18, 42),
    rot: rand(0, TAU), vr: rand(-0.6, 0.6), hp: 2 });
}
function cargoTotal() { const c = state.ship.cargo; return c.crystal + c.alloy + c.cells; }
function log(msg, kind) {
  const ul = $('log'); const li = document.createElement('li');
  li.textContent = msg; if (kind) li.className = kind;
  ul.prepend(li); while (ul.children.length > 6) ul.removeChild(ul.lastChild);
}

// ---------- input ----------
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire' };
window.addEventListener('keydown', e => {
  if (e.code === 'KeyM') { soundOn = !soundOn; log(soundOn ? 'Sound on.' : 'Sound off.', 'info'); return; }
  if (e.code === 'KeyP' && state.mode === 'playing') { state.paused = !state.paused; log(state.paused ? 'Paused.' : 'Resumed.', 'info'); return; }
  if (e.code === 'KeyE') { tryDock(); return; }
  if (KEYMAP[e.code]) { state.keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Enter' && state.mode === 'start') startGame();
});
window.addEventListener('keyup', e => { if (KEYMAP[e.code]) state.keys[KEYMAP[e.code]] = false; });
function bindHold(id, key) {
  const el = $(id);
  const on = e => { e.preventDefault(); state.keys[key] = true; };
  const off = e => { e.preventDefault(); state.keys[key] = false; };
  el.addEventListener('mousedown', on); el.addEventListener('mouseup', off);
  el.addEventListener('mouseleave', off); el.addEventListener('touchstart', on); el.addEventListener('touchend', off);
}
bindHold('btn-left', 'left'); bindHold('btn-right', 'right'); bindHold('btn-thrust', 'up');
$('btn-fire').addEventListener('click', () => fireLaser());
$('btn-dock').addEventListener('click', () => tryDock());
$('btn-launch').addEventListener('click', startGame);
$('btn-restart').addEventListener('click', () => { newGame(); startGame(); });
$('btn-undock').addEventListener('click', () => undock());
$('btn-sell').addEventListener('click', sellCargo);
$('btn-refuel').addEventListener('click', () => buyService('fuel'));
$('btn-repair').addEventListener('click', () => buyService('repair'));

function startGame() {
  $('start-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  state.mode = 'playing';
  log('Launch! Main engines online. Good hunting, Captain.', 'good');
  beep(440, 0.4, 'sawtooth', 0.06);
}

// ---------- station ----------
function nearStation() { return dist(state.ship, STATION) < STATION.r + 90; }
function tryDock() {
  if (state.mode === 'playing') {
    if (nearStation() && Math.hypot(state.ship.vx, state.ship.vy) < 90) {
      state.mode = 'docked'; renderShop(); $('station-screen').classList.remove('hidden');
      $('station-msg').textContent = '';
      log('Docked at Helios Station. Welcome back, Captain.', 'good'); beep(660, 0.25, 'sine', 0.08);
    } else if (nearStation()) {
      log('Too fast to dock — slow down below 90 speed first.', 'bad');
    }
  } else if (state.mode === 'docked') undock();
}
function undock() {
  state.mode = 'playing'; $('station-screen').classList.add('hidden');
  state.ship.x = STATION.x; state.ship.y = STATION.y + STATION.r + 70;
  state.ship.vx = 0; state.ship.vy = 0;
  log('Undocked. Helios Station wishes you a safe flight.', 'info');
}
function renderShop() {
  const shop = $('shop'); shop.innerHTML = '';
  UPGRADES.forEach(u => {
    const lvl = state.upgrades[u.key];
    const row = document.createElement('div'); row.className = 'shop-row';
    const cost = lvl < u.max ? u.costs[lvl] : null;
    row.innerHTML = '<span><b>' + u.name + '</b> <span class="lvl">' + '●'.repeat(lvl) + '○'.repeat(u.max - lvl) +
      '</span><br><small>' + u.desc + '</small></span>';
    const btn = document.createElement('button');
    btn.textContent = cost === null ? 'MAXED' : 'Upgrade — ' + cost + ' cr';
    btn.disabled = cost === null || state.credits < cost;
    btn.addEventListener('click', () => buyUpgrade(u));
    row.appendChild(btn); shop.appendChild(row);
  });
  $('station-info').textContent = 'Docked at Helios Station. Credits: ' + state.credits +
    ' · Cargo: ' + cargoTotal() + '/' + state.ship.cargoCap + ' · Hull: ' + Math.round(state.ship.hull) +
    '/' + state.ship.maxHull + ' · Fuel: ' + Math.round(state.ship.fuel) + '/' + state.ship.maxFuel;
}
function buyUpgrade(u) {
  const lvl = state.upgrades[u.key];
  if (lvl >= u.max) return;
  const cost = u.costs[lvl];
  if (state.credits < cost) { $('station-msg').textContent = 'Not enough credits.'; return; }
  state.credits -= cost; state.upgrades[u.key]++;
  if (u.key === 'shield') { state.ship.maxHull += 25; state.ship.hull = state.ship.maxHull; }
  if (u.key === 'cargo') state.ship.cargoCap += 20;
  if (u.key === 'tank') { state.ship.maxFuel += 40; state.ship.fuel = state.ship.maxFuel; }
  $('station-msg').textContent = u.name + ' upgraded to level ' + state.upgrades[u.key] + '!';
  log(u.name + ' upgraded to level ' + state.upgrades[u.key] + '.', 'good');
  beep(880, 0.2, 'sine', 0.08); renderShop();
}
function sellCargo() {
  const total = cargoTotal();
  if (!total) { $('station-msg').textContent = 'Cargo hold is empty — go collect something first.'; return; }
  let earned = 0;
  RES_TYPES.forEach(t => { earned += state.ship.cargo[t.key] * t.price; state.ship.cargo[t.key] = 0; });
  state.credits += earned; state.score += earned;
  $('station-msg').textContent = 'Sold cargo for ' + earned + ' credits. Total credits: ' + state.credits + '.';
  log('Sold cargo for ' + earned + ' credits.', 'good'); beep(990, 0.25, 'sine', 0.08);
  renderShop(); checkWin();
}
function buyService(kind) {
  if (kind === 'fuel') {
    if (state.credits < 20) { $('station-msg').textContent = 'Not enough credits for fuel.'; return; }
    if (state.ship.fuel >= state.ship.maxFuel) { $('station-msg').textContent = 'Fuel tank already full.'; return; }
    state.credits -= 20; state.ship.fuel = state.ship.maxFuel;
    $('station-msg').textContent = 'Fuel tank refilled.'; log('Refuelled at Helios Station.', 'good');
  } else {
    if (state.credits < 25) { $('station-msg').textContent = 'Not enough credits for repairs.'; return; }
    if (state.ship.hull >= state.ship.maxHull) { $('station-msg').textContent = 'Hull already at full strength.'; return; }
    state.credits -= 25; state.ship.hull = state.ship.maxHull;
    $('station-msg').textContent = 'Hull repaired to full.'; log('Hull repaired at Helios Station.', 'good');
  }
  renderShop();
}
function checkWin() {
  if (state.credits >= 500 && state.mode !== 'win') {
    state.mode = 'win'; endGame(true);
  }
}

// ---------- random events ----------
const EVENTS = [
  { title: '🛸 DERELICT FREIGHTER', text: 'A drifting freighter hails you on an open channel. Its cargo bay is intact — but its reactor is unstable.',
    choices: [
      { label: 'Salvage the cargo (+8 resources, −10 hull)', apply: () => { addRandomCargo(8); damage(10, 'Salvage damaged the hull.'); } },
      { label: 'Leave it alone (safe)', apply: () => log('You leave the freighter to the void.', 'info') },
    ] },
  { title: '☀️ SOLAR FLARE', text: 'A solar flare washes over your ship. Shields hold, but your fuel lines boil off.',
    choices: [
      { label: 'Ride it out (−15 fuel)', apply: () => { state.ship.fuel = Math.max(0, state.ship.fuel - 15); log('Solar flare boiled off 15 fuel.', 'bad'); } },
      { label: 'Burn hard to escape (−8 fuel, +1 alloy)', apply: () => { state.ship.fuel = Math.max(0, state.ship.fuel - 8); state.ship.cargo.alloy++; log('You outran the flare and scooped a loose alloy chunk.', 'good'); } },
    ] },
  { title: '☄️ ASTEROID SHOWER', text: 'A dense asteroid shower crosses your path. Your sensors pick a rich vein inside the rocks.',
    choices: [
      { label: 'Mine the shower (+6 crystal, −8 hull)', apply: () => { state.ship.cargo.crystal += 6; damage(8, 'Rocks clipped the hull while mining.'); } },
      { label: 'Steer clear (safe)', apply: () => log('You steer clear of the shower.', 'info') },
    ] },
  { title: '📻 DISTRESS CALL', text: 'A stranded prospector is out of fuel near Kryos. They offer payment for a tow to Helios Station.',
    choices: [
      { label: 'Tow them (+30 credits, −10 fuel)', apply: () => { state.credits += 30; state.ship.fuel = Math.max(0, state.ship.fuel - 10); log('Tow complete. The prospector paid 30 credits.', 'good'); checkWin(); } },
      { label: 'Ignore the call', apply: () => log('You ignore the distress call. The void is quiet.', 'info') },
    ] },
  { title: '👽 STRANGE SIGNAL', text: 'Your radio picks up a repeating pattern from deep space. It sounds almost like music.',
    choices: [
      { label: 'Record it (+20 credits from science)', apply: () => { state.credits += 20; log('Science division bought your recording for 20 credits.', 'good'); checkWin(); } },
      { label: 'Jam the signal (safe)', apply: () => log('You jam the signal and move on.', 'info') },
    ] },
];
function addRandomCargo(n) {
  for (let i = 0; i < n; i++) { const t = RES_TYPES[Math.floor(Math.random() * RES_TYPES.length)]; state.ship.cargo[t.key]++; }
  state.collected += n; log('Salvaged ' + n + ' units of mixed cargo.', 'good');
}
function triggerEvent() {
  if (state.mode !== 'playing') return;
  const ev = EVENTS[Math.floor(Math.random() * EVENTS.length)];
  state.mode = 'event'; state.eventsSeen++;
  $('event-title').textContent = ev.title;
  $('event-text').textContent = ev.text;
  const box = $('event-choices'); box.innerHTML = '';
  ev.choices.forEach(c => {
    const b = document.createElement('button'); b.className = 'big-btn'; b.textContent = c.label;
    b.addEventListener('click', () => { $('event-screen').classList.add('hidden'); state.mode = 'playing'; c.apply(); });
    box.appendChild(b);
  });
  $('event-screen').classList.remove('hidden');
  log('Event: ' + ev.title, 'info'); beep(330, 0.4, 'triangle', 0.08);
}

// ---------- combat / damage ----------
function fireLaser() {
  if (state.mode !== 'playing' || state.fireCooldown > 0) return;
  state.fireCooldown = 0.35;
  const s = state.ship;
  state.bullets.push({ x: s.x + Math.cos(s.angle) * 26, y: s.y + Math.sin(s.angle) * 26,
    vx: Math.cos(s.angle) * 520 + s.vx, vy: Math.sin(s.angle) * 520 + s.vy, life: 0.8 });
  beep(1200, 0.08, 'square', 0.05);
}
function damage(amount, msg) {
  state.ship.hull -= amount; state.shake = 8;
  log(msg + ' Hull −' + amount + '.', 'bad'); beep(180, 0.3, 'sawtooth', 0.08);
  if (state.ship.hull <= 0) { state.ship.hull = 0; endGame(false, 'Your hull gave out among the asteroids.'); }
}
function endGame(won, reason) {
  state.mode = won ? 'win' : 'over';
  $('end-title').textContent = won ? '🏆 MISSION COMPLETE!' : '💥 SHIP LOST';
  $('end-text').textContent = won
    ? 'You earned 500 credits and the colonies are supplied. Aurelia Control salutes you, Captain.'
    : (reason || 'Out of fuel, adrift in the dark.');
  $('end-stats').textContent = 'Credits: ' + state.credits + ' · Resources collected: ' + state.collected +
    ' · Asteroids destroyed: ' + state.kills + ' · Events faced: ' + state.eventsSeen +
    ' · Time: ' + Math.round(state.time) + 's';
  $('end-screen').classList.remove('hidden');
  beep(won ? 880 : 140, 0.6, 'sine', 0.1);
}

// ---------- update ----------
function update(dt) {
  if (state.mode !== 'playing' || state.paused) return;
  state.time += dt;
  const s = state.ship;
  const thrust = 170 + state.upgrades.engine * 55;
  const maxSpeed = 260 + state.upgrades.engine * 60;

  if (state.keys.left) s.angle -= 3.4 * dt;
  if (state.keys.right) s.angle += 3.4 * dt;
  if (state.keys.up && s.fuel > 0) {
    s.vx += Math.cos(s.angle) * thrust * dt;
    s.vy += Math.sin(s.angle) * thrust * dt;
    s.fuel = Math.max(0, s.fuel - 3.2 * dt);
    if (Math.random() < 0.5) state.particles.push({ x: s.x - Math.cos(s.angle) * 18, y: s.y - Math.sin(s.angle) * 18,
      vx: -Math.cos(s.angle) * 60 + rand(-20, 20), vy: -Math.sin(s.angle) * 60 + rand(-20, 20), life: 0.4, color: '#ffb020' });
  }
  if (state.keys.down) { s.vx *= Math.pow(0.12, dt); s.vy *= Math.pow(0.12, dt); }
  if (state.keys.fire) fireLaser();

  const sp = Math.hypot(s.vx, s.vy);
  if (sp > maxSpeed) { s.vx *= maxSpeed / sp; s.vy *= maxSpeed / sp; }
  s.vx *= Math.pow(0.4, dt * 0.35); s.vy *= Math.pow(0.4, dt * 0.35);
  s.x = clamp(s.x + s.vx * dt, 60, WORLD - 60);
  s.y = clamp(s.y + s.vy * dt, 60, WORLD - 60);

  // planets: gravity-lite pull + collision bounce
  PLANETS.forEach(p => {
    const d = dist(s, p);
    if (d < p.r + 26) { // bounced off the atmosphere
      const a = Math.atan2(s.y - p.y, s.x - p.x);
      s.x = p.x + Math.cos(a) * (p.r + 26); s.y = p.y + Math.sin(a) * (p.r + 26);
      s.vx = Math.cos(a) * 60; s.vy = Math.sin(a) * 60;
      damage(4, 'Atmospheric scrape on ' + p.name + '.');
    }
  });
  // station collision
  if (dist(s, STATION) < STATION.r + 18) {
    const a = Math.atan2(s.y - STATION.y, s.x - STATION.x);
    s.x = STATION.x + Math.cos(a) * (STATION.r + 18); s.y = STATION.y + Math.sin(a) * (STATION.r + 18);
    s.vx *= -0.3; s.vy *= -0.3;
  }
  // crystals
  state.crystals.forEach(c => {
    if (!c.taken && dist(s, c) < 30) {
      if (cargoTotal() >= s.cargoCap) { log('Cargo hold full! Sell at Helios Station.', 'bad'); c.taken = false; return; }
      c.taken = true; s.cargo[c.type]++; state.collected++;
      log('Collected 1 ' + c.type + ' (+1 cargo).', 'good'); beep(760, 0.12, 'sine', 0.07);
      state.particles.push({ x: c.x, y: c.y, vx: 0, vy: -30, life: 0.5, color: c.color });
    }
  });
  if (state.crystals.filter(c => !c.taken).length < 12) spawnCrystals(10);
  // asteroids
  state.asteroids.forEach(a => {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.x < 80 || a.x > WORLD - 80) a.vx *= -1;
    if (a.y < 80 || a.y > WORLD - 80) a.vy *= -1;
    if (dist(s, a) < a.r + 16) {
      const ang = Math.atan2(s.y - a.y, s.x - a.x);
      s.vx = Math.cos(ang) * 180; s.vy = Math.sin(ang) * 180;
      a.vx = -Math.cos(ang) * 40; a.vy = -Math.sin(ang) * 40;
      damage(12, 'Asteroid impact!');
    }
  });
  // bullets
  state.bullets.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; });
  state.bullets = state.bullets.filter(b => b.life > 0);
  state.bullets.forEach(b => {
    state.asteroids.forEach(a => {
      if (dist(b, a) < a.r + 6) {
        b.life = 0; a.hp--;
        state.particles.push({ x: b.x, y: b.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.4, color: '#ff8a5a' });
        if (a.hp <= 0) {
          state.kills++; s.cargo.alloy = Math.min(s.cargoCap, s.cargo.alloy + 2);
          log('Asteroid destroyed! +2 alloy.', 'good'); beep(220, 0.2, 'square', 0.07);
          Object.assign(a, { x: rand(200, WORLD - 200), y: rand(200, WORLD - 200), hp: 2, r: rand(18, 42) });
        }
      }
    });
  });
  state.particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
  state.particles = state.particles.filter(p => p.life > 0);
  if (state.fireCooldown > 0) state.fireCooldown -= dt;
  if (state.shake > 0) state.shake -= dt * 20;

  // fuel stranded?
  if (s.fuel <= 0 && sp < 5 && !nearStation()) {
    endGame(false, 'Out of fuel, adrift in the dark. Aurelia Control lost your signal.');
  }
  // random events
  state.eventTimer -= dt;
  if (state.eventTimer <= 0) { state.eventTimer = rand(24, 38); triggerEvent(); }

  // camera follows ship
  state.cam.x += (s.x - state.cam.x) * Math.min(1, dt * 4);
  state.cam.y += (s.y - state.cam.y) * Math.min(1, dt * 4);
  updateHUD();
}

// ---------- HUD ----------
function updateHUD() {
  const s = state.ship;
  $('fuel-bar').style.width = (s.fuel / s.maxFuel * 100) + '%';
  $('hull-bar').style.width = (s.hull / s.maxHull * 100) + '%';
  $('hull-bar').classList.toggle('low', s.hull < 30);
  $('fuel-text').textContent = Math.round(s.fuel) + '/' + s.maxFuel;
  $('hull-text').textContent = Math.round(s.hull) + '/' + s.maxHull;
  $('stat-crystal').textContent = s.cargo.crystal;
  $('stat-alloy').textContent = s.cargo.alloy;
  $('stat-cells').textContent = s.cargo.cells;
  $('stat-cargo').textContent = cargoTotal() + '/' + s.cargoCap;
  $('stat-credits').textContent = state.credits;
  $('stat-speed').textContent = Math.round(Math.hypot(s.vx, s.vy));
  $('objective').textContent = nearStation() && Math.hypot(s.vx, s.vy) < 90
    ? '🛰️ IN DOCKING RANGE — press E to dock at Helios Station!'
    : 'MISSION: Earn 500 credits — sell resources at Helios Station. Dock with E when slow & close.';
}

// ---------- render ----------
function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#04060f'; ctx.fillRect(0, 0, W, H);
  const camX = clamp(state.cam.x - W / 2, 0, WORLD - W);
  const camY = clamp(state.cam.y - H / 2, 0, WORLD - H);
  const shX = state.shake > 0 ? rand(-state.shake, state.shake) : 0;
  const shY = state.shake > 0 ? rand(-state.shake, state.shake) : 0;
  ctx.save(); ctx.translate(-camX + shX, -camY + shY);

  // stars
  state.stars.forEach(st => {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(state.time * 2 + st.tw);
    ctx.fillStyle = '#cfe4ff'; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, TAU); ctx.fill();
  });
  ctx.globalAlpha = 1;

  // planets
  PLANETS.forEach(p => {
    const g = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.1, p.x, p.y, p.r);
    g.addColorStop(0, p.color); g.addColorStop(1, p.color2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 8, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(p.name, p.x, p.y - p.r - 16);
    ctx.font = '12px sans-serif'; ctx.fillStyle = '#9fb4d8';
    ctx.fillText(p.desc, p.x, p.y + p.r + 26);
  });

  // station
  ctx.save(); ctx.translate(STATION.x, STATION.y);
  ctx.rotate(Math.sin(state.time * 0.5) * 0.1);
  ctx.fillStyle = '#8a97a8'; ctx.fillRect(-70, -12, 140, 24);
  ctx.fillStyle = '#c8d4e8'; ctx.fillRect(-22, -22, 44, 44);
  ctx.fillStyle = '#2a7ad8'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe08a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('◉', 0, 5);
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(STATION.name, STATION.x, STATION.y - 100);
  ctx.strokeStyle = 'rgba(143,208,255,0.5)'; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.arc(STATION.x, STATION.y, STATION.r + 90, 0, TAU); ctx.stroke(); ctx.setLineDash([]);

  // crystals
  state.crystals.forEach(c => {
    if (c.taken) return;
    const bob = Math.sin(state.time * 3 + c.bob) * 3;
    ctx.save(); ctx.translate(c.x, c.y + bob); ctx.rotate(state.time + c.bob);
    ctx.fillStyle = c.color; ctx.shadowColor = c.color; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 0); ctx.lineTo(0, 11); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  // asteroids
  state.asteroids.forEach(a => {
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot);
    ctx.fillStyle = '#6a5a48'; ctx.strokeStyle = '#8a7a62'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const ang = i / 8 * TAU; const r = a.r * (0.85 + (i % 3) * 0.08);
      i ? ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r) : ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  });
  // bullets
  ctx.fillStyle = '#ffe08a';
  state.bullets.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, TAU); ctx.fill(); });
  // particles
  state.particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life * 2); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU); ctx.fill();
  });
  ctx.globalAlpha = 1;

  // ship
  const s = state.ship;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  if (state.keys.up && s.fuel > 0) {
    ctx.fillStyle = '#ffb020'; ctx.beginPath();
    ctx.moveTo(-14, 7); ctx.lineTo(-26 - rand(0, 10), 0); ctx.lineTo(-14, -7); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f2ff'; ctx.strokeStyle = '#2a7ad8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-14, 12); ctx.lineTo(-8, 0); ctx.lineTo(-14, -12); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a7ad8'; ctx.beginPath(); ctx.arc(4, 0, 5, 0, TAU); ctx.fill();
  ctx.restore();

  // world border
  ctx.strokeStyle = 'rgba(143,208,255,0.35)'; ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, WORLD, WORLD);
  ctx.restore();

  drawMinimap();
}
function drawMinimap() {
  const mm = $('minimap').getContext('2d');
  mm.clearRect(0, 0, 180, 180);
  mm.fillStyle = 'rgba(4,10,26,0.9)'; mm.fillRect(0, 0, 180, 180);
  const k = 180 / WORLD;
  PLANETS.forEach(p => { mm.fillStyle = p.color; mm.beginPath(); mm.arc(p.x * k, p.y * k, Math.max(3, p.r * k), 0, TAU); mm.fill(); });
  mm.fillStyle = '#ffe08a'; mm.beginPath(); mm.arc(STATION.x * k, STATION.y * k, 4, 0, TAU); mm.fill();
  state.crystals.forEach(c => { if (!c.taken) { mm.fillStyle = c.color; mm.fillRect(c.x * k - 1, c.y * k - 1, 2, 2); } });
  mm.fillStyle = '#fff'; mm.beginPath(); mm.arc(state.ship.x * k, state.ship.y * k, 4, 0, TAU); mm.fill();
  mm.strokeStyle = '#fff'; mm.strokeRect(state.cam.x * k - 20, state.cam.y * k - 12, 40, 24);
  mm.fillStyle = '#8fd0ff'; mm.font = '10px sans-serif'; mm.textAlign = 'left';
  mm.fillText('MAP · ● you  ◆ station', 6, 12);
}

// ---------- main loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(loop);
}
newGame();
updateHUD();
requestAnimationFrame(loop);
// Debug / test hook: lets automated playtests read real game state.
window.STELLAR = {
  get state() { return state; },
  get mode() { return state.mode; },
  start: startGame,
  teleport: (x, y) => { state.ship.x = x; state.ship.y = y; state.ship.vx = 0; state.ship.vy = 0; },
  triggerEvent: () => { state.eventTimer = 0.05; },
};
