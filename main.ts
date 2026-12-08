// main.ts — entry program for Lantern League (Node 22, stdlib only).
// The game is plain static files under game/: one painted canvas, ES modules,
// no library and no network request. This program hands the game in: it
// copies game/ and screenshots/ beside this file into /output and writes
// dossier.json there with the vendored make.fun library, the summary the
// judge reads beside the screenshots.
//
// Play it locally with `node serve.ts`, then open the printed address.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  // Skip dotfiles such as .gitkeep: output names must be plain relative
  // names, and the grader rejects a path part starting with a dot.
  cpSync(join(here, "screenshots"), join(out, "screenshots"), {
    recursive: true,
    filter: (src) => !src.split("/").pop()?.startsWith("."),
  });
}

writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
