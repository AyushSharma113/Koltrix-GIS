"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getVersion, setWorkerUrl } from "maplibre-gl";
import Map, { Layer, Marker, Popup, Source, type MapLayerMouseEvent, type MapRef, ScaleControl } from "react-map-gl/maplibre";
import { bbox, booleanPointInPolygon, centroid, nearestPoint, point } from "@turf/turf";
import { LocateFixed, Maximize2, Plus, Minus, Route } from "lucide-react";
import { WardLayer, wardColors } from "@/components/map/WardLayer";
import { RoadLayer } from "@/components/map/RoadLayer";
import { FacilityLayer, facilityDimensionColors } from "@/components/map/FacilityLayer";
import { ServiceOverlapLayer } from "@/components/map/ServiceOverlapLayer";
import { RasterOverlay } from "@/components/map/RasterOverlay";
import { facilityDimensions, useMapStore } from "@/store/useMapStore";
import { developmentIndexMetric, formatMetricValue, getMetric, roadDensityMetric } from "@/config/metrics";
import { metricValues, quantileBreaks } from "@/lib/classification";
import { addDevelopmentIndex, developmentIndexDescription } from "@/lib/development";
import { buildFacilityOverlap, type OverlapZones } from "@/lib/facility-overlap";

const mapStyle = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

setWorkerUrl(`/maplibre-gl-worker.mjs?v=${getVersion()}`);

type WardProperties = { ward_no?: number; ward_name?: string };
type WardFeature = { type: "Feature"; geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon; properties: WardProperties & Record<string, unknown> };
type WardCollection = { type: "FeatureCollection"; features: WardFeature[] };
type FacilityProperties = { id?: string | number; name?: string; dimension?: string; sub_type?: string; ward_no?: number; cluster_id?: number; cluster?: boolean };
type FacilityCollection = GeoJSON.FeatureCollection<GeoJSON.Point, FacilityProperties>;

const facilityMetricKeys = {
  education: { per_1k: "edu_per_1k", density: "edu_den" },
  health: { per_1k: "health_per_1k", density: "health_den" },
  economic: { per_1k: "econ_per_1k", density: "econ_den" },
  security: { per_1k: "sec_per_1k", density: "sec_den" },
  religious: { per_1k: "rel_per_1k", density: "rel_den" },
  leisure: { per_1k: "leis_per_1k", density: "leis_den" },
  social: { per_1k: "soc_per_1k", density: "soc_den" },
} as const;
const facilityDimensionLabels = {
  education: "Education", health: "Health", economic: "Economic", security: "Security",
  religious: "Religious", leisure: "Leisure", social: "Social",
} as const;

