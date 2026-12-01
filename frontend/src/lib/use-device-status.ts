import { useCallback, useEffect, useState } from "react";
import { fetchPiStatus } from "./pi-client";
import { type DeviceStatusSnapshot, loadPiEndpoint, savePiEndpoint } from "./scan-types";

const DEFAULT_STATUS: DeviceStatusSnapshot = {
  mode: "edge-ai",
  piConnected: false,
  piUrl: "",
  cameraReady: false,
  gpsAvailable: false,
  gpsCoords: null,
  modelReady: true,
  modelName: "Edge Vision AI",
};

export function useDeviceStatus() {
  const [status, setStatus] = useState<DeviceStatusSnapshot>(DEFAULT_STATUS);
  const [checkingPi, setCheckingPi] = useState(false);

  const refreshBrowserSensors = useCallback(async () => {
    let cameraReady = false;
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        cameraReady = devices.some((d) => d.kind === "videoinput");
      } catch {
        cameraReady = Boolean(navigator.mediaDevices?.getUserMedia);
      }
    }
    const hasGeo = typeof navigator !== "undefined" && "geolocation" in navigator;
    setStatus((prev) => ({
      ...prev,
      cameraReady: prev.piConnected ? prev.cameraReady : cameraReady,
      gpsAvailable: prev.piConnected ? prev.gpsAvailable : hasGeo,
    }));
  }, []);

  const requestBrowserGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus((prev) => ({
          ...prev,
          gpsAvailable: true,
          gpsCoords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        }));
      },
      () => {
        setStatus((prev) => ({ ...prev, gpsCoords: null }));
      },
      { enableHighAccuracy: false, timeout: 6000 },
    );
  }, []);

  const checkPiConnection = useCallback(async (url: string) => {
    const clean = url.trim().replace(/\/+$/, "");
    savePiEndpoint(clean);
    if (!clean) {
      setStatus((prev) => ({
        ...prev,
        mode: "edge-ai",
        piConnected: false,
        piUrl: "",
        modelReady: true,
        modelName: "Edge Vision AI",
      }));
      return false;
    }
    setCheckingPi(true);
    const res = await fetchPiStatus(clean);
    setCheckingPi(false);
    setStatus((prev) => ({
      ...prev,
      mode: res.connected ? "raspberry-pi" : "edge-ai",
      piConnected: res.connected,
      piUrl: clean,
      cameraReady: res.connected ? res.cameraReady : prev.cameraReady,
      gpsAvailable: res.connected ? res.gpsAvailable : prev.gpsAvailable,
      gpsCoords: res.connected ? res.gps : prev.gpsCoords,
      modelReady: res.connected ? res.modelReady : true,
      modelName: res.connected ? (res.modelName ?? "Raspberry Pi Edge Model") : "Edge Vision AI",
    }));
    return res.connected;
  }, []);

  useEffect(() => {
    void refreshBrowserSensors();
    const savedUrl = loadPiEndpoint();
    if (savedUrl) {
      void checkPiConnection(savedUrl);
    }
  }, [refreshBrowserSensors, checkPiConnection]);

  return { status, checkingPi, checkPiConnection, requestBrowserGps, refreshBrowserSensors };
}