"use client";

import { useEffect, useState } from "react";
import { Layer, Source } from "react-map-gl/maplibre";
import { useMapStore } from "@/store/useMapStore";

type Coordinate = [number, number];
type RasterCoordinates = [Coordinate, Coordinate, Coordinate, Coordinate];
type RasterBounds = RasterCoordinates | { coordinates: RasterCoordinates };

export function RasterOverlay() {
  const [coordinates, setCoordinates] = useState<RasterCoordinates | null>(null);
  const rasterVisible = useMapStore((state) => state.rasterVisible);
  const rasterOpacity = useMapStore((state) => state.rasterOpacity);
  const setRasterAvailable = useMapStore((state) => state.setRasterAvailable);

  useEffect(() => {
    let cancelled = false;
    fetch("/data/georef_bounds.json")
      .then((response) => {
        if (!response.ok) throw new Error("Georeferenced map bounds are unavailable");
        return response.json() as Promise<RasterBounds>;
      })
      .then(async (bounds) => {
        const nextCoordinates = (Array.isArray(bounds) ? bounds : bounds.coordinates) as RasterCoordinates;
        if (!Array.isArray(nextCoordinates) || nextCoordinates.length !== 4) {
          throw new Error("Expected four image corner coordinates");
        }
        const imageResponse = await fetch("/data/georef_kolkata.png", { method: "HEAD" });
        if (!imageResponse.ok) throw new Error("Georeferenced map image is unavailable");
        if (!cancelled) {
          setCoordinates(nextCoordinates);
          setRasterAvailable(true);
        }
      })
      .catch(() => {
        if (!cancelled) setRasterAvailable(false);
      });
    return () => { cancelled = true; };
  }, [setRasterAvailable]);

  if (!coordinates || !rasterVisible) return null;

  return (
    <Source id="georeferenced-map" type="image" url="/data/georef_kolkata.png" coordinates={coordinates}>
      <Layer id="georeferenced-map-raster" type="raster" paint={{ "raster-opacity": rasterOpacity }} />
    </Source>
  );
}
