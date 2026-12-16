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
  const trailTo = (zone, pts) => {
    zone.player.trail = pts.map(([x, y], i) => ({
      x, y, face: i + 1 < pts.length
        ? Math.atan2(pts[i + 1][1] - y, pts[i + 1][0] - x) : zone.player.face }));
  };
  if (n === 1) {           // AUCTION FLOOR — the cover decision
    run.purse = 210; run.heat = 18; run.banked = 640; run.stars = 14; run.bribes = 7;
    run.done = [0, 1, 2, 3, 4, 5];
    zone = loadZone(run, 6);
    zone.carried = 180; zone.hasLedger = true; zone.ledger.taken = true;
    zone.sacks[0].taken = true; zone.sacks[1].taken = true;
    const p = zone.player; p.x = 438; p.y = 202; p.face = -0.7; p.sneak = true;
    const by = name => zone.wardens.find(w => w.name === name);
    by("MARA VOSS").x = 532; by("MARA VOSS").y = 128; by("MARA VOSS").angle = 2.55;
    by("IVO").x = 292; by("IVO").y = 318; by("IVO").angle = -0.5;
    by("VERA").x = 238; by("VERA").y = 138; by("VERA").angle = 0.65; by("VERA").alert = 0.5;
    by("BRUNO").x = 146; by("BRUNO").y = 248; by("BRUNO").angle = -0.4;
    by("PETRA").x = 600; by("PETRA").y = 140;
    zone.lastSeen = { x: 360, y: 252 };
    trailTo(zone, [[628, 210], [590, 258], [545, 284], [500, 264], [468, 232], [438, 202]]);
    say(run, "LEDGER IN HAND — $340 RIDES ON THE NEXT PRICE YOU PAY.");
  } else if (n === 2) {    // NEAR MISS — hunting cone, alert decays if you break it
    run.purse = 140; run.heat = 71; run.banked = 1180; run.stars = 24; run.bribes = 13;
    run.done = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    zone = loadZone(run, 10);
    zone.carried = 120; zone.hasLedger = true; zone.ledger.taken = true;
    const p = zone.player; p.x = 312; p.y = 212; p.face = -1.2; p.sneak = true;
    const by = name => zone.wardens.find(w => w.name === name);
    by("CORA").x = 408; by("CORA").y = 96; by("CORA").angle = 2.18; by("CORA").alert = 0.88;
    by("MARA VOSS").x = 532; by("MARA VOSS").y = 196; by("MARA VOSS").angle = 2.9;
    by("MARA VOSS").alert = 0.55;
    by("HUGO").x = 196; by("HUGO").y = 322; by("HUGO").angle = -0.3;
    by("SASKIA").x = 612; by("SASKIA").y = 322; by("SASKIA").angle = -2.4;
    by("PIP").x = 120; by("PIP").y = 120; by("PIP").angle = 0.6; by("PIP").alert = 0.45;
    zone.lastSeen = { x: 378, y: 242 };
    zone.rings.push({ x: 408, y: 96, t: 0.45, color: "#b3392e" });
    trailTo(zone, [[628, 196], [580, 250], [520, 286], [452, 282], [392, 248], [344, 226], [312, 212]]);
    say(run, "NEAR MISS — CORA IS HUNTING. BREAK HER CONE: ALERT DECAYS, $330 STAYS YOURS.");
  } else if (n === 3) {    // BLIND WALK-PAST — two eyes bought shut, rest repriced
    run.purse = 96; run.heat = 48; run.banked = 1620; run.stars = 31; run.bribes = 17;
    run.captainMemory = 2; run.done = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    zone = loadZone(run, 11);
    zone.carried = 240; zone.hasLedger = true; zone.ledger.taken = true;
    zone.bribesHere = 2;
    const by = name => zone.wardens.find(w => w.name === name);
    for (const name of ["VERA", "CORA"]) {
      by(name).paid = true; by(name).state = "paid"; by(name).alert = 0;
    }
    by("VERA").x = 360; by("VERA").y = 252; by("VERA").angle = 0.4;
    by("CORA").x = 430; by("CORA").y = 104; by("CORA").angle = 2.6;
    by("MARA VOSS").x = 600; by("MARA VOSS").y = 238; by("MARA VOSS").angle = 2.9;
    by("MARA VOSS").alert = 0.55;
    by("ORIN").x = 520; by("ORIN").y = 330; by("ORIN").angle = -2.5;
    by("FANG").x = 210; by("FANG").y = 322; by("FANG").angle = 0.2;
    const p = zone.player; p.x = 512; p.y = 176; p.face = -0.55;
    zone.lastSeen = { x: 438, y: 240 };
    trailTo(zone, [[300, 322], [362, 294], [420, 250], [470, 210], [512, 176]]);
    say(run, "TWO EYES BOUGHT SHUT — WALK PAST TO THE GATE. MARA REPRICED, SHE REMEMBERS.");
  } else {                 // YARD MAP — 12-yard contract board, zone-order choice
    run.purse = 355; run.heat = 22; run.banked = 640; run.stars = 15; run.bribes = 8;
    run.done = [0, 1, 2, 3, 4, 5];
    zone = loadZone(run, 5);
    zone.result = { type: "clear", gained: 245, stars: 2 };
    zone.choice = [6, 7]; run.mode = "choice";
    say(run, "YARD CLEAR. CHOOSE THE NEXT PRICE OF SILENCE.");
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
