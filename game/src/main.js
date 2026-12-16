// BLINDEYE AUCTION — shell: input, loop, save, screenshot staging.
// ?shot=1..4 renders deterministic real frames for screenshots/ (cover = 1).
import { TOOLS, ZONES } from "./data.js";
import { newRun, loadZone, step, bribe, useTool, nearestBribable, say, YARD } from "./engine.js";
import { draw } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let run = newRun();
let zone = loadZone(run, 0);
const ui = { paused: false, map: false };
const keys = {};
let clickTarget = null, aim = null;

function save() {
  try { localStorage.setItem("blindeye-auction", JSON.stringify(
    { purse: run.purse, banked: run.banked, heat: run.heat, done: run.done,
      stars: run.stars, bribes: run.bribes, caught: run.caught, toolUses: run.toolUses })); } catch {}
}
function goZone(idx, secondChoice = false) {
  run.zoneIndex = idx; run.mode = "play";
  if (secondChoice) run.heat = Math.min(100, run.heat + 4);
  zone = loadZone(run, idx);
  say(run, `${ZONES[idx].name} — ${ZONES[idx].sub}`);
  save();
}
function retry() {
  if (run.mode === "won") { run = newRun(); goZone(0); return; }
  goZone(zone.idx);
}

// ---- screenshot staging: real engine state, posed mid-decision ----
function stageShot(n) {
  run = newRun();
  if (n === 1) {           // AUCTION FLOOR — the cover decision
    run.purse = 210; run.heat = 18; run.banked = 640; run.stars = 14; run.bribes = 7;
    run.done = [0, 1, 2, 3, 4, 5];
    zone = loadZone(run, 6);
    zone.carried = 180; zone.hasLedger = true; zone.ledger.taken = true;
    zone.sacks[0].taken = true; zone.sacks[1].taken = true;
    const p = zone.player; p.x = 438; p.y = 202; p.face = -0.7;
    const by = name => zone.wardens.find(w => w.name === name);
    by("MARA VOSS").x = 548; by("MARA VOSS").y = 128; by("MARA VOSS").angle = 2.55;
    by("IVO").x = 292; by("IVO").y = 318; by("IVO").angle = -0.5;
    by("VERA").x = 238; by("VERA").y = 138; by("VERA").angle = 0.65; by("VERA").alert = 0.42;
    by("BRUNO").x = 146; by("BRUNO").y = 248; by("BRUNO").angle = -0.4;
    by("PETRA").x = 592; by("PETRA").y = 104;
    say(run, "LEDGER IN HAND — $340 RIDES ON THE NEXT PRICE YOU PAY.");
  } else if (n === 2) {    // contract board / zone-order choice
    run.purse = 355; run.heat = 22; run.banked = 640; run.stars = 15; run.bribes = 8;
    run.done = [0, 1, 2, 3, 4, 5];
    zone = loadZone(run, 5);
    zone.result = { type: "clear", gained: 245, stars: 2 };
    zone.choice = [6, 7]; run.mode = "choice";
    say(run, "YARD CLEAR. CHOOSE THE NEXT PRICE OF SILENCE.");
  } else if (n === 3) {    // AUDIT CHAPEL — coat on, auditors unimpressed
    run.purse = 128; run.heat = 62; run.banked = 1180; run.stars = 24; run.bribes = 13;
    run.toolUses = { coin: 2, smoke: 1, bell: 1, disguise: 1, barrel: 0 };
    run.done = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    zone = loadZone(run, 9);
    zone.carried = 150;
    const p = zone.player; p.x = 392; p.y = 268; p.face = -0.9; p.disguise = 4.2;
    zone.wardens[0].alert = 0.55;
    say(run, "PORTER COAT ON — BUT AUDITORS COUNT FACES, NOT COATS.");
  } else {                 // VOSS & SONS VAULT — one eye bought, rest repriced
    run.purse = 96; run.heat = 48; run.banked = 1620; run.stars = 31; run.bribes = 17;
    run.captainMemory = 2; run.done = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    zone = loadZone(run, 11);
    zone.carried = 240; zone.hasLedger = true; zone.ledger.taken = true;
    zone.bribesHere = 1;
    const vera = zone.wardens.find(w => w.name === "VERA");
    vera.paid = true; vera.state = "paid";
    const mara = zone.wardens.find(w => w.name === "MARA VOSS");
    mara.alert = 0.78; mara.angle = 2.7;
    const p = zone.player; p.x = 452; p.y = 236; p.face = -0.8;
    say(run, "VERA IS BLIND. MARA VOSS JUST REPRICED — SHE REMEMBERS YOU.");
  }
  run.msgT = 99;
  draw(ctx, run, zone, ui);
}

if (shot) {
  stageShot(Math.min(4, Math.max(1, parseInt(shot, 10) || 1)));
} else {
  say(run, "STEAL THE LEDGER. EVERY WARDEN HAS A PRICE — E PAYS THE NEAREST.");
  let last = performance.now();
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!ui.paused && !ui.map) {
      const input = {
        x: (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
        y: (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0),
        sneak: !!keys.shift, target: clickTarget,
      };
      if (input.x || input.y) clickTarget = null;
      step(run, zone, input, dt);
      if (clickTarget && Math.hypot(clickTarget.x - zone.player.x, clickTarget.y - zone.player.y) < 10)
        clickTarget = null;
    }
    draw(ctx, run, zone, ui);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

addEventListener("keydown", ev => {
  const k = ev.key.toLowerCase();
  keys[k] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) ev.preventDefault();
  if (shot) return;
  if (k === "p" || k === "escape") ui.paused = !ui.paused;
  if (k === "l") ui.map = !ui.map;
  if (k === "r" && run.mode !== "play") retry();
  else if (k === "r" && run.mode === "play") { goZone(zone.idx); }
  if (run.mode === "choice" && (k === "1" || k === "2") && zone.choice) {
    const idx = zone.choice[Number(k) - 1];
    if (idx !== undefined) goZone(idx, k === "2");
    return;
  }
  if (run.mode !== "play" || ui.paused) return;
  if (k === "e" || k === " ") {
    const w = nearestBribable(run, zone);
    if (w) { bribe(run, zone, w); save(); }
    else say(run, "NO WARDEN IN EARSHOT. GET CLOSER TO PAY.");
  }
  const tool = TOOLS.find(t => t.key === k);
  if (tool) { useTool(run, zone, tool, aim); save(); }
});
addEventListener("keyup", ev => { keys[ev.key.toLowerCase()] = false; });

canvas.addEventListener("pointerdown", ev => {
  if (shot) return;
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * 1024 / r.width;
  const y = (ev.clientY - r.top) * 640 / r.height;
  aim = { x: x - 16, y: y - 96 };
  if (run.mode === "choice" && zone.choice) {
    // contract cards: x 162/542, y 412, w 340 h 118
    for (let i = 0; i < zone.choice.length; i++) {
      const cx = 162 + i * 380;
      if (x > cx && x < cx + 340 && y > 412 && y < 530) { goZone(zone.choice[i], i === 1); return; }
    }
    return;
  }
  if (run.mode !== "play") return;
  if (aim.x >= 0 && aim.x <= YARD.w && aim.y >= 0 && aim.y <= YARD.h) {
    // Clicking a warden in earshot pays them; otherwise walk there.
    const w = zone.wardens.find(w => !w.paid && Math.hypot(w.x - aim.x, w.y - aim.y) < 34);
    if (w && Math.hypot(w.x - zone.player.x, w.y - zone.player.y) < 92) { bribe(run, zone, w); save(); }
    else clickTarget = { x: aim.x, y: aim.y };
  }
});
