import { create } from "zustand";

export type WorkspaceId = "demographics" | "development" | "facilities" | "routing";

type MapState = {
  activeWorkspace: WorkspaceId;
  selectedWard: number | null;
  hoveredWard: number | null;
  wardLayerVisible: boolean;
  rasterAvailable: boolean;
  rasterVisible: boolean;
  rasterOpacity: number;
  activeMetric: string;
  flyToWard: number | null;
  setWorkspace: (workspace: WorkspaceId) => void;
  setSelectedWard: (ward: number | null) => void;
  setHoveredWard: (ward: number | null) => void;
  setWardLayerVisible: (visible: boolean) => void;
  setRasterAvailable: (available: boolean) => void;
  setRasterVisible: (visible: boolean) => void;
  setRasterOpacity: (opacity: number) => void;
  setActiveMetric: (metric: string) => void;
  setFlyToWard: (ward: number | null) => void;
};

export const useMapStore = create<MapState>((set) => ({
  activeWorkspace: "demographics",
  selectedWard: null,
  hoveredWard: null,
  wardLayerVisible: true,
  rasterAvailable: false,
  rasterVisible: false,
  rasterOpacity: 0.55,
  activeMetric: "pop_den_11",
  flyToWard: null,
  setWorkspace: (activeWorkspace) => set({ activeWorkspace }),
  setSelectedWard: (selectedWard) => set({ selectedWard }),
  setHoveredWard: (hoveredWard) => set({ hoveredWard }),
  setWardLayerVisible: (wardLayerVisible) => set({ wardLayerVisible }),
  setRasterAvailable: (rasterAvailable) => set({ rasterAvailable }),
  setRasterVisible: (rasterVisible) => set({ rasterVisible }),
  setRasterOpacity: (rasterOpacity) => set({ rasterOpacity }),
  setActiveMetric: (activeMetric) => set({ activeMetric }),
  setFlyToWard: (flyToWard) => set({ flyToWard }),
}));
