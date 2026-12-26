const paths = {
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l2-2",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  settings: "M4 6h8m4 0h4M4 12h3m4 0h9M4 18h10m4 0h2M12 4h4v4h-4zM7 10h4v4H7zM14 16h4v4h-4z",
  plus: "M5 12h14M12 5v14",
  up: "m6 11 6-6 6 6M12 5v14",
  down: "m6 13 6 6 6-6M12 5v14",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  copy: "M8 8h13v13H8zM16 5V3H3v13h2",
  check: "m4 12 5 5L20 6",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  upload: "M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5",
  file: "M14 2H5v20h14V7l-5-5Zm0 0v6h5M9 12h6m-6 4h4",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  code: "m6 7-5 5 5 5m12-10 5 5-5 5M14 4l-4 16",
  edit: "m14 6 4 4M4 20l4-1L21 6l-3-3L5 16z",
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
