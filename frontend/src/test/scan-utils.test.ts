import { describe, expect, it } from "vitest";
import {
  buildMapLink,
  computeScanStats,
  formatCoordinates,
  loadStoredScans,
  MAX_IMAGE_BYTES,
  persistScans,
  SAMPLE_SCANS,
  saveNewScan,
  validateLeafFile,
} from "@/lib/scan-types";

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("leaf file validation", () => {
  it("accepts JPG, PNG, and WebP files within the 10 MB limit", () => {
    expect(validateLeafFile({ type: "image/jpeg", size: 512_000 })).toBeNull();
    expect(validateLeafFile({ type: "image/png", size: 2_000_000 })).toBeNull();
    expect(validateLeafFile({ type: "image/webp", size: MAX_IMAGE_BYTES })).toBeNull();
    expect(validateLeafFile({ type: "", size: 250_000, name: "leaf-sample.jpg" })).toBeNull();
  });

  it("rejects unsupported MIME types, empty files, and oversized images", () => {
    expect(validateLeafFile({ type: "application/pdf", size: 1000 })).toMatch(/Unsupported format/i);
    expect(validateLeafFile({ type: "", size: 1000, name: "notes.txt" })).toMatch(/Unsupported format/i);
    expect(validateLeafFile({ type: "image/jpeg", size: 0 })).toMatch(/empty/i);
    expect(validateLeafFile({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toMatch(/10 MB/i);
  });
});

describe("scan archive stats and persistence", () => {
  it("computes total, healthy, diseased, and uncertain counts accurately", () => {
    const stats = computeScanStats(SAMPLE_SCANS);
    expect(stats).toEqual({ total: 4, healthy: 1, diseased: 2, uncertain: 1 });
  });

  it("loads sample scans only when storage has never been saved and keeps an emptied archive empty", () => {
    const storage = createMemoryStorage();
    expect(loadStoredScans(storage)).toHaveLength(SAMPLE_SCANS.length);

    persistScans([], storage);
    expect(loadStoredScans(storage)).toEqual([]);

    const sample = SAMPLE_SCANS[0];
    expect(sample).toBeDefined();
    if (sample) {
      const updated = saveNewScan({ ...sample, id: "scan-custom-1" }, storage);
      expect(updated.map((s) => s.id)).toEqual(["scan-custom-1"]);
    }
  });

  it("formats GPS coordinates and map links consistently", () => {
    expect(formatCoordinates({ lat: 38.5449, lng: -121.7405 })).toBe("38.5449° N, 121.7405° W");
    expect(buildMapLink({ lat: 38.5449, lng: -121.7405 })).toBe(
      "https://www.google.com/maps?q=38.544900,-121.740500",
    );
  });
});