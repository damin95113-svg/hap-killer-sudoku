// Minimal stroke icons (24px grid).
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const I = ({ d, size = 22 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={d} {...P} /></svg>
);
export const IconUndo = () => <I d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />;
export const IconRedo = () => <I d="m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3" />;
export const IconErase = () => <I d="M20 20H9l-5-5a2 2 0 0 1 0-3l8-8a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 8M8 11l6 6" />;
export const IconPencil = () => <I d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />;
export const IconBulb = () => <I d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />;
export const IconBack = () => <I d="M15 5 8 12l7 7" />;
export const IconPause = () => <I d="M9 5v14M15 5v14" />;
export const IconPlay = () => <I d="M8 5v14l11-7L8 5Z" />;
export const IconMore = () => <I d="M5 12h.01M12 12h.01M19 12h.01" />;
export const IconGear = () => <I d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />;
export const IconBook = () => <I d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM4 19a2 2 0 0 1 2-2h13" />;
export const IconChart = () => <I d="M4 20V10M10 20V4M16 20v-7M22 20H2" />;
export const IconClose = () => <I d="M6 6l12 12M18 6 6 18" />;
export const IconWand = () => <I d="m15 4 5 5L9 20H4v-5L15 4ZM12 7l5 5" />;
export const IconCal = () => <I d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6ZM4 10h16M9 2v4M15 2v4" />;
