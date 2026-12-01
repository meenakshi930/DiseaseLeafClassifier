import { Link } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, MapPin, ScanLine } from "lucide-react";
import { buildMapLink, formatCoordinates, type LeafScanRecord, type SeverityLevel } from "@/lib/scan-types";

function severityClasses(severity: SeverityLevel): string {
  switch (severity) {
    case "None":
      return "border-status-healthy/40 bg-status-healthy/15 text-status-healthy";
    case "Mild":
      return "border-status-mild/40 bg-status-mild/15 text-status-mild";
    case "Moderate":
      return "border-status-moderate/40 bg-status-moderate/15 text-status-moderate";
    case "Severe":
      return "border-status-severe/40 bg-status-severe/15 text-status-severe";
    case "Uncertain":
      return "border-status-uncertain/40 bg-status-uncertain/15 text-status-uncertain";
  }
}

function ConfidenceGauge({ confidence, status }: { confidence: number; status: LeafScanRecord["status"] }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, confidence));
  const dashOffset = circumference - (clamped / 100) * circumference;
  const strokeClass =
    status === "healthy"
      ? "stroke-status-healthy"
      : status === "uncertain"
        ? "stroke-status-uncertain"
        : "stroke-primary";

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
        <circle cx="52" cy="52" r={radius} className="fill-none stroke-border" strokeWidth="7" />
        <circle
          cx="52"
          cy="52"
          r={radius}
          className={`fill-none transition-all duration-700 ease-out ${strokeClass}`}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="absolute text-center">
        <p className="font-mono text-2xl font-semibold text-foreground">{clamped.toFixed(1)}%</p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Confidence</p>
      </div>
    </div>
  );
}

export function DiagnosisReportView({ scan }: { scan: LeafScanRecord }) {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(scan.timestamp));

  const comparisonRows = [{ label: scan.disease, confidence: scan.confidence, primary: true }].concat(
    scan.alternatives.map((alt) => ({ label: alt.label, confidence: alt.confidence, primary: false })),
  );

  return (
    <article className="animate-rise-in">
      <section className="atmospheric-glow border-b border-border py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/history"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Scan History
            </Link>
            <Link
              to="/scan"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ScanLine className="h-4 w-4" />
              Scan Another Leaf
            </Link>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
                  Diagnostic Report · {scan.crop}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-0.5 font-mono text-xs font-medium ${severityClasses(scan.severity)}`}
                >
                  Severity: {scan.severity}
                </span>
              </div>

              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <h1 className="font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                    {scan.disease}
                  </h1>
                  <p className="max-w-xl text-base leading-relaxed text-muted-foreground">{scan.summary}</p>
                </div>
                <ConfidenceGauge confidence={scan.confidence} status={scan.status} />
              </div>

              <div className="grid gap-4 border-y border-border py-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="font-mono uppercase tracking-wider text-muted-foreground">Timestamp</p>
                  <p className="mt-1 font-medium text-foreground">{formattedDate}</p>
                </div>
                <div>
                  <p className="font-mono uppercase tracking-wider text-muted-foreground">Capture Source</p>
                  <p className="mt-1 font-medium capitalize text-foreground">
                    {scan.source === "raspberry-pi" ? "Raspberry Pi Node" : scan.source}
                  </p>
                </div>
                <div>
                  <p className="font-mono uppercase tracking-wider text-muted-foreground">GPS Field Location</p>
                  {scan.gps ? (
                    <a
                      href={buildMapLink(scan.gps)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-mono text-primary hover:underline"
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{formatCoordinates(scan.gps)}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-muted-foreground">Not recorded for this scan</p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Confidence vs. Alternative Predictions
                </h2>
                <div className="space-y-3">
                  {comparisonRows.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className={row.primary ? "font-semibold text-foreground" : "text-muted-foreground"}>
                          {row.label}
                        </span>
                        <span className={`font-mono text-xs ${row.primary ? "text-primary" : "text-muted-foreground"}`}>
                          {row.confidence.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            row.primary ? "bg-primary" : "bg-muted-foreground/45"
                          }`}
                          style={{ width: `${Math.max(2, Math.min(100, row.confidence))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-border bg-surface">
                <div className="relative aspect-square w-full overflow-hidden bg-background">
                  <img
                    src={scan.imageUrl}
                    alt={`Scanned leaf diagnosed as ${scan.disease}`}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-lg border border-primary/40"
                  />
                </div>
                <div className="flex items-center justify-between px-4 py-3 font-mono text-xs text-muted-foreground">
                  <span>SPECIMEN ID · {scan.id.slice(0, 14).toUpperCase()}</span>
                  <span className="text-primary">{scan.status.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-cream py-12 text-cream-foreground sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="space-y-4">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-cream-muted">
              Immediate Action
            </p>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Treatment Recommendations</h2>
            {scan.treatments.length > 0 ? (
              <ol className="space-y-3 border-t border-cream-border pt-4">
                {scan.treatments.map((step, index) => (
                  <li key={step} className="flex gap-3.5 text-sm leading-relaxed sm:text-base">
                    <span className="font-mono text-xs font-semibold text-cream-muted pt-1">
                      0{index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="border-t border-cream-border pt-4 text-sm text-cream-muted">
                No specific treatment actions returned by the model for this scan.
              </p>
            )}
          </div>

          <div className="space-y-4">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-cream-muted">
              Long-Term Crop Protection
            </p>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Prevention Guidance</h2>
            {scan.preventions.length > 0 ? (
              <ul className="space-y-3 border-t border-cream-border pt-4">
                {scan.preventions.map((tip, index) => (
                  <li key={tip} className="flex gap-3.5 text-sm leading-relaxed sm:text-base">
                    <span className="font-mono text-xs font-semibold text-cream-muted pt-1">
                      0{index + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-cream-border pt-4 text-sm text-cream-muted">
                No prevention notes returned by the model for this scan.
              </p>
            )}
          </div>
        </div>
      </section>
    </article>
  );
}