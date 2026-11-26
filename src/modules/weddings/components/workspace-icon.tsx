const paths = {
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  events:
    "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2 M7 14h3 M14 14h3 M7 18h3",
  tasks: "M9 5h12 M9 12h12 M9 19h12 M2 5l2 2 3-4 M2 12l2 2 3-4 M2 19l2 2 3-4",
  guests:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 7 M22 21v-2a4 4 0 0 0-3-4",
  invitations: "M3 5h18v14H3z M3 6l9 7 9-7",
  team: "M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M2 17v-2a5 5 0 0 1 10 0v2 M16 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M12 22v-2a5 5 0 0 1 10 0v2",
  vendors: "M3 10V4h18v6 M2 10h20 M4 10v11h16V10 M9 21v-7h6v7 M8 4v6 M16 4v6",
  expenses: "M3 6V4h16 M3 6h18v15H3z M16 12h5v5h-5z",
  website:
    "M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0 M3 12h18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18",
  gallery: "M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M8 7h.01",
  live: "M9 8l7 4-7 4z M5 5a10 10 0 0 0 0 14 M19 5a10 10 0 0 1 0 14",
  notifications: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3l-1 3-3 1-2 3 2 2-1 3 2 3 3-1 2 3h3l1-3 3-1 2-3-2-2 1-3-2-3-3 1-2-3z",
  heart: "M20 5a5 5 0 0 0-8 1 5 5 0 0 0-8-1c-5 5 2 10 8 15 6-5 13-10 8-15z",
  location:
    "M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0 M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  hourglass:
    "M6 2h12 M6 22h12 M7 2v4c0 3 10 9 10 12v4 M17 2v4c0 3-10 9-10 12v4",
  celebration:
    "M12 3L3 8v2h18V8z M5 10v10 M9 10v10 M15 10v10 M19 10v10 M3 22h18",
  arrow: "M4 12h16 M14 6l6 6-6 6",
  edit: "M13.5 6.5l4 4 M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20z",
  trash: "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v6 M14 10v6",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  close: "M5 5l14 14 M19 5L5 19",
} as const;

export type WorkspaceIconName = keyof typeof paths;

export function WorkspaceIcon({ name }: { name: WorkspaceIconName }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
