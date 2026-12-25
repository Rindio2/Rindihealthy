import Image from "next/image";
import type { CSSProperties } from "react";

const DEFAULT_BOTTLE_IMAGE = "/products/rindi-bottle-base.webp";
const UPLOADED_BOTTLE_PATH = "/api/uploads/products/";

type ProductBottlePhotoProps = {
  imageUrl: string;
  liquidColor: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

export function ProductBottlePhoto({
  imageUrl,
  liquidColor,
  alt,
  sizes,
  className,
  priority = false,
}: ProductBottlePhotoProps) {
  const hasUploadedBottleImage = imageUrl.startsWith(UPLOADED_BOTTLE_PATH);
  const bottleImageUrl = hasUploadedBottleImage
    ? imageUrl
    : DEFAULT_BOTTLE_IMAGE;
  const classes = [
    "product-bottle-photo",
    hasUploadedBottleImage ? "has-custom-image" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      className={classes}
      style={{ "--liquid": liquidColor } as CSSProperties}
    >
      {!hasUploadedBottleImage && (
        <span className="product-bottle-label-backing" aria-hidden="true" />
      )}
      <Image
        className={`product-bottle-photo-image${
          hasUploadedBottleImage ? " is-custom" : ""
        }`}
        src={bottleImageUrl}
        alt={alt}
        fill
        sizes={sizes}
        draggable={false}
        priority={priority}
        unoptimized={hasUploadedBottleImage}
      />
      {!hasUploadedBottleImage && (
        <>
          <span
            className="product-liquid-tint product-liquid-tint-top"
            aria-hidden="true"
          />
          <span
            className="product-liquid-tint product-liquid-tint-bottom"
            aria-hidden="true"
          />
        </>
      )}
    </span>
  );
}
