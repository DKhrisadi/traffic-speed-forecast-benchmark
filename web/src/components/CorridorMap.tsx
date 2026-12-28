import L from "leaflet";
import { useEffect, useRef } from "react";

export interface MapMarkerPoint {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  value: number;
  detail: string;
}

interface CorridorMapProps {
  points: MapMarkerPoint[];
  edges?: { fromLat: number; fromLon: number; toLat: number; toLon: number }[];
  unit: string;
  reverseScale?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  height?: number;
}

function pointColor(value: number, min: number, max: number, reverseScale: boolean): string {
  const span = Math.max(max - min, 1e-6);
  const t = Math.max(0, Math.min(1, (value - min) / span));
  const risk = reverseScale ? t : 1 - t;
  if (risk >= 0.72) return "#e5484d";
  if (risk >= 0.42) return "#e5a024";
  return "#4cc38a";
}

export function CorridorMap({
  points,
  edges = [],
  unit,
  reverseScale = false,
  selectedId = null,
  onSelect,
  height = 400,
}: CorridorMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [-6.22, 106.83],
      zoom: 11,
      zoomControl: true,
      preferCanvas: true,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (points.length === 0) return;

    const vals = points.map((p) => p.value);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);

    for (const edge of edges) {
      L.polyline(
        [
          [edge.fromLat, edge.fromLon],
          [edge.toLat, edge.toLon],
        ],
        {
          color: "rgba(237, 237, 237, 0.24)",
          weight: 1.4,
          dashArray: "4 4",
        }
      ).addTo(layer);
    }

    const bounds: [number, number][] = [];
    for (const pt of points) {
      bounds.push([pt.latitude, pt.longitude]);
      const isSelected = selectedId === pt.id;
      const color = pointColor(pt.value, minVal, maxVal, reverseScale);
      const marker = L.circleMarker([pt.latitude, pt.longitude], {
        radius: isSelected ? 8 : points.length > 100 ? 4.5 : 7,
        fillColor: isSelected ? "#ededed" : color,
        color: isSelected ? "#e5a024" : "#141415",
        weight: isSelected ? 2.5 : 1,
        fillOpacity: isSelected ? 1 : 0.85,
      });
      marker.bindTooltip(
        `<div style="line-height:1.45">
          <div style="color:#ededed;font-weight:500">${pt.label}</div>
          <div style="color:#a1a1a6">${pt.value.toFixed(2)} ${unit} · ${pt.detail}</div>
        </div>`,
        { direction: "top", offset: [0, -6] }
      );
      if (onSelect) {
        marker.on("click", () => onSelect(pt.id));
      }
      marker.addTo(layer);
    }

    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [28, 28], maxZoom: 13 });
    }
  }, [points, edges, unit, reverseScale, selectedId, onSelect]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-[10px] overflow-hidden border border-[rgba(237,237,237,0.08)]"
    />
  );
}
