# Kolkata facility data attribution

`kolkata_facilities.geojson` is a derived point dataset prepared from the seven files supplied in `data/facilities/`. The source files are retained unchanged. The preparation step reprojects EPSG:32645 to WGS 84, assigns points to the supplied 2011 wards, standardizes dimension names, and omits points outside those ward polygons.

## Sources and terms

- OpenStreetMap-derived records: © OpenStreetMap contributors, available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The OSM-derived portion is modified by reprojection, filtering, and property normalization. Distribute the derived database in accordance with ODbL 1.0.
- Education records include provider values such as Meta, Microsoft, and Foursquare. Their fields match the Overture Maps Places schema. Overture lists source-specific terms: Meta and Microsoft records under CDLA Permissive 2.0; Foursquare records under Apache License 2.0. See [Overture Maps attribution and licensing](https://docs.overturemaps.org/attribution/).
- Foursquare attribution and the Apache license are included in `foursquare-NOTICE.txt` and `APACHE_LICENSE_2.0.txt`.

The source files do not include a dataset release date or a complete data-provider manifest. Facility coverage and freshness are therefore not guaranteed. The counts represent records in the supplied files, not an authoritative inventory of Kolkata services. Two social/public points fell outside the ward polygons and were excluded; the output has 3,618 points across all 141 wards.

## Regenerate

The original input files remain local under `data/facilities/` and are not included in the repository. To regenerate, provide the same seven source files there and run `npm run data:facilities` from the repository root. The script requires GDAL's `ogr2ogr` executable on `PATH` and writes the normalized output to `public/data/kolkata_facilities.geojson`.

