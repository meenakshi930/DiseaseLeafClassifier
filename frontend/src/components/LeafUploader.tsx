import { AlertCircle, CheckCircle2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { compressImageToDataUrl } from "@/lib/pi-client";
import { validateLeafFile } from "@/lib/scan-types";

interface LeafUploaderProps {
  isAnalyzing: boolean;
  onAnalyzeFile: (dataUrl: string, rawFile: File) => Promise<void>;
}

export function LeafUploader({ isAnalyzing, onAnalyzeFile }: LeafUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const acceptFile = (file: File | undefined) => {
    if (!file) return;
    const error = validateLeafFile(file);
    if (error) {
      setValidationError(error);
      setSelectedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      return;
    }
    setValidationError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setValidationError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setValidationError("Select or drop a leaf photo before running analysis.");
      return;
    }
    const dataUrl = await compressImageToDataUrl(selectedFile, 1024, 0.88);
    await onAnalyzeFile(dataUrl, selectedFile);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-foreground">Image Upload</h2>
          <p className="text-sm text-muted-foreground">Drop a clear close-up photo of a crop leaf for instant diagnosis.</p>
        </div>
        <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-muted-foreground">JPG · PNG · WebP</span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          acceptFile(e.dataTransfer.files[0]);
        }}
        className={`relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition-colors ${
          isDragging
            ? "border-primary bg-primary/10"
            : validationError
              ? "border-destructive/60 bg-destructive/5"
              : "border-border bg-background/70 hover:border-primary/45"
        }`}
      >
        <input
          ref={inputRef}
          id="leaf-file-input"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={isAnalyzing}
          onChange={(e) => acceptFile(e.target.files?.[0])}
          className="sr-only"
        />

        {previewUrl && selectedFile ? (
          <>
            <img
              src={previewUrl}
              alt={`Selected leaf preview: ${selectedFile.name}`}
              className="h-full w-full object-cover"
            />
            {isAnalyzing && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-background/30">
                <div className="animate-scan-sweep absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-primary/45 via-primary/10 to-transparent" />
              </div>
            )}
            <button
              type="button"
              onClick={clearSelection}
              disabled={isAnalyzing}
              aria-label="Remove selected image"
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/85 text-foreground backdrop-blur-sm transition-colors hover:bg-background"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-lg bg-background/80 px-3 py-1.5 text-xs backdrop-blur-sm">
              <span className="flex items-center gap-1.5 truncate text-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{selectedFile.name}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </span>
            </div>
          </>
        ) : (
          <label
            htmlFor="leaf-file-input"
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-3 px-6 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-primary">
              <Upload className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Drop leaf photo here, or <span className="text-primary underline underline-offset-4">browse files</span>
              </p>
              <p className="text-xs text-muted-foreground">Supported formats: JPG, PNG, WebP up to 10 MB</p>
            </div>
          </label>
        )}
      </div>

      {validationError && (
        <p role="alert" className="flex items-center gap-2 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {validationError}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button
          type="submit"
          disabled={!selectedFile || isAnalyzing}
          className="flex-1 rounded-full py-5 font-semibold sm:flex-initial sm:px-7"
        >
          {isAnalyzing ? "Analyzing Leaf..." : "Analyze Leaf"}
        </Button>
        {selectedFile && !isAnalyzing && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-xs font-medium text-muted-foreground hover:text-primary"
          >
            Choose another photo
          </button>
        )}
      </div>
    </form>
  );
}