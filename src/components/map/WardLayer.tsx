"use client";

import { Layer, Source } from "react-map-gl/maplibre";
import type { ExpressionSpecification } from "maplibre-gl";

const hoverState = ["boolean", ["feature-state", "hover"], false] as ExpressionSpecification;
export const wardColors = ["#d8f99a", "#a8d863", "#75af4b", "#4b873e", "#2f603b"];

function wardFill(metricKey: string | null, breaks: number[]): ExpressionSpecification {
  const baseFill: ExpressionSpecification = ["case", hoverState, "#a3e635", "#b7e4a0"];
  if (!metricKey || breaks.length === 0) return baseFill;
  const step: (string | number | ExpressionSpecification)[] = ["step", ["to-number", ["get", metricKey], -1], wardColors[0]];
  breaks.slice(0, wardColors.length - 1).forEach((value, index) => step.push(value, wardColors[index + 1]));
  const graduated: ExpressionSpecification = step as ExpressionSpecification;
  return ["case", ["boolean", ["feature-state", "hover"], false], "#e4ffb3", graduated] as ExpressionSpecification;
}

export function WardLayer({
  visible,
  metricKey,
  breaks,
  data,
}: {
  visible: boolean;
  metricKey: string | null;
  breaks: number[];
  data: GeoJSON.FeatureCollection;
}) {
  if (!visible) return null;

  return (
    <Source id="kolkata-wards" type="geojson" data={data} promoteId="ward_no">
      <Layer
        id="ward-fill"
        type="fill"
        paint={{ "fill-color": wardFill(metricKey, breaks), "fill-opacity": 0.58 }}
      />
      <Layer
        id="ward-outline"
        type="line"
        paint={{
          "line-color": ["case", hoverState, "#efffc8", "#b8e986"] as ExpressionSpecification,
          "line-width": ["case", hoverState, 2.4, 0.9] as ExpressionSpecification,
          "line-opacity": 0.92,
        }}
      />
    </Source>
  );
}
