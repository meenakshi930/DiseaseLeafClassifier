import sampleBlightLeaf from "@/assets/sample-blight-leaf.jpg";
import sampleHealthyLeaf from "@/assets/sample-healthy-leaf.jpg";
import sampleRustLeaf from "@/assets/sample-rust-leaf.jpg";
import sampleUncertainLeaf from "@/assets/sample-uncertain-leaf.jpg";

export type ScanStatus = "healthy" | "diseased" | "uncertain";
export type SeverityLevel = "None" | "Mild" | "Moderate" | "Severe" | "Uncertain";

export interface AlternativePrediction {
  label: string;
  confidence: number;
}

export interface GpsCoordinates {
  lat: number;
  lng: number;
}

export interface LeafScanRecord {
  id: string;
  disease: string;
  crop: string;
  status: ScanStatus;
  confidence: number;
  severity: SeverityLevel;
  summary: string;
  imageUrl: string;
  alternatives: AlternativePrediction[];
  treatments: string[];
  preventions: string[];
  timestamp: string;
  gps: GpsCoordinates | null;
  source: "camera" | "upload" | "raspberry-pi";
}

export interface ScanStats {
  total: number;
  healthy: number;
  diseased: number;
  uncertain: number;
}

export interface DeviceStatusSnapshot {
  mode: "edge-ai" | "raspberry-pi";
  piConnected: boolean;
  piUrl: string;
  cameraReady: boolean;
  gpsAvailable: boolean;
  gpsCoords: GpsCoordinates | null;
  modelReady: boolean;
  modelName: string;
}

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function validateLeafFile(file: { type: string; size: number; name?: string }): string | null {
  const hasAllowedMime = ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number]);
  const hasAllowedExt = file.type === "" && Boolean(file.name && ALLOWED_IMAGE_EXT.test(file.name));
  if (!hasAllowedMime && !hasAllowedExt) {
    return "Unsupported format. Please choose a JPG, PNG, or WebP leaf photo.";
  }
  if (file.size <= 0) {
    return "The selected file is empty. Please pick a valid leaf image.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image exceeds the 10 MB limit. Choose a smaller photo.";
  }
  return null;
}

export function computeScanStats(scans: readonly LeafScanRecord[]): ScanStats {
  let healthy = 0;
  let diseased = 0;
  let uncertain = 0;
  for (const scan of scans) {
    if (scan.status === "healthy") healthy += 1;
    else if (scan.status === "diseased") diseased += 1;
    else uncertain += 1;
  }
  return { total: scans.length, healthy, diseased, uncertain };
}

export function buildMapLink(gps: GpsCoordinates): string {
  return `https://www.google.com/maps?q=${gps.lat.toFixed(6)},${gps.lng.toFixed(6)}`;
}

export function formatCoordinates(gps: GpsCoordinates): string {
  const latDir = gps.lat >= 0 ? "N" : "S";
  const lngDir = gps.lng >= 0 ? "E" : "W";
  return `${Math.abs(gps.lat).toFixed(4)}° ${latDir}, ${Math.abs(gps.lng).toFixed(4)}° ${lngDir}`;
}

