"use client";

import { Layer, Source } from "react-map-gl/maplibre";
import type { ExpressionSpecification } from "maplibre-gl";
import type { FacilityDimension } from "@/store/useMapStore";

const colors: Record<FacilityDimension, string> = {
  education: "#60a5fa",
  health: "#fb7185",
  economic: "#fbbf24",
  security: "#c084fc",
  religious: "#f472b6",
  leisure: "#4ade80",
  social: "#2dd4bf",
};

const colorExpression: ExpressionSpecification = [
  "match", ["get", "dimension"],
  "education", colors.education,
  "health", colors.health,
  "economic", colors.economic,
  "security", colors.security,
  "religious", colors.religious,
  "leisure", colors.leisure,
  "social", colors.social,
  "#cbd5e1",
] as ExpressionSpecification;

export function FacilityLayer({
  data,
  dimensions,
  visible,
  heatmapVisible,
}: {
  data: GeoJSON.FeatureCollection;
  dimensions: FacilityDimension[];
  visible: boolean;
  heatmapVisible: boolean;
}) {
  if (dimensions.length === 0 || (!visible && !heatmapVisible)) return null;
  const filter = ["in", ["get", "dimension"], ["literal", dimensions]] as ExpressionSpecification;

  return (
    <>
      {heatmapVisible && <Source id="kolkata-facility-heatmap" type="geojson" data={data}>
        <Layer
        id="facility-centrality-heatmap"
        type="heatmap"
        filter={filter}
        paint={{
          "heatmap-weight": ["interpolate", ["linear"], ["get", "centrality_weight"], 0, 0.08, 1, 1],
          "heatmap-intensity": ["interpolate", ["linear"], ["zoom"], 7, 0.65, 12, 1.5],
          "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 7, 12, 12, 28, 15, 44],
          "heatmap-opacity": 0.82,
          "heatmap-color": ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(18, 26, 20, 0)", 0.2, "#1c544e", 0.45, "#2dd4bf", 0.72, "#c7f36b", 1, "#fff4c2"],
        }}
        />
      </Source>}
      {visible && <Source id="kolkata-facilities" type="geojson" data={data} cluster clusterRadius={46} clusterMaxZoom={14}>
        <Layer
        id="facility-clusters"
        type="circle"
        filter={["has", "point_count"] as ExpressionSpecification}
        paint={{
          "circle-color": "#c7f36b",
          "circle-radius": ["step", ["get", "point_count"], 16, 25, 20, 100, 25],
          "circle-stroke-color": "#152019",
          "circle-stroke-width": 2,
        }}
        />
        <Layer
        id="facility-cluster-count"
        type="symbol"
        filter={["has", "point_count"] as ExpressionSpecification}
        layout={{ "text-field": ["get", "point_count_abbreviated"], "text-size": 11, "text-font": ["Open Sans Bold"] }}
        paint={{ "text-color": "#152019" }}
        />
        <Layer
        id="facility-points"
        type="circle"
        filter={["all", ["!", ["has", "point_count"]], filter] as ExpressionSpecification}
        paint={{
          "circle-color": colorExpression,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3, 14, 6],
          "circle-stroke-color": "#111814",
          "circle-stroke-width": 1.25,
        }}
        />
      </Source>}
    </>
  );
}

export const facilityDimensionColors = colors;
