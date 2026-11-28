const icons = [
  <>
    <path d="M8 5h16l6 8-14 15L2 13Z" />
    <path
      d="M8 5 6 13l10 15-5-15 5-8 5 8-5 15 10-15-2-8M3 13h26"
      fill="none"
      stroke="#e4f7ff"
      strokeWidth="1.15"
      strokeLinejoin="round"
    />
  </>,
  <>
    <path d="M16 28C13 25 2 18 2 11a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 7-11 14-14 17Z" />
    <path
      d="M4 16h7l2-4 3 8 3-8 2 4h7"
      fill="none"
      stroke="#e4f7ff"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </>,
  <>
    <circle cx="16" cy="8.5" r="4.5" />
    <circle cx="6" cy="12" r="3.5" />
    <circle cx="26" cy="12" r="3.5" />
    <path d="M9 26v-5a7 7 0 0 1 14 0v5Zm-7 0v-4a5 5 0 0 1 6-5 9 9 0 0 0-1 4v5Zm23 0v-5a9 9 0 0 0-1-4 5 5 0 0 1 6 5v4Z" />
  </>,
  <>
    <circle cx="16" cy="16" r="13" />
    <path
      d="m6 8 4 1 1 4 5 1 2 4-3 2-1 7-4-5v-5l-4-2-2-4Zm14-4-2 6 3 2 5-2 2 4-4 2-2 4 3 4 3-4 1-5-2-7Z"
      fill="#e4f7ff"
    />
  </>,
];

export function BrandPillarIcon({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      width="36"
      height="36"
      aria-hidden="true"
    >
      {icons[index]}
    </svg>
  );
}
