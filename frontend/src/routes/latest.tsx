import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DiagnosisReportView } from "@/components/DiagnosisReportView";
import { type LeafScanRecord, loadStoredScans } from "@/lib/scan-types";

export const Route = createFileRoute("/latest")({
  head: () => ({
    meta: [
      { title: "Latest Diagnosis — Disease Leaf Classifier" },
      {
        name: "description",
        content: "View the most recent crop leaf disease diagnosis report, confidence breakdown, and treatment guidance.",
      },
      { property: "og:title", content: "Latest Diagnosis — Disease Leaf Classifier" },
      {
        property: "og:description",
        content: "View the most recent crop leaf disease diagnosis report, confidence breakdown, and treatment guidance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LatestResultPage,
});

function LatestResultPage() {
  const [latest, setLatest] = useState<LeafScanRecord | null | undefined>(undefined);

  useEffect(() => {
    const scans = loadStoredScans();
    setLatest(scans[0] ?? null);
  }, []);

  if (latest === undefined) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="font-mono text-sm text-muted-foreground">Loading latest report...</p>
      </div>
    );
  }

  if (latest === null) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-foreground">No scans recorded yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Capture or upload your first crop leaf to generate an AI diagnostic report.
        </p>
        <Link
          to="/scan"
          className="mt-6 inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Start a Scan
        </Link>
      </div>
    );
  }

  return <DiagnosisReportView scan={latest} />;
}