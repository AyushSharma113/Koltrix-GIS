"use client";

import { Layer, Source } from "react-map-gl/maplibre";
import type { ExpressionSpecification } from "maplibre-gl";

const roadColor: ExpressionSpecification = [
  "match",
  ["get", "highway"],
  ["motorway", "motorway_link", "trunk", "trunk_link"], "#e18d62",
  ["primary", "primary_link"], "#d3ac72",
  ["secondary", "secondary_link"], "#9eb17b",
  ["tertiary", "tertiary_link"], "#7c9a9d",
  ["residential", "living_street", "unclassified"], "#60777c",
  ["service"], "#4b5e62",
  "#526468",
] as ExpressionSpecification;

const roadWidth: ExpressionSpecification = [
  "interpolate",
  ["linear"],
  ["zoom"],
  9, 0.35,
  12, ["match", ["get", "highway"], ["primary", "primary_link", "trunk", "motorway"], 1.4, ["secondary", "secondary_link"], 1.1, ["tertiary", "tertiary_link"], 0.85, 0.5],
  15, ["match", ["get", "highway"], ["primary", "primary_link", "trunk", "motorway"], 2.8, ["secondary", "secondary_link"], 2.1, ["tertiary", "tertiary_link"], 1.5, ["residential", "living_street"], 1, 0.65],
] as ExpressionSpecification;

export function RoadLayer({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <Source id="kolkata-roads" type="geojson" data="/data/kolkata_roads.geojson">
      <Layer
        id="road-network"
        type="line"
        paint={{
          "line-color": roadColor,
          "line-width": roadWidth,
          "line-opacity": 0.84,
        }}
      />
    </Source>
  );
}
