"use client";

import { useState } from "react";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { useUploadThing } from "@/lib/uploadthing";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

type Aspect = "square" | "wide";

// Dimension guidance per image slot, so profiles render cleanly.
const SPECS: Record<
  Aspect,
  {
    minW: number;
    minH: number;
    minRatio: number;
    maxRatio: number;
    hint: string;
  }
> = {
  square: {
    minW: 200,
    minH: 200,
    minRatio: 0.8, // roughly square
    maxRatio: 1.25,
    hint: "Square image recommended — at least 400×400px.",
  },
  wide: {
    minW: 1000,
    minH: 300,
    minRatio: 2.2, // roughly 3:1 banner
    maxRatio: 4.0,
    hint: "Wide banner (~3:1) recommended — at least 1200×400px.",
  },
};

function readImageSize(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image file."));
    };
    img.src = url;
  });
}

/** Returns an error message if the image doesn't fit the slot, else null. */
async function validateDimensions(
  file: File,
  aspect: Aspect
): Promise<string | null> {
  const spec = SPECS[aspect];
  let size: { width: number; height: number };
  try {
    size = await readImageSize(file);
  } catch {
    return "Could not read that image file.";
  }
  const { width, height } = size;
  if (width < spec.minW || height < spec.minH) {
    return `Image is ${width}×${height}px — that's too small. ${spec.hint}`;
  }
  const ratio = width / height;
  if (ratio < spec.minRatio || ratio > spec.maxRatio) {
    const wanted = aspect === "square" ? "a square" : "a wide (~3:1)";
    return `This ${width}×${height}px image isn't ${wanted} shape, so it may look cropped. ${spec.hint}`;
  }
  return null;
}

export function ImageUploadField({
  businessId,
  label,
  value,
  onChange,
  aspect = "square",
}: {
  businessId: string;
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  aspect?: Aspect;
}) {
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const { startUpload, isUploading } = useUploadThing("brandingImage", {
    headers: { "x-business-id": businessId },
    onClientUploadComplete: (res) => {
      const url = res?.[0]?.serverData?.url;
      if (url) onChange(url);
    },
    onUploadError: (e) => setError(e.message),
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    maxFiles: 1,
    disabled: isUploading || checking,
    onDrop: async (files) => {
      setError(null);
      const file = files[0];
      if (!file) return;
      setChecking(true);
      const validationError = await validateDimensions(file, aspect);
      setChecking(false);
      if (validationError) {
        setError(validationError);
        return;
      }
      startUpload([file]);
    },
  });

  // Wide box needs an explicit width, otherwise the aspect-ratio box collapses
  // to zero width inside the flex row (the <Image fill> gives it no intrinsic size).
  const boxClass = aspect === "wide" ? "aspect-[3/1] w-48 shrink-0" : "size-24";
  const busy = isUploading || checking;
  const busyLabel = checking ? "Checking..." : "Uploading...";

  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <div className={`relative overflow-hidden rounded-lg border border-border ${boxClass}`}>
            <Image src={value} alt={label} fill className="object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute right-1 top-1 rounded-md bg-background/90 p-1 text-destructive shadow-sm"
              aria-label={`Remove ${label}`}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : (
          <div
            {...getRootProps()}
            className={`flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-border p-4 text-center text-xs text-muted-foreground ${boxClass} ${
              isDragActive ? "border-primary bg-primary/5" : ""
            } ${busy ? "opacity-60" : ""}`}
          >
            <input {...getInputProps()} />
            {busy ? busyLabel : "Upload"}
          </div>
        )}
        {value && (
          <div {...getRootProps()}>
            <input {...getInputProps()} />
            <Button type="button" variant="outline" size="sm" disabled={busy}>
              {busy ? busyLabel : "Replace"}
            </Button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{SPECS[aspect].hint}</p>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
