# Koltrix GIS

**An interactive ward atlas for exploring Kolkata through census, road, and public facility data.**

Koltrix GIS is a browser-based WebGIS for exploring Kolkata’s 141 municipal wards. It combines ward-level 2011 Census indicators, a classified road network, public facility locations, client-side spatial analysis, and optional road routing through OpenRouteService.

Prepared GeoJSON layers are served as static files by the application; the dark basemap is provided by CARTO. No database setup is required. Routing uses a small server-side API route so the OpenRouteService key stays out of browser code.

<p align="center">
  <img src="public/project-thumbnail.svg" alt="Illustrative thumbnail of the Koltrix GIS dashboard using the actual ward geometry" width="100%" />
</p>
<p align="center"><em>Illustrative dashboard preview. Ward geometry and quantile fills are rendered from the supplied ward GeoJSON; the surrounding interface is a static illustration.</em></p>

## At a glance

| | |
| --- | --- |
| Study area | Kolkata Municipal Corporation, West Bengal |
| Ward layer | 141 polygon features |
| Road layer | 34,625 classified line features |
| Facility layer | 3,618 points across seven dimensions |
| Census indicators available | Eight ward-level indicators from 2011 |
| Map engine | MapLibre GL JS via `react-map-gl` |
| Routing provider | OpenRouteService, called through `/api/route` |
| Data storage | Static GeoJSON in `public/data/` |

## Workspaces

Switch between workspaces from the left panel. The map, legend, and controls update with the selected analysis.

### People & housing

- Explore 141 ward boundaries and jump to a ward by number.
- Choose among eight available 2011 Census indicators: population density, sex ratio, literacy, female literacy, main workers, marginal workers, Scheduled Caste population, and Scheduled Tribe population.
- Select a ward to inspect its values, rank, and comparison with the Kolkata mean.
- Choropleth classes are calculated with quantile breaks.

Housing condition, household asset, and basic amenity indicators appear in the metric list but are currently unavailable because their ward-level source values have not been joined.

### Development

- View ward road density or the composite development index.
- Toggle the classified road network independently of the ward choropleth.
- Adjust the education, employment, and connectivity weights used by the development index.

The index is recalculated in the browser from normalized 2011 literacy, female literacy, main-worker share, inverse marginal-worker share, and road density. Housing and amenity measures are excluded until their source data is available.

### Facilities

- Explore education, health, economic, security, religious, leisure, and social facility points.
- Filter facility dimensions and inspect point details; markers cluster at smaller map scales.
- Map each dimension by facilities per 1,000 residents or facilities per square kilometer.
- Show a density-weighted service centrality heatmap.
- Generate service overlap areas using 500 m or 1 km buffers around selected facility dimensions.

Facility counts and ward-level rates are derived in the browser from the prepared facility and ward GeoJSON files.

### Routing

Choose a travel profile: driving or walking. There are two destination modes:

1. **Pick on map:** click once to set origin A and again to set destination B. A following click starts a new pair.
2. **Nearest facility:** set origin A on the map (or click a ward to use its centroid), choose a facility dimension, and let the app select the closest matching point.

The app sends the selected coordinates and travel profile to its server-side `/api/route` handler. The handler requests a road route from OpenRouteService and returns the route geometry, distance, and estimated duration. Routing requires `ORS_API_KEY`; the other workspaces do not.

## Architecture

```mermaid
flowchart LR
  U[User] --> UI[Next.js dashboard]
  UI --> S[Zustand workspace and map state]
  UI --> M[MapLibre map]
  D[Static GeoJSON in public/data] --> UI
  UI --> T[Turf.js spatial calculations]
  UI -->|POST coordinates and profile| API[Next.js /api/route]
  API -->|server-side request| ORS[OpenRouteService]
  ORS --> API
  API -->|route geometry and summary| UI
```

Ward metrics, facility rates, nearest-facility selection, and service overlap calculations run in the browser. Only road routing is sent through the server API. The map’s dark basemap is provided by CARTO and requires an internet connection.

## Technology

- **Next.js App Router** and **React** for the dashboard and routing API.
- **TypeScript** for application code and data structures.
- **MapLibre GL JS** through `react-map-gl` for the interactive map.
- **Turf.js** for nearest-point, ward geometry, buffers, and overlap calculations.
- **Zustand** for shared workspace, selection, and layer state.
- **Recharts** for ward comparison charts.
- **Tailwind CSS** and the project’s UI components for styling.

## Data inventory

Prepared runtime data is stored in `public/data/` and is served as static files by Next.js.

| File | Geometry | Features | Use |
| --- | --- | ---: | --- |
| `kolkata_wards_2011.geojson` | Polygon | 141 | Ward boundaries, Census indicators, road length, and road density |
| `kolkata_roads.geojson` | LineString | 34,625 | Classified road overlay |
| `kolkata_facilities.geojson` | Point | 3,618 | Facility filters, rates, centrality, overlap, and nearest destinations |

The prepared data uses WGS 84 longitude/latitude coordinates (EPSG:4326). Facility features include a dimension, subtype, source identifier, and assigned ward where available. The seven dimensions are `education`, `health`, `economic`, `security`, `religious`, `leisure`, and `social`.

The georeferenced historical raster control is present in the interface but disabled until its image and geographic bounds are supplied. House-listing, housing, asset, and amenity attributes are also unavailable in the current ward dataset.

### Attribution and data use

