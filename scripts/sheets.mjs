/**
 * Draws the static sheets in assets/: header (Fig. 1), specs, timeline and footer.
 * The facts live here; edit them and run `node scripts/sheets.mjs`.
 */

import { writeFileSync } from 'node:fs';
import { sheet, text, line, dimension } from './blueprint.mjs';

const out = (name, svg) => writeFileSync(new URL(`../assets/${name}`, import.meta.url), svg);
const W = 860;

/** Cubic bezier point, for placing lace stitches on a seam. */
const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map((i) => u ** 3 * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t ** 3 * p3[i]);
};

/** Pen-plotter draw-on, once. */
const plot = (delay) =>
  `pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" to="0" begin="${delay}s" dur="1.4s" fill="freeze"/></path`;

function header() {
  // Ball in side view: tips at x 520 and 780, so 260 px stands for the 280–300 mm length.
  const seam = [[520, 165], [580, 128], [720, 128], [780, 165]];
  const laces = [];
  for (let t = 0.38; t <= 0.63; t += 0.035) {
    const [x, y] = bez(...seam, t);
    laces.push(line(x, y - 6, x, y + 6, { width: 1.1 }));
  }
  const body = [
    text(40, 40, 'Est. 2023', { size: 11 }),
    text(W / 2, 40, 'J. FRUSHER', { size: 11, anchor: 'middle', extra: 'letter-spacing="3"' }),
    text(W - 40, 40, 'Sheet 1 of 4', { size: 11, anchor: 'end' }),

    text(40, 122, 'Jacob Frusher', { cls: 'h', size: 50 }),
    text(42, 160, 'MEng Mechanical with Biomedical Engineering', { size: 14 }),
    text(42, 180, 'University of Southampton, 2023 – 2028', { size: 14 }),
    text(42, 218, 'Process engineer by day.', { size: 14 }),
    text(42, 238, 'Simulations, signal chains and small tools by night.', { size: 14 }),

    `<path d="M520 165C560 82 740 82 780 165C740 248 560 248 520 165Z" fill="none" stroke-width="1.6" ${plot(0.2)}>`,
    `<path d="M520 165C580 128 720 128 780 165" fill="none" stroke-width="1" ${plot(0.8)}>`,
    `<path d="M520 165C580 202 720 202 780 165" fill="none" stroke-width="1" ${plot(0.9)}>`,
    `<g opacity="0"><set attributeName="opacity" to="1" begin="1.8s" fill="freeze"/>${laces.join('')}</g>`,

    dimension(520, 165, 780, 165, 100, '280 – 300'),
    dimension(650, 103, 650, 227, 170, 'Ø 185 – 197'),

    '<path d="M575 100Q585 120 590 136" fill="none" stroke-width="0.8"/>',
    text(566, 96, '10', { cls: 'h', size: 18 }),
    '<path d="M722 92Q705 110 690 126" fill="none" stroke-width="0.8"/>',
    text(724, 90, '12', { cls: 'h', size: 18 }),

    text(450, 296, 'Fig. 1.', { cls: 'h', size: 24 }),
    text(W - 40, 294, 'size 5 ball, as seen by a loosehead (rarely)', { size: 11, anchor: 'end' })
  ];
  out('header.svg', sheet(W, 320, body.join('\n'), 'Jacob Frusher. MEng Mechanical with Biomedical Engineering, University of Southampton, 2023 to 2028. Process engineer by day; simulations, signal chains and small tools by night. Drawn as a blueprint with a dimensioned rugby ball, Fig. 1.'));
}

function specs() {
  const rows = [
    ['NAME', 'Jacob Frusher'],
    ['COURSE', 'MEng Mechanical with Biomedical Engineering'],
    ['INSTITUTION', 'University of Southampton, 2023 – 2028'],
    ['PLACEMENT', 'OSAT process engineering, Custom Interconnect'],
    ['', 'Jun 2026 – Jun 2027'],
    ['DISSERTATION', 'PBPK-ABM tumour model, 2026: 95%, best poster in cohort'],
    ['OFF HOURS', 'Simulations, signal chains, small tools'],
    ['POSITION', 'Loosehead prop, No. 1']
  ];
  const top = 62;
  const h = 26;
  const x0 = 40;
  const x1 = W - 40;
  const split = 210;
  const body = [
    text(x0, 42, 'SPECIFICATIONS', { size: 14, extra: 'letter-spacing="3"' }),
    text(x1, 42, 'Sheet 2 of 4', { size: 11, anchor: 'end' }),
    `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${rows.length * h}" fill="none" stroke-width="1.2"/>`,
    line(split, top, split, top + rows.length * h, { width: 0.7 }),
    ...rows.map(([k, v], i) => {
      const y = top + i * h;
      // A continuation row shares its label's cell, so no rule above it.
      const rule = i > 0 && k ? line(x0, y, x1, y, { width: 0.5 }) : '';
      return [rule, text(x0 + 10, y + 18, k, { size: 11, extra: 'letter-spacing="1.5"', opacity: 0.75 }), text(split + 12, y + 18, v, { size: 14 })].join('');
    })
  ];
  const notesY = top + rows.length * h + 36;
  body.push(
    text(x0, notesY, 'Note 1: only one of the hobbies involves scrums.', { cls: 'h', size: 17 }),
    text(x0, notesY + 24, "Note 2: if it's broken, check the units. Then check them again.", { cls: 'h', size: 17 })
  );
  out('specs.svg', sheet(W, notesY + 50, body.join('\n'), `Specifications. ${rows.map(([k, v]) => `${k} ${v}`).join('. ')}.`));
}

