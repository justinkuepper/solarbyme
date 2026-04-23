import { useMemo, useRef, useState } from "react";
import {
  Map,
  Source,
  Layer,
  Popup,
  type MapRef,
  type MapLayerMouseEvent,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource } from "maplibre-gl";
import type { FeatureCollection, Point } from "geojson";
import { useQuery } from "urql";
import type { Project } from "../api/queries";
import { ProjectsQuery } from "../api/queries";
import { SearchBox } from "./SearchBox";

const OSM_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster" as const, source: "osm" }],
};

const USA_VIEW = { longitude: -98.5, latitude: 39.5, zoom: 3.5 };

type ProjectFeature = {
  type: "Feature";
  geometry: Point;
  properties: { id: string; name: string; utility: string; city: string; state: string };
};

type Selected = { lng: number; lat: number; project: Project };

export function MapView() {
  const mapRef = useRef<MapRef | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);

  const [{ data, fetching, error }] = useQuery<{ projects: Project[] }>({
    query: ProjectsQuery,
  });

  const geojson = useMemo<FeatureCollection<Point>>(() => {
    const features: ProjectFeature[] = (data?.projects ?? [])
      .filter((p): p is Project & { latitude: number; longitude: number } =>
        p.latitude != null && p.longitude != null,
      )
      .map((p) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [p.longitude, p.latitude] },
        properties: {
          id: p.id,
          name: p.name,
          utility: p.utility,
          city: p.city,
          state: p.state,
        },
      }));
    return { type: "FeatureCollection", features };
  }, [data]);

  const handleClick = (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];
    if (!feature) {
      setSelected(null);
      return;
    }

    const map = mapRef.current?.getMap();
    if (!map) return;

    if (feature.layer.id === "clusters") {
      const clusterId = feature.properties?.cluster_id as number;
      const source = map.getSource("projects") as GeoJSONSource;
      source.getClusterExpansionZoom(clusterId).then((zoom) => {
        const [lng, lat] = (feature.geometry as Point).coordinates;
        map.easeTo({ center: [lng, lat], zoom });
      });
      return;
    }

    if (feature.layer.id === "unclustered") {
      const [lng, lat] = (feature.geometry as Point).coordinates;
      setSelected({
        lng,
        lat,
        project: {
          id: feature.properties!.id,
          name: feature.properties!.name,
          utility: feature.properties!.utility,
          city: feature.properties!.city,
          state: feature.properties!.state,
          latitude: lat,
          longitude: lng,
        },
      });
    }
  };

  const flyTo = (lng: number, lat: number, zoom = 10) => {
    mapRef.current?.getMap().flyTo({ center: [lng, lat], zoom, duration: 1200 });
  };

  return (
    <div className="map-root">
      <SearchBox onResult={(r) => flyTo(r.lng, r.lat)} />
      {error && <div className="status error">Error loading projects: {error.message}</div>}
      {fetching && !data && <div className="status">Loading projects…</div>}
      {data && (
        <div className="status">
          {geojson.features.length.toLocaleString()} projects with coords
        </div>
      )}
      <Map
        ref={mapRef}
        initialViewState={USA_VIEW}
        mapStyle={OSM_STYLE}
        interactiveLayerIds={["clusters", "unclustered"]}
        onClick={handleClick}
        cursor="auto"
      >
        <Source
          id="projects"
          type="geojson"
          data={geojson}
          cluster
          clusterRadius={50}
          clusterMaxZoom={12}
        >
          <Layer
            id="clusters"
            type="circle"
            filter={["has", "point_count"]}
            paint={{
              "circle-color": [
                "step",
                ["get", "point_count"],
                "#fbbf24",
                25,
                "#f97316",
                100,
                "#dc2626",
              ],
              "circle-radius": [
                "step",
                ["get", "point_count"],
                16,
                25,
                22,
                100,
                28,
              ],
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
            }}
          />
          <Layer
            id="cluster-count"
            type="symbol"
            filter={["has", "point_count"]}
            layout={{
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 13,
              "text-font": ["Noto Sans Regular"],
            }}
            paint={{ "text-color": "#ffffff" }}
          />
          <Layer
            id="unclustered"
            type="circle"
            filter={["!", ["has", "point_count"]]}
            paint={{
              "circle-color": "#f59e0b",
              "circle-radius": 6,
              "circle-stroke-width": 2,
              "circle-stroke-color": "#ffffff",
            }}
          />
        </Source>
        {selected && (
          <Popup
            longitude={selected.lng}
            latitude={selected.lat}
            onClose={() => setSelected(null)}
            closeOnClick={false}
            anchor="bottom"
          >
            <div className="popup">
              <div className="popup-name">{selected.project.name}</div>
              <div className="popup-meta">{selected.project.utility}</div>
              <div className="popup-meta">
                {selected.project.city}, {selected.project.state}
              </div>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}
