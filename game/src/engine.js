// BLINDEYE AUCTION — simulation. Pure state + step(); rendering reads it.
// Rules that make blind pressing negative-EV:
//  - every bribe raises every unpaid price in the yard by JEALOUSY (x1.18)
//  - a witnessed bribe adds heat; heat raises all prices and patrol speed
//  - tools reprice +22% per use for the whole run
//  - caught = drop everything carried this yard (banked purse is safe)
import { KINDS, TOOLS, ZONES, JEALOUSY, TOOL_ESCALATION, START_PURSE,
         HEAT_PER_BRIBE_WITNESSED, HEAT_PER_BELL } from "./data.js";

export const YARD = { w: 700, h: 392 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

export function newRun() {
  return {
    purse: START_PURSE, banked: 0, heat: 0, zoneIndex: 0, done: [],
    toolUses: {}, bribes: 0, caught: 0, stars: 0, captainMemory: 0,
    order: ZONES.map((_, i) => i), mode: "play", message: "", msgT: 0,
  };
}

export function priceOf(run, zone, w) {
  if (w.paid) return 0;
  const heatMul = 1 + run.heat / 220;
  const memory = w.kind === "captain" ? 1 + run.captainMemory * 0.12 : 1;
  return Math.round(KINDS[w.kind].base * Math.pow(JEALOUSY, zone.bribesHere) * heatMul * memory / 5) * 5;
}
export function toolPrice(run, tool) {
  return Math.round(tool.base * Math.pow(TOOL_ESCALATION, run.toolUses[tool.id] || 0) / 5) * 5;
}

export function loadZone(run, idx) {
  const def = ZONES[idx];
  const zone = {
    idx, def, bribesHere: 0, time: 0, carried: 0, hasLedger: false,
    player: { x: 52, y: 340, vx: 0, vy: 0, face: -0.6, sneak: false, disguise: 0, barrel: false, smoke: 0, trail: [] },
    wardens: def.wardens.map((w, i) => ({
      ...w, id: i, homeX: w.x, homeY: w.y, angle: w.face * Math.PI / 180,
      paid: false, alert: 0, state: "calm", tx: w.x, ty: w.y, wait: i * 0.7,
      phase: i * 1.37, seen: false, ringCd: 0,
    })),
    sacks: def.loot.map((v, i) => ({
      v, taken: false,
      x: 130 + ((i * 173 + idx * 61) % 500), y: 70 + ((i * 97 + idx * 43) % 280),
    })),
    ledger: { x: 640, y: 150, taken: false },
    exit: { x: 648, y: 34, w: 44, h: 40 },
    floaters: [], rings: [], choice: null, result: null, lastSeen: null,
    // Hide barrels: real cover — sneak beside one and cones lose you
    // (hounds still smell you). Two per yard, tucked by the stalls.
    barrels: [{ x: 58, y: 302 }, { x: 646, y: 314 }],
  };
  // Keep sacks out of crates.
  for (const s of zone.sacks) for (const c of def.crates)
    if (s.x > c[0] - 16 && s.x < c[0] + c[2] + 16 && s.y > c[1] - 16 && s.y < c[1] + c[3] + 16) s.y = c[1] - 34;
  return zone;
}

function losBlocked(zone, a, b) {
  for (const c of zone.def.crates) {
    const steps = 24;
    for (let i = 2; i < steps - 1; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      if (x > c[0] && x < c[0] + c[2] && y > c[1] && y < c[1] + c[3]) return true;
    }
  }
  return false;
}

export function sees(run, zone, w) {
  if (w.paid) return 0;
  const p = zone.player, k = KINDS[w.kind], d = dist(w, p);
  if (w.kind === "hound") {
    const scent = p.barrel ? 34 : (p.sneak ? 62 : 96);
    return d < scent ? clamp(1.25 - d / scent, 0, 1) : 0;
  }
  if (p.barrel) return 0;
  if (p.sneak && zone.barrels.some(b => dist(b, p) < 38)) return 0; // hide-barrel cover
  if (p.disguise > 0 && w.kind !== "auditor") return 0;
  if (zone.player.smoke > 0 && d > 46) return 0;
  if (d > k.cone) return 0;
  const toP = Math.atan2(p.y - w.y, p.x - w.x);
  if (Math.abs(angDiff(toP, w.angle)) > k.half && d > 30) return 0;
  if (losBlocked(zone, w, p)) return 0;
  const rangeF = 1 - d / (k.cone * 1.25);
  return clamp(rangeF * (p.sneak ? 0.55 : 1), 0.12, 1);
}

function floater(zone, x, y, text, color) {
  zone.floaters.push({ x, y, text, color, t: 0 });
}
export function say(run, text) { run.message = text; run.msgT = 3.4; }

export function nearestBribable(run, zone) {
  let best = null, bd = 92;
  for (const w of zone.wardens) {
    if (w.paid) continue;
    const d = dist(w, zone.player);
    if (d < bd) { bd = d; best = w; }
  }
  return best;
}

export function bribe(run, zone, w) {
  if (!w || w.paid) return false;
  const price = priceOf(run, zone, w);
  if (run.purse + zone.carried < price) { say(run, `${w.name} WANTS $${price}. YOU CANNOT PAY.`); return false; }
  // Pay from carried loot first — bribing with the yard's own money is the game.
  const fromCarried = Math.min(zone.carried, price);
  zone.carried -= fromCarried; run.purse -= price - fromCarried;
  const witnessed = zone.wardens.some(o => o !== w && !o.paid && sees(run, zone, o) > 0 || (o !== w && !o.paid && dist(o, w) < 150 && o.kind !== "hound" && !losBlocked(zone, o, w)));
  w.paid = true; w.alert = 0; w.state = "paid"; zone.bribesHere++; run.bribes++;
  if (w.kind === "captain") run.captainMemory++;
  if (witnessed) { run.heat = clamp(run.heat + HEAT_PER_BRIBE_WITNESSED, 0, 100); }
  floater(zone, w.x, w.y - 46, `-$${price}  BLIND EYE`, "#0f7a6d");
  say(run, witnessed
    ? `${w.name} PAID $${price} — WITNESSED. HEAT ${Math.round(run.heat)}%, REST REPRICED x${JEALOUSY}.`
    : `${w.name} PAID $${price}. THE REST RAISE THEIRS x${JEALOUSY}.`);
  return true;
}

export function useTool(run, zone, tool, aim) {
  const price = toolPrice(run, tool);
  if (run.purse + zone.carried < price) { say(run, `${tool.name} COSTS $${price} NOW. TOO DEAR.`); return false; }
  const fromCarried = Math.min(zone.carried, price);
  zone.carried -= fromCarried; run.purse -= price - fromCarried;
  run.toolUses[tool.id] = (run.toolUses[tool.id] || 0) + 1;
  const p = zone.player;
  const tx = aim ? aim.x : p.x + Math.cos(p.face) * 150;
  const ty = aim ? aim.y : p.y + Math.sin(p.face) * 150;
  if (tool.id === "coin") {
    zone.rings.push({ x: tx, y: ty, t: 0, color: "#c77400" });
    for (const w of zone.wardens)
      if (!w.paid && (w.kind === "patroller" || w.kind === "hound") && Math.hypot(w.x - tx, w.y - ty) < 260)
        { w.state = "lured"; w.tx = tx; w.ty = ty; w.wait = 2.6; }
    say(run, `COIN TOSS -$${price}. EARS TURN.`);
  } else if (tool.id === "smoke") {
    p.smoke = 3; zone.rings.push({ x: p.x, y: p.y, t: 0, color: "#8a94a6" });
    say(run, `SMOKE POT -$${price}. SIGHT-LINES CUT 3s.`);
  } else if (tool.id === "bell") {
    zone.rings.push({ x: tx, y: ty, t: 0, color: "#0f7a6d" });
    for (const w of zone.wardens)
      if (!w.paid && (w.kind === "bellringer" || w.kind === "patroller"))
        { w.state = "lured"; w.tx = tx; w.ty = ty; w.wait = 3.4; }
    say(run, `DECOY BELL -$${price}. THEY RUN TO THE WRONG BELL.`);
  } else if (tool.id === "disguise") {
    p.disguise = 6; say(run, `PORTER COAT -$${price}. 6s — AUDITORS STILL COUNT YOU.`);
  } else if (tool.id === "barrel") {
    p.barrel = !p.barrel; say(run, p.barrel ? `IN THE BARREL -$${price}. FREEZE.` : "OUT OF THE BARREL.");
  }
  floater(zone, p.x, p.y - 40, `-$${price}`, "#b3392e");
  return true;
}

function caught(run, zone, w) {
  const lost = zone.carried + (zone.hasLedger ? zone.def.ledger : 0);
  run.caught++; run.heat = clamp(run.heat + 12, 0, 100);
  zone.result = { type: "caught", by: w.name, kind: w.kind, lost };
  run.mode = "caught";
  say(run, `${w.name} CAUGHT YOU. DROPPED $${lost}.`);
}

export function finishZone(run, zone) {
  const gained = zone.carried + (zone.hasLedger ? zone.def.ledger : 0);
  run.purse += gained; run.banked += gained;
  const unseen = zone.wardens.every(w => !w.everSaw);
  const cheap = zone.bribesHere <= 1;
  const stars = 1 + (unseen ? 1 : 0) + (cheap ? 1 : 0);
  run.stars += stars; run.done.push(zone.idx);
  zone.result = { type: "clear", gained, stars, unseen, cheap };
  // Zone-order choice: offer the next two unplayed yards; the one you
  // refuse waits, but its wardens hear about you (heat +4 if taken second).
  const rest = run.order.filter(i => !run.done.includes(i));
  zone.choice = rest.slice(0, 2);
  run.mode = rest.length ? "choice" : "won";
}

export function step(run, zone, input, dt) {
  if (run.mode !== "play") return;
  zone.time += dt;
  if (run.msgT > 0) run.msgT -= dt;
  const p = zone.player;
  p.sneak = !!input.sneak;
  if (p.disguise > 0) p.disguise -= dt;
  if (p.smoke > 0) p.smoke -= dt;
  const speed = p.barrel ? 0 : (p.sneak ? 92 : 168);
  let mx = input.x, my = input.y;
  if (input.target) {
    const dx = input.target.x - p.x, dy = input.target.y - p.y, d = Math.hypot(dx, dy);
    if (d > 8) { mx = dx / d; my = dy / d; } else { mx = 0; my = 0; }
  }
  const ml = Math.hypot(mx, my) || 1;
  p.x = clamp(p.x + mx / ml * speed * dt * (mx || my ? 1 : 0), 26, YARD.w - 26);
  p.y = clamp(p.y + my / ml * speed * dt * (mx || my ? 1 : 0), 26, YARD.h - 24);
  if (mx || my) { p.face = Math.atan2(my, mx); p.barrel = false; }
  // Footprint trail: wardens hunt the last-seen ghost, you read your route.
  const lastPrint = p.trail[p.trail.length - 1];
  if (!lastPrint || Math.hypot(p.x - lastPrint.x, p.y - lastPrint.y) > 30) {
    p.trail.push({ x: p.x, y: p.y, face: p.face });
    if (p.trail.length > 36) p.trail.shift();
  }
  for (const c of zone.def.crates) {
    if (p.x > c[0] - 14 && p.x < c[0] + c[2] + 14 && p.y > c[1] - 12 && p.y < c[1] + c[3] + 12) {
      const left = Math.abs(p.x - (c[0] - 14)), right = Math.abs(p.x - (c[0] + c[2] + 14));
      const top = Math.abs(p.y - (c[1] - 12)), bot = Math.abs(p.y - (c[1] + c[3] + 12));
      const m = Math.min(left, right, top, bot);
      if (m === left) p.x = c[0] - 14; else if (m === right) p.x = c[0] + c[2] + 14;
      else if (m === top) p.y = c[1] - 12; else p.y = c[1] + c[3] + 12;
    }
  }
  // Loot + ledger + exit
  for (const s of zone.sacks) if (!s.taken && dist(s, p) < 30) {
    s.taken = true; zone.carried += s.v; floater(zone, s.x, s.y - 24, `+$${s.v}`, "#8a5200");
  }
  if (!zone.ledger.taken && dist(zone.ledger, p) < 34) {
    zone.ledger.taken = true; zone.hasLedger = true;
    floater(zone, zone.ledger.x, zone.ledger.y - 30, `LEDGER $${zone.def.ledger}`, "#5b3a8e");
    say(run, `LEDGER TAKEN — WORTH $${zone.def.ledger} IF YOU REACH THE GATE.`);
  }
  const e = zone.exit;
  if (p.x > e.x - 6 && p.y < e.y + e.h + 10) {
    if (zone.hasLedger) { finishZone(run, zone); return; }
    if (run.msgT <= 0) say(run, "THE GATE NEEDS THE LEDGER FIRST.");
  }
  // Heat decays only while nobody can see you.
  const anySee = zone.wardens.some(w => sees(run, zone, w) > 0);
  if (!anySee) run.heat = clamp(run.heat - dt * 1.6, 0, 100);

  for (const w of zone.wardens) {
    if (w.ringCd > 0) w.ringCd -= dt;
    if (w.paid) continue;
    const k = KINDS[w.kind];
    const vis = sees(run, zone, w);
    w.seen = vis > 0;
    if (vis > 0) {
      w.everSaw = true; zone.lastSeen = { x: p.x, y: p.y };
      w.alert = clamp(w.alert + dt * vis * k.detect * (1 + run.heat / 160), 0, 1);
      const toP = Math.atan2(p.y - w.y, p.x - w.x);
      w.angle += clamp(angDiff(toP, w.angle), -2.4 * dt, 2.4 * dt);
      if (w.kind === "bellringer" && w.alert > 0.45 && w.ringCd <= 0) {
        w.ringCd = 6; run.heat = clamp(run.heat + HEAT_PER_BELL, 0, 100);
        zone.rings.push({ x: w.x, y: w.y, t: 0, color: "#b3392e" });
        floater(zone, w.x, w.y - 50, `BELL! HEAT ${Math.round(run.heat)}%`, "#b3392e");
        for (const o of zone.wardens) if (!o.paid && o !== w) o.alert = clamp(o.alert + 0.25, 0, 1);
      }
      if (w.alert >= 1 || dist(w, p) < 26) { caught(run, zone, w); return; }
    } else {
      w.alert = clamp(w.alert - dt * 0.22, 0, 1);
    }
    // Movement: patrol a horizontal round, chase lures, hounds track scent.
    let tx = null, ty = null, sp = k.speed * (1 + run.heat / 260);
    if (w.state === "lured") {
      tx = w.tx; ty = w.ty; sp *= 1.35;
      if (Math.hypot(tx - w.x, ty - w.y) < 18) { w.wait -= dt; if (w.wait <= 0) w.state = "calm"; tx = null; }
    } else if (w.kind === "hound" && vis > 0.25) {
      tx = p.x; ty = p.y; sp *= 0.82;
    } else if (w.patrol > 0 && w.alert < 0.5) {
      const t = zone.time * 0.32 + w.phase;
      tx = w.homeX + Math.sin(t) * w.patrol; ty = w.homeY + Math.cos(t * 0.7) * w.patrol * 0.32;
      sp = Math.max(sp, 30);
    } else if (w.kind === "lantern" || w.kind === "gatekeeper") {
      w.angle += Math.sin(zone.time * 0.55 + w.phase) * 0.5 * dt;
    }
    if (tx !== null && sp > 0) {
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
      if (d > 6) {
        w.x += dx / d * Math.min(sp * dt, d); w.y += dy / d * Math.min(sp * dt, d);
        if (vis === 0) w.angle = Math.atan2(dy, dx);
      }
    }
    w.x = clamp(w.x, 30, YARD.w - 30); w.y = clamp(w.y, 34, YARD.h - 26);
  }
  for (const f of zone.floaters) { f.t += dt; f.y -= 22 * dt; }
  zone.floaters = zone.floaters.filter(f => f.t < 1.6);
  for (const r of zone.rings) r.t += dt;
  zone.rings = zone.rings.filter(r => r.t < 1.1);
}
