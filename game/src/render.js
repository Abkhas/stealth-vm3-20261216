// BLINDEYE AUCTION — renderer. Bright dawn counting-yard, big sprites,
// price tag over every warden, numbered priced decision on the rail.
// The cover is a real frame of play (shot 1), never a mock-up.
import { KINDS, TOOLS, ZONES, COUNTS, FOOTER, JEALOUSY } from "./data.js";
import { priceOf, toolPrice, nearestBribable, YARD } from "./engine.js";

const INK = "#1d1a14", CREAM = "#f8eed4", TEAL = "#0f7a6d", RED = "#b3392e",
      GOLD = "#c77400", PAPER = "#fffaf0", MUTED = "#6d6250";
const SX = 16, SY = 96; // scene origin; yard is 700x392

function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color = INK, weight = 800, align = "left") {
  c.fillStyle = color; c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(s, x, y);
}
function chip(c, x, y, w, label, value, color) {
  c.fillStyle = PAPER; rr(c, x, y, w, 58, 10); c.fill();
  c.strokeStyle = color; c.lineWidth = 3; rr(c, x, y, w, 58, 10); c.stroke();
  text(c, label, x + w / 2, y + 22, 13, MUTED, 800, "center");
  text(c, value, x + w / 2, y + 48, 26, color, 900, "center");
}

export function decisionOptions(run, zone) {
  const near = [...zone.wardens].filter(w => !w.paid)
    .sort((a, b) => Math.hypot(a.x - zone.player.x, a.y - zone.player.y)
                  - Math.hypot(b.x - zone.player.x, b.y - zone.player.y));
  const opts = [];
  if (near[0]) opts.push({ n: 1, head: `PAY ${near[0].name}`, price: priceOf(run, zone, near[0]),
    sub: `${KINDS[near[0].kind].label} goes blind`, color: TEAL });
  if (near[1]) opts.push({ n: 2, head: `PAY ${near[1].name}`, price: priceOf(run, zone, near[1]),
    sub: `then ${near[0].name.split(" ")[0]} reprices x${JEALOUSY}`, color: GOLD });
  const carried = zone.carried + (zone.hasLedger ? zone.def.ledger : 0);
  opts.push({ n: 3, head: "RUN THE GATE", price: null,
    sub: `caught drops $${carried}`, color: RED });
  return opts;
}

function drawCone(c, w) {
  const k = KINDS[w.kind], x = SX + w.x, y = SY + w.y;
  if (w.paid) return;
  if (w.kind === "hound") {
    c.strokeStyle = "rgba(107,74,47,.75)"; c.lineWidth = 2.5; c.setLineDash([7, 6]);
    c.beginPath(); c.arc(x, y, 96, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = "rgba(199,116,0,.10)"; c.beginPath(); c.arc(x, y, 96, 0, 7); c.fill();
    return;
  }
  const hot = w.alert > 0.35;
  c.fillStyle = hot ? "rgba(179,57,46,.26)" : "rgba(240,180,60,.19)";
  c.beginPath(); c.moveTo(x, y);
  c.arc(x, y, k.cone, w.angle - k.half, w.angle + k.half); c.closePath(); c.fill();
  c.strokeStyle = hot ? "rgba(179,57,46,.85)" : "rgba(199,116,0,.65)"; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x, y);
  c.lineTo(x + Math.cos(w.angle - k.half) * k.cone, y + Math.sin(w.angle - k.half) * k.cone);
  c.moveTo(x, y);
  c.lineTo(x + Math.cos(w.angle + k.half) * k.cone, y + Math.sin(w.angle + k.half) * k.cone);
  c.stroke();
  c.beginPath(); c.arc(x, y, k.cone, w.angle - k.half, w.angle + k.half); c.stroke();
}

