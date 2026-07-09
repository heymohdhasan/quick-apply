"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { useUploadThing } from "@/lib/uploadthing";
import { GripVertical, Trash2 } from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type MenuImageItem = {
  id: string;
  url: string;
  caption: string | null;
};

const MAX_IMAGES = 5;

function SortableImage({
  img,
  onDelete,
  isDeleting,
}: {
  img: MenuImageItem;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: img.id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`group relative overflow-hidden rounded-lg border border-border ${
        isDragging ? "z-10 opacity-70 shadow-lg" : ""
      }`}
    >
      <Image
        src={img.url}
        alt={img.caption || "Menu image"}
        width={300}
        height={300}
        className="h-32 w-full object-cover"
        draggable={false}
      />
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="absolute left-1.5 top-1.5 cursor-grab touch-none rounded-md bg-background/90 p-1.5 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 active:cursor-grabbing"
        aria-label="Drag to reorder"
      >
        <GripVertical className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => onDelete(img.id)}
        disabled={isDeleting}
        className="absolute right-1.5 top-1.5 rounded-md bg-background/90 p-1.5 text-destructive opacity-0 shadow-sm transition-opacity group-hover:opacity-100 disabled:opacity-50"
        aria-label="Delete image"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

export function MenuManager({
  businessId,
  initialImages,
}: {
  businessId: string;
  initialImages: MenuImageItem[];
}) {
  const router = useRouter();
  // Server is the source of truth; keep a local copy for optimistic delete.
  const [images, setImages] = useState<MenuImageItem[]>(initialImages);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setImages(initialImages);
  }, [initialImages]);

  const sensors = useSensors(
    // Small activation distance so clicking delete/uploading isn't read as a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const atLimit = images.length >= MAX_IMAGES;

  const { startUpload, isUploading } = useUploadThing("menuImage", {
    headers: { "x-business-id": businessId },
    onClientUploadComplete: () => {
      // Pull the freshly-created DB rows (with real ids) from the server.
      router.refresh();
    },
    onUploadError: (e) => setError(e.message),
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    disabled: atLimit || isUploading,
    onDrop: (files) => {
      setError(null);
      const remaining = MAX_IMAGES - images.length;
      if (files.length > remaining) {
        setError(`You can add ${remaining} more image(s) on the free plan.`);
        return;
      }
      startUpload(files);
    },
  });

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    const res = await fetch(`/api/menu-images/${id}`, { method: "DELETE" });
    setDeletingId(null);
    if (res.ok) {
      setImages((prev) => prev.filter((img) => img.id !== id));
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to delete image");
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const previous = images;
    const oldIndex = previous.findIndex((img) => img.id === active.id);
    const newIndex = previous.findIndex((img) => img.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(previous, oldIndex, newIndex);
    setImages(reordered); // optimistic
    setError(null);

    const res = await fetch("/api/menu-images/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((img) => img.id) }),
    });

    if (res.ok) {
      router.refresh();
    } else {
      setImages(previous); // revert
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to reorder images");
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium">
        Menu images{" "}
        <span className="text-muted-foreground">
          ({images.length}/{MAX_IMAGES})
        </span>
      </p>

      {images.length > 0 && (
        <DndContext
          id={`menu-manager-dnd-${businessId}`}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={images.map((img) => img.id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((img) => (
                <SortableImage
                  key={img.id}
                  img={img}
                  onDelete={handleDelete}
                  isDeleting={deletingId === img.id}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {images.length > 1 && (
        <p className="text-xs text-muted-foreground">
          Drag the handle to reorder how images appear on your page.
        </p>
      )}

      {!atLimit ? (
        <div
          {...getRootProps()}
          className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center text-sm transition ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border bg-card"
          } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
        >
          <input {...getInputProps()} />
          <p className="text-muted-foreground">
            {isUploading
              ? "Uploading..."
              : "Drag & drop or click to add menu images"}
          </p>
        </div>
      ) : (
        <p className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          Free plan limit reached ({MAX_IMAGES} images). Delete one to add
          another.
        </p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
