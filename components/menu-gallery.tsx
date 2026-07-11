"use client";

import { useState } from "react";
import Image from "next/image";
import { Lightbox } from "@/components/ui/lightbox";

export type MenuGalleryImage = {
  id: string;
  url: string;
  caption: string | null;
};

export function MenuGallery({
  images,
  businessName,
  label,
}: {
  images: MenuGalleryImage[];
  businessName: string;
  label: string;
}) {
  const [index, setIndex] = useState(-1);

  if (images.length === 0) return null;

  return (
    <div className="mt-8">
      <h2 className="mb-3 font-heading text-lg font-semibold">{label}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            onClick={() => setIndex(i)}
            className="overflow-hidden rounded-lg border border-border transition-opacity hover:opacity-90"
            aria-label={
              img.caption || `View ${businessName} ${label} image ${i + 1}`
            }
          >
            <Image
              src={img.url}
              alt={img.caption || `${businessName} ${label}`}
              width={600}
              height={800}
              className="w-full object-cover"
            />
          </button>
        ))}
      </div>

      <Lightbox
        open={index >= 0}
        index={index}
        onClose={() => setIndex(-1)}
        slides={images.map((img) => ({
          src: img.url,
          caption: img.caption ?? undefined,
        }))}
      />
    </div>
  );
}