function drawPerson(c, x, y, coat, hat, face, scale = 1, opts = {}) {
  const s = scale;
  c.fillStyle = "rgba(60,45,20,.25)";
  c.beginPath(); c.ellipse(x, y + 24 * s, 20 * s, 7 * s, 0, 0, 7); c.fill();
  // legs + coat
  c.fillStyle = "#2b2620";
  c.fillRect(x - 11 * s, y + 12 * s, 8 * s, 13 * s);
  c.fillRect(x + 3 * s, y + 12 * s, 8 * s, 13 * s);
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(x - 17 * s, y + 16 * s); c.lineTo(x - 12 * s, y - 14 * s);
  c.lineTo(x + 12 * s, y - 14 * s); c.lineTo(x + 17 * s, y + 16 * s);
  c.closePath(); c.fill();
  c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2; c.stroke();
  c.fillStyle = "#f2c14e"; c.fillRect(x - 13 * s, y + 2 * s, 26 * s, 5 * s); // belt
  c.fillStyle = PAPER; // shirt V
  c.beginPath(); c.moveTo(x - 6 * s, y - 14 * s); c.lineTo(x + 6 * s, y - 14 * s);
  c.lineTo(x, y - 2 * s); c.closePath(); c.fill();
  // head + hat
  c.fillStyle = "#f0c297"; c.beginPath(); c.arc(x, y - 24 * s, 11 * s, 0, 7); c.fill();
  c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1.6; c.stroke();
  const ex = Math.cos(face) * 3.4 * s, ey = Math.sin(face) * 2 * s;
  c.fillStyle = INK;
  c.beginPath(); c.arc(x - 4 * s + ex, y - 24 * s + ey, 1.8 * s, 0, 7); c.fill();
  c.beginPath(); c.arc(x + 4 * s + ex, y - 24 * s + ey, 1.8 * s, 0, 7); c.fill();
  if (opts.moustache) { c.fillRect(x - 6 * s, y - 18 * s, 12 * s, 3 * s); }
  c.fillStyle = hat;
  c.fillRect(x - 16 * s, y - 36 * s, 32 * s, 5 * s);           // brim
  c.fillRect(x - 10 * s, y - 52 * s, 20 * s, 17 * s);          // crown
  c.fillStyle = "#f2c14e"; c.fillRect(x - 10 * s, y - 39 * s, 20 * s, 4 * s);
  if (opts.sack) {
    c.fillStyle = "#a67c3d"; c.beginPath(); c.arc(x + 19 * s, y + 8 * s, 11 * s, 0, 7); c.fill();
    c.strokeStyle = "#6d4f22"; c.lineWidth = 2; c.stroke();
    text(c, "$", x + 19 * s, y + 13 * s, 15 * s, "#fff3cf", 900, "center");
  }
  if (opts.ledger) {
    c.fillStyle = "#5b3a8e"; c.fillRect(x - 26 * s, y - 6 * s, 13 * s, 17 * s);
    c.fillStyle = "#f2c14e"; c.fillRect(x - 26 * s, y - 6 * s, 3 * s, 17 * s);
  }
}

function drawStall(c, crate, i) {
  const [x, y, w, h] = crate, X = SX + x, Y = SY + y;
  c.fillStyle = "rgba(60,45,20,.22)"; rr(c, X + 5, Y + h - 4, w, 12, 6); c.fill();
  c.fillStyle = "#8a5a33"; rr(c, X, Y + 14, w, h - 14, 5); c.fill();
  c.strokeStyle = "#5f3c1f"; c.lineWidth = 2.5; rr(c, X, Y + 14, w, h - 14, 5); c.stroke();
  c.fillStyle = "#caa06a";
  for (let px = X + 10; px < X + w - 8; px += 18) c.fillRect(px, Y + 22, 9, h - 32);
  const cols = i % 2 ? [TEAL, PAPER] : [RED, PAPER];
  for (let sIdx = 0; sIdx < 6; sIdx++) {
    c.fillStyle = cols[sIdx % 2];
    const sx = X - 5 + sIdx * (w + 10) / 6;
    c.beginPath(); c.moveTo(sx, Y + 16); c.lineTo(sx + (w + 10) / 6, Y + 16);
    c.lineTo(sx + (w + 10) / 6 - 6, Y - 8); c.lineTo(sx + 6, Y - 8); c.closePath(); c.fill();
  }
  c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(X - 5, Y + 16); c.lineTo(X + w + 5, Y + 16); c.stroke();
}

