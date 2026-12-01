import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, ScanLine, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  buildMapLink,
  computeScanStats,
  formatCoordinates,
  type LeafScanRecord,
  loadStoredScans,
  persistScans,
  type SeverityLevel,
} from "@/lib/scan-types";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "Scan History Archive — Disease Leaf Classifier" },
      {
        name: "description",
        content: "Review archived crop leaf scans, healthy vs. diseased counts, confidence scores, and GPS locations.",
      },
      { property: "og:title", content: "Scan History Archive — Disease Leaf Classifier" },
      {
        property: "og:description",
        content: "Review archived crop leaf scans, healthy vs. diseased counts, confidence scores, and GPS locations.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HistoryPage,
});

function severityDotColor(severity: SeverityLevel): string {
  switch (severity) {
    case "None":
      return "bg-status-healthy";
    case "Mild":
      return "bg-status-mild";
    case "Moderate":
      return "bg-status-moderate";
    case "Severe":
      return "bg-status-severe";
    case "Uncertain":
      return "bg-status-uncertain";
  }
}

function HistoryPage() {
  const [scans, setScans] = useState<LeafScanRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setScans(loadStoredScans());
    setHydrated(true);
  }, []);

  const stats = computeScanStats(scans);

  const handleRemove = (id: string) => {
    const next = scans.filter((item) => item.id !== id);
    setScans(next);
    persistScans(next);
  };

  return (
    <div className="atmospheric-glow py-10 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-4xl font-bold text-foreground sm:text-5xl">Scan Archive</h1>
            <p className="max-w-xl text-base text-muted-foreground">
              Every field capture and uploaded leaf report stored in one timeline for seasonal crop tracking.
            </p>
          </div>
          <Link
            to="/scan"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ScanLine className="h-4 w-4" />
            New Leaf Scan
          </Link>
        </div>

        <section aria-label="Archive Summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Total Scans</p>
            <p className="mt-2 font-display text-4xl font-bold text-foreground">{hydrated ? stats.total : "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-status-healthy">Healthy Leaves</p>
            <p className="mt-2 font-display text-4xl font-bold text-status-healthy">{hydrated ? stats.healthy : "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-status-severe">Diseased Leaves</p>
            <p className="mt-2 font-display text-4xl font-bold text-status-severe">{hydrated ? stats.diseased : "—"}</p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-status-uncertain">Uncertain</p>
            <p className="mt-2 font-display text-4xl font-bold text-status-uncertain">{hydrated ? stats.uncertain : "—"}</p>
          </div>
        </section>

        {hydrated && scans.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
            <h2 className="font-display text-2xl font-semibold text-foreground">Your scan archive is empty</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Scan a leaf with your camera or upload a photo to start building your field log.
            </p>
            <Link
              to="/scan"
              className="mt-6 inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Start a Scan
            </Link>
          </div>
        ) : (
          <section aria-label="Recent Scan Records" className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {scans.map((scan) => {
              const dateLabel = new Intl.DateTimeFormat("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(scan.timestamp));

              return (
                <div
                  key={scan.id}
                  className="flex flex-col gap-4 p-4 transition-colors hover:bg-surface-elevated/70 sm:flex-row sm:items-center sm:p-5"
                >
                  <Link
                    to="/result/$scanId"
                    params={{ scanId: scan.id }}
                    className="flex min-w-0 flex-1 items-center gap-4"
                  >
                    <img
                      src={scan.imageUrl}
                      alt={`Leaf thumbnail for ${scan.disease}`}
                      loading="lazy"
                      width={80}
                      height={80}
                      className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover sm:h-20 sm:w-20"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-display text-lg font-semibold text-foreground">
                          {scan.disease}
                        </h2>
                        <span className="font-mono text-xs text-muted-foreground">· {scan.crop}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 font-mono text-foreground">
                          <span className={`h-2 w-2 rounded-full ${severityDotColor(scan.severity)}`} aria-hidden="true" />
                          {scan.severity}
                        </span>
                        <span className="font-mono text-primary">{scan.confidence.toFixed(1)}% confidence</span>
                        <span>{dateLabel}</span>
                      </div>
                    </div>
                  </Link>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    {scan.gps && (
                      <a
                        href={buildMapLink(scan.gps)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 font-mono text-[11px] text-primary transition-colors hover:border-primary/50"
                      >
                        <MapPin className="h-3 w-3" />
                        {formatCoordinates(scan.gps)}
                      </a>
                    )}
                    <Link
                      to="/result/$scanId"
                      params={{ scanId: scan.id }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:text-primary"
                    >
                      Report
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(scan.id)}
                      aria-label={`Delete ${scan.disease} scan`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}