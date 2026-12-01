import type { GpsCoordinates, LeafScanRecord, ScanStatus, SeverityLevel } from "./scan-types";

export interface PiStatusResponse {
  connected: boolean;
  cameraReady: boolean;
  gpsAvailable: boolean;
  modelReady: boolean;
  gps: GpsCoordinates | null;
  modelName?: string;
}

export async function fetchPiStatus(baseUrl: string): Promise<PiStatusResponse> {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  if (!clean) {
    return { connected: false, cameraReady: false, gpsAvailable: false, modelReady: false, gps: null };
  }
  try {
    const res = await fetch(`${clean}/api/status`, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("Status unavailable");
    const raw = (await res.json()) as Record<string, unknown>;
    const lat = typeof raw["lat"] === "number" ? raw["lat"] : typeof raw["latitude"] === "number" ? raw["latitude"] : null;
    const lng = typeof raw["lng"] === "number" ? raw["lng"] : typeof raw["longitude"] === "number" ? raw["longitude"] : null;
    return {
      connected: true,
      cameraReady: Boolean(raw["camera_ready"] ?? raw["camera"] ?? true),
      gpsAvailable: Boolean(raw["gps_ready"] ?? raw["gps"] ?? (lat !== null && lng !== null)),
      modelReady: Boolean(raw["model_ready"] ?? raw["model"] ?? true),
      gps: lat !== null && lng !== null ? { lat, lng } : null,
      modelName: typeof raw["model_name"] === "string" ? raw["model_name"] : "Raspberry Pi Edge Model",
    };
  } catch {
    return { connected: false, cameraReady: false, gpsAvailable: false, modelReady: false, gps: null };
  }
}

export async function diagnoseViaPi(
  baseUrl: string,
  fileBlob: Blob,
  imagePreviewUrl: string,
): Promise<LeafScanRecord | null> {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  if (!clean) return null;
  try {
    const form = new FormData();
    form.append("image", fileBlob, "leaf.jpg");
    const res = await fetch(`${clean}/diagnose`, {
      method: "POST",
      body: form,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) return null;
    const raw = (await res.json()) as Record<string, unknown>;
    return normalizePiPayload(raw, clean, imagePreviewUrl, "raspberry-pi");
  } catch {
    return null;
  }
}

export async function captureViaPi(baseUrl: string): Promise<LeafScanRecord | null> {
  const clean = baseUrl.trim().replace(/\/+$/, "");
  if (!clean) return null;
  try {
    const res = await fetch(`${clean}/capture`, {
      method: "POST",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) return null;
    const raw = (await res.json()) as Record<string, unknown>;
    return normalizePiPayload(raw, clean, "", "raspberry-pi");
  } catch {
    return null;
  }
}

function normalizePiPayload(
  raw: Record<string, unknown>,
  baseUrl: string,
  fallbackImage: string,
  source: LeafScanRecord["source"],
): LeafScanRecord {
  const disease = String(raw["disease"] ?? raw["prediction"] ?? raw["label"] ?? "Unknown Classification");
  const confidence = Number(raw["confidence"] ?? 0);
  const isHealthy = disease.toLowerCase().includes("healthy");
  const status: ScanStatus =
    raw["status"] === "healthy" || raw["status"] === "diseased" || raw["status"] === "uncertain"
      ? raw["status"]
      : confidence < 60
        ? "uncertain"
        : isHealthy
          ? "healthy"
          : "diseased";
  const severity = (raw["severity"] as SeverityLevel | undefined) ?? (isHealthy ? "None" : "Moderate");
  const imagePath = typeof raw["image"] === "string" ? `${baseUrl}/uploads/${raw["image"]}` : fallbackImage;
  const lat = typeof raw["lat"] === "number" ? raw["lat"] : null;
  const lng = typeof raw["lng"] === "number" ? raw["lng"] : null;
  return {
    id: `pi-${Date.now()}`,
    disease,
    crop: String(raw["crop"] ?? "Field Leaf"),
    status,
    confidence: confidence <= 1 && confidence > 0 ? Math.round(confidence * 1000) / 10 : Math.round(confidence * 10) / 10,
    severity,
    summary: String(raw["summary"] ?? "Captured and classified on Raspberry Pi edge node."),
    imageUrl: imagePath,
    alternatives: Array.isArray(raw["alternatives"])
      ? (raw["alternatives"] as Array<{ label: string; confidence: number }>).slice(0, 3)
      : [],
    treatments: Array.isArray(raw["treatments"]) ? (raw["treatments"] as string[]) : [],
    preventions: Array.isArray(raw["preventions"]) ? (raw["preventions"] as string[]) : [],
    timestamp: typeof raw["timestamp"] === "string" ? raw["timestamp"] : new Date().toISOString(),
    gps: lat !== null && lng !== null ? { lat, lng } : null,
    source,
  };
}

export async function compressImageToDataUrl(
  source: File | Blob | HTMLVideoElement | HTMLImageElement,
  maxEdge = 1024,
  quality = 0.85,
): Promise<string> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  let width = 0;
  let height = 0;
  let drawable: CanvasImageSource;

  if (source instanceof HTMLVideoElement) {
    width = source.videoWidth || 1280;
    height = source.videoHeight || 720;
    drawable = source;
  } else if (source instanceof HTMLImageElement) {
    width = source.naturalWidth || 1024;
    height = source.naturalHeight || 1024;
    drawable = source;
  } else {
    const objectUrl = URL.createObjectURL(source);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not read the selected image."));
        el.src = objectUrl;
      });
      width = img.naturalWidth;
      height = img.naturalHeight;
      drawable = img;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const scale = Math.min(1, maxEdge / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  ctx.drawImage(drawable, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}