function drawScene(c, run, zone) {
  const g = c.createLinearGradient(0, SY, 0, SY + YARD.h);
  g.addColorStop(0, "#fdf3d8"); g.addColorStop(1, "#f3dfae");
  c.fillStyle = g; rr(c, SX, SY, YARD.w, YARD.h, 14); c.fill();
  c.save(); rr(c, SX, SY, YARD.w, YARD.h, 14); c.clip();
  c.strokeStyle = "rgba(160,125,70,.28)"; c.lineWidth = 1.5;
  for (let x = SX; x <= SX + YARD.w; x += 50) { c.beginPath(); c.moveTo(x, SY); c.lineTo(x, SY + YARD.h); c.stroke(); }
  for (let y = SY; y <= SY + YARD.h; y += 49) { c.beginPath(); c.moveTo(SX, y); c.lineTo(SX + YARD.w, y); c.stroke(); }
  // coin-yard medallion + bunting + coin piles: a rich bright yard
  c.strokeStyle = "rgba(199,116,0,.45)"; c.lineWidth = 4;
  c.beginPath(); c.arc(SX + 350, SY + 200, 74, 0, 7); c.stroke();
  c.beginPath(); c.arc(SX + 350, SY + 200, 56, 0, 7); c.stroke();
  text(c, "$", SX + 350, SY + 228, 72, "rgba(199,116,0,.38)", 900, "center");
  const flagCols = [RED, TEAL, GOLD, "#5b3a8e"];
  for (let i = 0; i < 18; i++) {
    const fx = SX + 14 + i * 38, fy = SY + 10 + Math.sin(i * 0.9) * 5;
    c.fillStyle = flagCols[i % 4];
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 24, fy + 3); c.lineTo(fx + 12, fy + 24);
    c.closePath(); c.fill();
  }
  for (const [cx, cy] of [[86, 66], [620, 344], [96, 344], [350, 356]]) {
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? "#f2c14e" : "#d99a26";
      c.beginPath(); c.arc(SX + cx + (i % 3) * 15 - 14, SY + cy - Math.floor(i / 3) * 9, 10, 0, 7); c.fill();
      c.strokeStyle = "#8a5200"; c.lineWidth = 1.6; c.stroke();
    }
  }
  for (const [tx, ty] of [[44, 150], [656, 210]]) { // planter trees
    c.fillStyle = "#7c4a21"; c.fillRect(SX + tx - 5, SY + ty + 12, 10, 26);
    c.fillStyle = "#2e7d4f"; c.beginPath(); c.arc(SX + tx, SY + ty, 27, 0, 7); c.fill();
    c.fillStyle = "#3da065"; c.beginPath(); c.arc(SX + tx - 14, SY + ty + 10, 18, 0, 7); c.fill();
    c.beginPath(); c.arc(SX + tx + 15, SY + ty + 9, 17, 0, 7); c.fill();
  }
  for (const w of zone.wardens) drawCone(c, w);
  // exit gate
  const e = zone.exit;
  c.fillStyle = "#14532d"; rr(c, SX + e.x - 4, SY + e.y - 16, e.w + 8, 30, 6); c.fill();
  text(c, "EXIT", SX + e.x + e.w / 2, SY + e.y + 6, 19, "#d9f99d", 900, "center");
  c.fillStyle = "#7c4a21"; c.fillRect(SX + e.x + 2, SY + e.y + 14, 7, 30);
  c.fillRect(SX + e.x + e.w - 9, SY + e.y + 14, 7, 30);
  // loot sacks + ledger
  for (const s of zone.sacks) if (!s.taken) {
    c.fillStyle = "#a67c3d"; c.beginPath(); c.arc(SX + s.x, SY + s.y, 14, 0, 7); c.fill();
    c.strokeStyle = "#6d4f22"; c.lineWidth = 2.5; c.stroke();
    text(c, `$${s.v}`, SX + s.x, SY + s.y + 5, 13, "#fff3cf", 900, "center");
  }
  if (!zone.ledger.taken) {
    const L = zone.ledger;
    c.fillStyle = "rgba(242,193,78,.5)"; c.beginPath(); c.arc(SX + L.x, SY + L.y, 30, 0, 7); c.fill();
    c.fillStyle = "#5b3a8e"; rr(c, SX + L.x - 15, SY + L.y - 20, 30, 40, 4); c.fill();
    c.fillStyle = "#f2c14e"; c.fillRect(SX + L.x - 15, SY + L.y - 20, 6, 40);
    text(c, "LEDGER", SX + L.x, SY + L.y + 38, 14, "#5b3a8e", 900, "center");
    text(c, `$${zone.def.ledger}`, SX + L.x, SY + L.y + 6, 15, "#fff3cf", 900, "center");
  }
  zone.def.crates.forEach((crate, i) => drawStall(c, crate, i));
  // rings (coin/bell/smoke/bell-alarm)
  for (const r of zone.rings) {
    c.strokeStyle = r.color; c.globalAlpha = 1 - r.t / 1.1; c.lineWidth = 4;
    c.beginPath(); c.arc(SX + r.x, SY + r.y, 14 + r.t * 90, 0, 7); c.stroke();
    c.globalAlpha = 1;
  }
  // wardens, sorted by y
  const actors = [...zone.wardens].sort((a, b) => a.y - b.y);
  for (const w of actors) {
    const k = KINDS[w.kind], x = SX + w.x, y = SY + w.y;
    if (w.kind === "hound") {
      c.fillStyle = "rgba(60,45,20,.25)"; c.beginPath(); c.ellipse(x, y + 16, 24, 7, 0, 0, 7); c.fill();
      c.fillStyle = "#8a5a33"; c.beginPath(); c.ellipse(x, y, 25, 15, 0, 0, 7); c.fill();
      c.strokeStyle = "#5f3c1f"; c.lineWidth = 2.5; c.stroke();
      const hx = x + Math.cos(w.angle) * 24, hy = y + Math.sin(w.angle) * 14 - 6;
      c.fillStyle = "#a67c3d"; c.beginPath(); c.arc(hx, hy, 12, 0, 7); c.fill(); c.stroke();
      c.fillStyle = "#5f3c1f";
      c.beginPath(); c.ellipse(hx - 8, hy - 10, 5, 9, 0.5, 0, 7); c.fill();
      c.fillStyle = RED; c.fillRect(x - 8, y - 14, 16, 6);
      text(c, "HOUND", x, y + 34, 12, "#5f3c1f", 900, "center");
    } else {
      drawPerson(c, x, y, w.paid ? "#9aa3ad" : k.color, k.hat, w.angle, 1.24,
        { moustache: w.kind === "captain" || w.kind === "gatekeeper" });
      text(c, w.name, x, y + 42, 14, INK, 900, "center");
    }
    // price tag
    const price = priceOf(run, zone, w);
    const label = w.paid ? "BLIND ✓" : `$${price}`;
    c.font = "900 17px system-ui, sans-serif";
    const tw = c.measureText(label).width + 18;
    c.fillStyle = w.paid ? TEAL : PAPER;
    rr(c, x - tw / 2, y - 86, tw, 26, 13); c.fill();
    c.strokeStyle = w.paid ? TEAL : GOLD; c.lineWidth = 3; rr(c, x - tw / 2, y - 86, tw, 26, 13); c.stroke();
    text(c, label, x, y - 67, 17, w.paid ? "#ffffff" : "#8a5200", 900, "center");
    if (!w.paid && w.alert > 0.04) {
      c.fillStyle = "rgba(255,250,240,.9)"; rr(c, x - 26, y - 58, 52, 9, 4); c.fill();
      c.fillStyle = w.alert > 0.6 ? RED : GOLD;
      rr(c, x - 26, y - 58, 52 * Math.min(1, w.alert), 9, 4); c.fill();
      if (w.alert > 0.35) text(c, "!", x + 34, y - 44, 26, RED, 900, "center");
    }
    if (w.paid) text(c, "paid · blind", x, y + 58, 12, TEAL, 800, "center");
  }
  // player
  const p = zone.player, px = SX + p.x, py = SY + p.y;
  if (p.barrel) {
    c.fillStyle = "#8a5a33"; rr(c, px - 20, py - 26, 40, 52, 9); c.fill();
    c.strokeStyle = "#5f3c1f"; c.lineWidth = 3; rr(c, px - 20, py - 26, 40, 52, 9); c.stroke();
    c.fillStyle = "#5f3c1f"; c.fillRect(px - 20, py - 8, 40, 5); c.fillRect(px - 20, py + 12, 40, 5);
    text(c, "YOU?", px, py + 44, 14, INK, 900, "center");
  } else {
    if (p.smoke > 0) { c.fillStyle = "rgba(138,148,166,.45)";
      c.beginPath(); c.arc(px, py - 10, 52, 0, 7); c.fill(); }
    drawPerson(c, px, py, p.disguise > 0 ? "#7a6a4f" : TEAL, "#083f38", p.face, 1.3,
      { sack: zone.carried > 0, ledger: zone.hasLedger });
    text(c, p.disguise > 0 ? "YOU (COAT)" : "YOU", px, py + 44, 15, "#083f38", 900, "center");
  }
  for (const f of zone.floaters)
    text(c, f.text, SX + f.x, SY + f.y, 18, f.color, 900, "center");
  c.restore();
  c.strokeStyle = "#14532d"; c.lineWidth = 5; rr(c, SX, SY, YARD.w, YARD.h, 14); c.stroke();
}

