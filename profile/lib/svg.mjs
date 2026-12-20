import { XMLValidator } from 'fast-xml-parser';
import { fontFaceCss } from './font.mjs';
import { esc } from './util.mjs';

/**
 * Every card loops: build, hold, clear, build again.
 * Percentages are relative to --T (10 to 14 seconds). The hidden/building state lives inside
 * @media (prefers-reduced-motion: no-preference), so with reduced motion the SVG shows the
 * finished card and nothing moves.
 */
function baseCss(T) {
  const s = `${T}s`;
  return `
text{font-family:'JBM','JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace}
@media (prefers-reduced-motion: no-preference){
.pop,.drop,.fade,.fadeup,.flip,.grow,.flick,.sweep{animation-duration:${s};animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:cubic-bezier(.22,1,.36,1)}
.pop{animation-name:pop;transform-box:fill-box;transform-origin:center}
.flip{animation-name:flip;transform-box:fill-box;transform-origin:center}
.grow{animation-name:grow;transform-box:fill-box;transform-origin:center top;animation-timing-function:ease-out}
.drop{animation-name:drop}
.fade{animation-name:fade}
.fadeup{animation-name:fadeup}
.flick{animation-name:flick;animation-timing-function:linear}
.sweep{animation-name:sweep}
@keyframes pop{0%{opacity:0;transform:scale(.2)}4%{opacity:1;transform:scale(1.12)}6.5%{transform:scale(1)}84%{opacity:1;transform:scale(1)}90%{opacity:0;transform:scale(.55)}100%{opacity:0;transform:scale(.2)}}
@keyframes flip{0%{opacity:0;transform:scaleY(.04)}4%{opacity:1;transform:scaleY(1.14)}6%{transform:scaleY(.93)}8%{transform:scaleY(1)}84%{opacity:1;transform:scaleY(1)}90%{opacity:0;transform:scaleY(.04)}100%{opacity:0;transform:scaleY(.04)}}
@keyframes drop{0%{opacity:0;transform:translateY(-90px)}3.5%{opacity:1;transform:translateY(3px)}5%{transform:translateY(-2px)}6.5%{transform:translateY(0)}84%{opacity:1;transform:translateY(0)}90%{opacity:0;transform:translateY(-16px)}100%{opacity:0;transform:translateY(-90px)}}
@keyframes fade{0%{opacity:0}4%{opacity:1}84%{opacity:1}90%{opacity:0}100%{opacity:0}}
@keyframes fadeup{0%{opacity:0;transform:translateY(12px)}5%{opacity:1;transform:translateY(0)}84%{opacity:1;transform:translateY(0)}90%{opacity:0;transform:translateY(0)}100%{opacity:0;transform:translateY(0)}}
@keyframes grow{0%{opacity:1;transform:scaleY(0)}11%{opacity:1;transform:scaleY(1)}86%{opacity:1;transform:scaleY(1)}92%{opacity:0;transform:scaleY(1)}100%{opacity:0;transform:scaleY(0)}}
@keyframes flick{0%{opacity:1}3%{opacity:.2}6%{opacity:1}9%{opacity:.45}12%{opacity:1}14%{opacity:0}100%{opacity:0}}
@keyframes sweep{0%,21%{opacity:0;transform:translateX(0)}22%{opacity:.9}36%{opacity:0;transform:translateX(1150px)}100%{opacity:0;transform:translateX(1150px)}}
}`.trim();
}

export async function finalizeSvg(card, { title }) {
  const fontCss = await fontFaceCss(card.chars);
  const css = `${fontCss}\n${baseCss(card.T)}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${card.w}" height="${card.h}" viewBox="0 0 ${card.w} ${card.h}" role="img" aria-label="${esc(title)}">\n` +
    `<title>${esc(title)}</title>\n` +
    `<style>${css}</style>\n` +
    `<defs>${card.defs}</defs>\n` +
    card.body +
    `</svg>\n`
  );
}

/** Check that the SVG is well formed and has no template leaks. */
export function validateSvg(svg) {
  const issues = [];
  const ok = XMLValidator.validate(svg);
  if (ok !== true) {
    issues.push(`XML: ${ok.err?.msg || 'invalid'} (line ${ok.err?.line})`);
  }
  if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) issues.push('Missing SVG namespace');
  // Test the markup only: embedded base64 font data can contain the text "NaN" by chance.
  const markup = svg.replace(/<style>[\s\S]*?<\/style>/g, '');
  if (/undefined|NaN|\[object Object\]/.test(markup)) {
    const m = markup.match(/.{0,40}(undefined|NaN|\[object Object\]).{0,40}/);
    issues.push(`Bad value in SVG: ${m ? m[0].trim() : ''}`);
  }
  if (!/@keyframes/.test(svg)) issues.push('No animation keyframes');
  if (!/@font-face/.test(svg)) issues.push('No embedded font');
  return issues;
}
