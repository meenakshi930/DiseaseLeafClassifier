import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { AlternativePrediction, ScanStatus, SeverityLevel } from "./scan-types";

export interface DiagnosisOutput {
  disease: string;
  crop: string;
  status: ScanStatus;
  confidence: number;
  severity: SeverityLevel;
  summary: string;
  alternatives: AlternativePrediction[];
  treatments: string[];
  preventions: string[];
}

export type DiagnoseLeafResult =
  | { ok: true; diagnosis: DiagnosisOutput }
  | { ok: false; error: string };

const DIAGNOSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "disease",
    "crop",
    "status",
    "confidence",
    "severity",
    "summary",
    "alternatives",
    "treatments",
    "preventions",
  ],
  properties: {
    disease: {
      type: "string",
      description: "Primary predicted disease name or healthy leaf classification.",
    },
    crop: {
      type: "string",
      description: "Detected plant or crop species (e.g. Tomato, Corn, Potato, Apple, Unknown Plant).",
    },
    status: {
      type: "string",
      enum: ["healthy", "diseased", "uncertain"],
      description: "Overall plant health bucket.",
    },
    confidence: {
      type: "number",
      description: "Confidence percentage from 0 to 100 rounded to one decimal place.",
    },
    severity: {
      type: "string",
      enum: ["None", "Mild", "Moderate", "Severe", "Uncertain"],
      description: "Estimated disease severity on the visible leaf.",
    },
    summary: {
      type: "string",
      description: "Concise 1-2 sentence agronomic observation based only on visible visual cues.",
    },
    alternatives: {
      type: "array",
      description: "Exactly 3 runner-up differential predictions with lower confidence percentages.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "confidence"],
        properties: {
          label: { type: "string" },
          confidence: { type: "number" },
        },
      },
    },
    treatments: {
      type: "array",
      description: "2 to 4 practical, field-ready treatment steps appropriate for the finding.",
      items: { type: "string" },
    },
    preventions: {
      type: "array",
      description: "2 to 4 long-term prevention measures for sustainable farming.",
      items: { type: "string" },
    },
  },
} as const;

const SYSTEM_PROMPT = `You are an agricultural plant pathology vision model powering Disease Leaf Classifier.
Inspect the submitted image carefully:
- Identify the crop species and whether the leaf is healthy, shows signs of a specific plant disease/pest/deficiency, or is uncertain (blurry, poor lighting, or not a plant leaf).
- If the image is NOT a plant leaf or is too unclear to judge, set status to "uncertain", severity to "Uncertain", confidence below 55, and advise capturing a clear close-up of a single leaf in daylight.
- Keep guidance practical, concise, and clear enough for a non-technical farmer.
- Never exaggerate certainty; ensure alternatives sum realistically below the primary confidence.`;

function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.round(Math.min(99.9, Math.max(0.1, value)) * 10) / 10;
}

export async function analyzeLeafImage(imageDataUrl: string): Promise<DiagnoseLeafResult> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: SYSTEM_PROMPT,
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: "Analyze this leaf image and return the structured plant health diagnosis report in JSON.",
            },
            {
              type: "input_image",
              image_url: imageDataUrl,
              detail: "high",
            },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "leaf_diagnosis_report",
          strict: true,
          schema: DIAGNOSIS_SCHEMA,
        },
      },
    });

    let outputText = "";
    let doneText = "";

    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        outputText += event.delta;
      } else if (event.type === "response.output_text.done") {
        doneText = event.text;
      } else if (event.type === "response.refusal.done") {
        return {
          ok: false,
          error: "The vision model could not evaluate this image. Please capture a clear leaf photo.",
        };
      }
    }

    const rawJson = (doneText || outputText).trim();
    if (!rawJson) {
      return { ok: false, error: "No diagnostic output was returned. Please try scanning again." };
    }

    const parsed = JSON.parse(rawJson) as DiagnosisOutput;
    const normalized: DiagnosisOutput = {
      disease: parsed.disease || "Unclassified Leaf",
      crop: parsed.crop || "Crop Leaf",
      status: parsed.status === "healthy" || parsed.status === "diseased" ? parsed.status : "uncertain",
      confidence: clampConfidence(parsed.confidence),
      severity: parsed.severity,
      summary: parsed.summary || "Visual analysis completed.",
      alternatives: (parsed.alternatives ?? []).slice(0, 3).map((alt) => ({
        label: alt.label,
        confidence: clampConfidence(alt.confidence),
      })),
      treatments: (parsed.treatments ?? []).filter(Boolean).slice(0, 5),
      preventions: (parsed.preventions ?? []).filter(Boolean).slice(0, 5),
    };

    return { ok: true, diagnosis: normalized };
  } catch (err) {
    if (err instanceof GatewayError) {
      console.error("AI Gateway diagnosis error:", { code: err.code, status: err.httpStatus, ids: err.ids });
      return {
        ok: false,
        error: "AI analysis is temporarily unavailable. Please try again in a moment.",
      };
    }
    console.error("Unexpected diagnosis error:", err);
    return {
      ok: false,
      error: "Could not complete leaf analysis. Please check your image and try again.",
    };
  }
}