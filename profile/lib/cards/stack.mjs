import * as SI from 'simple-icons';
import { contrast, textWidth, truncate, n } from '../util.mjs';

const bySlug = new Map();
for (const v of Object.values(SI)) {
  if (v && typeof v === 'object' && v.slug) bySlug.set(v.slug, v);
}

const ALIAS = {
  'node.js': 'nodedotjs',
  nodejs: 'nodedotjs',
  'next.js': 'nextdotjs',
  nextjs: 'nextdotjs',
  'tailwind css': 'tailwindcss',
  tailwind: 'tailwindcss',
  'react native': 'react',
  reactnative: 'react',
  'claude code': 'claude',
  'gemini': 'googlegemini',
  'google gemini': 'googlegemini',
  'godot': 'godotengine',
  'godot 4': 'godotengine',
  'godot engine': 'godotengine',
  'shell': 'gnubash',
  'bash': 'gnubash',
  'gmail api': 'gmail',
  'gmail': 'gmail',
  'html / css / javascript': 'html5',
  'html': 'html5',
  'css': 'css',
  'postgres': 'postgresql',
  'c++': 'cplusplus',
  'c#': 'csharp',
  'three.js': 'threedotjs',
  'expo': 'expo',
  'cisco ios': 'cisco',
  'whatsapp cloud api': 'whatsapp',
  'google cloud': 'googlecloud',
  'sqlite': 'sqlite',
};

export function findIcon(key) {
  const raw = String(key || '').toLowerCase().trim();
  const direct = raw.replace(/[^a-z0-9]/g, '');
  return bySlug.get(direct) || bySlug.get(ALIAS[raw]) || null;
}

export function stackHeight(config) {
  const count = Math.min(16, (config.stack || []).length);
  const rows = Math.max(1, Math.ceil(count / 8));
  return 76 + rows * 128 + (rows - 1) * 14 + 34;
}

export function build(card, { config }) {
  const t = card.theme;
  const items = (config.stack || []).slice(0, 16);
  card.frame();

  card.add(card.text('Stack', 46, 54, { size: 22, weight: 700, kind: 'fadeup', delay: 0.12 }));
  card.add(
    card.text('tools I build with', card.w - 46, 53, {
      size: 14,
      fill: t.sub,
      anchor: 'end',
      kind: 'fade',
      delay: 0.25,
    })
  );

  const tileW = 133;
  const tileH = 128;
  const gap = 14;
  const top = 76;

  items.forEach((raw, i) => {
    const item = typeof raw === 'string' ? { name: raw, icon: raw } : raw;
    const row = Math.floor(i / 8);
    const col = i % 8;
    const inRow = Math.min(8, items.length - row * 8);
    const rowW = inRow * tileW + (inRow - 1) * gap;
    const x = (card.w - rowW) / 2 + col * (tileW + gap);
    const y = top + row * (tileH + gap);
    const icon = findIcon(item.icon || item.name);
    const hex = icon ? '#' + icon.hex : null;
    const color = icon ? (contrast(hex, t.panel) < 2.2 ? t.text : hex) : t.accent;
    const cx = tileW / 2;

    let logo;
    const scale = 46 / 24;
    const lx = n(cx - 23);
    const ly = 22;
    if (icon) {
      logo = `<path d="${icon.path}" fill="${color}" transform="translate(${lx},${ly}) scale(${n(scale)})"/>`;
    } else {
      // Simple line icon fallback.
      logo =
        `<g transform="translate(${lx},${ly}) scale(${n(scale)})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` +
        `<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9.5 9l-2.5 3 2.5 3M14.5 9l2.5 3-2.5 3M13 8.2l-2 7.6"/></g>`;
    }

    const label = truncate(String(item.name || ''), Math.floor((tileW - 14) / (0.6 * 13)));
    const delay = 0.28 + i * 0.11;

    card.add(
      `<g transform="translate(${n(x)},${n(y)})"><g ${card.anim('flip', delay)}>` +
        card.rect(0, 0, tileW, tileH, t.panel, 18, `stroke="${t.panelBorder}" stroke-width="1.5"`) +
        logo +
        `<text x="${n(cx)}" y="101" font-size="13" fill="${t.text}" text-anchor="middle">${label
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</text>` +
        `</g></g>`
    );
    for (const ch of label) card.chars.add(ch);
  });
}

// Keep textWidth imported helpers referenced for future layouts.
export const _helpers = { textWidth };
