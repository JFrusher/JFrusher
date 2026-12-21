/**
 * Draws assets/project-map.svg: every public repo on a radial tree, category > subcategory > repo.
 * The grouping lives here; edit it and run `node scripts/project-map.mjs`.
 */

import { writeFileSync } from 'node:fs';
import { sheet, text, line, PAPER } from './blueprint.mjs';

const MAIN = ['PortDB', 'Knotwork', 'SilentSolution'];

// Subcategory names are [first line, second line].
const MAP = [
  ['MEDICINE & BIOLOGY', [
    [['Tumour', 'models'], ['PBPK-ABM-thesis', 'TAS']],
    [['Clinical', 'sims'], ['CathSim', 'Medtech']],
    [['Muscle', 'signals'], ['EMGine', 'EMG']],
    [['Health', 'systems'], ['MALLI', 'dtn-medical-mesh', 'Threadline']]
  ]],
  ['SIMULATION & PLAY', [
    [['Ports &', 'traffic'], ['PortDB', 'PortSkylines', 'motorway-flow-sim']],
    [['Games &', 'puzzles'], ['SilentSolution', 'SSAP', 'linkedin-puzzle-solvers']],
    [['Control &', 'tracking'], ['Lunar-Lander', 'MouseSim']],
    [['Rugby'], ['RADL', 'phase-trace']]
  ]],
  ['ENGINEERING TOOLS', [
    [['Code &', 'testing'], ['RepoLens', 'MONTI', 'VibeSim', 'WarRoom']],
    [['Encoding', '& search'], ['poly-compress', 'img-bezier-fit', 'Chromograph', 'AeroPacket', 'Ultrathink']],
    [['GitHub', 'profile'], ['readme-svg-generator', 'JFrusher', 'JFrusher.github.io']]
  ]],
  ['LIFE & COMMUNITY', [
    [['Weddings'], ['Knotwork', 'cadence', 'Brigade', 'Tableaux', 'Plaque', 'Toke', 'CardFolio']],
    [['Faith'], ['Manna', 'theos-engine']],
    [['Teaching'], ['STE-Lingo', 'DCE-Workshops', 'DCE-code-workshops']],
    [['Home'], ['OctoTrace', 'convert_heic']]
  ]]
];

const repos = MAP.flatMap(([, subs]) => subs.flatMap(([, names]) => names));
if (new Set(repos).size !== repos.length) throw new Error('project-map: a repo is listed twice');
for (const name of MAIN) if (!repos.includes(name)) throw new Error(`project-map: main project ${name} is not on the map`);

const W = 860;
const H = 880;
const CX = W / 2;
const CY = 452;
const R = { hub: 68, bandIn: 98, bandOut: 126, sub: 136, node: 212, leaf: 254 };
const SUB_GAP = 0.45; // gaps are measured in leaves
const CAT_GAP = 0.9;

const subCount = MAP.reduce((n, [, subs]) => n + subs.length, 0);
const step = (2 * Math.PI) / (repos.length + (subCount - MAP.length) * SUB_GAP + MAP.length * CAT_GAP);

const at = (r, a) => [CX + r * Math.cos(a), CY + r * Math.sin(a)].map((n) => n.toFixed(1));
const arc = (r, a0, a1, sweep) => `A${r} ${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${sweep} ${at(r, a1).join(' ')}`;

/** Text running along the radius, turned over on the left half so it never reads upside down. */
function spoke(r, a, content, { shift = 0, ...style }) {
  const left = Math.cos(a) < 0;
  const turn = `translate(${CX} ${CY}) rotate(${((a * 180) / Math.PI + (left ? 180 : 0)).toFixed(2)})`;
  return text(left ? -r : r, (style.size * 0.33 + shift).toFixed(1), content, { ...style, anchor: left ? 'end' : 'start', extra: `transform="${turn}"` });
}

function category(name, a0, a1, id) {
  const flip = Math.sin((a0 + a1) / 2) > 0;
  const r = (R.bandIn + R.bandOut) / 2 + (flip ? 4 : -4);
  const [from, to] = flip ? [a1, a0] : [a0, a1];
  return [
    `<path d="M${at(R.bandIn, a0).join(' ')}${arc(R.bandIn, a0, a1, 1)}L${at(R.bandOut, a1).join(' ')}${arc(R.bandOut, a1, a0, 0)}Z" stroke-width="1"/>`,
    line(...at(R.hub, (a0 + a1) / 2), ...at(R.bandIn, (a0 + a1) / 2), { width: 1.4 }),
    `<path id="${id}" d="M${at(r, from).join(' ')}${arc(r, from, to, flip ? 0 : 1)}" fill="none" stroke="none"/>`,
    `<text class="t" font-size="11.5" font-weight="bold" fill="${PAPER}" stroke="none" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${name.replace('&', '&amp;')}</textPath></text>`
  ].join('');
}

function leaf(name, a, node) {
  const main = MAIN.includes(name);
  const mid = (R.node + R.leaf) / 2;
  return [
    `<path d="M${at(R.node, node).join(' ')}C${at(mid, node).join(' ')} ${at(mid, a).join(' ')} ${at(R.leaf, a).join(' ')}" fill="none" stroke-width="${main ? 2 : 0.8}"/>`,
    `<circle cx="${at(R.leaf, a)[0]}" cy="${at(R.leaf, a)[1]}" r="${main ? 5.5 : 2.4}" stroke="none"/>`,
    spoke(R.leaf + (main ? 11 : 8), a, name, main ? { cls: 'h', size: 23, opacity: 1 } : { size: 13 })
  ].join('');
}

const body = [
  text(40, 46, 'PROJECT MAP', { size: 14, extra: 'letter-spacing="3"' }),
  text(40, 66, `${repos.length} public repositories`, { size: 12, opacity: 0.8 }),
  `<circle cx="${W - 142}" cy="42" r="5.5" stroke="none"/>`,
  text(W - 40, 46, 'main projects', { size: 12, anchor: 'end' }),
  `<circle cx="${CX}" cy="${CY}" r="${R.hub}" fill="none" stroke-width="1.6"/>`,
  text(CX, CY - 3, 'Jacob', { cls: 'h', size: 27, anchor: 'middle' }),
  text(CX, CY + 25, 'Frusher', { cls: 'h', size: 27, anchor: 'middle' })
];

let a = -Math.PI / 2 + (CAT_GAP * step) / 2;
MAP.forEach(([name, subs], i) => {
  const start = a;
  subs.forEach(([label, names], j) => {
    if (j > 0) a += SUB_GAP * step;
    const node = a + (names.length * step) / 2;
    label.forEach((part, k) => {
      // On the left half the text is turned over, but its lines still read top to bottom.
      body.push(spoke(R.sub, node, part, { size: 12, shift: (k - (label.length - 1) / 2) * 12.5 }));
    });
    // Courier is 0.6 em wide, so this starts just past the longest line of the label.
    const labelEnd = R.sub + Math.max(...label.map((part) => part.length)) * 7.2 + 5;
    body.push(line(...at(labelEnd, node), ...at(R.node, node), { width: 0.8 }));
    for (const repo of names) {
      body.push(leaf(repo, a + step / 2, node));
      a += step;
    }
  });
  body.push(category(name, start, a, `cat${i}`));
  a += CAT_GAP * step;
});

const alt = `Project map. ${MAP.map(([name, subs]) => `${name}: ${subs.map(([label, names]) => `${label.join(' ')} (${names.join(', ')})`).join('; ')}`).join('. ')}.`;
writeFileSync(new URL('../assets/project-map.svg', import.meta.url), sheet(W, H, body.join('\n'), alt));
