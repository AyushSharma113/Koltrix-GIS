"use client";

import { useMapStore } from "@/store/useMapStore";
import { ArrowUpRight, ChevronRight, Database, FileCheck2, Layers2, MapPinned, Sparkles } from "lucide-react";
import { ControlPanel } from "@/components/layout/ControlPanel";
import { TopNav } from "@/components/layout/TopNav";
import { MapCanvas } from "@/components/map/MapCanvas";
import { WardInspector } from "@/components/layout/WardInspector";

export default function Home() {
  const selectedWard = useMapStore((state) => state.selectedWard);

  return (
    <main className="app-shell" id="workspace">
      <TopNav />
      <div className="workspace-grid">
        <ControlPanel />
        <div className="map-column">
          <MapCanvas />
          <div className="map-footer">
            <div className="map-footer-label"><span className="footer-marker"><MapPinned size={14} /></span><span><strong>{selectedWard ? `Ward ${selectedWard} selected` : "Kolkata Municipal Corporation"}</strong><small>Ward boundary reference · WGS 84</small></span></div>
            <div className="map-footer-coordinates">22°34′21.4″N&nbsp; 88°21′50.0″E</div>
            <div className="map-footer-source"><span className="status-dot" />REFERENCE LAYER LOADED</div>
          </div>
        </div>
        {selectedWard ? <WardInspector /> : <aside className="insight-panel">
          <div className="insight-tabs"><span className="insight-tab active">Overview</span><span className="insight-tab">Data</span><span className="insight-tab">Methods</span></div>
          <div className="insight-heading"><div><div className="section-eyebrow">DISTRICT SNAPSHOT</div><h2>Kolkata, West Bengal</h2></div><button className="subtle-icon" type="button" aria-label="Open district details"><ArrowUpRight size={16} /></button></div>

          <section className="insight-card coverage-card">
            <div className="card-header"><span>BOUNDARY COVERAGE</span><span className="card-kicker">REFERENCE DATA</span></div>
            <div className="coverage-content">
              <div className="coverage-ring"><div><strong>141</strong><small>wards</small></div></div>
              <div className="coverage-legend"><div><i className="legend-dot lime" /><span>Ward polygons</span><strong>141</strong></div><div><i className="legend-dot dim" /><span>Geographic area</span><strong>Ready</strong></div><small>Click a ward on the map to select it.</small></div>
            </div>
          </section>

          <section className="insight-card data-card">
            <div className="card-header"><span>DATA READINESS</span><button className="text-action" type="button">Details <ChevronRight size={13} /></button></div>
            <div className="readiness-item"><span className="readiness-icon ready"><FileCheck2 size={15} /></span><div><strong>Ward boundaries</strong><small>2011 ward source · 141 features</small></div><span className="ready-label">READY</span></div>
            <div className="readiness-item"><span className="readiness-icon partial"><Database size={15} /></span><div><strong>Demographic attributes</strong><small>Eight ward-level indicators</small></div><span className="partial-label">PARTIAL</span></div>
            <div className="readiness-item"><span className="readiness-icon pending"><Layers2 size={15} /></span><div><strong>Housing & assets</strong><small>House-listing table not yet joined</small></div><span className="pending-label">PENDING</span></div>
          </section>

          <section className="insight-card source-card">
            <div className="card-header"><span>ACTIVE LAYER</span><span className="source-dot" /></div>
            <div className="active-layer-name">2011 Ward Boundaries</div>
            <p>Transformed from the supplied UTM zone 45N ward shapefile to WGS 84 for web mapping.</p>
            <div className="source-meta"><span>GEOMETRY</span><strong>Polygon</strong><span>FEATURES</span><strong>141</strong></div>
          </section>

          <div className="insight-note"><span><Sparkles size={14} /></span><p>This map is the working reference view. Census indicators and analysis tools will become available as each phase is built.</p></div>
          <div className="district-link"><span>Koltrix GIS <small>Interactive ward atlas</small></span><button type="button" aria-label="Open project information"><ArrowUpRight size={15} /></button></div>
        </aside>}
      </div>
    </main>
  );
}
