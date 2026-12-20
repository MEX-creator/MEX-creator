import { esc, n } from './util.mjs';

// JetBrains Mono advance width is 0.6em for every glyph.
export const MONO = 0.6;
export const textWidth = (str, size) => String(str).length * MONO * size;

export class Card {
  constructor({ w, h, theme, T = 12 }) {
    this.w = w;
    this.h = h;
    this.t = theme;
    this.theme = theme;
    this.T = T;
    this.body = '';
    this.defs = '';
    this.chars = new Set(' ');
  }

  add(s) {
    this.body += s + '\n';
  }

  def(s) {
    this.defs += s + '\n';
  }

  /** Returns the class + style attributes that run a looping keyframe animation. */
  anim(kind, delay = 0) {
    return `class="${kind}" style="animation-delay:${Number(delay).toFixed(3)}s"`;
  }

  rect(x, y, w, h, fill, rx = 0, attrs = '') {
    return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${
      rx ? ` rx="${n(rx)}"` : ''
    } fill="${fill}"${attrs ? ' ' + attrs : ''}/>`;
  }

  text(str, x, y, opts = {}) {
    const {
      size = 16,
      weight = 400,
      fill = this.t.text,
      anchor = 'start',
      delay = null,
      kind = null,
      opacity = null,
      spacing = null,
      attrs = '',
    } = opts;
    const s = String(str ?? '');
    for (const ch of s) this.chars.add(ch);
    let a = `x="${n(x)}" y="${n(y)}" font-size="${n(size)}" font-weight="${weight}" fill="${fill}"`;
    if (anchor !== 'start') a += ` text-anchor="${anchor}"`;
    if (opacity !== null) a += ` opacity="${n(opacity)}"`;
    if (spacing !== null) a += ` letter-spacing="${n(spacing)}"`;
    if (kind) a += ` ${this.anim(kind, delay ?? 0)}`;
    if (attrs) a += ' ' + attrs;
    return `<text ${a}>${esc(s)}</text>`;
  }

  /** Rounded card background with border. */
  frame(rx = 24) {
    const t = this.t;
    this.add(
      `<rect x="1" y="1" width="${n(this.w - 2)}" height="${n(this.h - 2)}" rx="${rx}" fill="${
        t.card
      }" stroke="${t.border}" stroke-width="2"/>`
    );
  }

  /** Small "Sample data" pill in the top-right corner. */
  samplePill(delay = 0.6) {
    const label = 'Sample data';
    const size = 13;
    const pw = textWidth(label, size) + 26;
    const x = this.w - 34 - pw;
    const y = 24;
    const t = this.t;
    this.add(
      `<g><rect x="${n(x)}" y="${n(y)}" width="${n(pw)}" height="28" rx="14" fill="${
        t.panel
      }" stroke="${t.border}" stroke-width="1.5"/>${this.text(label, x + 13, y + 18.5, {
        size,
        fill: t.sub,
        kind: 'fade',
        delay,
      })}</g>`
    );
  }
}
