import { bbox, booleanIntersects, buffer, dissolve, featureCollection, intersect, union } from "@turf/turf";
import type { Feature, FeatureCollection, MultiPolygon, Point, Polygon } from "geojson";
import type { FacilityDimension } from "@/store/useMapStore";

export type OverlapZones = FeatureCollection<Polygon | MultiPolygon, { dimensions: FacilityDimension[]; radius_m: number; overlap_pair_count: number }>;

/** Merge same-dimension service buffers, then intersect every dimension pair. */
export function buildFacilityOverlap(
  facilities: FeatureCollection<Point, { dimension?: string }>,
  dimensions: FacilityDimension[],
  radiusMeters: number,
): OverlapZones {
  const dissolvedByDimension = new Map<FacilityDimension, FeatureCollection<Polygon>>();

  dimensions.forEach((dimension) => {
    const buffers = facilities.features
      .filter((feature) => feature.properties.dimension === dimension)
      .map((feature) => buffer(feature, radiusMeters, { units: "meters", steps: 8 }))
      .filter((feature): feature is Feature<Polygon | MultiPolygon> => Boolean(feature))
      .flatMap((feature) => feature.geometry.type === "Polygon" ? [feature as Feature<Polygon>] : []);
    if (buffers.length > 0) dissolvedByDimension.set(dimension, dissolve(featureCollection(buffers)));
  });

  const intersections: Feature<Polygon | MultiPolygon>[] = [];
  const availableDimensions = dimensions.filter((dimension) => dissolvedByDimension.has(dimension));
  for (let first = 0; first < availableDimensions.length; first += 1) {
    for (let second = first + 1; second < availableDimensions.length; second += 1) {
      const firstFeatures = dissolvedByDimension.get(availableDimensions[first])!.features;
      const secondFeatures = dissolvedByDimension.get(availableDimensions[second])!.features;
      firstFeatures.forEach((firstFeature) => {
        const firstBounds = bbox(firstFeature);
        secondFeatures.forEach((secondFeature) => {
          const secondBounds = bbox(secondFeature);
          if (firstBounds[2] < secondBounds[0] || secondBounds[2] < firstBounds[0] || firstBounds[3] < secondBounds[1] || secondBounds[3] < firstBounds[1]) return;
          if (!booleanIntersects(firstFeature, secondFeature)) return;
          const overlap = intersect(featureCollection([firstFeature, secondFeature]));
          if (overlap) intersections.push(overlap);
        });
      });
    }
  }

  if (intersections.length === 0) return featureCollection([]) as OverlapZones;
  const merged = union(featureCollection(intersections), { properties: { dimensions, radius_m: radiusMeters, overlap_pair_count: intersections.length } });
  return featureCollection(merged ? [merged] : []) as OverlapZones;
}

