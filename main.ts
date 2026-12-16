// BLINDEYE AUCTION hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file to /output (or
// $MAKEFUN_OUTPUT_DIR locally) and writes dossier.json with the kit's
// vendored buildDossier, byte for byte as the scorer rebuilds it.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
const shotDir = join(here, "screenshots");
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort()
  : [];
if (shots.length < 3) {
  throw new Error(`BLINDEYE AUCTION needs at least 3 screenshots, found ${shots.length}`);
}
cpSync(shotDir, join(out, "screenshots"), { recursive: true });
console.log("BLINDEYE AUCTION screenshots:", shots.join(", "));

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(out, caps);
writeFileSync(join(out, "dossier.json"), dossier);
console.log("BLINDEYE AUCTION dossier written to", join(out, "dossier.json"),
  `(${dossier.length} bytes, ${shots.length} screenshots)`);