function drawRail(c, run, zone) {
  const X = 728, W = 280;
  c.fillStyle = PAPER; rr(c, X, SY, W, YARD.h, 14); c.fill();
  c.strokeStyle = "#d8c491"; c.lineWidth = 3; rr(c, X, SY, W, YARD.h, 14); c.stroke();
  text(c, "THE DECISION", X + 16, SY + 32, 21, INK, 900);
  text(c, "press E beside a warden to pay", X + 16, SY + 52, 13, MUTED, 700);
  const opts = decisionOptions(run, zone);
  opts.forEach((o, i) => {
    const y = SY + 64 + i * 62;
    c.fillStyle = i === 0 ? "#e7f4f1" : "#fdf6e3"; rr(c, X + 12, y, W - 24, 54, 10); c.fill();
    c.strokeStyle = o.color; c.lineWidth = 3; rr(c, X + 12, y, W - 24, 54, 10); c.stroke();
    c.fillStyle = o.color; c.beginPath(); c.arc(X + 34, y + 27, 15, 0, 7); c.fill();
    text(c, String(o.n), X + 34, y + 34, 19, "#ffffff", 900, "center");
    text(c, o.head, X + 58, y + 24, 17, INK, 900);
    text(c, o.sub, X + 58, y + 44, 13, MUTED, 700);
    if (o.price !== null) text(c, `$${o.price}`, X + W - 22, y + 36, 24, o.color, 900, "right");
  });
  // roster / suspicion
  const ry = SY + 64 + 3 * 62 + 12;
  text(c, `YARD ${zone.idx + 1} OF ${COUNTS.zones} — ${zone.def.name}`, X + 16, ry + 14, 14, INK, 900);
  zone.wardens.slice(0, 6).forEach((w, i) => {
    const y = ry + 36 + i * 21;
    c.fillStyle = w.paid ? TEAL : KINDS[w.kind].color;
    c.beginPath(); c.arc(X + 24, y - 5, 6, 0, 7); c.fill();
    text(c, `${w.name} · ${KINDS[w.kind].label}`, X + 38, y, 13.5, w.paid ? MUTED : INK, 800);
    text(c, w.paid ? "BLIND ✓" : `$${priceOf(run, zone, w)}`, X + W - 18, y, 14,
      w.paid ? TEAL : "#8a5200", 900, "right");
  });
}

