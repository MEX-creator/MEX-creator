import { mix } from './util.mjs';

// Colours from the design file. Light / dark.
const BASE = {
  light: {
    card: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    sub: '#7A5E5A',
    panel: '#F5E6E0',
    panelBorder: '#EAD3CC',
    sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    accent: '#E1141A',
    // tower block shades: low, mid, top
    tower: [1, 2, 3],
    photoTarget: '#E1141A',
    streakIndex: 4,
  },
  dark: {
    card: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    sub: '#A98F8B',
    panel: '#1E0F10',
    panelBorder: '#2E1A1C',
    sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    accent: '#E1141A',
    tower: [1, 2, 4],
    photoTarget: '#FF5A5E',
    streakIndex: 4,
  },
};

export function makeTheme(mode) {
  const base = BASE[mode] || BASE.light;
  const t = { ...base, mode, dark: mode === 'dark' };
  // Ten shades of the accent for the photo, from very light to full accent. Background cells stay empty.
  t.photo = Array.from({ length: 10 }, (_, i) => mix(base.card, base.photoTarget, 0.16 + i * 0.093));
  return t;
}
