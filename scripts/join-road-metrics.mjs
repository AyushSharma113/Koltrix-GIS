import { readFile, writeFile } from "node:fs/promises";
import { along, bbox, booleanPointInPolygon, length, lineSplit, polygonToLine } from "@turf/turf";

const [roadsPath, wardsPath, outputPath] = process.argv.slice(2);
if (!roadsPath || !wardsPath || !outputPath) {
  throw new Error("Usage: node scripts/join-road-metrics.mjs <roads.geojson> <wards.geojson> <output.geojson>");
}

const roads = JSON.parse(await readFile(roadsPath, "utf8"));
const wards = JSON.parse(await readFile(wardsPath, "utf8"));
const overlaps = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const wardEntries = wards.features.map((feature) => ({
  feature,
  bounds: bbox(feature),
  boundary: polygonToLine(feature),
  roadLengthKm: 0,
}));
let clippedSegments = 0;

for (const road of roads.features) {
  if (road.geometry?.type !== "LineString") continue;
  const roadBounds = bbox(road);

  for (const ward of wardEntries) {
    if (!overlaps(roadBounds, ward.bounds)) continue;
    const segments = lineSplit(road, ward.boundary).features;
    for (const segment of segments) {
      if (segment.geometry.coordinates.length < 2) continue;
      const segmentLengthKm = length(segment, { units: "kilometers" });
      if (segmentLengthKm === 0) continue;
      const middle = along(segment, segmentLengthKm / 2, { units: "kilometers" });
      if (booleanPointInPolygon(middle, ward.feature)) {
        ward.roadLengthKm += segmentLengthKm;
        clippedSegments += 1;
      }
    }
  }
}

for (const ward of wardEntries) {
  const areaSqKm = Number(ward.feature.properties.area_sqkm);
  if (!Number.isFinite(areaSqKm) || areaSqKm <= 0) {
    throw new Error(`Ward ${ward.feature.properties.ward_no} has no valid area_sqkm.`);
  }
  ward.feature.properties.road_len_km = Number(ward.roadLengthKm.toFixed(3));
  ward.feature.properties.road_den = Number((ward.roadLengthKm / areaSqKm).toFixed(3));
}

const featureLines = wards.features.map((feature) => `    ${JSON.stringify(feature)}`).join(",\n");
const formattedWards = `{
  "type": ${JSON.stringify(wards.type)},
  "name": ${JSON.stringify(wards.name)},
  "features": [
${featureLines}
  ]
}\n`;
await writeFile(outputPath, formattedWards);
const lengths = wardEntries.map(({ roadLengthKm }) => roadLengthKm);
console.log(`${wardEntries.length} wards; ${clippedSegments.toLocaleString()} clipped segments; ${lengths.reduce((sum, value) => sum + value, 0).toFixed(1)} km total; ward length range ${Math.min(...lengths).toFixed(1)}–${Math.max(...lengths).toFixed(1)} km.`);
