"use client";

import { Layer, Source } from "react-map-gl/maplibre";
import type { OverlapZones } from "@/lib/facility-overlap";

export function ServiceOverlapLayer({ data }: { data: OverlapZones }) {
  if (data.features.length === 0) return null;
  return (
    <Source id="service-overlap-zones" type="geojson" data={data}>
      <Layer id="service-overlap-fill" type="fill" paint={{ "fill-color": "#f7c96a", "fill-opacity": 0.3 }} />
      <Layer id="service-overlap-outline" type="line" paint={{ "line-color": "#ffe19a", "line-width": 1.5, "line-opacity": 0.9 }} />
    </Source>
  );
}

