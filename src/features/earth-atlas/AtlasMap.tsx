import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
// MapLibre derives its worker location from `import.meta.url`. After a production build that
// resolves to a hashed chunk in /assets, so the worker request 404s, the style never finishes
// loading and the map stays blank. Point it at the worker file Vite emits instead.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

maplibregl.setWorkerUrl(workerUrl);

export type AtlasPoint = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  value: number | null;
  year: number | null;
  norm: number | null;
};
export type AtlasProject = { id: string; title: string; lat: number; lon: number; status: string };

const css = (v: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "gray";

/** Browser-only map. Country centroids from the World Bank; project dots sit on their country, never an address. */
export default function AtlasMap({
  points,
  projects,
  label,
  onSelect,
}: {
  points: AtlasPoint[];
  projects: AtlasProject[];
  label: string;
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const sel = useRef(onSelect);
  sel.current = onSelect;
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({
      container: el.current,
      center: [15, 20],
      zoom: 1.2,
      attributionControl: { compact: true },
      style: {
        version: 8,
        sources: {
          base: {
            type: "vector",
            url: "https://demotiles.maplibre.org/tiles/tiles.json",
            attribution: "MapLibre demo tiles · World Bank",
          },
        },
        layers: [
          { id: "bg", type: "background", paint: { "background-color": css("--void") } },
          {
            id: "land",
            type: "fill",
            source: "base",
            "source-layer": "countries",
            paint: { "fill-color": css("--forest") },
          },
          {
            id: "border",
            type: "line",
            source: "base",
            "source-layer": "countries",
            paint: { "line-color": css("--moss"), "line-width": 0.6 },
          },
        ],
      },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("load", () => {
      m.addSource("pts", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addSource("prj", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      m.addLayer({
        id: "nodata",
        type: "circle",
        source: "pts",
        filter: ["!", ["has", "norm"]],
        paint: { "circle-radius": 2, "circle-color": css("--lichen"), "circle-opacity": 0.35 },
      });
      m.addLayer({
        id: "pts",
        type: "circle",
        source: "pts",
        filter: ["has", "norm"],
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["get", "norm"], 0, 3, 1, 13],
          "circle-color": [
            "interpolate",
            ["linear"],
            ["get", "norm"],
            0,
            css("--biolume"),
            1,
            css("--sprout"),
          ],
          "circle-opacity": 0.75,
          "circle-stroke-width": 0.5,
          "circle-stroke-color": css("--void"),
        },
      });
      m.addLayer({
        id: "prj",
        type: "circle",
        source: "prj",
        paint: {
          "circle-radius": 6,
          "circle-color": css("--gold"),
          "circle-stroke-width": 2,
          "circle-stroke-color": css("--void"),
        },
      });
      m.on("click", "pts", (e: maplibregl.MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (f) sel.current(String(f.properties["id"]));
      });
      m.on("click", "prj", (e: maplibregl.MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (!f) return;
        new maplibregl.Popup({ closeButton: false })
          .setLngLat(e.lngLat)
          .setHTML(
            `<strong>${String(f.properties["title"]).replace(/</g, "&lt;")}</strong><br/><small>${f.properties["status"]} · placed at country centre</small>`,
          )
          .addTo(m);
      });
      for (const l of ["pts", "prj"]) {
        m.on("mouseenter", l, () => (m.getCanvas().style.cursor = "pointer"));
        m.on("mouseleave", l, () => (m.getCanvas().style.cursor = ""));
      }
      map.current = m;
    });
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const push = () => {
      const m = map.current;
      if (!m) return;
      (m.getSource("pts") as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: points.map((p) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [p.lon, p.lat] },
          properties: p.norm === null ? { id: p.id } : { id: p.id, norm: p.norm },
        })),
      });
      (m.getSource("prj") as maplibregl.GeoJSONSource).setData({
        type: "FeatureCollection",
        features: projects.map((p) => ({
          type: "Feature",
          geometry: { type: "Point", coordinates: [p.lon, p.lat] },
          properties: { title: p.title, status: p.status },
        })),
      });
    };
    if (map.current) {
      push();
      return undefined;
    }
    {
      const t = setInterval(() => {
        if (map.current) {
          push();
          clearInterval(t);
        }
      }, 200);
      return () => clearInterval(t);
    }
  }, [points, projects]);

  /** Browser geolocation, only on request. The fix is drawn in this tab and never leaves it. */
  const locate = () => {
    const m = map.current;
    // Bring the map — and this button — to the top of the viewport before asking for a fix,
    // so the flight and the halo it draws are on screen.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (!m) {
      setNote("The map is still loading. Try again in a moment.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setNote("This browser does not expose a location.");
      return;
    }
    setLocating(true);
    setNote("Asking this browser for your position…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon, accuracy } = pos.coords;
        type Data = Parameters<maplibregl.GeoJSONSource["setData"]>[0];
        const data = {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              geometry: { type: "Point", coordinates: [lon, lat] },
              properties: {},
            },
          ],
        } as unknown as Data;
        const src = m.getSource("me") as maplibregl.GeoJSONSource | undefined;
        if (src) {
          src.setData(data);
        } else {
          m.addSource("me", { type: "geojson", data });
          m.addLayer({
            id: "me-halo",
            type: "circle",
            source: "me",
            paint: {
              "circle-radius": ["interpolate", ["linear"], ["zoom"], 0, 30, 8, 18],
              "circle-color": css("--biolume"),
              "circle-opacity": 0.14,
            },
          });
          m.addLayer({
            id: "me",
            type: "circle",
            source: "me",
            paint: {
              "circle-radius": 5,
              "circle-color": css("--biolume"),
              "circle-stroke-width": 2,
              "circle-stroke-color": css("--void"),
            },
          });
        }
        m.flyTo({ center: [lon, lat], zoom: 5 });
        const spread = accuracy < 1000 ? `${Math.round(accuracy)} m` : `${(accuracy / 1000).toFixed(1)} km`;
        setNote(`Device position, reported accuracy ≈${spread}. It stays in this tab and is never sent or stored.`);
        setLocating(false);
      },
      (err) => {
        setNote(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Nothing is requested again unless you ask."
            : "Your device did not return a position.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div className="relative">
      <div
        ref={el}
        className="h-[60vh] min-h-[360px] w-full scroll-mt-36"
        role="region"
        aria-label={`Map: ${label}. A table with the same data follows.`}
      />
      <div className="absolute left-3 top-3 z-10 flex max-w-[min(22rem,80%)] flex-col gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="relative w-fit rounded-sm border border-biolume/50 bg-void/90 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-bone transition-colors hover:border-biolume hover:text-biolume disabled:opacity-60"
        >
          {!locating && <span aria-hidden className="locate-ping absolute inset-0 rounded-sm" />}
          <span aria-hidden className="relative mr-1.5 text-biolume">◎</span>
          <span className="relative">{locating ? "Locating…" : "Find me on the map"}</span>
        </button>
        {note && (
          <p
            role="status"
            className="rounded-sm border border-hairline bg-void/90 px-2.5 py-1.5 text-[11px] leading-snug text-lichen"
          >
            {note}
          </p>
        )}
      </div>
    </div>
  );
}
