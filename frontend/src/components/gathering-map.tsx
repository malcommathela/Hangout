"use client";

import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Location01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { hasValidCoordinates } from "@/lib/coordinates";
import { formatCardDate } from "@/lib/format";
import type { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";

interface GatheringMapProps {
  gatherings: Gathering[];
  selectedId: string | null;
  onSelect: (gatheringId: string) => void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isTestMode(): boolean {
  if (process.env.NEXT_PUBLIC_MAPBOX_TEST_MODE === "1") return true;
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("mapboxTestMode") === "1";
}

export function GatheringMap({ gatherings, selectedId, onSelect }: GatheringMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const onSelectRef = useRef(onSelect);
  const [testMode] = useState(() => isTestMode());
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "";
  const [status, setStatus] = useState<"loading" | "ready" | "missing-token" | "error">(() =>
    !testMode && !token ? "missing-token" : "loading",
  );

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const mappable = gatherings.filter(hasValidCoordinates);
  const mappableKey = mappable.map((g) => g.gatheringId).join(",");
  const withoutCoordinates = gatherings.length - mappable.length;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const test = testMode;
    if (!test && !token) {
      return;
    }
    const markers = markersRef.current;
    if (mappable.length === 0) {
      const timer = setTimeout(() => setStatus("ready"), 0);
      return () => clearTimeout(timer);
    }
    let cancelled = false;
    const first = mappable[0];
    let map: mapboxgl.Map;
    try {
      if (!test) mapboxgl.accessToken = token;
      map = new mapboxgl.Map({
        container,
        ...(test ? {} : { style: "mapbox://styles/mapbox/streets-v12" }),
        center: [first.longitude, first.latitude],
        zoom: 12,
        testMode: test,
        fadeDuration: test ? 0 : undefined,
      });
    } catch {
      const timer = setTimeout(() => setStatus("error"), 0);
      return () => clearTimeout(timer);
    }
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: false }), "top-right");
    const onLoad = () => {
      if (!cancelled) setStatus("ready");
    };
    const onError = () => {
      if (!cancelled && !test) setStatus("error");
    };
    map.on("load", onLoad);
    map.on("error", onError);
    const testTimer = test ? setTimeout(onLoad, 0) : undefined;
    return () => {
      cancelled = true;
      if (testTimer) clearTimeout(testTimer);
      map.off("load", onLoad);
      map.off("error", onError);
      for (const marker of markers.values()) marker.remove();
      markers.clear();
      map.remove();
      if (mapRef.current === map) mapRef.current = null;
    };
    // Initialise once with the token/test-mode available at mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || status !== "ready") return;
    const wanted = new Set(mappable.map((g) => g.gatheringId));
    for (const [id, marker] of [...markersRef.current.entries()]) {
      if (!wanted.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    }
    for (const gathering of mappable) {
      if (markersRef.current.has(gathering.gatheringId)) continue;
      const element = document.createElement("button");
      element.type = "button";
      element.className = "hh-gathering-marker";
      element.dataset.gatheringId = gathering.gatheringId;
      element.dataset.testid = `map-marker-${gathering.gatheringId}`;
      element.setAttribute("aria-label", `Show ${gathering.title}`);
      element.setAttribute("aria-pressed", "false");
      element.innerHTML = '<span class="hh-gathering-marker-dot" aria-hidden="true"></span>';
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(gathering.gatheringId);
      });
      const popup = new mapboxgl.Popup({ offset: 18, closeButton: true, closeOnClick: false }).setHTML(
        `<div class="hh-map-popup"><p class="hh-map-popup-title">${escapeHtml(gathering.title)}</p><p>${escapeHtml(formatCardDate(gathering.startTime))}</p><p>${escapeHtml(gathering.venueName)}, ${escapeHtml(gathering.city)}</p><a href="/gatherings/${encodeURIComponent(gathering.gatheringId)}">View gathering</a></div>`,
      );
      const marker = new mapboxgl.Marker({ element })
        .setLngLat([gathering.longitude, gathering.latitude])
        .setPopup(popup)
        .addTo(map);
      markersRef.current.set(gathering.gatheringId, marker);
    }
    if (mappable.length === 1) {
      const only = mappable[0];
      map.flyTo({ center: [only.longitude, only.latitude], zoom: Math.max(map.getZoom(), 12), duration: 0 });
    } else if (mappable.length > 1) {
      const bounds = new mapboxgl.LngLatBounds();
      for (const gathering of mappable) bounds.extend([gathering.longitude, gathering.latitude]);
      map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mappableKey, status]);

  useEffect(() => {
    for (const [id, marker] of markersRef.current.entries()) {
      const element = marker.getElement();
      const selected = id === selectedId;
      element.dataset.selected = selected ? "true" : "false";
      element.setAttribute("aria-pressed", selected ? "true" : "false");
      element.classList.toggle("hh-gathering-marker-selected", selected);
    }
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const gathering = mappable.find((g) => g.gatheringId === selectedId);
    if (!gathering) return;
    map.flyTo({
      center: [gathering.longitude, gathering.latitude],
      zoom: Math.max(map.getZoom(), 12),
      duration: testMode ? 0 : 600,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, status]);

  if (status === "missing-token") {
    return (
      <div
        data-testid="gathering-map"
        data-map-status="missing-token"
        role="status"
        className="flex h-[320px] flex-col items-center justify-center rounded-xl border border-line bg-mist px-6 text-center sm:h-[420px]"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-white text-terracotta">
          <HugeiconsIcon icon={Location01Icon} size={26} />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold text-ink">Map is not configured yet</h2>
        <p className="mt-2 max-w-[420px] text-sm leading-6 text-muted-text">
          The map preview needs a public Mapbox token. Your gatherings are still listed below.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        ref={containerRef}
        data-testid="gathering-map"
        data-map-status={status}
        data-map-test-mode={testMode ? "true" : "false"}
        data-marker-count={mappable.length}
        role="application"
        aria-label="Map of gatherings"
        className={cn(
          "relative h-[320px] w-full overflow-hidden rounded-xl border border-line bg-mist sm:h-[420px] lg:h-[500px]",
          status === "loading" && "animate-pulse",
        )}
      />
      {status === "error" && (
        <p role="alert" className="mt-3 rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
          The map could not be loaded. The gathering list below still works.
        </p>
      )}
      {withoutCoordinates > 0 && (
        <p className="mt-3 text-sm text-muted-text" data-testid="map-missing-coordinates-note">
          {withoutCoordinates} gathering{withoutCoordinates === 1 ? "" : "s"} without a map location{" "}
          {withoutCoordinates === 1 ? "is" : "are"} shown in the list only.
        </p>
      )}
    </div>
  );
}
