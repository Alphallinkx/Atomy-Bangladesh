import { getPublicImages } from "@/lib/server/cms-store";
import { Logo } from "@/components/ui/Logo";

const reveal = `
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !location.hash) {
    document.documentElement.classList.add("play-intro");
  }
`;

export async function Intro() {
  const { logo } = await getPublicImages();
  return (
    <>
      <div className="intro-curtain" aria-hidden="true">
        <div className="intro-lockup">
          <Logo image={logo} />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: reveal }} />
    </>
  );
}
