"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, Play, Pause, Timer, MapPinned } from "lucide-react";

declare global {
  interface Window {
    maplibregl?: any;
  }
}

type Point = { name: string; lat: number; lng: number; detail: string };

const START: Point = {
  name: "Apex Block",
  lat: 13.030823,
  lng: 77.56528,
  detail: "Mapped MSRIT Apex Block location",
};

const CHECKPOINTS: Point[] = [
  { name: "Architecture Block", lat: 13.03124, lng: 77.56602, detail: "OpenStreetMap mapped building" },
  { name: "Multi Purpose Block", lat: 13.03153, lng: 77.56548, detail: "OpenStreetMap mapped building" },
  { name: "Apex Block", lat: START.lat, lng: START.lng, detail: "Return to the starting point" },
];

const CDN = "https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl";

export function DroneRunView() {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const droneMarker = useRef<any>(null);
  const checkpointMarkers = useRef<any[]>([]);
  const keys = useRef<Set<string>>(new Set());
  const position = useRef({ lat: START.lat, lng: START.lng });
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [checkpoint, setCheckpoint] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [finished, setFinished] = useState(false);
  const [best, setBest] = useState<number | null>(null);
  const [mapError, setMapError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("msrit-drone-best-v1");
      if (saved) setBest(Number(saved));
    } catch {}
  }, []);

  useEffect(() => {
    if (!mapNode.current) return;
    let cancelled = false;
    const loadCss = () => {
      if (!document.querySelector('link[data-msrit-maplibre]')) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = CDN + ".css";
        link.dataset.msritMaplibre = "true";
        document.head.appendChild(link);
      }
    };
    const init = () => {
      if (cancelled || !mapNode.current || !window.maplibregl) return;
      try {
        const map = new window.maplibregl.Map({
          container: mapNode.current,
          style: "https://tiles.openfreemap.org/styles/liberty",
          center: [START.lng, START.lat],
          zoom: 17.5,
          pitch: 66,
          bearing: -22,
          maxZoom: 20,
          minZoom: 15,
          attributionControl: true,
        });
        mapRef.current = map;
        map.addControl(new window.maplibregl.NavigationControl({ showCompass: true }), "top-right");
        map.on("load", () => {
          if (cancelled) return;
          const style = map.getStyle();
          const sourceId = style.sources?.openmaptiles ? "openmaptiles" : Object.keys(style.sources ?? {}).find((id) => style.sources[id].type === "vector");
          if (sourceId) {
            const sourceLayer = "building";
            try {
              map.addLayer({
                id: "msrit-3d-buildings",
                source: sourceId,
                "source-layer": sourceLayer,
                type: "fill-extrusion",
                minzoom: 15,
                paint: {
                  "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], ["get", "height"], 8], 0, "#c8d2df", 30, "#8da4bd", 90, "#647b96"],
                  "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 8],
                  "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
                  "fill-extrusion-opacity": 0.88,
                },
              });
            } catch (error) {
              console.warn("3D building layer unavailable for this map style", error);
            }
          }
          const droneEl = document.createElement("div");
          droneEl.className = "msrit-drone-marker";
          droneEl.innerHTML = '<span>✦</span><small>YOU</small>';
          droneMarker.current = new window.maplibregl.Marker({ element: droneEl, anchor: "center" })
            .setLngLat([START.lng, START.lat]).addTo(map);
          CHECKPOINTS.forEach((point, index) => {
            const el = document.createElement("div");
            el.className = "msrit-checkpoint-marker";
            el.textContent = String(index + 1);
            const marker = new window.maplibregl.Marker({ element: el, anchor: "center" })
              .setLngLat([point.lng, point.lat]).addTo(map);
            checkpointMarkers.current.push(marker);
          });
          setReady(true);
        });
        map.on("error", (event: any) => {
          if (event?.error && !ready) console.warn("Map tile loading:", event.error.message);
        });
      } catch {
        setMapError("The 3D map could not be initialized. Check your connection and reload.");
      }
    };
    loadCss();
    if (window.maplibregl) {
      init();
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-msrit-maplibre]');
      if (existing) {
        existing.addEventListener("load", init, { once: true });
        existing.addEventListener("error", () => setMapError("Map library failed to load."), { once: true });
      } else {
        const script = document.createElement("script");
        script.src = CDN + ".js";
        script.async = true;
        script.dataset.msritMaplibre = "true";
        script.onload = init;
        script.onerror = () => setMapError("Map library failed to load. Check your connection.");
        document.body.appendChild(script);
      }
    }
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      droneMarker.current = null;
      checkpointMarkers.current = [];
    };
  }, []);

  const reset = useCallback(() => {
    position.current = { lat: START.lat, lng: START.lng };
    droneMarker.current?.setLngLat([START.lng, START.lat]);
    mapRef.current?.easeTo({ center: [START.lng, START.lat], zoom: 17.5, pitch: 66, bearing: -22, duration: 700 });
    setCheckpoint(0);
    setSeconds(0);
    setFinished(false);
    setRunning(false);
    keys.current.clear();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      const pressed = keys.current;
      let north = Number(pressed.has("w") || pressed.has("arrowup")) - Number(pressed.has("s") || pressed.has("arrowdown"));
      let east = Number(pressed.has("d") || pressed.has("arrowright")) - Number(pressed.has("a") || pressed.has("arrowleft"));
      if (north || east) {
        const length = Math.hypot(north, east);
        north /= length;
        east /= length;
        const next = {
          lat: position.current.lat + north * 0.00000115,
          lng: position.current.lng + east * 0.00000122,
        };
        if (next.lat > 13.03215 || next.lat < 13.03035 || next.lng > 77.56635 || next.lng < 77.56485) {
          // Keep the game within the mapped campus play area.
        } else {
          position.current = next;
          droneMarker.current?.setLngLat([next.lng, next.lat]);
          mapRef.current?.easeTo({ center: [next.lng, next.lat], duration: 90, essential: true });
          const target = CHECKPOINTS[checkpoint];
          if (target && Math.hypot((next.lat - target.lat) * 111000, (next.lng - target.lng) * 108000) < 17) {
            const nextCheckpoint = checkpoint + 1;
            if (nextCheckpoint >= CHECKPOINTS.length) {
              setRunning(false);
              setFinished(true);
              setCheckpoint(CHECKPOINTS.length);
              setBest((old) => {
                const value = old === null ? seconds : Math.min(old, seconds);
                try { window.localStorage.setItem("msrit-drone-best-v1", String(value)); } catch {}
                return value;
              });
            } else {
              setCheckpoint(nextCheckpoint);
            }
          }
        }
      }
      frame = window.setTimeout(tick, 50);
    };
    frame = window.setTimeout(tick, 50);
    return () => window.clearTimeout(frame);
  }, [running, checkpoint, seconds]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        if ((event.target as HTMLElement)?.tagName !== "INPUT") event.preventDefault();
        keys.current.add(key);
      }
      if (key === " " && ready) {
        event.preventDefault();
        setRunning((value) => !value);
      }
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", () => keys.current.clear());
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [ready]);

  const hold = (key: string, active: boolean) => {
    if (active) keys.current.add(key);
    else keys.current.delete(key);
  };

  const start = () => {
    if (finished) reset();
    setRunning(true);
  };

  return (
    <section className="space-y-4">
      <div className="apple-card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-apple-border-light p-5 dark:border-apple-border-dark">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-apple-blue">
              <MapPinned className="h-4 w-4" /> MSRIT Flight Simulator
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-neutral-900 dark:text-white">Drone Run</h2>
            <p className="mt-1 max-w-xl text-sm text-apple-subtle-light dark:text-apple-subtle-dark">
              Navigate a 3D map of the real campus and fly through mapped building checkpoints.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-black/[0.04] px-3 py-2 text-sm dark:bg-white/[0.06]">
            <Timer className="h-4 w-4 text-apple-blue" />
            <span className="font-mono font-semibold tabular-nums">{String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}</span>
          </div>
        </div>
        <div className="relative">
          <div ref={mapNode} className="h-[440px] w-full bg-[#dce6ed] sm:h-[540px]" />
          {!ready && !mapError && <div className="absolute inset-0 grid place-items-center bg-black/5 text-sm font-medium text-neutral-700 backdrop-blur-[2px]">Loading MSRIT 3D campus map…</div>}
          {mapError && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-red-600">{mapError}</div>}
          <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-black/65 px-3 py-2 text-xs text-white backdrop-blur">
            <div className="font-semibold">CHECKPOINT {Math.min(checkpoint + 1, CHECKPOINTS.length)} / {CHECKPOINTS.length}</div>
            <div className="mt-0.5 text-white/75">{finished ? "Course completed" : CHECKPOINTS[checkpoint]?.name ?? "Complete"}</div>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/60 px-2.5 py-1.5 text-[10px] text-white/90">
            Building heights and footprints depend on OpenStreetMap coverage.
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="text-xs text-apple-subtle-light dark:text-apple-subtle-dark">
            {finished ? "Course complete — great flying." : ready ? running ? "Flight active · use WASD or the controls" : "Ready when you are" : "Preparing map…"}
            {best !== null && <span className="ml-2">· Best {String(Math.floor(best / 60)).padStart(2, "0")}:{String(best % 60).padStart(2, "0")}</span>}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-apple-border-light px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-black/5 dark:border-apple-border-dark dark:text-white dark:hover:bg-white/10">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button type="button" disabled={!ready} onClick={() => running ? setRunning(false) : start()} className="inline-flex items-center gap-2 rounded-xl bg-apple-blue px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {running ? "Pause" : finished ? "Play again" : "Start flight"}
            </button>
          </div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
        <div className="apple-card p-4">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Flight controls</h3>
          <p className="mt-1 text-xs text-apple-subtle-light dark:text-apple-subtle-dark">Hold a direction to move. Keyboard: WASD or arrow keys.</p>
          <div className="mx-auto mt-4 grid w-fit grid-cols-3 gap-2">
            <span />
            <button aria-label="Fly forward" onPointerDown={() => hold("w", true)} onPointerUp={() => hold("w", false)} onPointerLeave={() => hold("w", false)} className="touch-none rounded-xl bg-black/5 p-3 dark:bg-white/10"><ArrowUp className="h-5 w-5" /></button>
            <span />
            <button aria-label="Fly left" onPointerDown={() => hold("a", true)} onPointerUp={() => hold("a", false)} onPointerLeave={() => hold("a", false)} className="touch-none rounded-xl bg-black/5 p-3 dark:bg-white/10"><ArrowLeft className="h-5 w-5" /></button>
            <button aria-label="Fly backward" onPointerDown={() => hold("s", true)} onPointerUp={() => hold("s", false)} onPointerLeave={() => hold("s", false)} className="touch-none rounded-xl bg-black/5 p-3 dark:bg-white/10"><ArrowDown className="h-5 w-5" /></button>
            <button aria-label="Fly right" onPointerDown={() => hold("d", true)} onPointerUp={() => hold("d", false)} onPointerLeave={() => hold("d", false)} className="touch-none rounded-xl bg-black/5 p-3 dark:bg-white/10"><ArrowRight className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="apple-card p-4">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Campus checkpoints</h3>
          <div className="mt-3 space-y-3">
            {CHECKPOINTS.map((point, index) => (
              <div key={point.name} className="flex items-center gap-3">
                <span className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${index < checkpoint ? "bg-apple-teal text-white" : index === checkpoint ? "bg-apple-blue text-white" : "bg-black/5 text-neutral-500 dark:bg-white/10"}`}>{index < checkpoint ? "✓" : index + 1}</span>
                <div><p className="text-xs font-semibold text-neutral-800 dark:text-white">{point.name}</p><p className="text-[11px] text-apple-subtle-light dark:text-apple-subtle-dark">{point.detail}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style jsx global>{`
        .msrit-drone-marker { width: 42px; height: 42px; border-radius: 50%; background: #0878e8; border: 3px solid white; color: white; display: grid; place-items: center; box-shadow: 0 4px 18px #005bbb88; font-size: 20px; }
        .msrit-drone-marker small { position: absolute; top: 43px; font: 700 9px/1 sans-serif; letter-spacing: .12em; color: white; background: #075eb8; padding: 3px 5px; border-radius: 4px; }
        .msrit-checkpoint-marker { width: 25px; height: 25px; border: 2px solid white; border-radius: 50%; display: grid; place-items: center; background: #ff9f0a; color: #1d1d1f; font: 800 11px sans-serif; box-shadow: 0 2px 10px #0005; }
      `}</style>
    </section>
  );
}
