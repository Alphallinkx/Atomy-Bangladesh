import globe from "@public/images/brand-globe.webp";
import Image from "next/image";

import { getPublicImages, mediaUrl } from "@/lib/server/cms-store";

export async function Globe() {
  const { globe: image } = await getPublicImages();
  return (
    <div className="globe-stage" data-reveal-item aria-hidden="true">
      <Image
        src={image ? mediaUrl(image.id) : globe}
        width={image?.width}
        height={image?.height}
        unoptimized={!!image}
        alt=""
        sizes="(max-width: 485px) 200px, (max-width: 920px) 260px, 290px"
      />
    </div>
  );
}
