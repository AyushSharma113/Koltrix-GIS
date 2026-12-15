import { create } from "zustand";

export type WorkspaceId = "demographics" | "development" | "facilities" | "routing";
export type DevelopmentWeightKey = "education" | "employment" | "connectivity";
export type DevelopmentWeights = Record<DevelopmentWeightKey, number>;
export type DevelopmentMetricId = "development_index" | "road_density";
export const facilityDimensions = ["education", "health", "economic", "security", "religious", "leisure", "social"] as const;
export type FacilityDimension = typeof facilityDimensions[number];
export type FacilityFilters = Record<FacilityDimension, boolean>;
export type FacilityMetricMode = "per_1k" | "density";
export type FacilityBufferRadius = 500 | 1000;
export type RoutingProfile = "driving-car" | "foot-walking";
export type RouteCoordinate = [longitude: number, latitude: number];
export type RoutingDestinationMode = "map" | "nearest_facility";

type MapState = {
  activeWorkspace: WorkspaceId;
  selectedWard: number | null;
  hoveredWard: number | null;
  wardLayerVisible: boolean;
  roadLayerVisible: boolean;
  facilitiesVisible: boolean;
  facilityDataAvailable: boolean;
  centralityVisible: boolean;
  overlapVisible: boolean;
  facilityBufferRadius: FacilityBufferRadius;
  facilityFilters: FacilityFilters;
  activeFacilityDimension: FacilityDimension;
  routingOrigin: RouteCoordinate | null;
  routingDestination: RouteCoordinate | null;
  routingDestinationMode: RoutingDestinationMode;
  routingDimension: FacilityDimension;
  routingProfile: RoutingProfile;
  facilityMetricMode: FacilityMetricMode;
  rasterAvailable: boolean;
  rasterVisible: boolean;
  rasterOpacity: number;
  activeMetric: string;
  developmentWeights: DevelopmentWeights;
  activeDevelopmentMetric: DevelopmentMetricId;
  flyToWard: number | null;
  setWorkspace: (workspace: WorkspaceId) => void;
  setSelectedWard: (ward: number | null) => void;
  setHoveredWard: (ward: number | null) => void;
  setWardLayerVisible: (visible: boolean) => void;
  setRoadLayerVisible: (visible: boolean) => void;
  setFacilitiesVisible: (visible: boolean) => void;
  setFacilityDataAvailable: (available: boolean) => void;
  setCentralityVisible: (visible: boolean) => void;
  setOverlapVisible: (visible: boolean) => void;
  setFacilityBufferRadius: (radius: FacilityBufferRadius) => void;
  setFacilityFilter: (dimension: FacilityDimension, visible: boolean) => void;
  setActiveFacilityDimension: (dimension: FacilityDimension) => void;
  setRoutingOrigin: (origin: RouteCoordinate | null) => void;
  setRoutingDestination: (destination: RouteCoordinate | null) => void;
  setRoutingDestinationMode: (mode: RoutingDestinationMode) => void;
  setRoutingDimension: (dimension: FacilityDimension) => void;
  setRoutingProfile: (profile: RoutingProfile) => void;
  setFacilityMetricMode: (mode: FacilityMetricMode) => void;
  setRasterAvailable: (available: boolean) => void;
  setRasterVisible: (visible: boolean) => void;
  setRasterOpacity: (opacity: number) => void;
  setActiveMetric: (metric: string) => void;
  setDevelopmentWeight: (key: DevelopmentWeightKey, weight: number) => void;
  setActiveDevelopmentMetric: (metric: DevelopmentMetricId) => void;
  setFlyToWard: (ward: number | null) => void;
};

export const useMapStore = create<MapState>((set) => ({
  activeWorkspace: "demographics",
  selectedWard: null,
  hoveredWard: null,
  wardLayerVisible: true,
  roadLayerVisible: true,
  facilitiesVisible: true,
  facilityDataAvailable: false,
  centralityVisible: false,
  overlapVisible: false,
  facilityBufferRadius: 500,
  facilityFilters: { education: true, health: true, economic: true, security: true, religious: true, leisure: true, social: true },
  activeFacilityDimension: "education",
  routingOrigin: null,
  routingDestination: null,
  routingDestinationMode: "map",
  routingDimension: "health",
  routingProfile: "driving-car",
  facilityMetricMode: "per_1k",
  rasterAvailable: false,
  rasterVisible: false,
  rasterOpacity: 0.55,
  activeMetric: "pop_den_11",
  developmentWeights: { education: 40, employment: 40, connectivity: 20 },
  activeDevelopmentMetric: "development_index",
  flyToWard: null,
  setWorkspace: (activeWorkspace) => set({ activeWorkspace }),
  setSelectedWard: (selectedWard) => set({ selectedWard }),
  setHoveredWard: (hoveredWard) => set({ hoveredWard }),
  setWardLayerVisible: (wardLayerVisible) => set({ wardLayerVisible }),
  setRoadLayerVisible: (roadLayerVisible) => set({ roadLayerVisible }),
  setFacilitiesVisible: (facilitiesVisible) => set({ facilitiesVisible }),
  setFacilityDataAvailable: (facilityDataAvailable) => set({ facilityDataAvailable }),
  setCentralityVisible: (centralityVisible) => set({ centralityVisible }),
  setOverlapVisible: (overlapVisible) => set({ overlapVisible }),
  setFacilityBufferRadius: (facilityBufferRadius) => set({ facilityBufferRadius }),
  setFacilityFilter: (dimension, visible) => set((state) => ({
    facilityFilters: { ...state.facilityFilters, [dimension]: visible },
  })),
  setActiveFacilityDimension: (activeFacilityDimension) => set({ activeFacilityDimension }),
  setRoutingOrigin: (routingOrigin) => set({ routingOrigin }),
  setRoutingDestination: (routingDestination) => set({ routingDestination }),
  setRoutingDestinationMode: (routingDestinationMode) => set({ routingDestinationMode, routingDestination: null }),
  setRoutingDimension: (routingDimension) => set({ routingDimension }),
  setRoutingProfile: (routingProfile) => set({ routingProfile }),
  setFacilityMetricMode: (facilityMetricMode) => set({ facilityMetricMode }),
  setRasterAvailable: (rasterAvailable) => set({ rasterAvailable }),
  setRasterVisible: (rasterVisible) => set({ rasterVisible }),
  setRasterOpacity: (rasterOpacity) => set({ rasterOpacity }),
  setActiveMetric: (activeMetric) => set({ activeMetric }),
  setDevelopmentWeight: (key, weight) => set((state) => ({
    developmentWeights: { ...state.developmentWeights, [key]: weight },
  })),
  setActiveDevelopmentMetric: (activeDevelopmentMetric) => set({ activeDevelopmentMetric }),
  setFlyToWard: (flyToWard) => set({ flyToWard }),
}));
