import { Camera, CameraOff, RefreshCw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import sampleBlightLeaf from "@/assets/sample-blight-leaf.jpg";
import { Button } from "@/components/ui/button";
import { compressImageToDataUrl } from "@/lib/pi-client";

interface CameraScannerProps {
  isAnalyzing: boolean;
  piConnected: boolean;
  onCaptureDataUrl: (dataUrl: string, source: "camera" | "raspberry-pi") => Promise<void>;
  onCaptureViaPi: () => Promise<void>;
}

type CameraState = "idle" | "starting" | "live" | "unavailable";

export function CameraScanner({
  isAnalyzing,
  piConnected,
  onCaptureDataUrl,
  onCaptureViaPi,
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camState, setCamState] = useState<CameraState>("idle");
  const [statusMessage, setStatusMessage] = useState("Camera ready to activate");
  const [usingSampleFrame, setUsingSampleFrame] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCamState("unavailable");
      setStatusMessage("No live camera detected in this browser");
      return;
    }
    stopCamera();
    setUsingSampleFrame(false);
    setCamState("starting");
    setStatusMessage("Initializing optical sensor...");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamState("live");
      setStatusMessage("Live feed active — hold a single leaf inside the frame");
    } catch {
      setCamState("unavailable");
      setStatusMessage("Camera permission unavailable — use sample leaf or upload a photo");
    }
  }, [stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const handleCapture = async () => {
    if (piConnected) {
      await onCaptureViaPi();
      return;
    }
    if (camState === "live" && videoRef.current) {
      const dataUrl = await compressImageToDataUrl(videoRef.current, 1024, 0.88);
      await onCaptureDataUrl(dataUrl, "camera");
      return;
    }
    if (usingSampleFrame) {
      const response = await fetch(sampleBlightLeaf);
      const blob = await response.blob();
      const dataUrl = await compressImageToDataUrl(blob, 1024, 0.88);
      await onCaptureDataUrl(dataUrl, "camera");
    }
  };

  const indicatorText = piConnected
    ? "Pi Camera Linked"
    : camState === "live"
      ? "Camera Live"
      : usingSampleFrame
        ? "Sample Feed Ready"
        : camState === "unavailable"
          ? "Camera Offline"
          : "Camera Standby";

  const canCapture = !isAnalyzing && (piConnected || camState === "live" || usingSampleFrame);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">Camera Scan</h2>
          <p className="text-sm text-muted-foreground">{isAnalyzing ? "Running edge leaf pathology inference..." : statusMessage}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-foreground">
          <span
            className={`h-2 w-2 rounded-full ${
              piConnected || camState === "live"
                ? "bg-primary animate-node-pulse"
                : usingSampleFrame
                  ? "bg-status-mild"
                  : "bg-muted-foreground"
            }`}
            aria-hidden="true"
          />
          {indicatorText}
        </span>
      </div>

      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-primary/25 bg-background">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover ${camState === "live" ? "block" : "hidden"}`}
        />

        {usingSampleFrame && camState !== "live" && (
          <img
            src={sampleBlightLeaf}
            alt="Sample tomato leaf positioned inside scanner viewfinder"
            width={1024}
            height={1024}
            className="h-full w-full object-cover"
          />
        )}

        {camState !== "live" && !usingSampleFrame && (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary">
              {camState === "unavailable" ? <CameraOff className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
            </div>
            <div className="max-w-xs space-y-1">
              <p className="text-sm font-medium text-foreground">
                {camState === "unavailable" ? "Browser camera unavailable" : "Point camera at a single leaf"}
              </p>
              <p className="text-xs text-muted-foreground">
                Activate your device camera for live field scanning, or load a specimen frame to preview capture.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" onClick={startCamera} disabled={camState === "starting" || isAnalyzing} size="sm">
                <Camera className="h-4 w-4" />
                {camState === "starting" ? "Starting..." : "Enable Camera"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isAnalyzing}
                onClick={() => {
                  setUsingSampleFrame(true);
                  setStatusMessage("Sample crop leaf loaded — click Capture Leaf to analyze");
                }}
              >
                <Sparkles className="h-4 w-4" />
                Load Sample Leaf
              </Button>
            </div>
          </div>
        )}

        {(camState === "live" || usingSampleFrame || isAnalyzing) && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="animate-reticle-lock absolute inset-6 sm:inset-8">
              <span className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-primary" />
              <span className="absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2 border-primary" />
              <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-primary" />
              <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-primary" />
            </div>
            <div className="animate-scan-sweep absolute inset-x-6 top-6 h-14 bg-gradient-to-b from-primary/40 via-primary/10 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between font-mono text-[11px] text-foreground/90">
              <span className="rounded bg-background/75 px-2 py-0.5 backdrop-blur-sm">
                {isAnalyzing ? "INFERENCE IN PROGRESS" : "AUTO-FOCUS LOCKED"}
              </span>
              <span className="rounded bg-background/75 px-2 py-0.5 text-primary backdrop-blur-sm">
                1024px · RGB
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          onClick={handleCapture}
          disabled={!canCapture}
          className="flex-1 rounded-full py-5 font-semibold sm:flex-initial sm:px-7"
        >
          <Camera className="h-4 w-4" />
          {isAnalyzing ? "Analyzing Leaf..." : "Capture Leaf"}
        </Button>

        {(camState === "live" || usingSampleFrame) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isAnalyzing}
            onClick={() => {
              stopCamera();
              setUsingSampleFrame(false);
              setCamState("idle");
              setStatusMessage("Camera ready to activate");
            }}
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reset Viewfinder
          </Button>
        )}
      </div>
    </section>
  );
}