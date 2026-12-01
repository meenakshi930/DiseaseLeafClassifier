import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Cpu, MapPin, Radio, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CameraScanner } from "@/components/CameraScanner";
import { LeafUploader } from "@/components/LeafUploader";
import { diagnoseLeafFn } from "@/lib/diagnose.functions";
import { captureViaPi, diagnoseViaPi } from "@/lib/pi-client";
import { formatCoordinates, type LeafScanRecord, saveNewScan } from "@/lib/scan-types";
import { useDeviceStatus } from "@/lib/use-device-status";

export const Route = createFileRoute("/scan")({
  head: () => ({
    meta: [
      { title: "Scan a Leaf — Disease Leaf Classifier" },
      {
        name: "description",
        content: "Capture a leaf with your camera or upload a close-up photo for instant edge AI disease classification.",
      },
      { property: "og:title", content: "Scan a Leaf — Disease Leaf Classifier" },
      {
        property: "og:description",
        content: "Capture a leaf with your camera or upload a close-up photo for instant edge AI disease classification.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ScanPage,
});

function ScanPage() {
  const navigate = useNavigate();
  const runDiagnosis = useServerFn(diagnoseLeafFn);
  const { status, requestBrowserGps } = useDeviceStatus();
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const finalizeAndOpen = (record: LeafScanRecord) => {
    saveNewScan(record);
    void navigate({ to: "/result/$scanId", params: { scanId: record.id } });
  };

  const analyzeDataUrl = async (
    dataUrl: string,
    source: "camera" | "upload" | "raspberry-pi",
    rawFile?: File,
  ) => {
    setIsAnalyzing(true);
    try {
      if (status.piConnected && rawFile) {
        const piRecord = await diagnoseViaPi(status.piUrl, rawFile, dataUrl);
        if (piRecord) {
          finalizeAndOpen(piRecord);
          return;
        }
      }

      const res = await runDiagnosis({ data: { imageDataUrl: dataUrl } });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      const record: LeafScanRecord = {
        id: `scan-${Date.now()}`,
        disease: res.diagnosis.disease,
        crop: res.diagnosis.crop,
        status: res.diagnosis.status,
        confidence: res.diagnosis.confidence,
        severity: res.diagnosis.severity,
        summary: res.diagnosis.summary,
        imageUrl: dataUrl,
        alternatives: res.diagnosis.alternatives,
        treatments: res.diagnosis.treatments,
        preventions: res.diagnosis.preventions,
        timestamp: new Date().toISOString(),
        gps: status.gpsCoords,
        source,
      };
      finalizeAndOpen(record);
    } catch {
      toast.error("Could not analyze the leaf right now. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePiCapture = async () => {
    setIsAnalyzing(true);
    try {
      const record = await captureViaPi(status.piUrl);
      if (!record) {
        toast.error("Raspberry Pi capture did not return a diagnosis.");
        return;
      }
      finalizeAndOpen(record);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="atmospheric-glow py-10 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">
            Leaf Scan Workspace
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Capture a live leaf frame or upload a clear photo. Our vision model detects plant stress, grades severity, and prepares actionable field guidance.
          </p>
        </div>

        <section aria-label="Device Integration Status" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
            <Radio className={`h-4 w-4 shrink-0 ${status.piConnected ? "text-primary" : "text-muted-foreground"}`} />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Raspberry Pi</p>
              <p className="truncate text-sm font-medium text-foreground">
                {status.piConnected ? "Connected" : "Edge Standalone"}
              </p>
            </div>
          </div>

          <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
            <Video className={`h-4 w-4 shrink-0 ${status.cameraReady ? "text-primary" : "text-muted-foreground"}`} />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Camera</p>
              <p className="truncate text-sm font-medium text-foreground">
                {status.cameraReady ? "Sensor Ready" : "Upload / Sample"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={requestBrowserGps}
            className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:border-primary/40"
          >
            <MapPin className={`h-4 w-4 shrink-0 ${status.gpsCoords ? "text-primary" : "text-muted-foreground"}`} />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">GPS Tagging</p>
              <p className="truncate text-sm font-medium text-foreground">
                {status.gpsCoords ? formatCoordinates(status.gpsCoords) : status.gpsAvailable ? "Tap to lock GPS" : "Unavailable"}
              </p>
            </div>
          </button>

          <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-3">
            <Cpu className={`h-4 w-4 shrink-0 ${status.modelReady ? "text-primary" : "text-status-mild"}`} />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">AI Model</p>
              <p className="truncate text-sm font-medium text-primary">
                {status.modelReady ? "Ready" : "Initializing"}
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <CameraScanner
            isAnalyzing={isAnalyzing}
            piConnected={status.piConnected}
            onCaptureDataUrl={(dataUrl, source) => analyzeDataUrl(dataUrl, source)}
            onCaptureViaPi={handlePiCapture}
          />
          <LeafUploader
            isAnalyzing={isAnalyzing}
            onAnalyzeFile={(dataUrl, rawFile) => analyzeDataUrl(dataUrl, "upload", rawFile)}
          />
        </div>
      </div>
    </div>
  );
}