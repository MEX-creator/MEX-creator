import { contrast, truncate, textWidth, n } from '../util.mjs';
import { findIcon } from './stack.mjs';

// Extra line icons for links that simple-icons does not cover in a clean way.
const LINE_ICONS = {
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.5 4.2 5.5 4.2 9s-1.4 6.5-4.2 9c-2.8-2.5-4.2-5.5-4.2-9S9.2 5.5 12 3z"/>',
  bag: '<path d="M5.5 8.5h13l1 11.5h-15l1-11.5z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.8 7l8.2 6.2L20.2 7"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};

export function linkIcon(iconKey) {
  const raw = String(iconKey || '').toLowerCase().trim();
  if (LINE_ICONS[raw]) return { line: LINE_ICONS[raw] };
  if (raw === 'email' || raw === 'gmail') return { line: LINE_ICONS.mail };
  const si = findIcon(raw);
  return si ? { si } : { line: LINE_ICONS.link };
}

/** Small link button (290 x 92). Each button is its own card, wrapped in a link in README. */
export function build(card, ctx, link, index) {
  const t = card.theme;
  const w = card.w;
  const h = card.h;

  const icon = linkIcon(link.icon || link.label);
  const iconSize = 26;
  const ix = 26;
  const iy = (h - iconSize) / 2;
  const label = truncate(String(link.label || link.url || 'Link'), Math.floor((w - 62 - 52) / (0.6 * 17)));

  let iconMarkup;
  if (icon.si) {
    const hex = '#' + icon.si.hex;
    const color = contrast(hex, t.panel) < 2.2 ? t.text : hex;
    iconMarkup = `<path d="${icon.si.path}" fill="${color}" transform="translate(${n(ix)},${n(
      iy
    )}) scale(${n(iconSize / 24)})"/>`;
  } else {
    iconMarkup =
      `<g transform="translate(${n(ix)},${n(iy)}) scale(${n(iconSize / 24)})" fill="none" stroke="${
        t.accent
      }" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icon.line}</g>`;
  }

  const arrowX = w - 44;
  const arrowY = h / 2;
  const arrow = `<path d="M${arrowX} ${arrowY}h13m-5.5-5.5l5.5 5.5-5.5 5.5" fill="none" stroke="${
    t.sub
  }" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

  card.add(
    `<g ${card.anim('pop', 0.22 + index * 0.14)}>` +
      card.rect(1, 1, w - 2, h - 2, t.panel, 20, `stroke="${t.border}" stroke-width="2"`) +
      `<rect x="16" y="${n(h / 2 - 15)}" width="4" height="30" rx="2" fill="${t.accent}"/>` +
      iconMarkup +
      card.text(label, 64, h / 2 + 6, { size: 17, weight: 700 }) +
      arrow +
      `</g>`
  );
  void textWidth;
}