function drawFooter(c, run, zone) {
  const Y = SY + YARD.h + 12;
  text(c, FOOTER, 16, Y + 30, 26, INK, 900);
  text(c, `BANKED $${run.banked}`, 1008, Y + 30, 22, TEAL, 900, "right");
  const tools = TOOLS.map(t => `${t.key} ${t.name} $${toolPrice(run, t)}`).join("   ");
  text(c, tools, 16, Y + 58, 14.5, "#8a5200", 800);
  text(c, `STARS ${run.stars}/${COUNTS.stars} · caught ${run.caught} · bribes ${run.bribes}`,
    1008, Y + 58, 15.5, MUTED, 800, "right");
  text(c, "WASD move · Shift sneak · E pay nearest warden · click walk / pay · P pause · L yards · R retry",
    16, Y + 84, 15, MUTED, 700);
  text(c, `jealousy x${JEALOUSY} per bribe`, 1008, Y + 84, 15, RED, 800, "right");
  if (run.message && run.msgT > 0) {
    c.fillStyle = INK; rr(c, 16, Y + 96, 992, 34, 9); c.fill();
    text(c, run.message, 512, Y + 119, 17, "#ffe9b0", 900, "center");
  }
}

function drawChoice(c, run, zone) {
  c.fillStyle = "rgba(29,26,20,.55)"; c.fillRect(0, 0, 1024, 640);
  c.fillStyle = PAPER; rr(c, 92, 70, 840, 500, 18); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 4; rr(c, 92, 70, 840, 500, 18); c.stroke();
  const r = zone.result;
  text(c, r && r.type === "clear" ? `YARD CLEAR  +$${r.gained}  ${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)}`
    : "CHOOSE THE NEXT YARD", 512, 122, 34, INK, 900, "center");
  text(c, "Order is money: the yard you refuse hears about you — heat +4 when you take it second.",
    512, 150, 16, MUTED, 700, "center");
  // 12-yard contract board
  ZONES.forEach((z, i) => {
    const x = 122 + (i % 4) * 200, y = 172 + Math.floor(i / 4) * 74;
    const done = run.done.includes(i);
    c.fillStyle = done ? "#e7f4f1" : "#fdf6e3"; rr(c, x, y, 188, 64, 10); c.fill();
    c.strokeStyle = done ? TEAL : "#d8c491"; c.lineWidth = 2.5; rr(c, x, y, 188, 64, 10); c.stroke();
    text(c, `${i + 1}. ${z.name}`, x + 10, y + 24, 13.5, INK, 900);
    text(c, done ? "CLEARED ✓" : `${z.wardens.length} wardens · ledger $${z.ledger}`,
      x + 10, y + 46, 13, done ? TEAL : MUTED, 800);
  });
  (zone.choice || []).forEach((idx, i) => {
    const z = ZONES[idx], x = 162 + i * 380, y = 412;
    c.fillStyle = i ? "#fdf6e3" : "#e7f4f1"; rr(c, x, y, 340, 118, 14); c.fill();
    c.strokeStyle = i ? GOLD : TEAL; c.lineWidth = 4; rr(c, x, y, 340, 118, 14); c.stroke();
    text(c, `${i + 1} — ${z.name}`, x + 18, y + 36, 20, INK, 900);
    text(c, z.sub, x + 18, y + 62, 15, MUTED, 700);
    text(c, `${z.wardens.length} wardens · loot $${z.loot.reduce((a, b) => a + b, 0)} · ledger $${z.ledger}`,
      x + 18, y + 90, 15, "#8a5200", 900);
  });
  text(c, "press 1 or 2", 512, 558, 15, MUTED, 800, "center");
}

