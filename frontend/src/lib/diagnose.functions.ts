import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { analyzeLeafImage } from "./diagnose.server";

const diagnoseInputSchema = z.object({
  imageDataUrl: z
    .string()
    .min(32, "Please provide a valid leaf image.")
    .max(8_000_000, "Image payload is too large. Please try a smaller photo.")
    .refine(
      (val) => /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(val),
      "Unsupported image format. Please use JPG, PNG, or WebP.",
    ),
});

export const diagnoseLeafFn = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => diagnoseInputSchema.parse(data))
  .handler(async ({ data }) => {
    return analyzeLeafImage(data.imageDataUrl);
  });