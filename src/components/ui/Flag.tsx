export function Flag() {
  return (
    <span aria-hidden="true" className="bd-flag">
      <span />
    </span>
  );
}

export function UkFlag() {
  return (
    <svg
      className="uk-flag"
      viewBox="0 0 60 36"
      aria-hidden="true"
      focusable="false"
    >
      <path fill="#173765" d="M0 0h60v36H0z" />
      <path stroke="#fff" strokeWidth="8" d="m0 0 60 36M60 0 0 36" />
      <path
        fill="#d1263c"
        d="M0 0v2l28 17 2-1L1 0zm60 0h-4L30 16v2h2L60 1zm0 36v-2L32 17l-2 1 29 18zM0 36h4l26-16v-2h-2L0 35z"
      />
      <path stroke="#fff" strokeWidth="12" d="M30 0v36M0 18h60" />
      <path stroke="#d1263c" strokeWidth="7" d="M30 0v36M0 18h60" />
    </svg>
  );
}
