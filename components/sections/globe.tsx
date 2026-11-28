import Image from "next/image";
import globe from "@/public/images/brand-globe.webp";

export function Globe() {
  return (
    <div className="globe-stage" data-reveal-item aria-hidden="true">
      <Image
        src={globe}
        alt=""
        sizes="(max-width: 485px) 200px, (max-width: 920px) 260px, 290px"
      />
    </div>
  );
}