export function MapCanvas() {
  const mapRef = useRef<MapRef>(null);
  const [hovered, setHovered] = useState<WardProperties | null>(null);
  const hoveredWard = useRef<number | null>(null);
  const setHoveredWard = useMapStore((state) => state.setHoveredWard);
  const setSelectedWard = useMapStore((state) => state.setSelectedWard);
  const setFacilityDataAvailable = useMapStore((state) => state.setFacilityDataAvailable);
  const activeWorkspace = useMapStore((state) => state.activeWorkspace);
  const activeDevelopmentMetric = useMapStore((state) => state.activeDevelopmentMetric);
  const developmentWeights = useMapStore((state) => state.developmentWeights);
  const activeMetric = useMapStore((state) => state.activeMetric);
  const flyToWard = useMapStore((state) => state.flyToWard);
  const setFlyToWard = useMapStore((state) => state.setFlyToWard);
  const wardLayerVisible = useMapStore((state) => state.wardLayerVisible);
  const roadLayerVisible = useMapStore((state) => state.roadLayerVisible);
  const facilitiesVisible = useMapStore((state) => state.facilitiesVisible);
  const centralityVisible = useMapStore((state) => state.centralityVisible);
  const facilityFilters = useMapStore((state) => state.facilityFilters);
  const activeFacilityDimension = useMapStore((state) => state.activeFacilityDimension);
  const facilityMetricMode = useMapStore((state) => state.facilityMetricMode);
  const overlapVisible = useMapStore((state) => state.overlapVisible);
  const facilityBufferRadius = useMapStore((state) => state.facilityBufferRadius);
  const routingOrigin = useMapStore((state) => state.routingOrigin);
  const setRoutingOrigin = useMapStore((state) => state.setRoutingOrigin);
  const routingDestination = useMapStore((state) => state.routingDestination);
  const setRoutingDestination = useMapStore((state) => state.setRoutingDestination);
  const routingDestinationMode = useMapStore((state) => state.routingDestinationMode);
  const routingDimension = useMapStore((state) => state.routingDimension);
  const routingProfile = useMapStore((state) => state.routingProfile);
  const [wardFeatures, setWardFeatures] = useState<WardFeature[]>([]);
  const [facilityFeatures, setFacilityFeatures] = useState<FacilityCollection | null>(null);
  const [facilityStatus, setFacilityStatus] = useState<"loading" | "ready" | "missing">("loading");
  const [selectedFacility, setSelectedFacility] = useState<{ coordinates: [number, number]; properties: FacilityProperties } | null>(null);
  const [routeState, setRouteState] = useState<{
    key: string;
    status: "ready" | "error";
    result?: { geometry: GeoJSON.LineString | GeoJSON.MultiLineString; distance_m: number; duration_s: number };
    error?: string;
  } | null>(null);
  const metric = getMetric(activeMetric);
  const isDevelopment = activeWorkspace === "development";
  const isRoadDensity = isDevelopment && activeDevelopmentMetric === "road_density";
  const developmentFeatures = useMemo(() => addDevelopmentIndex(wardFeatures, developmentWeights), [wardFeatures, developmentWeights]);
  const facilityMetricsReady = Boolean(facilityFeatures?.features.length);
  const facilityWardFeatures = useMemo(() => {
    if (!facilityFeatures || wardFeatures.length === 0) return wardFeatures;
    const wardIndexByNumber = new globalThis.Map<number, number>(wardFeatures.map((ward, index) => [Number(ward.properties.ward_no), index]));
    const wardBounds = wardFeatures.map((ward) => bbox(ward as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>));
    const counts = wardFeatures.map(() => Object.fromEntries(facilityDimensions.map((dimension) => [dimension, 0])) as Record<(typeof facilityDimensions)[number], number>);
    facilityFeatures.features.forEach((facility) => {
      const dimension = facility.properties.dimension;
      const dimensionIndex = facilityDimensions.indexOf(dimension as (typeof facilityDimensions)[number]);
      if (dimensionIndex < 0 || facility.geometry.type !== "Point") return;
      const assignedWardIndex = wardIndexByNumber.get(Number(facility.properties.ward_no));
      if (assignedWardIndex !== undefined) {
        counts[assignedWardIndex][facilityDimensions[dimensionIndex]] += 1;
        return;
      }
      const [longitude, latitude] = facility.geometry.coordinates;
      for (let index = 0; index < wardFeatures.length; index += 1) {
        const [west, south, east, north] = wardBounds[index];
        if (longitude < west || longitude > east || latitude < south || latitude > north) continue;
        if (booleanPointInPolygon(facility as GeoJSON.Feature<GeoJSON.Point>, wardFeatures[index] as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>)) {
          counts[index][facilityDimensions[dimensionIndex]] += 1;
          break;
        }
      }
    });
    return wardFeatures.map((ward, index) => {
      const properties = { ...ward.properties };
      facilityDimensions.forEach((dimension) => {
        const count = counts[index][dimension];
        const areaSqKm = Number(properties.area_sqkm) || 0;
        const population = Number(properties.tot_pop_11) || 0;
        const keys = facilityMetricKeys[dimension];
        properties[keys.per_1k] = population > 0 ? count / population * 1000 : 0;
        properties[keys.density] = areaSqKm > 0 ? count / areaSqKm : 0;
      });
      return { ...ward, properties };
    });
  }, [facilityFeatures, wardFeatures]);
  const weightedFacilityData = useMemo(() => {
    if (!facilityFeatures || wardFeatures.length === 0) return facilityFeatures;
    const wardIndexByNumber = new globalThis.Map<number, number>(wardFeatures.map((ward, index) => [Number(ward.properties.ward_no), index]));
    const densityMax = Object.fromEntries(facilityDimensions.map((dimension) => {
      const key = facilityMetricKeys[dimension].density;
      return [dimension, Math.max(0, ...facilityWardFeatures.map((ward) => Number(ward.properties[key]) || 0))];
    })) as Record<(typeof facilityDimensions)[number], number>;
    const wardBounds = wardFeatures.map((ward) => bbox(ward as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>));
    return {
      ...facilityFeatures,
      features: facilityFeatures.features.map((facility) => {
        const dimension = facility.properties.dimension as (typeof facilityDimensions)[number];
        if (!facilityDimensions.includes(dimension) || facility.geometry.type !== "Point") return facility;
        const assignedWardIndex = wardIndexByNumber.get(Number(facility.properties.ward_no));
        if (assignedWardIndex !== undefined) {
          const density = Number(facilityWardFeatures[assignedWardIndex].properties[facilityMetricKeys[dimension].density]) || 0;
          const centralityWeight = densityMax[dimension] > 0 ? density / densityMax[dimension] : 0;
          return { ...facility, properties: { ...facility.properties, centrality_weight: centralityWeight } };
        }
        const [longitude, latitude] = facility.geometry.coordinates;
        let centralityWeight = 0;
        for (let index = 0; index < wardFeatures.length; index += 1) {
          const [west, south, east, north] = wardBounds[index];
          if (longitude < west || longitude > east || latitude < south || latitude > north) continue;
          if (booleanPointInPolygon(facility as GeoJSON.Feature<GeoJSON.Point>, wardFeatures[index] as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>)) {
            const density = Number(facilityWardFeatures[index].properties[facilityMetricKeys[dimension].density]) || 0;
            centralityWeight = densityMax[dimension] > 0 ? density / densityMax[dimension] : 0;
            break;
          }
        }
        return { ...facility, properties: { ...facility.properties, centrality_weight: centralityWeight } };
      }),
    };
  }, [facilityFeatures, facilityWardFeatures, wardFeatures]);
  const displayFeatures = activeWorkspace === "facilities"
    ? facilityWardFeatures
    : isDevelopment && !isRoadDensity ? developmentFeatures : wardFeatures;
  const wardData = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: displayFeatures as GeoJSON.Feature[],
  }), [displayFeatures]);
  const facilityMetricKey = facilityMetricKeys[activeFacilityDimension][facilityMetricMode];
  const mapMetricKey = activeWorkspace === "facilities"
    ? facilityMetricsReady ? facilityMetricKey : null
    : activeWorkspace === "routing" ? null
      : isDevelopment ? isRoadDensity ? roadDensityMetric.key : developmentIndexMetric.key : metric.available ? metric.key : null;
  const facilityMetric = {
    label: `${facilityDimensionLabels[activeFacilityDimension]} facilities · ${facilityMetricMode === "per_1k" ? "per 1,000 people" : "density"}`,
    unit: facilityMetricMode === "per_1k" ? "facilities / 1,000 people" : "facilities / km²",
  };
  const breaks = mapMetricKey ? quantileBreaks(metricValues(displayFeatures, mapMetricKey)) : [];
  const visibleDimensions = useMemo(() => facilityDimensions.filter((dimension) => facilityFilters[dimension]), [facilityFilters]);
  const overlapZones = useMemo<OverlapZones | null>(() => {
    if (!overlapVisible || !facilityFeatures || visibleDimensions.length < 2) return null;
    try {
      return buildFacilityOverlap(facilityFeatures, visibleDimensions, facilityBufferRadius);
    } catch {
      return null;
    }
  }, [facilityBufferRadius, facilityFeatures, overlapVisible, visibleDimensions]);
  const nearestFacility = useMemo(() => {
    if (routingDestinationMode !== "nearest_facility" || !routingOrigin || !facilityFeatures) return null;
    const candidates = facilityFeatures.features.filter((feature) => feature.geometry.type === "Point" && feature.properties.dimension === routingDimension);
    if (candidates.length === 0) return null;
    return nearestPoint(point(routingOrigin), {
      type: "FeatureCollection",
      features: candidates as GeoJSON.Feature<GeoJSON.Point, FacilityProperties>[],
    }) as GeoJSON.Feature<GeoJSON.Point, FacilityProperties>;
  }, [facilityFeatures, routingDestinationMode, routingDimension, routingOrigin]);
  const routeDestination = routingDestinationMode === "map"
    ? routingDestination
    : nearestFacility?.geometry.coordinates ?? null;
  const routeKey = routingOrigin && routeDestination && activeWorkspace === "routing"
    ? JSON.stringify([routingOrigin, routeDestination, routingProfile])
    : null;
  const activeRouteState = routeKey && routeState?.key === routeKey ? routeState : null;
  const routeStatus = routeKey ? activeRouteState?.status ?? "loading" : "idle";
  const routeResult = activeRouteState?.result ?? null;
  const routeError = activeRouteState?.error ?? null;

  useEffect(() => {
    if (activeWorkspace !== "routing" || !routingOrigin || !routeDestination || !routeKey) return;

    const controller = new AbortController();
    fetch("/api/route", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: routingOrigin,
        destination: routeDestination,
        profile: routingProfile,
      }),
      signal: controller.signal,
    }).then(async (response) => {
      const payload = await response.json() as {
        geometry?: GeoJSON.LineString | GeoJSON.MultiLineString;
        distance_m?: number;
        duration_s?: number;
        error?: { message?: string };
      };
      if (!response.ok || !payload.geometry || !Number.isFinite(payload.distance_m) || !Number.isFinite(payload.duration_s)) {
        throw new Error(payload.error?.message || "A route could not be found for these points.");
      }
      setRouteState({
        key: routeKey,
        status: "ready",
        result: { geometry: payload.geometry, distance_m: payload.distance_m!, duration_s: payload.duration_s! },
      });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setRouteState({ key: routeKey, status: "error", error: error instanceof Error ? error.message : "Routing is temporarily unavailable." });
    });
    return () => controller.abort();
  }, [activeWorkspace, routeDestination, routeKey, routingOrigin, routingProfile]);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/kolkata_wards_2011.geojson")
      .then((response) => {
        if (!response.ok) throw new Error("Ward data could not be loaded");
        return response.json() as Promise<WardCollection>;
      })
      .then((collection) => { if (!cancelled) setWardFeatures(collection.features); })
      .catch(() => { if (!cancelled) setWardFeatures([]); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/kolkata_facilities.geojson")
      .then((response) => {
        if (!response.ok) throw new Error("Facility data is not available yet");
        return response.json() as Promise<FacilityCollection>;
      })
      .then((collection) => {
        if (cancelled) return;
        setFacilityFeatures(collection);
        setFacilityDataAvailable(true);
        setFacilityStatus("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setFacilityFeatures(null);
          setFacilityDataAvailable(false);
          setFacilityStatus("missing");
        }
      });
    return () => { cancelled = true; };
  }, [setFacilityDataAvailable]);

  useEffect(() => {
    if (!flyToWard || wardFeatures.length === 0) return;
    const feature = wardFeatures.find((item) => Number(item.properties.ward_no) === flyToWard);
    if (feature) {
      const [west, south, east, north] = bbox(feature as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>);
      mapRef.current?.fitBounds([[west, south], [east, north]], {
        padding: 72,
        maxZoom: 13.2,
        duration: 700,
      });
      setSelectedWard(flyToWard);
    }
    setFlyToWard(null);
  }, [flyToWard, setFlyToWard, setSelectedWard, wardFeatures]);

  const onMove = useCallback((event: MapLayerMouseEvent) => {
    const map = mapRef.current?.getMap();
    const nextWard = event.features?.find((feature) => feature.layer.id === "ward-fill")?.properties as WardProperties | undefined;
    const nextId = nextWard?.ward_no ?? null;
    if (map && hoveredWard.current !== null && hoveredWard.current !== nextId) {
      map.setFeatureState({ source: "kolkata-wards", id: hoveredWard.current }, { hover: false });
    }
    if (map && nextId !== null) map.setFeatureState({ source: "kolkata-wards", id: nextId }, { hover: true });
    hoveredWard.current = nextId;
    setHovered(nextWard ?? null);
    setHoveredWard(nextId);
  }, [setHoveredWard]);

  const onLeave = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (map && hoveredWard.current !== null) {
      map.setFeatureState({ source: "kolkata-wards", id: hoveredWard.current }, { hover: false });
    }
    hoveredWard.current = null;
    setHovered(null);
    setHoveredWard(null);
  }, [setHoveredWard]);

  const onClick = useCallback((event: MapLayerMouseEvent) => {
    if (activeWorkspace === "routing") {
      const ward = event.features?.find((feature) => feature.layer.id === "ward-fill")?.properties as WardProperties | undefined;
      if (routingDestinationMode === "map") {
        const clicked = event.lngLat.toArray() as [number, number];
        if (!routingOrigin || routingDestination) {
          setRoutingOrigin(clicked);
          setRoutingDestination(null);
        } else {
          setRoutingDestination(clicked);
        }
        if (ward?.ward_no) setSelectedWard(Number(ward.ward_no));
        return;
      }
      if (ward?.ward_no) {
        const selected = wardFeatures.find((feature) => Number(feature.properties.ward_no) === Number(ward.ward_no));
        if (selected) {
          const center = centroid(selected as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>);
          setRoutingOrigin(center.geometry.coordinates as [number, number]);
          setRoutingDestination(null);
          setSelectedWard(Number(ward.ward_no));
          return;
        }
      }
      setRoutingOrigin(event.lngLat.toArray() as [number, number]);
      setRoutingDestination(null);
      return;
    }
    const facility = event.features?.find((feature) => feature.layer.id === "facility-points" || feature.layer.id === "facility-clusters");
    if (facility) {
      const properties = facility.properties as FacilityProperties;
      if (facility.layer.id === "facility-clusters") {
        const map = mapRef.current?.getMap();
        map?.easeTo({ center: event.lngLat.toArray(), zoom: Math.min(map.getZoom() + 2, 17), duration: 450 });
      } else {
        setSelectedFacility({ coordinates: event.lngLat.toArray(), properties });
      }
      return;
    }
    setSelectedFacility(null);
    const ward = event.features?.find((feature) => feature.layer.id === "ward-fill")?.properties as WardProperties | undefined;
    if (ward?.ward_no) setSelectedWard(ward.ward_no);
  }, [activeWorkspace, routingDestination, routingDestinationMode, routingOrigin, setRoutingDestination, setRoutingOrigin, setSelectedWard, wardFeatures]);

  const zoom = (amount: number) => mapRef.current?.getMap().easeTo({ zoom: (mapRef.current?.getZoom() ?? 11) + amount, duration: 350 });

  return (
    <section className="map-frame" aria-label="Kolkata ward map">
      <Map
        ref={mapRef}
        initialViewState={{ longitude: 88.3639, latitude: 22.5726, zoom: 10.7, pitch: 0 }}
        mapStyle={mapStyle}
        interactiveLayerIds={[
          ...(wardLayerVisible ? ["ward-fill"] : []),
          ...(activeWorkspace === "facilities" && facilitiesVisible && facilityFeatures && visibleDimensions.length ? ["facility-points", "facility-clusters"] : []),
        ]}
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        onClick={onClick}
        doubleClickZoom={activeWorkspace !== "routing"}
        cursor={activeWorkspace === "routing" ? "crosshair" : hovered ? "pointer" : "grab"}
        attributionControl={false}
        reuseMaps
      >
        <RoadLayer visible={activeWorkspace === "development" && roadLayerVisible} />
        <WardLayer visible={wardLayerVisible} metricKey={mapMetricKey} breaks={breaks} data={wardData} />
        {activeWorkspace === "facilities" && overlapVisible && overlapZones && <ServiceOverlapLayer data={overlapZones} />}
        {activeWorkspace === "facilities" && weightedFacilityData && <FacilityLayer data={weightedFacilityData} dimensions={visibleDimensions} visible={facilitiesVisible} heatmapVisible={centralityVisible} />}
        {selectedFacility && <Popup longitude={selectedFacility.coordinates[0]} latitude={selectedFacility.coordinates[1]} closeButton closeOnClick onClose={() => setSelectedFacility(null)} anchor="bottom" className="facility-popup">
          <div className="facility-popup-content">
            <span style={{ color: facilityDimensionColors[selectedFacility.properties.dimension as keyof typeof facilityDimensionColors] ?? "#1f2937" }}>{selectedFacility.properties.dimension ?? "Facility"}</span>
            <strong>{selectedFacility.properties.name?.trim() || selectedFacility.properties.sub_type || "Unnamed facility"}</strong>
            <small>{selectedFacility.properties.sub_type ?? "Public service"}{selectedFacility.properties.ward_no ? ` · Ward ${selectedFacility.properties.ward_no}` : ""}</small>
          </div>
        </Popup>}
        <RasterOverlay />
        {activeWorkspace === "routing" && routeResult && <Source id="optimum-route" type="geojson" data={{
          type: "Feature",
          properties: {},
          geometry: routeResult.geometry,
        }}>
          <Layer id="optimum-route-outline" type="line" layout={{ "line-cap": "round", "line-join": "round" }} paint={{ "line-color": "#111510", "line-width": 8, "line-opacity": 0.85 }} />
          <Layer id="optimum-route-line" type="line" layout={{ "line-cap": "round", "line-join": "round" }} paint={{ "line-color": "#c7f36b", "line-width": 4, "line-opacity": 0.95 }} />
        </Source>}
        {activeWorkspace === "routing" && routingOrigin && <Marker longitude={routingOrigin[0]} latitude={routingOrigin[1]} anchor="center">
          <span className="routing-map-marker routing-origin-marker" aria-label="Route origin" title="Route origin">A</span>
        </Marker>}
        {activeWorkspace === "routing" && routeDestination && <Marker longitude={routeDestination[0]} latitude={routeDestination[1]} anchor="center">
          <span className="routing-map-marker routing-destination-marker" aria-label="Route destination" title={nearestFacility?.properties.name?.trim() || (routingDestinationMode === "map" ? "Selected destination" : `${routingDimension} facility`)}>B</span>
        </Marker>}
        <ScaleControl position="bottom-left" />
      </Map>

      <div className="map-top-chip"><span className="live-indicator" />KOLKATA DISTRICT <span className="chip-divider" /> 141 WARDS</div>
      {mapMetricKey && breaks.length > 0 && <div className="map-legend"><strong>{activeWorkspace === "facilities" ? facilityMetric.label : isDevelopment ? isRoadDensity ? roadDensityMetric.label : developmentIndexMetric.label : metric.label}</strong><small>{activeWorkspace === "facilities" ? facilityMetric.unit : isDevelopment ? isRoadDensity ? roadDensityMetric.unit : "relative score · 0–100" : metric.unit}</small><div>{wardColors.slice(0, breaks.length + 1).map((color, index) => {
        const formatBreak = (value: number) => activeWorkspace === "facilities" ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : isDevelopment ? isRoadDensity ? formatMetricValue(value, roadDensityMetric) : formatMetricValue(value, developmentIndexMetric) : formatMetricValue(value, metric);
        return <span className="legend-row" key={color}><i style={{ background: color }} /><small>{index === 0 ? `≤ ${formatBreak(breaks[0])}` : index === breaks.length ? `> ${formatBreak(breaks[index - 1])}` : `${formatBreak(breaks[index - 1])} – ${formatBreak(breaks[index])}`}</small></span>;
      })}</div><em>QUANTILE · {wardFeatures.length} WARDS</em>{isDevelopment && !isRoadDensity && <p className="legend-method">{developmentIndexDescription}</p>}</div>}
      {hovered && <div className="ward-tooltip"><span>WARD {hovered.ward_no}</span><strong>{hovered.ward_name?.replace("Kolkata (M Corp.) ", "") ?? "Kolkata Municipal Corporation"}</strong><small>Click to inspect ward</small></div>}
      <div className="map-tool-stack" aria-label="Map controls">
        <button type="button" aria-label="Zoom in" onClick={() => zoom(1)}><Plus size={16} /></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(-1)}><Minus size={16} /></button>
        <span />
        <button type="button" aria-label="Center on Kolkata" onClick={() => mapRef.current?.flyTo({ center: [88.3639, 22.5726], zoom: 10.7, duration: 600 })}><LocateFixed size={15} /></button>
        <button type="button" aria-label="Toggle full screen" onClick={() => { const element = mapRef.current?.getContainer(); if (element?.requestFullscreen) void element.requestFullscreen(); }}><Maximize2 size={14} /></button>
      </div>
      <div className="map-attribution">{activeWorkspace === "facilities" ? "© OpenStreetMap contributors · Overture Maps Foundation · © CARTO" : "© OpenStreetMap contributors · © CARTO"}</div>
      {activeWorkspace === "facilities" && facilityStatus === "missing" && <div className="map-data-notice">Facility GeoJSON is not available yet. Add <code>kolkata_facilities.geojson</code> to <code>public/data/</code> to enable the point layer.</div>}
      {activeWorkspace === "routing" && routingOrigin && routingDestinationMode === "map" && !routingDestination && <div className="map-data-notice">Origin A set. Click the map once more to choose destination B.</div>}
      {activeWorkspace === "routing" && routingOrigin && routingDestinationMode === "nearest_facility" && facilityStatus === "ready" && !nearestFacility && <div className="map-data-notice">No {routingDimension} facilities found for the selected origin.</div>}
      {activeWorkspace === "routing" && routeDestination && <div className="routing-destination-chip"><span className="routing-map-marker routing-destination-marker">B</span><span><strong>{nearestFacility?.properties.name?.trim() || nearestFacility?.properties.sub_type || (routingDestinationMode === "map" ? "Destination selected on map" : `${routingDimension} facility`)}</strong><small>{nearestFacility ? `Nearest ${routingDimension} facility` : "Chosen destination"}</small></span></div>}
      {activeWorkspace === "routing" && routingOrigin && routeDestination && <div className="routing-summary-card" aria-live="polite">
        <div className="routing-summary-heading"><span><Route size={14} /> TRIP SUMMARY</span><span className={`routing-summary-status ${routeStatus}`}>{routeStatus === "loading" ? "ROUTING" : routeStatus === "ready" ? "READY" : routeStatus === "error" ? "UNAVAILABLE" : ""}</span></div>
        {routeStatus === "loading" && <p>Finding the best road route…</p>}
        {routeStatus === "error" && <p className="routing-summary-error">{routeError}</p>}
        {routeStatus === "ready" && routeResult && <div className="routing-summary-metrics"><div><strong>{(routeResult.distance_m / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}<small> km</small></strong><span>DISTANCE</span></div><i /><div><strong>{Math.max(1, Math.round(routeResult.duration_s / 60))}<small> min</small></strong><span>EST. TIME</span></div></div>}
      </div>}
      {activeWorkspace === "facilities" && overlapVisible && facilityFeatures && overlapZones?.features.length === 0 && <div className="map-overlap-empty">No overlap zones found for the selected dimensions at {facilityBufferRadius === 500 ? "500 m" : "1 km"}.</div>}
    </section>
  );
}
