"use client";

import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft, MapPin, X } from "lucide-react";
import { developmentIndexMetric, formatMetricValue, getMetric, metrics, roadDensityMetric, roadLengthMetric } from "@/config/metrics";
import { metricValues, numericMean } from "@/lib/classification";
import { addDevelopmentIndex } from "@/lib/development";
import { useMapStore } from "@/store/useMapStore";

type WardFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, Record<string, unknown>>;
type WardCollection = GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, Record<string, unknown>>;

export function WardInspector() {
  const selectedWard = useMapStore((state) => state.selectedWard);
  const setSelectedWard = useMapStore((state) => state.setSelectedWard);
  const activeWorkspace = useMapStore((state) => state.activeWorkspace);
  const activeDevelopmentMetric = useMapStore((state) => state.activeDevelopmentMetric);
  const developmentWeights = useMapStore((state) => state.developmentWeights);
  const activeMetric = useMapStore((state) => state.activeMetric);
  const [features, setFeatures] = useState<WardFeature[]>([]);
  const isDevelopment = activeWorkspace === "development";
  const isRoadDensity = isDevelopment && activeDevelopmentMetric === "road_density";
  const metric = isDevelopment ? isRoadDensity ? roadDensityMetric : developmentIndexMetric : getMetric(activeMetric);
  const scoredFeatures = useMemo(() => addDevelopmentIndex(features, developmentWeights), [features, developmentWeights]);
  const profileFeatures = isDevelopment && !isRoadDensity ? scoredFeatures : features;
  const ward = profileFeatures.find((feature) => Number(feature.properties.ward_no) === selectedWard);
  const numericData = useMemo(() => metricValues(profileFeatures, metric.key), [profileFeatures, metric.key]);
  const mean = numericMean(numericData);
  const sorted = useMemo(() => [...profileFeatures].filter((feature) => Number.isFinite(Number(feature.properties[metric.key]))).sort((a, b) => Number(b.properties[metric.key]) - Number(a.properties[metric.key])), [profileFeatures, metric.key]);
  const rank = ward ? sorted.findIndex((feature) => Number(feature.properties.ward_no) === selectedWard) + 1 : null;
  const wardValue = ward ? Number(ward.properties[metric.key]) : null;
  const wardName = String(ward?.properties.ward_name ?? `Ward ${selectedWard}`)
    .replace("Kolkata (M Corp.) ", "")
    .replace("WARD NO.-", "Ward ");

  useEffect(() => {
    let cancelled = false;
    fetch("/data/kolkata_wards_2011.geojson")
      .then((response) => response.json() as Promise<WardCollection>)
      .then((collection) => { if (!cancelled) setFeatures(collection.features); })
      .catch(() => { if (!cancelled) setFeatures([]); });
    return () => { cancelled = true; };
  }, []);

  const chartData = [
    { label: "Selected ward", value: wardValue ?? 0, fill: "#b5ec43" },
    { label: "Kolkata mean", value: mean ?? 0, fill: "#5c6570" },
  ];

  return (
    <aside className="insight-panel inspector-panel">
      <div className="insight-tabs"><button className="inspector-back" onClick={() => setSelectedWard(null)} type="button"><ArrowLeft size={13} /> Overview</button><span className="inspector-live">WARD PROFILE</span></div>
      <div className="inspector-heading">
        <div className="ward-number-mark">{selectedWard}</div>
        <div className="inspector-title"><div className="section-eyebrow">WARD INSPECTOR · 2011</div><h2>{wardName}</h2><small><MapPin size={11} /> Kolkata Municipal Corporation</small></div>
        <button className="subtle-icon" type="button" aria-label="Close ward inspector" onClick={() => setSelectedWard(null)}><X size={15} /></button>
      </div>

      <section className="insight-card inspector-metric-card">
        <div className="card-header"><span>SELECTED INDICATOR</span><span className="rank-chip">RANK #{rank ?? "—"} / 141</span></div>
        <div className="inspector-value">{metric.available ? formatMetricValue(wardValue, metric) : "No data"}</div>
        <div className="inspector-metric-name">{metric.label}</div>
        <div className="comparison-chart">
          {metric.available && wardValue !== null && mean !== null ? <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 12, right: 5, left: -24, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#2a2d32" strokeDasharray="3 4" />
              <XAxis dataKey="label" tick={{ fill: "#8b9294", fontSize: 8 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#70777d", fontSize: 8 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "#ffffff0a" }} contentStyle={{ border: "1px solid #383d3b", borderRadius: 6, background: "#111318", color: "#e9ece7", fontSize: 10 }} formatter={(value) => [formatMetricValue(Number(value), metric), ""]} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={35}>
                {chartData.map((entry) => <Cell key={entry.label} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer> : <div className="chart-empty">Ward comparison will appear when this metric has source values.</div>}
        </div>
        <div className="mean-caption">Kolkata mean <strong>{metric.available ? formatMetricValue(mean, metric) : "Unavailable"}</strong></div>
      </section>

      <section className="insight-card ward-stats-card">
        <div className="card-header"><span>WARD STATISTICS</span><span className="card-kicker">CENSUS + ROADS</span></div>
        <div className="ward-stats-list">
          <div className="ward-stat-row" key="road-length"><span>{roadLengthMetric.label}</span><strong>{formatMetricValue(Number(ward?.properties[roadLengthMetric.key]), roadLengthMetric)}</strong></div>
          <div className="ward-stat-row" key="road-density"><span>{roadDensityMetric.label}</span><strong>{formatMetricValue(Number(ward?.properties[roadDensityMetric.key]), roadDensityMetric)}</strong></div>
          {metrics.filter((item) => item.group === "demographics").map((item) => (
            <div className="ward-stat-row" key={item.key}><span>{item.label}</span><strong>{formatMetricValue(Number(ward?.properties[item.key]), item)}</strong></div>
          ))}
        </div>
      </section>
      <div className="inspector-footnote">Census values come from the supplied ward file; road length and density are calculated from the supplied road network. House-listing metrics are still unavailable.</div>
    </aside>
  );
}
