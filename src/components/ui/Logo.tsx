import Image from "next/image";

import { type MediaItem, mediaUrl } from "@/lib/server/cms-store";

export function Logo({ image }: { image?: MediaItem }) {
  if (image)
    return (
      <Image
        className="logo logo-image"
        src={mediaUrl(image.id)}
        width={image.width}
        height={image.height}
        alt={image.alt || "Atomy"}
        unoptimized
      />
    );

  return (
    <span className="logo" aria-label="Atomy" role="img">
      <span aria-hidden="true">
        atom<span>美</span>
      </span>
      <small aria-hidden="true">ATOMY</small>
    </span>
  );
}
