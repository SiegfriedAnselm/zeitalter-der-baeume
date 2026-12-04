// Einfache Strich-Icons (24×24). Unbekannte Namen fallen auf einen Punkt zurück.
const P: Record<string, string> = {
  tree: 'M12 2 6 10h3l-4 6h5v6h4v-6h5l-4-6h3z',
  // Urzeit (Runde 3, Phase 2)
  berry: 'M9 14a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM15 13a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 8a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 8V4l3-1',
  meat: 'M15 4c3 0 5 2 5 5 0 5-6 9-10 9l-3 3-3-3 3-3c0-4 4-11 8-11zM9 15l-2-2',
  bone: 'M7 4a2 2 0 0 1 3 2l7 7a2 2 0 1 1 1 4 2 2 0 1 1-4 1l-7-7a2 2 0 1 1-1-4 2 2 0 0 1 1-3z',
  sapling: 'M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5zM7 21h10',
  log: 'M4 8h13a3 4 0 0 1 0 8H4a3 4 0 0 1 0-8zM17 8a3 4 0 0 0 0 8M17 11a1 1 0 0 0 0 2',
  axe: 'M14 4l6 6-3 3-6-6zM12 9 3 18l3 3 9-9M17 7l3-3',
  saw: 'M3 14h15l3-3v6H3zM5 17l1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2M17 11V6h3',
  plank: 'M3 7h18v4H3zM3 13h18v4H3zM7 7v4M15 13v4',
  plate: 'M4 5h16v14H4zM4 12h16M12 5v14',
  warehouse: 'M3 10 12 4l9 6v10H3zM7 20v-6h10v6M7 17h10',
  resources: 'M4 9c4-4 12-4 16 0M12 6.5V21M9 21h6',
  hero: 'M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c0-4 3.6-7 8-7s8 3 8 7',
  village: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-5h4v5',
  food: 'M12 21V9M12 9c-3 0-5-2-5-5 3 0 5 2 5 5zM12 9c3 0 5-2 5-5-3 0-5 2-5 5zM12 15c-3 0-5-2-5-5 3 0 5 2 5 5zM12 15c3 0 5-2 5-5-3 0-5 2-5 5z',
  stone: 'M4 16l3-7 6-3 6 4 1 7-7 3-7-1zM7 9l5 4 7-3M12 13l1 7',
  ore: 'M4 17l4-9 8-2 4 8-6 6zM9 11h.01M14 9h.01M13 14h.01',
  gold: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v10M9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.6-3 1.8-3 .8-3 1.8 1.3 1.9 3 1.9 3-.8 3-1.9',
  knowledge: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  faith: 'M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3-1-5 1-8z',
  defense: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  tower: 'M7 21V9H5V4h3v2h2V4h4v2h2V4h3v5h-2v12zM10 21v-4h4v4',
  military: 'M5 3l9 9M3 5l2-2M14 12l2 2-2 2-2-2M19 3l-9 9M21 5l-2-2M10 12l-2 2 2 2 2-2M7 17l-3 3M17 17l3 3',
  economy: 'M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8',
  buildings: 'M3 21V10l5-3v14M8 21V5l8-2v18M16 21V9l5 2v10M11 8h2M11 12h2M11 16h2',
  lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
  sword: 'M14 3h7v7L9 22l-3-3zM4 16l4 4M3 21l3-3',
  bow: 'M5 3c8 2 14 8 16 16M5 3l16 16M5 3l2 6M5 3l6 2M15 9l4-4',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  gear: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 3',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4l13 8-13 8z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v6M12 7.5v.01',
  target: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 12h.01',
  wave: 'M2 14c3 0 3-4 6-4s3 4 6 4 3-4 6-4M2 19c3 0 3-4 6-4s3 4 6 4 3-4 6-4',
  question: 'M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2.2M12 17.5v.01',
  wheat: 'M12 21V8M12 8l-3-3M12 8l3-3M12 12l-3-3M12 12l3-3M12 16l-3-3M12 16l3-3',
  hammer: 'M14 6l4 4-2 2-4-4zM12 8 4 16l3 3 8-8M16 4l4 4',
  fire: 'M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 2-5 0 2 1 3 2 3 0-3-1-5 1-8z',
  crown: 'M3 18h18M4 18 3 7l5 4 4-6 4 6 5-4-1 11',
  wall: 'M3 6h18v14H3zM3 10h18M3 15h18M8 6v4M15 6v4M11 10v5M6 15v5M17 15v5',
  scroll: 'M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7M7 4a2 2 0 0 1 2 2v1M9 11h6M9 15h6',
  anvil: 'M4 8h12a4 4 0 0 0 4-4M4 8c0 3 3 4 6 4v3H7v4h10v-4h-3v-3c2 0 4-1 4-4',
  horse: 'M6 21v-6l-2-3 4-7 6-2 2 3 4 1-1 3-4-1-1 3 2 3v6M9 21v-5',
  temple: 'M3 9 12 4l9 5M4 9h16M6 9v9M10 9v9M14 9v9M18 9v9M3 20h18',
  wonder: 'M12 2 6 20h12zM9 12h6M8 16h8',
  legacy: 'M12 21V11M12 11c-4 0-7-3-7-7 4 0 7 3 7 7zM12 11c4 0 7-3 7-7-4 0-7 3-7 7zM8 21h8',
  coin: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 8v8',
  copper: 'M5 15l4-9h6l4 9-7 5z',
  tin: 'M6 6h12v12H6zM9 9h6v6H9z',
  bronze: 'M4 14h16l-2 6H6zM6 14l2-6h8l2 6',
  iron: 'M3 15h18l-3 5H6zM6 15l3-7h6l3 7',
  coal: 'M5 16l3-8 7-2 4 6-3 7-7 1zM10 11h.01M14 14h.01',
  book: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  campfire: 'M12 4c2 3 3 4 3 6a3 3 0 0 1-6 0c0-1 .5-2 1-3 .5 1 1 1.5 2 1.5 0-2-.5-3 0-4.5zM4 20l16-4M4 16l16 4',
  sun: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z',
  trap: 'M3 18h18M5 18l2-6 2 6M10 18l2-6 2 6M15 18l2-6 2 6',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  sheep: 'M7 10a3 3 0 0 1 5-2 3 3 0 0 1 5 1 3 3 0 0 1 1 6H7a3 3 0 0 1 0-5zM9 15v5M15 15v5M4 10l3 1',
  feather: 'M20 4C11 4 6 9 6 18l-2 2M6 18c6 0 11-5 14-14M9 14h5M11 11h5',
  hide: 'M6 4c2 1 4 1 6 0 2 1 4 1 6 0l-1 5 2 4-3 1 1 5c-2-1-4-1-5 1-1-2-3-2-5-1l1-5-3-1 2-4z',
  cloth: 'M4 5h16v4H4zM4 9c0 6 2 10 4 10h8c2 0 4-4 4-10M8 13h8',
  fish: 'M3 12c3-5 10-6 15 0-5 6-12 5-15 0zM18 12l3-3v6zM8 11h.01',
  skull: 'M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14zM9 11h.01M15 11h.01M10 20v-2M14 20v-2',
};

export function Icon({ name, size, class: cls }: { name?: string; size?: number; class?: string }) {
  const d = (name && P[name]) || 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z';
  return (
    <svg
      class={cls ?? 'ic'}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

/** Pfad-Daten für die Verwendung innerhalb eines größeren SVG. */
export function iconPath(name?: string): string {
  return (name && P[name]) || 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z';
}
