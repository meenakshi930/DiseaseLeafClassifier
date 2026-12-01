import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import heroLeaf from "@/assets/hero-leaf.jpg";

export function HeroScanShowcase() {
  return (
    <section className="relative isolate min-h-[600px] overflow-hidden border-b border-border bg-background lg:min-h-[680px]">
      <img
        src={heroLeaf}
        alt="Macro photograph of a dewy green crop leaf illuminated in deep forest lighting"
        width={1600}
        height={1024}
        className="absolute inset-0 h-full w-full object-cover object-right opacity-90 sm:object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/25"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/35"
      />

      <div className="relative mx-auto grid min-h-[600px] max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:min-h-[680px] lg:grid-cols-12 lg:px-8 lg:py-20">
        <div className="animate-rise-in space-y-6 lg:col-span-7">
          <p className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.2em] text-primary">
            <span className="h-2 w-2 rounded-full bg-primary animate-node-pulse" aria-hidden="true" />
            Powered by Edge AI
          </p>

          <h1 className="font-display text-5xl font-bold leading-[1.03] text-foreground sm:text-6xl lg:text-7xl">
            Give Every Leaf a Health Check.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-foreground/80 sm:text-lg">
            See beyond the surface. Detect crop diseases with intelligent edge AI, right where your crops grow.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/scan"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-transform duration-200 hover:-translate-y-0.5 hover:bg-primary/90 active:translate-y-0"
            >
              Start a Scan
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-background/50 px-6 py-3.5 text-sm font-medium text-foreground backdrop-blur-md transition-colors hover:border-primary/60 hover:bg-surface/80"
            >
              Explore How It Works
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 lg:justify-self-end">
          <div className="glass-panel relative mx-auto w-full max-w-md overflow-hidden rounded-2xl p-5 shadow-2xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-primary/35 via-primary/10 to-transparent animate-scan-sweep"
            />
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-primary">
                <span className="h-2 w-2 rounded-full bg-primary animate-node-pulse" aria-hidden="true" />
                Live Intelligence
              </span>
              <span className="shrink-0 font-mono text-muted-foreground">NODE READY</span>
            </div>

            <div className="relative my-5 aspect-[16/10] overflow-hidden rounded-xl border border-primary/30 bg-background/55 p-5">
              <div className="animate-reticle-lock absolute inset-3">
                <span className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-primary" />
                <span className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-primary" />
                <span className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-primary" />
                <span className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-primary" />
              </div>
              <div className="relative flex h-full flex-col justify-between p-1 font-mono text-[11px] text-foreground/85">
                <div className="flex justify-between">
                  <span>SURFACE SCAN</span>
                  <span className="text-primary">LOCKED</span>
                </div>
                <div className="flex items-end justify-between">
                  <span>VEIN MAP</span>
                  <span className="shrink-0 text-primary">0.4s EDGE</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">Instant leaf pathology</span>
              <Link to="/latest" className="font-medium text-primary hover:underline">
                View latest report
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}