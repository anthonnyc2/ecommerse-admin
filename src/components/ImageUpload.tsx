"use client";

import imageCompression from "browser-image-compression";
import { useState } from "react";
import { createClient } from "@/infrastructure/supabase/client";
import Image from "next/image";
import ColorSelect from "./ColorSelect";
import { Color } from "@/core/domain/entities/Product";
import { Button } from "./ui/Button";

export interface ImageMetadata {
  url: string;
  color: string | null;
  colorId: string | null;
  position: number;
}

interface ImageUploadProps {
  initialImages?: ImageMetadata[];
  onChange: (images: ImageMetadata[]) => void;
}

const BUCKET_NAME = process.env.NEXT_PUBLIC_SUPABASE_BUCKET_NAME || "product_images";

export default function ImageUpload({ initialImages = [], onChange }: ImageUploadProps) {
  const [images, setImages] = useState<ImageMetadata[]>(initialImages);
  const [isUploading, setIsUploading] = useState(false);
  const supabase = createClient();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newImages = [...images];

    const compressionOptions = {
      maxSizeMB: 0.2, // ~200KB máximo
      maxWidthOrHeight: 1280,
      useWebWorker: true,
      initialQuality: 0.8,
      fileType: "image/webp" as const,
    };

    for (let i = 0; i < files.length; i++) {
      let file = files[i];

      try {
        console.log(
          `Comprimiendo ${file.name} (original: ${(file.size / 1024 / 1024).toFixed(2)}MB)...`,
        );
        file = await imageCompression(file, compressionOptions);
        console.log(`Tamaño final: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
      } catch (error) {
        console.error("Error comprimiendo imagen:", error);
      }

      // Forzamos extensión .webp ya que convertimos el formato
      const fileName = `${crypto.randomUUID()}-${Date.now()}.webp`;
      const filePath = `products/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file);

      if (uploadError) {
        console.error("Error uploading image:", uploadError.message);
        continue;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

      newImages.push({
        url: publicUrl,
        color: null,
        colorId: null,
        position: newImages.length,
      });
    }

    setImages(newImages);
    onChange(newImages);
    setIsUploading(false);
    // Reset input
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    const nextImages = images
      .filter((_, i) => i !== index)
      .map((img, i) => ({
        ...img,
        position: i,
      }));
    setImages(nextImages);
    onChange(nextImages);
  };

  const updateColor = (index: number, clr: Color | null) => {
    const nextImages = [...images];
    nextImages[index] = {
      ...nextImages[index],
      color: clr?.name.toUpperCase() || null,
      colorId: clr?.id || null,
    };
    setImages(nextImages);
    onChange(nextImages);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {images.map((img, index) => (
          <div
            key={index}
            className="relative group bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-2 border border-card-border"
          >
            <div className="aspect-square relative mb-2">
              <Image
                src={img.url}
                alt={`Imagen ${index}`}
                fill
                className="rounded-md object-cover border border-card-border/50"
              />
              <Button
                variant="danger"
                size="icon"
                type="button"
                onClick={() => removeImage(index)}
                className="absolute -top-2 -right-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </Button>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-black text-muted tracking-widest ml-1">
                Color
              </label>
              <ColorSelect
                value={img.colorId || img.color}
                onSelect={(clr) => updateColor(index, clr)}
                size="sm"
              />
            </div>
          </div>
        ))}

        <label
          className={`
          aspect-square flex flex-col items-center justify-center border-2 border-dashed border-card-border rounded-xl cursor-pointer hover:border-foreground transition-all bg-neutral-50 dark:bg-neutral-900/50 group/upload
          ${isUploading ? "opacity-50 cursor-not-allowed" : ""}
        `}
        >
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleUpload}
            disabled={isUploading}
            className="hidden"
          />
          <svg
            className="w-8 h-8 text-card-border group-hover/upload:text-foreground mb-2 transition-colors"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span className="text-xs font-black uppercase tracking-widest text-muted group-hover/upload:text-foreground transition-colors">
            {isUploading ? "Subiendo..." : "Subir fotos"}
          </span>
        </label>
      </div>

      <p className="text-[11px] text-muted italic font-medium">
        Tip: Asocia cada foto a un color para que el cliente las vea al seleccionar la variante. Si
        lo dejas vacío, será una foto general.
      </p>
    </div>
  );
}
