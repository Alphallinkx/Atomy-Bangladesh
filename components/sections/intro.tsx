import { Logo } from "@/components/ui/logo";

const reveal = `
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !location.hash) {
    document.documentElement.classList.add("play-intro");
  }
`;

export function Intro() {
  return (
    <>
      <div className="intro-curtain" aria-hidden="true">
        <div className="intro-lockup">
          <Logo />
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: reveal }} />
    </>
  );
}
