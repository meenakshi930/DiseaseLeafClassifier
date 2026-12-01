import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DiagnosisReportView } from "@/components/DiagnosisReportView";
import { type LeafScanRecord, loadStoredScans } from "@/lib/scan-types";

export const Route = createFileRoute("/result/$scanId")({
  head: () => ({
    meta: [
      { title: "AI Diagnosis Report — Disease Leaf Classifier" },
      {
        name: "description",
        content: "Detailed leaf pathology report including disease classification, confidence, severity, treatment, and prevention guidance.",
      },
      { property: "og:title", content: "AI Diagnosis Report — Disease Leaf Classifier" },
      {
        property: "og:description",
        content: "Detailed leaf pathology report including disease classification, confidence, severity, treatment, and prevention guidance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultDetailPage,
});

function ResultDetailPage() {
  const { scanId } = Route.useParams();
  const [scan, setScan] = useState<LeafScanRecord | null | undefined>(undefined);

  useEffect(() => {
    const found = loadStoredScans().find((item) => item.id === scanId) ?? null;
    setScan(found);
  }, [scanId]);

  if (scan === undefined) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="font-mono text-sm text-muted-foreground">Loading diagnostic report...</p>
      </div>
    );
  }

  if (scan === null) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-foreground">Scan report not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This scan record is not in your local archive. Run a new scan or open a recent record from history.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/scan"
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Start a Scan
          </Link>
          <Link
            to="/history"
            className="rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground"
          >
            Open History
          </Link>
        </div>
      </div>
    );
  }

  return <DiagnosisReportView scan={scan} />;
}