import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div className="max-w-md space-y-2">
          <p className="font-display text-lg font-semibold text-foreground">Disease Leaf Classifier</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            AI-powered agriculture built for Raspberry Pi and Edge AI — helping growers catch crop stress early and cut unnecessary chemical spraying.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
          <Link to="/scan" className="transition-colors hover:text-primary">
            Start a Scan
          </Link>
          <Link to="/latest" className="transition-colors hover:text-primary">
            Latest Report
          </Link>
          <Link to="/history" className="transition-colors hover:text-primary">
            Scan Archive
          </Link>
          <span className="font-mono text-xs text-primary/80">Raspberry Pi · Edge AI</span>
        </div>
      </div>
    </footer>
  );
}