import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDeviceStatus } from "@/lib/use-device-status";

function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="2" y="2" width="28" height="28" rx="8" className="fill-primary/15 stroke-primary/50" strokeWidth="1.25" />
      <path
        d="M9.5 22.5C9.5 14.5 15.5 9.5 23 9.5C23 17 18 22.5 9.5 22.5Z"
        className="fill-primary/25 stroke-primary"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M9.5 22.5L19 13" className="stroke-primary" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="21.5" cy="10.5" r="1.5" className="fill-primary" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const { status, checkingPi, checkPiConnection, requestBrowserGps } = useDeviceStatus();
  const [piInput, setPiInput] = useState(status.piUrl);

  const handleConnectPi = async (e: React.FormEvent) => {
    e.preventDefault();
    await checkPiConnection(piInput);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex min-w-0 items-center gap-2 text-foreground transition-opacity hover:opacity-90 sm:gap-2.5">
          <BrandMark />
          <span className="truncate font-display text-sm font-semibold tracking-tight sm:text-lg">
            Disease Leaf Classifier
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          <Link
            to="/scan"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              pathname === "/scan" ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-secondary hover:text-foreground"
            }`}
          >
            Scan
          </Link>
          <Link
            to="/history"
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              pathname === "/history" ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-secondary hover:text-foreground"
            }`}
          >
            History
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50"
              >
                <span
                  className={`h-2 w-2 rounded-full ${status.modelReady ? "bg-primary animate-node-pulse" : "bg-status-mild"}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Device Status</span>
                <span className="whitespace-nowrap font-mono text-[11px] text-primary">
                  {status.piConnected ? "Pi Live" : "Edge Ready"}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 border-border bg-popover p-4 text-popover-foreground shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-sm font-semibold">Edge Device Telemetry</p>
                <span className="font-mono text-[11px] text-primary">
                  {status.piConnected ? "RASPBERRY PI" : "BUILT-IN AI"}
                </span>
              </div>
              <dl className="space-y-2 border-y border-border py-3 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Raspberry Pi Node</dt>
                  <dd className="font-mono text-foreground">{status.piConnected ? "Connected" : "Standalone Mode"}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Camera Sensor</dt>
                  <dd className="font-mono text-foreground">{status.cameraReady ? "Detected" : "Upload Ready"}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">GPS Module</dt>
                  <dd className="font-mono text-foreground">
                    {status.gpsCoords ? "Locked" : status.gpsAvailable ? "Available" : "Standby"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">AI Model</dt>
                  <dd className="font-mono text-primary">{status.modelReady ? "Ready" : "Loading"}</dd>
                </div>
              </dl>

              <form onSubmit={handleConnectPi} className="mt-3 space-y-2">
                <label htmlFor="pi-url-input" className="block text-xs text-muted-foreground">
                  Optional Raspberry Pi Flask URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="pi-url-input"
                    type="url"
                    value={piInput}
                    onChange={(e) => setPiInput(e.target.value)}
                    placeholder="http://192.168.1.42:5000"
                    className="h-8 flex-1 rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                  />
                  <Button type="submit" size="sm" disabled={checkingPi} className="h-8 px-3 text-xs">
                    {checkingPi ? "..." : "Link"}
                  </Button>
                </div>
              </form>

              {status.gpsAvailable && !status.gpsCoords && (
                <button
                  type="button"
                  onClick={requestBrowserGps}
                  className="mt-2.5 text-xs font-medium text-primary hover:underline"
                >
                  Enable GPS field tagging
                </button>
              )}
            </PopoverContent>
          </Popover>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border text-foreground md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav aria-label="Mobile" className="border-t border-border bg-surface px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
            >
              Home
            </Link>
            <Link
              to="/scan"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
            >
              Scan Leaf
            </Link>
            <Link
              to="/history"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
            >
              Scan History
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}