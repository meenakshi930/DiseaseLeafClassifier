import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { HeroScanShowcase } from "@/components/HeroScanShowcase";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Disease Leaf Classifier — Give Every Leaf a Health Check" },
      {
        name: "description",
        content: "See beyond the surface. Detect crop diseases with intelligent edge AI, right where your crops grow.",
      },
      { property: "og:title", content: "Disease Leaf Classifier — Give Every Leaf a Health Check" },
      {
        property: "og:description",
        content: "See beyond the surface. Detect crop diseases with intelligent edge AI, right where your crops grow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Capture in the Field",
    detail: "Frame a leaf with a live camera, Raspberry Pi optical sensor, or uploaded field photograph — no lab prep required.",
  },
  {
    step: "02",
    title: "Edge AI Pathology",
    detail: "Vision intelligence inspects lesions, rust pustules, and chlorosis patterns in seconds, ranking primary and differential findings.",
  },
  {
    step: "03",
    title: "Targeted Field Action",
    detail: "Receive confidence scores, severity grading, treatment steps, prevention guidance, and GPS coordinates to act early and spray less.",
  },
] as const;

function HomePage() {
  return (
    <>
      <HeroScanShowcase />

      <section id="how-it-works" className="bg-cream py-16 text-cream-foreground sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.18em] text-cream-muted">
              How It Works
            </p>
            <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
              From leaf surface to field decision in three clear steps.
            </h2>
          </div>

          <div className="mt-12 grid gap-8 border-t border-cream-border pt-10 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="space-y-3">
                <span className="font-mono text-sm font-semibold text-cream-muted">{item.step}</span>
                <h3 className="font-display text-xl font-bold">{item.title}</h3>
                <p className="text-sm leading-relaxed text-cream-muted sm:text-base">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="atmospheric-glow border-t border-border py-16 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
              Ready to inspect your next leaf?
            </h2>
            <p className="text-base text-muted-foreground">
              Run a live camera capture, upload a leaf photo, or browse previously archived crop diagnostics.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/scan"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Start a Scan
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/history"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-6 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/50"
            >
              View Scan Archive
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
