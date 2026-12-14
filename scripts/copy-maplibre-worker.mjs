import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const projectRoot = process.cwd();
const source = resolve(projectRoot, "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs");
const destinationFolder = resolve(projectRoot, "public");

mkdirSync(destinationFolder, { recursive: true });
copyFileSync(source, resolve(destinationFolder, "maplibre-gl-worker.mjs"));
