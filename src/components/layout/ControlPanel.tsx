"use client";

import { useMapStore, type WorkspaceId } from "@/store/useMapStore";
import { useState } from "react";
import { Activity, Building2, ChevronDown, CircleHelp, Layers3, MapPinned, Route, SlidersHorizontal, Image as ImageIcon, Search } from "lucide-react";
import { metricGroups, metrics } from "@/config/metrics";
import { facilityDimensionColors } from "@/components/map/FacilityLayer";
import { facilityDimensions } from "@/store/useMapStore";

const workspaceDetails = {
  demographics: { title: "People & housing", description: "Explore ward boundaries and 2011 census indicators." },
  development: { title: "Development & roads", description: "Compare Census-based development scores and the street network." },
  facilities: { title: "Facilities & centrality", description: "Explore access to public services across Kolkata." },
  routing: { title: "Optimum routing", description: "Find the nearest service and plan a route." },
};

const workspaceTabs: { id: WorkspaceId; label: string; index: string }[] = [
  { id: "demographics", label: "People & housing", index: "01" },
  { id: "development", label: "Development", index: "02" },
  { id: "facilities", label: "Facilities", index: "03" },
  { id: "routing", label: "Routing", index: "04" },
];

export function ControlPanel() {
  const activeWorkspace = useMapStore((state) => state.activeWorkspace);
  const setWorkspace = useMapStore((state) => state.setWorkspace);
  const wardLayerVisible = useMapStore((state) => state.wardLayerVisible);
  const setWardLayerVisible = useMapStore((state) => state.setWardLayerVisible);
  const roadLayerVisible = useMapStore((state) => state.roadLayerVisible);
  const setRoadLayerVisible = useMapStore((state) => state.setRoadLayerVisible);
  const rasterAvailable = useMapStore((state) => state.rasterAvailable);
  const rasterVisible = useMapStore((state) => state.rasterVisible);
  const rasterOpacity = useMapStore((state) => state.rasterOpacity);
  const setRasterVisible = useMapStore((state) => state.setRasterVisible);
  const setRasterOpacity = useMapStore((state) => state.setRasterOpacity);
  const activeMetric = useMapStore((state) => state.activeMetric);
  const setActiveMetric = useMapStore((state) => state.setActiveMetric);
  const developmentWeights = useMapStore((state) => state.developmentWeights);
  const setDevelopmentWeight = useMapStore((state) => state.setDevelopmentWeight);
  const activeDevelopmentMetric = useMapStore((state) => state.activeDevelopmentMetric);
  const setActiveDevelopmentMetric = useMapStore((state) => state.setActiveDevelopmentMetric);
  const setFlyToWard = useMapStore((state) => state.setFlyToWard);
  const facilitiesVisible = useMapStore((state) => state.facilitiesVisible);
  const facilityDataAvailable = useMapStore((state) => state.facilityDataAvailable);
  const setFacilitiesVisible = useMapStore((state) => state.setFacilitiesVisible);
  const centralityVisible = useMapStore((state) => state.centralityVisible);
  const setCentralityVisible = useMapStore((state) => state.setCentralityVisible);
  const overlapVisible = useMapStore((state) => state.overlapVisible);
  const setOverlapVisible = useMapStore((state) => state.setOverlapVisible);
  const facilityBufferRadius = useMapStore((state) => state.facilityBufferRadius);
  const setFacilityBufferRadius = useMapStore((state) => state.setFacilityBufferRadius);
  const facilityFilters = useMapStore((state) => state.facilityFilters);
  const setFacilityFilter = useMapStore((state) => state.setFacilityFilter);
  const activeFacilityDimension = useMapStore((state) => state.activeFacilityDimension);
  const setActiveFacilityDimension = useMapStore((state) => state.setActiveFacilityDimension);
  const facilityMetricMode = useMapStore((state) => state.facilityMetricMode);
  const setFacilityMetricMode = useMapStore((state) => state.setFacilityMetricMode);
  const routingOrigin = useMapStore((state) => state.routingOrigin);
  const setRoutingOrigin = useMapStore((state) => state.setRoutingOrigin);
  const routingDestination = useMapStore((state) => state.routingDestination);
  const setRoutingDestination = useMapStore((state) => state.setRoutingDestination);
  const routingDestinationMode = useMapStore((state) => state.routingDestinationMode);
  const setRoutingDestinationMode = useMapStore((state) => state.setRoutingDestinationMode);
  const routingDimension = useMapStore((state) => state.routingDimension);
  const setRoutingDimension = useMapStore((state) => state.setRoutingDimension);
  const routingProfile = useMapStore((state) => state.routingProfile);
  const setRoutingProfile = useMapStore((state) => state.setRoutingProfile);
  const [wardSearch, setWardSearch] = useState("");
  const current = workspaceDetails[activeWorkspace];

  const jumpToWard = () => {
    const number = Number(wardSearch);
    if (Number.isInteger(number) && number >= 1 && number <= 141) setFlyToWard(number);
  };

  return (
    <aside className="control-panel">
      <nav className="panel-workspace-nav" aria-label="Workspaces">
        {workspaceTabs.map((workspace) => (
          <button
            className={`workspace-tab ${activeWorkspace === workspace.id ? "is-active" : ""}`}
            key={workspace.id}
            onClick={() => setWorkspace(workspace.id)}
            type="button"
            aria-current={activeWorkspace === workspace.id ? "page" : undefined}
          >
            <span className="tab-index">{workspace.index}</span>
            {workspace.label}
          </button>
        ))}
      </nav>

      <div className="panel-heading">
        <div className="section-eyebrow">WORKSPACE  /  0{["demographics", "development", "facilities", "routing"].indexOf(activeWorkspace) + 1}</div>
        <h1>{current.title}</h1>
        <p>{current.description}</p>
      </div>

      <div className="panel-section">
        <div className="panel-section-title"><span>MAP LAYERS</span><Layers3 size={14} /></div>
        <label className="layer-row">
          <span className="layer-label"><span className="layer-symbol boundary-symbol"><MapPinned size={15} /></span><span><strong>Ward boundaries</strong><small>141 administrative areas</small></span></span>
          <input checked={wardLayerVisible} onChange={(event) => setWardLayerVisible(event.target.checked)} type="checkbox" aria-label="Show ward boundaries" />
        </label>
        <label className={`layer-row ${rasterAvailable ? "" : "layer-row-muted"}`}>
          <span className="layer-label"><span className="layer-symbol raster-symbol"><ImageIcon size={15} /></span><span><strong>Georeferenced map</strong><small>{rasterAvailable ? "Historical reference image" : "Image & bounds not supplied"}</small></span></span>
          <input checked={rasterVisible} disabled={!rasterAvailable} onChange={(event) => setRasterVisible(event.target.checked)} type="checkbox" aria-label="Show georeferenced map" />
        </label>
        <div className={`raster-opacity ${rasterAvailable ? "" : "is-disabled"}`}>
          <div><span>IMAGE OPACITY</span><strong>{Math.round(rasterOpacity * 100)}%</strong></div>
          <input type="range" min="0" max="100" value={Math.round(rasterOpacity * 100)} disabled={!rasterAvailable} onChange={(event) => setRasterOpacity(Number(event.target.value) / 100)} aria-label="Georeferenced image opacity" />
        </div>
        {activeWorkspace === "development" ? <label className="layer-row">
          <span className="layer-label"><span className="layer-symbol road-symbol"><Route size={15} /></span><span><strong>Road network</strong><small>34,625 classified road lines</small></span></span>
          <input checked={roadLayerVisible} onChange={(event) => setRoadLayerVisible(event.target.checked)} type="checkbox" aria-label="Show road network" />
        </label> : activeWorkspace === "routing" ? <div className="layer-row layer-row-muted"><span className="layer-label"><span className="layer-symbol road-symbol"><Route size={15} /></span><span><strong>Road routing</strong><small>OpenRouteService · road network</small></span></span><span className="coming-pill">API</span></div> : <div className="layer-row layer-row-muted"><span className="layer-label"><span className="layer-symbol road-symbol"><Route size={15} /></span><span><strong>Road network</strong><small>Available in Development</small></span></span><span className="coming-pill">VIEW</span></div>}
        {activeWorkspace === "facilities" ? <label className="layer-row">
          <span className="layer-label"><span className="layer-symbol facility-symbol"><Building2 size={15} /></span><span><strong>Public facilities</strong><small>{facilityDataAvailable ? "GeoJSON loaded · seven dimensions" : "GeoJSON source required"}</small></span></span>
          <input checked={facilitiesVisible} onChange={(event) => setFacilitiesVisible(event.target.checked)} type="checkbox" aria-label="Show public facilities" />
        </label> : activeWorkspace === "routing" ? <div className="layer-row layer-row-muted"><span className="layer-label"><span className="layer-symbol facility-symbol"><Building2 size={15} /></span><span><strong>Nearest facilities</strong><small>{facilityDataAvailable ? "GeoJSON loaded · seven dimensions" : "Facility GeoJSON unavailable"}</small></span></span><span className="coming-pill">{facilityDataAvailable ? "READY" : "OFF"}</span></div> : <div className="layer-row layer-row-muted"><span className="layer-label"><span className="layer-symbol facility-symbol"><Building2 size={15} /></span><span><strong>Public facilities</strong><small>Available in Facilities</small></span></span><span className="coming-pill">VIEW</span></div>}
      </div>

      <div className="panel-section filter-section">
        <div className="panel-section-title"><span>EXPLORE</span><SlidersHorizontal size={14} /></div>
        <div className="select-label">JUMP TO WARD</div>
        <div className="ward-search-control">
          <Search size={14} />
          <input aria-label="Ward number" type="number" min="1" max="141" placeholder="Enter ward number" value={wardSearch} onChange={(event) => setWardSearch(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") jumpToWard(); }} />
          <button type="button" aria-label="Go to ward" onClick={jumpToWard}><ChevronDown size={14} /></button>
        </div>
        {activeWorkspace === "routing" ? <>
          <div className="select-label">DESTINATION</div>
          <div className="routing-destination-mode" role="group" aria-label="Destination selection mode">
            <button type="button" className={routingDestinationMode === "map" ? "is-active" : ""} aria-pressed={routingDestinationMode === "map"} onClick={() => setRoutingDestinationMode("map")}>Pick on map</button>
            <button type="button" className={routingDestinationMode === "nearest_facility" ? "is-active" : ""} aria-pressed={routingDestinationMode === "nearest_facility"} onClick={() => setRoutingDestinationMode("nearest_facility")}>Nearest facility</button>
          </div>
          {routingDestinationMode === "nearest_facility" && <>
            <div className="select-label label-spaced">FACILITY TYPE</div>
            <select className="select-control metric-select" aria-label="Select facility type for nearest destination" value={routingDimension} onChange={(event) => setRoutingDimension(event.target.value as typeof routingDimension)}>
              {facilityDimensions.map((dimension) => <option key={dimension} value={dimension}>{dimension[0].toUpperCase() + dimension.slice(1)}</option>)}
            </select>
          </>}
          <div className="select-label label-spaced">TRAVEL MODE</div>
          <div className="routing-mode-control" role="group" aria-label="Travel mode">
            <button type="button" className={routingProfile === "driving-car" ? "is-active" : ""} aria-pressed={routingProfile === "driving-car"} onClick={() => setRoutingProfile("driving-car")}><Route size={14} /> Driving</button>
            <button type="button" className={routingProfile === "foot-walking" ? "is-active" : ""} aria-pressed={routingProfile === "foot-walking"} onClick={() => setRoutingProfile("foot-walking")}><MapPinned size={14} /> Walking</button>
          </div>
          <div className="routing-origin-card">
            <span className={`routing-origin-dot ${routingOrigin ? "is-set" : ""}`} />
            <span><strong>{!routingOrigin ? "Choose an origin" : routingDestinationMode === "map" && !routingDestination ? "Now choose a destination" : "Trip points selected"}</strong><small>{!routingOrigin ? "Click the map once to set the starting point." : routingDestinationMode === "map" && !routingDestination ? `Origin A · ${routingOrigin[1].toFixed(5)}, ${routingOrigin[0].toFixed(5)}. Click the map again for destination B.` : routingDestinationMode === "map" ? "Origin A and destination B are set. Click again to start a new trip." : `Origin A · ${routingOrigin[1].toFixed(5)}, ${routingOrigin[0].toFixed(5)}. The nearest ${routingDimension} facility is destination B.`}</small></span>
            {(routingOrigin || routingDestination) && <button type="button" aria-label="Clear route points" onClick={() => { setRoutingOrigin(null); setRoutingDestination(null); }}>Clear</button>}
          </div>
          {routingDestinationMode === "nearest_facility" && !facilityDataAvailable && <p className="control-hint">Facility data is unavailable. Add the prepared GeoJSON under <code>public/data/</code> to find destinations.</p>}
        </> : activeWorkspace === "facilities" ? <>
          <div className="select-label">QUANTITATIVE MAP</div>
          <select className="select-control metric-select" aria-label="Select facility dimension for ward map" value={activeFacilityDimension} onChange={(event) => setActiveFacilityDimension(event.target.value as typeof activeFacilityDimension)}>
            {facilityDimensions.map((dimension) => <option key={dimension} value={dimension}>{dimension[0].toUpperCase() + dimension.slice(1)} facilities</option>)}
          </select>
          <select className="select-control metric-select metric-mode-select" aria-label="Select facility map unit" value={facilityMetricMode} onChange={(event) => setFacilityMetricMode(event.target.value as "per_1k" | "density")}>
            <option value="per_1k">Per 1,000 population</option>
            <option value="density">Facilities per km²</option>
          </select>
          <div className="select-label">FACILITY DIMENSIONS</div>
          <div className="facility-filter-list">
            {facilityDimensions.map((dimension) => <label className="facility-filter-row" key={dimension}>
              <span><i style={{ background: facilityDimensionColors[dimension] }} /><strong>{dimension[0].toUpperCase() + dimension.slice(1)}</strong></span>
              <input checked={facilityFilters[dimension]} onChange={(event) => setFacilityFilter(dimension, event.target.checked)} type="checkbox" aria-label={`Show ${dimension} facilities`} />
            </label>)}
          </div>
          <label className="layer-row centrality-toggle">
            <span className="layer-label"><span className="layer-symbol facility-symbol"><Activity size={15} /></span><span><strong>Service centrality</strong><small>Density-weighted heatmap</small></span></span>
            <input checked={centralityVisible} onChange={(event) => setCentralityVisible(event.target.checked)} type="checkbox" aria-label="Show service centrality heatmap" />
          </label>
          <div className="select-label label-spaced">SERVICE OVERLAP</div>
          <select className="select-control metric-select" aria-label="Service buffer radius" value={facilityBufferRadius} onChange={(event) => setFacilityBufferRadius(Number(event.target.value) as 500 | 1000)}>
            <option value={500}>500 m service buffers</option>
            <option value={1000}>1 km service buffers</option>
          </select>
          <button className={`overlap-button ${overlapVisible ? "is-active" : ""}`} type="button" disabled={!facilityDataAvailable || facilityDimensions.filter((dimension) => facilityFilters[dimension]).length < 2} onClick={() => setOverlapVisible(!overlapVisible)}>
            {overlapVisible ? "Hide overlap zones" : "Generate overlap zones"}
          </button>
          <p className="control-hint">Point markers cluster at smaller scales. Heatmap weights reflect the selected dimension’s facility density by ward.</p>
        </> : activeWorkspace === "development" ? <>
          <div className="select-label">DEVELOPMENT MAP</div>
          <select className="select-control metric-select" aria-label="Select development map metric" value={activeDevelopmentMetric} onChange={(event) => setActiveDevelopmentMetric(event.target.value as "development_index" | "road_density")}>
            <option value="development_index">Development index</option>
            <option value="road_density">Road density · km/km²</option>
          </select>
          {activeDevelopmentMetric === "development_index" ? <>
            <div className="select-control metric-status development-status"><span><Activity size={15} /> Census + roads · 0–100</span><span className="status-mini">LIVE</span></div>
            <label className="weight-slider"><span><strong>Education</strong><b>{developmentWeights.education}%</b></span><input type="range" min="0" max="100" step="5" value={developmentWeights.education} onChange={(event) => setDevelopmentWeight("education", Number(event.target.value))} aria-label="Education weight" /></label>
            <label className="weight-slider"><span><strong>Employment</strong><b>{developmentWeights.employment}%</b></span><input type="range" min="0" max="100" step="5" value={developmentWeights.employment} onChange={(event) => setDevelopmentWeight("employment", Number(event.target.value))} aria-label="Employment weight" /></label>
            <label className="weight-slider"><span><strong>Connectivity</strong><b>{developmentWeights.connectivity}%</b></span><input type="range" min="0" max="100" step="5" value={developmentWeights.connectivity} onChange={(event) => setDevelopmentWeight("connectivity", Number(event.target.value))} aria-label="Connectivity weight" /></label>
            <p className="weight-hint">Scores update immediately. Weights normalize to their total; all-zero weights give a neutral score of 50.</p>
            <p className="control-hint">Uses literacy, worker-share, and road-density indicators. Housing and amenity metrics remain unavailable without their source data.</p>
          </> : <p className="control-hint">Road density is total road length divided by each ward’s area. Road statistics are also shown in the ward inspector.</p>}
        </> : <>
          <div className="select-label">INDICATOR GROUP</div>
          <select className="select-control metric-select" aria-label="Select ward indicator" value={activeMetric} onChange={(event) => setActiveMetric(event.target.value)}>
            {metricGroups.map((group) => <optgroup key={group.id} label={group.label}>{metrics.filter((metric) => metric.group === group.id).map((metric) => <option key={metric.key} value={metric.key} disabled={!metric.available}>{metric.label}{metric.available ? "" : " · source needed"}</option>)}</optgroup>)}
          </select>
          <div className="select-label label-spaced">MAP STYLE</div>
          <div className="select-control metric-status"><span><Activity size={15} /> Quantile · 5 classes</span><span className="status-mini">LIVE</span></div>
          <p className="control-hint">Household indicators are listed and will unlock when the house-listing table is joined.</p>
        </>}
      </div>

      <div className="panel-bottom">
        <div className="data-status"><span className="status-dot" /><span><strong>WARD GEOMETRY</strong><small>141 wards loaded</small></span></div>
        <button className="help-button" type="button"><CircleHelp size={15} /> Data & methods <ChevronDown size={13} /></button>
      </div>
    </aside>
  );
}
