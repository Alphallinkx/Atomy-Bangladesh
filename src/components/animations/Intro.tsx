import { headers } from "next/headers";

import { Logo } from "@/components/ui/Logo";
import { getPublicImages } from "@/lib/server/cms-store";

const reveal = `
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !location.hash) {
    document.documentElement.classList.add("play-intro");
  }
`;

export async function Intro() {
  const [{ logo }, requestHeaders] = await Promise.all([
    getPublicImages(),
    headers(),
  ]);
  return (
    <>
      <div className="intro-curtain" aria-hidden="true">
        <div className="intro-lockup">
          <Logo image={logo} />
        </div>
      </div>
      <script
        nonce={requestHeaders.get("x-nonce") ?? undefined}
        dangerouslySetInnerHTML={{ __html: reveal }}
      />
    </>
  );
}
