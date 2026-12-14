import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bbox, booleanPointInPolygon } from "@turf/turf";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const inputDirectory = join(root, "data", "facilities");
const wardPath = join(root, "public", "data", "kolkata_wards_2011.geojson");
const outputPath = join(root, "public", "data", "kolkata_facilities.geojson");
const sourceFiles = [
  ["education", "education_converted_UTM45N.geojson"],
  ["health", "health_UTM45N.geojson"],
  ["economic", "economic_UTM45N.geojson"],
  ["security", "security_UTM45N.geojson"],
  ["religious", "religeous_UTM45N.geojson"],
  ["leisure", "leisure_UTM45N.geojson"],
  ["social", "social_public_UTM45N.geojson"],
];

const cleanText = (value) => typeof value === "string" && value.trim() ? value.trim() : null;
const temporaryDirectory = mkdtempSync(join(tmpdir(), "koltrix-facilities-"));

try {
  const wards = JSON.parse(readFileSync(wardPath, "utf8"));
  const wardBounds = wards.features.map((ward) => bbox(ward));
  const features = [];
  const categoryCounts = {};
  const outsideWardCounts = {};

  for (const [dimension, filename] of sourceFiles) {
    const inputPath = join(inputDirectory, filename);
    const projectedPath = join(temporaryDirectory, `${dimension}.geojson`);
    const result = spawnSync("ogr2ogr", ["-f", "GeoJSON", "-t_srs", "EPSG:4326", projectedPath, inputPath], { encoding: "utf8" });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(result.stderr || `ogr2ogr failed for ${filename}`);

    const collection = JSON.parse(readFileSync(projectedPath, "utf8"));
    let outsideCount = 0;
    for (const [index, feature] of collection.features.entries()) {
      if (feature.geometry?.type !== "Point") continue;
      const [longitude, latitude] = feature.geometry.coordinates;
      let wardNumber = null;
      for (let wardIndex = 0; wardIndex < wards.features.length; wardIndex += 1) {
        const [west, south, east, north] = wardBounds[wardIndex];
        if (longitude < west || longitude > east || latitude < south || latitude > north) continue;
        if (booleanPointInPolygon(feature, wards.features[wardIndex])) {
          wardNumber = Number(wards.features[wardIndex].properties.ward_no);
          break;
        }
      }
      if (wardNumber === null) {
        outsideCount += 1;
        continue;
      }

      const properties = feature.properties ?? {};
      const subtype = cleanText(properties.category)
        ?? cleanText(properties.amenity)
        ?? cleanText(properties.healthcare)
        ?? cleanText(properties.leisure)
        ?? cleanText(properties.shop)
        ?? cleanText(properties.public_transport)
        ?? cleanText(properties.highway)
        ?? cleanText(properties.office)
        ?? "facility";
      const rawId = cleanText(properties["@id"]) ?? cleanText(properties.id) ?? `${dimension}-${index + 1}`;
      const provider = cleanText(properties.source)
        ?? (cleanText(properties["@id"])?.match(/^(node|way|relation)\//) ? "OpenStreetMap" : "unspecified");

      features.push({
        type: "Feature",
        id: `${dimension}/${rawId}`,
        geometry: feature.geometry,
        properties: {
          id: `${dimension}/${rawId}`,
          source_id: rawId,
          name: cleanText(properties.name) ?? cleanText(properties.name_en) ?? cleanText(properties.brand),
          dimension,
          sub_type: subtype,
          ward_no: wardNumber,
          source: provider,
        },
      });
    }
    categoryCounts[dimension] = collection.features.length - outsideCount;
    outsideWardCounts[dimension] = outsideCount;
    console.log(`${dimension}: ${categoryCounts[dimension]} points assigned to wards; ${outsideCount} outside the ward boundary`);
  }

  const output = {
    type: "FeatureCollection",
    name: "Kolkata public facilities",
    attribution: "© OpenStreetMap contributors; Overture Maps Foundation",
    license: "Source-specific terms apply. See FACILITIES_ATTRIBUTION.md and foursquare-NOTICE.txt.",
    features,
  };
  writeFileSync(outputPath, `${JSON.stringify(output)}\n`, "utf8");
  console.log(`Wrote ${features.length} features to ${outputPath}`);
  console.log(JSON.stringify({ categoryCounts, outsideWardCounts }));
} finally {
  const tempRoot = resolve(tmpdir());
  const resolvedTemporaryDirectory = resolve(temporaryDirectory);
  if (!resolvedTemporaryDirectory.startsWith(`${tempRoot}/`) && !resolvedTemporaryDirectory.startsWith(`${tempRoot}\\`)) {
    throw new Error("Refusing to remove a temporary directory outside the OS temp path");
  }
  rmSync(resolvedTemporaryDirectory, { recursive: true, force: true });
}

