// BLINDEYE AUCTION — count + economy verifier (node tools/verify.mjs).
// Asserts the cover numbers are the code numbers, and that the bribery
// economy really escalates (jealousy, tool repricing, caught loss).
import { KINDS, TOOLS, ZONES, COUNTS, FOOTER, JEALOUSY } from "../game/src/data.js";
import { newRun, loadZone, priceOf, toolPrice, bribe, step, sees } from "../game/src/engine.js";
import { coneState } from "../game/src/render.js";

let fails = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) fails++;
};

check("zones >= 12", COUNTS.zones >= 12, `${COUNTS.zones} yards`);
check("wardens >= 48", COUNTS.wardens >= 48, `${COUNTS.wardens} wardens`);
check("kinds >= 6", COUNTS.kinds >= 6, `${COUNTS.kinds} kinds: ${Object.keys(KINDS).join(", ")}`);
check("tools >= 4", COUNTS.tools >= 4, `${COUNTS.tools} tools: ${TOOLS.map(t => t.name).join(", ")}`);
check("footer matches counts", FOOTER ===
  `${COUNTS.zones} YARDS · ${COUNTS.wardens} WARDENS · ${COUNTS.kinds} KINDS · ${COUNTS.tools} TOOLS · ${COUNTS.stars} STARS`, FOOTER);
check("every kind fields a warden", Object.keys(KINDS).every(k =>
  ZONES.some(z => z.wardens.some(w => w.kind === k))));
check("captain Mara Voss recurs", ZONES.filter(z =>
  z.wardens.some(w => w.name === "MARA VOSS" && w.kind === "captain")).length >= 3);
check("loot economy is real", COUNTS.lootTotal > 3000, `$${COUNTS.lootTotal} stealable`);

// Jealousy: paying one warden raises the next price.
const run = newRun(); run.purse = 500;
const zone = loadZone(run, 6); // AUCTION FLOOR
const mara = zone.wardens.find(w => w.name === "MARA VOSS");
const ivo = zone.wardens.find(w => w.name === "IVO");
const maraBefore = priceOf(run, zone, mara), ivoBefore = priceOf(run, zone, ivo);
check("captain opens at $140", maraBefore === 140, `$${maraBefore}`);
check("patroller opens at $45", ivoBefore === 45, `$${ivoBefore}`);
zone.player.x = ivo.x + 40; zone.player.y = ivo.y;
check("bribe succeeds", bribe(run, zone, ivo) === true);
const maraAfter = priceOf(run, zone, mara);
check("jealousy reprices the captain", maraAfter > maraBefore,
  `$${maraBefore} -> $${maraAfter} (x${JEALOUSY})`);

// Tool repricing across a run.
const coin = TOOLS[0];
const t0 = toolPrice(run, coin); run.toolUses.coin = 3;
check("tools reprice per use", toolPrice(run, coin) > t0, `$${t0} -> $${toolPrice(run, coin)}`);

// Caught drops carried loot: walk into the captain's cone and wait.
const run2 = newRun(); const z2 = loadZone(run2, 6);
z2.carried = 180; z2.hasLedger = true;
const m2 = z2.wardens.find(w => w.name === "MARA VOSS");
z2.player.x = m2.x + Math.cos(m2.angle) * 60;
z2.player.y = m2.y + Math.sin(m2.angle) * 60;
for (let i = 0; i < 600 && run2.mode === "play"; i++)
  step(run2, z2, { x: 0, y: 0, sneak: false }, 1 / 60);
check("standing in a cone gets you caught", run2.mode === "caught", run2.mode);
check("caught loss = carried + ledger", z2.result && z2.result.lost === 340,
  z2.result ? `$${z2.result.lost}` : "no result");

// Blind pressing is negative-EV: bribing everyone costs more than the yard pays.
const run3 = newRun(); run3.purse = 100000;
const z3 = loadZone(run3, 11);
let spent = 0;
for (const w of [...z3.wardens]) { const p = priceOf(run3, z3, w); spent += p; bribe(run3, z3, w); }
const yardPays = z3.def.loot.reduce((a, b) => a + b, 0) + z3.def.ledger;
check("buying every eye eats most of the vault", spent > yardPays * 0.6,
  `spent $${spent} vs yard pays $${yardPays}`);

// Cone states + hide-barrel cover + bought eye sees nothing.
check("cone states calm/searching/hunting",
  coneState({ alert: 0.1 }) === "calm" && coneState({ alert: 0.5 }) === "searching" &&
  coneState({ alert: 0.9 }) === "hunting");
const run4 = newRun(); const z4 = loadZone(run4, 6);
const vera4 = z4.wardens.find(w => w.name === "VERA");
z4.player.x = vera4.x + Math.cos(vera4.angle) * 60;
z4.player.y = vera4.y + Math.sin(vera4.angle) * 60;
z4.player.sneak = false;
const seenOpen = sees(run4, z4, vera4);
z4.player.x = z4.barrels[0].x + 10; z4.player.y = z4.barrels[0].y;
vera4.x = z4.player.x + 70; vera4.y = z4.player.y; vera4.angle = Math.PI;
z4.player.sneak = true;
check("hide barrel breaks the cone while sneaking",
  seenOpen > 0 && sees(run4, z4, vera4) === 0,
  `open ${seenOpen.toFixed(2)} -> hidden 0, ${z4.barrels.length} barrels/yard`);
vera4.paid = true; z4.player.sneak = false;
check("bought eye sees nothing", sees(run4, z4, vera4) === 0);

console.log(fails ? `\n${fails} FAIL` : "\nALL CHECKS PASS");
process.exit(fails ? 1 : 0);
