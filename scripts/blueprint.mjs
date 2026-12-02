/**
 * The one drawing-sheet style every SVG in assets/ shares: blueprint paper, grain, a double
 * border and white ink with a slight hand wobble.
 *
 * Fonts are embedded as data URIs because GitHub serves README SVGs as images, and an
 * image cannot fetch a web font. Both are OFL subsets in assets/fonts/.
 */

import { readFileSync } from 'node:fs';

const font = (file) => readFileSync(new URL(`../assets/fonts/${file}`, import.meta.url)).toString('base64');
const FONT_CSS = `@font-face{font-family:Hand;src:url(data:font/woff2;base64,${font('ArchitectsDaughter-Regular.woff2')}) format('woff2')}
@font-face{font-family:Type;src:url(data:font/woff2;base64,${font('CourierPrime-Regular.woff2')}) format('woff2')}
.h{font-family:Hand,cursive}.t{font-family:Type,'Courier New',monospace}`;

export const PAPER = '#1f4f8f';
export const INK = '#f3f6fa';

export const esc = (text) =>
  String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * A full sheet. `body` is drawn in ink inside the border; coordinates are the sheet's own.
 *
 * @param {number} width @param {number} height @param {string} body @param {string} label alt text
 */
export function sheet(width, height, body, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">
<defs>
<style>${FONT_CSS}</style>
<pattern id="minor" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="${INK}" stroke-opacity="0.06" stroke-width="0.5"/></pattern>
<pattern id="major" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="${INK}" stroke-opacity="0.12" stroke-width="0.6"/></pattern>
<radialGradient id="vignette" cx="50%" cy="45%" r="75%"><stop offset="60%" stop-color="#0b2346" stop-opacity="0"/><stop offset="100%" stop-color="#0b2346" stop-opacity="0.45"/></radialGradient>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.09 0"/></filter>
<filter id="mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.14  0 0 0 0 0.28  0 0 0 0.55 0"/></filter>
<filter id="pen" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="1" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0.8"/></filter>
<marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1.5L10 5L0 8.5" fill="none" stroke="${INK}" stroke-width="1.2"/></marker>
</defs>
<rect width="${width}" height="${height}" fill="${PAPER}"/>
<rect width="${width}" height="${height}" filter="url(#mottle)"/>
<rect width="${width}" height="${height}" fill="url(#minor)"/>
<rect width="${width}" height="${height}" fill="url(#major)"/>
<rect width="${width}" height="${height}" filter="url(#grain)"/>
<rect width="${width}" height="${height}" fill="url(#vignette)"/>
<g fill="none" stroke="${INK}" stroke-opacity="0.9">
<rect x="8" y="8" width="${width - 16}" height="${height - 16}" stroke-width="1.8"/>
<rect x="14" y="14" width="${width - 28}" height="${height - 28}" stroke-width="0.6"/>
</g>
<g filter="url(#pen)" fill="${INK}" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">
${body}
</g>
</svg>
`;
}

/** Ink text. Stroke is off so the pen group's stroke doesn't outline glyphs. */
export function text(x, y, content, { size = 13, cls = 't', anchor = 'start', opacity = 0.92, extra = '' } = {}) {
  return `<text x="${x}" y="${y}" class="${cls}" font-size="${size}" text-anchor="${anchor}" stroke="none" fill-opacity="${opacity}" ${extra}>${esc(content)}</text>`;
}

/** A thin ink line. */
export function line(x1, y1, x2, y2, { width = 1, extra = '' } = {}) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${width}" ${extra}/>`;
}

/**
 * A dimension: extension lines from the two points to the offset, an arrowed line between
 * them, and the value written on it. Horizontal when y1 === y2, vertical when x1 === x2.
 */
export function dimension(x1, y1, x2, y2, offset, value) {
  if (y1 === y2) {
    const y = y1 + offset;
    const s = Math.sign(offset);
    return [
      line(x1, y1 + 4 * s, x1, y + 5 * s, { width: 0.6 }),
      line(x2, y2 + 4 * s, x2, y + 5 * s, { width: 0.6 }),
      line(x1, y, x2, y, { width: 0.8, extra: 'marker-start="url(#arrow)" marker-end="url(#arrow)"' }),
      text((x1 + x2) / 2, y - 5, value, { size: 12, anchor: 'middle' })
    ].join('\n');
  }
  if (x1 === x2) {
    const x = x1 + offset;
    const s = Math.sign(offset);
    return [
      line(x1 + 4 * s, y1, x + 5 * s, y1, { width: 0.6 }),
      line(x2 + 4 * s, y2, x + 5 * s, y2, { width: 0.6 }),
      line(x, y1, x, y2, { width: 0.8, extra: 'marker-start="url(#arrow)" marker-end="url(#arrow)"' }),
      text(x - 6, (y1 + y2) / 2, value, { size: 12, anchor: 'middle', extra: `transform="rotate(-90 ${x - 6} ${(y1 + y2) / 2})"` })
    ].join('\n');
  }
  throw new Error('dimension: points must share an x or a y');
}