export const SAMPLE_SCANS: LeafScanRecord[] = [
  { id: "scan-blight-01", disease: "Tomato Early Blight", crop: "Tomato", status: "diseased", confidence: 94.2, severity: "Moderate", summary: "Concentric dark brown target lesions with narrow chlorotic halos on mature foliage indicate Alternaria solani.", imageUrl: sampleBlightLeaf, alternatives: [{ label: "Tomato Septoria Leaf Spot", confidence: 3.8 }, { label: "Tomato Late Blight", confidence: 1.5 }, { label: "Healthy Tomato Leaf", confidence: 0.5 }], treatments: ["Prune and remove heavily spotted lower leaves away from the crop bed to slow spore spread.", "Apply a copper-based or chlorothalonil fungicide labeled for Alternaria solani in early morning.", "Switch from overhead watering to drip irrigation so leaf surfaces stay dry overnight."], preventions: ["Rotate solanaceous crops on a 3-year cycle to reduce overwintering fungal spores in soil.", "Mulch around plant bases to block rain-splash transmission from soil onto lower leaves.", "Space plants for steady airflow and inspect lower foliage weekly after humid nights."], timestamp: "2026-11-30T08:42:00Z", gps: { lat: 38.5449, lng: -121.7405 }, source: "raspberry-pi" },
  { id: "scan-healthy-02", disease: "Healthy Tomato Foliage", crop: "Tomato", status: "healthy", confidence: 97.6, severity: "None", summary: "Uniform deep chlorophyll coloration and intact leaf venation show no fungal, bacterial, or viral lesions.", imageUrl: sampleHealthyLeaf, alternatives: [{ label: "Early Nitrogen Deficiency", confidence: 1.4 }, { label: "Mild Heat Stress", confidence: 0.7 }, { label: "Tomato Target Spot", confidence: 0.3 }], treatments: ["No disease intervention required; maintain current irrigation and nutrient schedule."], preventions: ["Continue weekly field scouting on lower canopy leaves after rainfall or heavy dew.", "Sanitize pruning shears between rows to keep healthy plots isolated."], timestamp: "2026-11-29T16:15:00Z", gps: { lat: 38.5461, lng: -121.7382 }, source: "camera" },
  { id: "scan-rust-03", disease: "Maize Common Rust", crop: "Corn / Maize", status: "diseased", confidence: 91.4, severity: "Severe", summary: "Dense cinnamon-brown uredinia pustules erupting along parallel leaf veins are characteristic of Puccinia sorghi.", imageUrl: sampleRustLeaf, alternatives: [{ label: "Maize Southern Rust", confidence: 6.1 }, { label: "Gray Leaf Spot", confidence: 1.8 }, { label: "Healthy Maize Leaf", confidence: 0.7 }], treatments: ["Consult local agronomy thresholds and apply a foliar strobilurin or triazole fungicide if pustules cover upper canopy before tasseling.", "Prioritize early-stage rows where yield protection impact is highest."], preventions: ["Select rust-resistant maize hybrids for upcoming planting cycles.", "Avoid late planting dates when wind-borne rust inoculum peaks across the region."], timestamp: "2026-11-28T11:20:00Z", gps: { lat: 41.5868, lng: -93.625 }, source: "raspberry-pi" },
  { id: "scan-uncertain-04", disease: "Early Chlorosis — Uncertain", crop: "Bell Pepper", status: "uncertain", confidence: 58.3, severity: "Uncertain", summary: "Mild apical yellowing with surface moisture could reflect early nutrient leaching or initial bacterial spot; rescan in dry, even light.", imageUrl: sampleUncertainLeaf, alternatives: [{ label: "Magnesium Deficiency", confidence: 24.1 }, { label: "Pepper Bacterial Spot", confidence: 12.6 }, { label: "Healthy Pepper Leaf", confidence: 5.0 }], treatments: ["Retake a close-up scan after droplets dry in indirect daylight before applying chemical sprays.", "Inspect the underside of the leaf for water-soaked lesions or insect feeding."], preventions: ["Check soil pH and root-zone drainage to rule out micronutrient lockup.", "Avoid working wet foliage to prevent mechanical spread if bacteria are present."], timestamp: "2026-11-27T09:05:00Z", gps: null, source: "upload" },
];

const SCANS_STORAGE_KEY = "dlc_scans_v1";
const PI_URL_STORAGE_KEY = "dlc_pi_url_v1";

export function loadStoredScans(storage?: Pick<Storage, "getItem">): LeafScanRecord[] {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!store) return SAMPLE_SCANS;
  const raw = store.getItem(SCANS_STORAGE_KEY);
  if (raw === null) return SAMPLE_SCANS;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LeafScanRecord[]) : SAMPLE_SCANS;
  } catch {
    return SAMPLE_SCANS;
  }
}

export function persistScans(scans: LeafScanRecord[], storage?: Pick<Storage, "setItem">): void {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(SCANS_STORAGE_KEY, JSON.stringify(scans));
  } catch {
    // Trim large base64 images on older entries if storage quota is exceeded
    const trimmed = scans.slice(0, 12);
    store.setItem(SCANS_STORAGE_KEY, JSON.stringify(trimmed));
  }
}

export function saveNewScan(scan: LeafScanRecord, storage?: Pick<Storage, "getItem" | "setItem">): LeafScanRecord[] {
  const existing = loadStoredScans(storage);
  const next = [scan, ...existing.filter((item) => item.id !== scan.id)];
  persistScans(next, storage);
  return next;
}

export function loadPiEndpoint(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(PI_URL_STORAGE_KEY) ?? "";
}

export function savePiEndpoint(url: string): void {
  if (typeof window === "undefined") return;
  const cleaned = url.trim().replace(/\/+$/, "");
  if (cleaned) window.localStorage.setItem(PI_URL_STORAGE_KEY, cleaned);
  else window.localStorage.removeItem(PI_URL_STORAGE_KEY);
}