function timeline() {
  const events = [
    ['2023', 'Started the MEng', 'Mech with Biomed, Southampton'],
    ['2026', 'Dissertation', '95%, best poster in cohort'],
    ['Jun 2026', 'Placement starts', 'OSAT process eng, Custom Interconnect'],
    ['Jun 2027', 'Placement ends', 'back to Southampton'],
    ['2028', 'Graduation', 'expected']
  ];
  const ax = 140;
  const x0 = 120;
  const step = (W - 240) / (events.length - 1);
  const body = [
    text(40, 42, 'CHRONOLOGY', { size: 14, extra: 'letter-spacing="3"' }),
    text(W - 40, 42, 'Sheet 3 of 4  ·  not to scale', { size: 11, anchor: 'end' }),
    line(x0 - 30, ax, W - x0 + 30, ax, { width: 1.4 }),
    ...events.map(([when, what, note], i) => {
      const x = x0 + i * step;
      const up = i % 2 === 0;
      const y = up ? ax - 70 : ax + 46;
      return [
        line(x, ax - 6, x, ax + 6, { width: 1.4 }),
        `<circle cx="${x}" cy="${ax}" r="3" stroke="none"/>`,
        line(x, up ? ax - 10 : ax + 10, x, up ? ax - 30 : ax + 28, { width: 0.6, extra: 'stroke-dasharray="3 3"' }),
        text(x, y, when, { size: 12, anchor: 'middle', opacity: 0.8 }),
        text(x, y + 20, what, { cls: 'h', size: 18, anchor: 'middle' }),
        text(x, y + 37, note, { size: 11, anchor: 'middle', opacity: 0.8 })
      ].join('\n');
    })
  ];
  out('timeline.svg', sheet(W, 260, body.join('\n'), `Chronology. ${events.map((e) => e.join(': ')).join('. ')}.`));
}

function footer() {
  const bx = 470;
  const by = 26;
  const bw = W - 40 - bx;
  const cell = (x, y, label, value) =>
    text(x + 8, y + 13, label, { size: 9, opacity: 0.65, extra: 'letter-spacing="1"' }) + text(x + 8, y + 31, value, { size: 13 });
  const body = [
    text(40, 44, 'NOTES', { size: 11, extra: 'letter-spacing="2"', opacity: 0.75 }),
    text(40, 66, '1. All dimensions in mm.', { size: 12 }),
    text(40, 84, '2. Do not scale this drawing.', { size: 12 }),
    text(40, 102, '3. Drawn by script, checked by hand.', { size: 12 }),
    `<rect x="${bx}" y="${by}" width="${bw}" height="90" fill="none" stroke-width="1.2"/>`,
    line(bx, by + 40, bx + bw, by + 40, { width: 0.6 }),
    line(bx + bw / 3, by + 40, bx + bw / 3, by + 90, { width: 0.6 }),
    line(bx + (2 * bw) / 3, by + 40, bx + (2 * bw) / 3, by + 90, { width: 0.6 }),
    cell(bx, by, 'TITLE', ''),
    text(bx + 8, by + 32, 'Profile of J. Frusher', { cls: 'h', size: 20 }),
    cell(bx, by + 44, 'DRAWN', 'J. FRUSHER'),
    cell(bx + bw / 3, by + 44, 'SCALE', 'NTS'),
    cell(bx + (2 * bw) / 3, by + 44, 'SHEETS', '4')
  ];
  out('footer.svg', sheet(W, 142, body.join('\n'), 'Title block: Profile of J. Frusher. Notes: all dimensions in mm, do not scale this drawing, drawn by script, checked by hand.'));
}

header();
specs();
timeline();
footer();
