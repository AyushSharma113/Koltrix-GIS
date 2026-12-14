import { readFile, writeFile } from "node:fs/promises";

const [inputPath, outputPath, toleranceArg] = process.argv.slice(2);
if (!inputPath || !outputPath || !toleranceArg) {
  throw new Error("Usage: node scripts/simplify-roads.mjs <input.geojson> <output.geojson> <tolerance-metres>");
}

const toleranceMeters = Number(toleranceArg);
if (!Number.isFinite(toleranceMeters) || toleranceMeters < 0) {
  throw new Error("Tolerance must be a non-negative number of metres.");
}

const collection = JSON.parse(await readFile(inputPath, "utf8"));
const metersPerDegree = 111_320;
const latitudeScale = Math.cos((22.54 * Math.PI) / 180);

function distanceToSegmentSquared(point, start, end) {
  const px = point[0] * metersPerDegree * latitudeScale;
  const py = point[1] * metersPerDegree;
  const sx = start[0] * metersPerDegree * latitudeScale;
  const sy = start[1] * metersPerDegree;
  const ex = end[0] * metersPerDegree * latitudeScale;
  const ey = end[1] * metersPerDegree;
  const dx = ex - sx;
  const dy = ey - sy;
  if (dx === 0 && dy === 0) return (px - sx) ** 2 + (py - sy) ** 2;
  const projection = Math.max(0, Math.min(1, ((px - sx) * dx + (py - sy) * dy) / (dx * dx + dy * dy)));
  return (px - (sx + projection * dx)) ** 2 + (py - (sy + projection * dy)) ** 2;
}

function simplifyLine(coordinates) {
  if (coordinates.length <= 2 || toleranceMeters === 0) return coordinates;
  const keep = new Uint8Array(coordinates.length);
  keep[0] = 1;
  keep[coordinates.length - 1] = 1;
  const stack = [[0, coordinates.length - 1]];
  const toleranceSquared = toleranceMeters ** 2;

  while (stack.length > 0) {
    const [first, last] = stack.pop();
    let farthestIndex = -1;
    let farthestDistance = toleranceSquared;
    for (let index = first + 1; index < last; index += 1) {
      const distance = distanceToSegmentSquared(coordinates[index], coordinates[first], coordinates[last]);
      if (distance > farthestDistance) {
        farthestDistance = distance;
        farthestIndex = index;
      }
    }
    if (farthestIndex !== -1) {
      keep[farthestIndex] = 1;
      stack.push([first, farthestIndex], [farthestIndex, last]);
    }
  }

  return coordinates.filter((_, index) => keep[index]);
}

function simplifyGeometry(geometry) {
  if (geometry.type === "LineString") {
    geometry.coordinates = simplifyLine(geometry.coordinates);
  } else if (geometry.type === "MultiLineString") {
    geometry.coordinates = geometry.coordinates.map(simplifyLine);
  }
}

let before = 0;
let after = 0;
for (const feature of collection.features) {
  const geometry = feature.geometry;
  if (geometry) {
    const countCoordinates = (coordinates) => Array.isArray(coordinates[0])
      ? coordinates.reduce((total, item) => total + countCoordinates(item), 0)
      : 1;
    before += countCoordinates(geometry.coordinates);
    simplifyGeometry(geometry);
    after += countCoordinates(geometry.coordinates);
  }

  delete feature.properties.osm_id;
  if (!["primary", "secondary", "tertiary", "trunk", "motorway"].includes(feature.properties.highway)) {
    delete feature.properties.name;
  }
}

await writeFile(outputPath, JSON.stringify(collection));
console.log(`${collection.features.length} features; ${before.toLocaleString()} → ${after.toLocaleString()} vertices; ${toleranceMeters} m tolerance.`);