function drawEnd(c, run, zone) {
  c.fillStyle = "rgba(29,26,20,.55)"; c.fillRect(0, 0, 1024, 640);
  c.fillStyle = PAPER; rr(c, 212, 150, 600, 340, 18); c.fill();
  c.strokeStyle = run.mode === "won" ? TEAL : RED; c.lineWidth = 4;
  rr(c, 212, 150, 600, 340, 18); c.stroke();
  if (run.mode === "won") {
    text(c, "EVERY EYE, BOUGHT.", 512, 232, 40, TEAL, 900, "center");
    text(c, `Banked $${run.banked} · ${run.stars}/${COUNTS.stars} stars · ${run.bribes} bribes · caught ${run.caught}`,
      512, 282, 19, INK, 800, "center");
    text(c, "Mara Voss sends her regards. And an invoice.", 512, 322, 17, MUTED, 700, "center");
    text(c, "press R for a new run", 512, 420, 16, MUTED, 800, "center");
  } else {
    const r = zone.result || {};
    text(c, `CAUGHT BY ${r.by || "A WARDEN"}`, 512, 232, 38, RED, 900, "center");
    text(c, `You dropped $${r.lost || 0}. The yard reprices without you.`,
      512, 282, 19, INK, 800, "center");
    text(c, `Purse $${run.purse} is safe. Heat ${Math.round(run.heat)}% — prices stay hot.`,
      512, 322, 17, MUTED, 700, "center");
    text(c, "press R to retry this yard", 512, 420, 16, MUTED, 800, "center");
  }
}

export function draw(c, run, zone, ui = {}) {
  c.fillStyle = CREAM; c.fillRect(0, 0, 1024, 640);
  text(c, "EVERY WARDEN HAS A PRICE.", 16, 44, 43, INK, 900);
  text(c, "PAY ONE. THE REST RAISE THEIRS.", 16, 80, 29, RED, 900);
  chip(c, 664, 14, 104, "PURSE", `$${run.purse}`, TEAL);
  chip(c, 780, 14, 104, "CARRIED", `$${zone.carried + (zone.hasLedger ? zone.def.ledger : 0)}`, GOLD);
  chip(c, 896, 14, 112, "HEAT", `${Math.round(run.heat)}%`, run.heat > 55 ? RED : GOLD);
  drawScene(c, run, zone);
  drawRail(c, run, zone);
  drawFooter(c, run, zone);
  if (run.mode === "choice") drawChoice(c, run, zone);
  if (run.mode === "caught" || run.mode === "won") drawEnd(c, run, zone);
  if (ui.paused) {
    c.fillStyle = "rgba(29,26,20,.5)"; c.fillRect(0, 0, 1024, 640);
    text(c, "PAUSED", 512, 320, 54, "#ffffff", 900, "center");
    text(c, "WASD move · Shift sneak · E pay · 1–5 tools · L yards", 512, 362, 19, "#ffe9b0", 800, "center");
  }
  if (ui.map && run.mode === "play") drawChoice(c, run, { ...zone, result: null, choice: [] });
}