Follow the source-specific attribution and license requirements when redistributing or replacing data. Review:

- [`public/data/FACILITIES_ATTRIBUTION.md`](public/data/FACILITIES_ATTRIBUTION.md)
- [`public/data/foursquare-NOTICE.txt`](public/data/foursquare-NOTICE.txt)
- [`public/data/APACHE_LICENSE_2.0.txt`](public/data/APACHE_LICENSE_2.0.txt)

The live basemap displays OpenStreetMap and CARTO attribution. Facility data can include sources with different reuse terms, so do not assume one license applies to every feature.

## Get started

### Requirements

- Node.js 20.9 or newer
- npm
- An OpenRouteService API key if you want route calculations

### Install dependencies

```bash
npm install
```

Create `.env.local` from the included example. In PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Or in macOS/Linux shells:

```bash
cp .env.example .env.local
```

Add your key to `.env.local`:

```dotenv
ORS_API_KEY=your_openrouteservice_key
```

The key is read by the server-side route handler. Keep it private: do not add it to source control or rename it with a `NEXT_PUBLIC_` prefix. Routing can be explored without the key, but route requests will return a configuration message.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The development and build scripts copy the MapLibre worker into `public/` before starting Next.js or building the app.

### Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run data:facilities` | Reproject and rebuild the combined facility GeoJSON |

For a local production run:

```bash
npm run build
npm run start
```

## Facility data preparation

`npm run data:facilities` uses GDAL’s `ogr2ogr` command and the seven source GeoJSON files in `data/facilities/`. It transforms the point data to WGS 84, associates points with the supplied ward polygons, and writes `public/data/kolkata_facilities.geojson`.

Install GDAL and make sure `ogr2ogr` is on `PATH` before rebuilding. The input files are source data and may carry their own attribution and licensing requirements; see the notices listed above before redistribution.

## Routing API

The app sends a `POST` request to `/api/route` with this JSON shape:

```json
{
  "origin": [88.36, 22.57],
  "destination": [88.37, 22.58],
  "profile": "driving-car"
}
```

Coordinates are `[longitude, latitude]` in WGS 84. Supported profiles are `driving-car` and `foot-walking`. The handler validates the payload, requires `ORS_API_KEY`, applies a 15-second upstream timeout, and returns route geometry, distance in meters, and duration in seconds. Provider or configuration errors are returned as structured responses for the UI to display.

## Deploy to Vercel

1. Import the repository into Vercel and use the repository root as the project root.
2. Add `ORS_API_KEY` in **Project Settings → Environment Variables** for each environment that should support routing (for example, Production and Preview).
3. Deploy or redeploy after setting the variable.
4. Open the deployed site and confirm the static map data loads. Test both a map-picked route and nearest-facility routing if the key is configured.

The key must be available to the server runtime. It is not a `NEXT_PUBLIC_` variable. CARTO basemap tiles and OpenRouteService routing require network access from the browser and server respectively.

## Repository layout

```text
src/
├── app/
│   ├── api/route/route.ts       # Validated server-side OpenRouteService proxy
│   ├── globals.css              # Dashboard layout and styles
│   ├── layout.tsx               # App Router root layout and metadata
│   └── page.tsx                 # Main dashboard composition
├── components/
│   ├── layout/
│   │   ├── ControlPanel.tsx     # Workspace navigation and analysis controls
│   │   ├── TopNav.tsx           # Brand, search shortcut, and account actions
│   │   └── WardInspector.tsx    # Selected ward details and comparison chart
│   └── map/
│       ├── MapCanvas.tsx        # Map, data loading, interactions, and route display
│       ├── FacilityLayer.tsx    # Facility points, clusters, and centrality heatmap
│       ├── RoadLayer.tsx        # Road network overlay
│       ├── ServiceOverlapLayer.tsx
│       ├── WardLayer.tsx        # Ward fills, boundaries, and hover state
│       └── RasterOverlay.tsx    # Optional historical raster overlay
├── config/metrics.ts            # Metric names, groups, availability, and units
├── lib/
│   ├── classification.ts        # Quantile breaks and metric helpers
│   ├── development.ts           # Client-side development index
│   └── facility-overlap.ts      # Facility buffer and overlap calculations
└── store/useMapStore.ts         # Shared workspace and map state

public/data/                     # Static runtime GeoJSON and data notices
scripts/                         # MapLibre worker and data-preparation scripts
```

## Known limitations

- Housing, household assets, and basic amenity choropleths are listed but have no available ward values yet.
- The historical raster overlay is disabled until its image and bounds are provided.
- Route requests depend on a valid OpenRouteService key and provider availability or quota.
- CARTO basemap tiles and route calculations use external services; a network connection is required for those features.

## License and acknowledgements

The original Koltrix GIS application source code is licensed under the [MIT License](LICENSE).

The MIT License applies to the project code. Data files, basemap content, and other third-party materials retain their respective source licenses, attribution requirements, and terms. In particular, review these notices before redistributing data:

- [`public/data/FACILITIES_ATTRIBUTION.md`](public/data/FACILITIES_ATTRIBUTION.md)
- [`public/data/foursquare-NOTICE.txt`](public/data/foursquare-NOTICE.txt)
- [`public/data/APACHE_LICENSE_2.0.txt`](public/data/APACHE_LICENSE_2.0.txt)

The map also displays required OpenStreetMap and CARTO attribution.
