/**
 * Community Lunar Lander. Each issue titled `lander: up|left|right|coast` is one step of a
 * tiny physics sim. State lives in game/lander.json; the board is redrawn to assets/lander.svg.
 *
 * Run by .github/workflows/lander.yml on issue open. Prints the reply for the issue to stdout.
 * An unrecognised title prints help and writes nothing.
 *
 * Units are arbitrary: x in 0..100 across, y is altitude, one move is one time step.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STATE = new URL('../game/lander.json', import.meta.url);
const SVG = new URL('../assets/lander.svg', import.meta.url);

export const MOVES = {
  up: { dvx: 0, dvy: 2.5, fuel: 10 },
  left: { dvx: -1.5, dvy: 0, fuel: 5 },
  right: { dvx: 1.5, dvy: 0, fuel: 5 },
  coast: { dvx: 0, dvy: 0, fuel: 0 }
};
const GRAVITY = 1;
export const PAD = [60, 80];
const SAFE_VY = 3;
const SAFE_VX = 1.5;
const LOG_LENGTH = 6;

/** Start position varies per game so each one plays differently. @param {number} game */
export function newShip(game) {
  return { x: 10 + ((game * 37) % 30), y: 90, vx: 1, vy: 0, fuel: 100, moves: 0, crew: [] };
}

export function newState() {
  return { game: 1, ship: newShip(1), landed: 0, crashed: 0, log: [], last: null };
}

/** @param {string} title @returns {keyof MOVES | null} */
export function parseMove(title) {
  const match = /^\s*lander:\s*(up|left|right|coast)\s*$/i.exec(title ?? '');
  return match ? /** @type {keyof MOVES} */ (match[1].toLowerCase()) : null;
}

/**
 * One step. Thrust you can't afford becomes a coast. Touching y=0 ends the game: on the pad
 * and slow is a landing, anything else a crash. Leaving the sides or the top is lost.
 */
export function play(state, move, pilot) {
  const wanted = MOVES[move];
  if (!wanted) throw new Error(`unknown move: ${move}`);

  const ship = { ...state.ship };
  const burn = ship.fuel >= wanted.fuel ? wanted : MOVES.coast;
  ship.vx += burn.dvx;
  ship.vy += burn.dvy - GRAVITY;
  ship.fuel -= burn.fuel;
  ship.x += ship.vx;
  ship.y += ship.vy;
  ship.moves += 1;
  ship.crew = ship.crew.includes(pilot) ? ship.crew : [...ship.crew, pilot];

  const log = [{ game: state.game, pilot, move: burn === wanted ? move : `${move} (no fuel)` }, ...state.log].slice(0, LOG_LENGTH);

  let outcome = null;
  if (ship.x < 0 || ship.x > 100 || ship.y > 150) {
    outcome = 'lost';
  } else if (ship.y <= 0) {
    ship.y = 0;
    const onPad = ship.x >= PAD[0] && ship.x <= PAD[1];
    outcome = onPad && -ship.vy <= SAFE_VY && Math.abs(ship.vx) <= SAFE_VX ? 'landed' : 'crashed';
  }

  if (!outcome) return { ...state, ship, log };

  return {
    game: state.game + 1,
    ship: newShip(state.game + 1),
    landed: state.landed + (outcome === 'landed' ? 1 : 0),
    crashed: state.crashed + (outcome === 'landed' ? 0 : 1),
    log,
    last: { game: state.game, outcome, moves: ship.moves, crew: ship.crew.length, x: ship.x, vx: ship.vx, vy: ship.vy }
  };
}

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** @param {ReturnType<typeof newState>} state */
export function render(state) {
  const { ship } = state;
  const px = (x) => 40 + x * 5.2;
  const py = (y) => 290 - y * 1.6; // y 100 sits at 130, under the HUD
  const sx = px(Math.min(100, Math.max(0, ship.x)));
  const sy = py(Math.min(100, Math.max(0, ship.y)));
  const fuelWidth = (ship.fuel / 100) * 120;
  const last = state.last
    ? `GAME ${state.last.game}: ${state.last.outcome.toUpperCase()} after ${state.last.moves} moves, ${state.last.crew} pilot${state.last.crew === 1 ? '' : 's'}`
    : 'NO GAMES FINISHED YET';
  const log = state.log
    .map((entry, i) => `<text x="580" y="${78 + i * 16}" text-anchor="end" opacity="${1 - i * 0.13}">${esc(entry.pilot)} · ${esc(entry.move)}</text>`)
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="620" height="340" viewBox="0 0 620 340" role="img" aria-label="Lunar lander, game ${state.game}: altitude ${ship.y}, fuel ${ship.fuel}">
  <defs>
    <pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#1e4d8f" stroke-width="0.6"/></pattern>
    <marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#7fd4ff"/></marker>
  </defs>
  <rect width="620" height="340" rx="10" fill="#0a2a5e"/>
  <rect x="10" y="10" width="600" height="320" fill="url(#g)"/>
  <rect x="10" y="10" width="600" height="320" fill="none" stroke="#e8f1ff" stroke-width="1.5"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="12" fill="#e8f1ff">
    <text x="24" y="34" font-size="14" font-weight="700">LUNAR LANDER · GAME ${state.game} · MOVE ${ship.moves}</text>
    <text x="24" y="54">ALT ${ship.y}   VX ${ship.vx}   VY ${ship.vy}</text>
    <text x="24" y="74">FUEL</text>
    <rect x="62" y="64" width="120" height="12" fill="none" stroke="#7fd4ff"/>
    <rect x="62" y="64" width="${fuelWidth}" height="12" fill="#7fd4ff"/>
    <text x="24" y="94" fill="#9cc6f0">LANDED ${state.landed} · CRASHED ${state.crashed}</text>
    <text x="24" y="114" fill="#9cc6f0">${esc(last)}</text>
    <text x="580" y="58" text-anchor="end" fill="#9cc6f0">RECENT PILOTS</text>
    ${log}
  </g>
  <line x1="40" y1="${py(0)}" x2="560" y2="${py(0)}" stroke="#e8f1ff" stroke-width="2"/>
  <rect x="${px(PAD[0])}" y="${py(0) - 3}" width="${px(PAD[1]) - px(PAD[0])}" height="6" fill="#7fd4ff"/>
  <g stroke="#7fd4ff" stroke-width="1" font-family="ui-monospace,monospace" font-size="10" fill="#7fd4ff">
    <line x1="${px(PAD[0])}" y1="${py(0) + 18}" x2="${px(PAD[1])}" y2="${py(0) + 18}" marker-start="url(#a)" marker-end="url(#a)"/>
    <text x="${(px(PAD[0]) + px(PAD[1])) / 2}" y="${py(0) + 32}" text-anchor="middle" stroke="none">PAD ${PAD[0]}–${PAD[1]}</text>
  </g>
  <line x1="${sx}" y1="${sy}" x2="${sx + ship.vx * 10}" y2="${sy - ship.vy * 5}" stroke="#7fd4ff" stroke-dasharray="3 2" marker-end="url(#a)"/>
  <g transform="translate(${sx} ${sy})" fill="none" stroke="#e8f1ff" stroke-width="1.6">
    <path d="M-7 -4 L0 -16 L7 -4 Z" fill="#0a2a5e"/>
    <path d="M-7 -4 L-10 0 M7 -4 L10 0"/>
    <circle cx="0" cy="-10" r="1.8" fill="#7fd4ff" stroke="none"><animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite"/></circle>
  </g>
</svg>
`;
}

/** @param {keyof MOVES} move @param {ReturnType<typeof newState>} before @param {ReturnType<typeof newState>} after */
function reply(move, before, after) {
  const board = 'See the board on [my profile](https://github.com/JFrusher).';
  if (after.game === before.game) {
    const { ship } = after;
    return `Move \`${after.log[0].move}\` applied. Altitude ${ship.y}, VX ${ship.vx}, VY ${ship.vy}, fuel ${ship.fuel}.\n\n${board}`;
  }
  const { outcome, moves, crew, x, vx, vy } = after.last;
  const verdict = { landed: 'Touchdown! The Eagle has landed.', crashed: 'Crash.', lost: 'Lost to deep space.' }[outcome];
  return `${verdict} Game ${after.last.game} ended after ${moves} moves by ${crew} pilot${crew === 1 ? '' : 's'} (x ${x}, VX ${vx}, VY ${vy}). A new game has started.\n\n${board}`;
}

function main() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const pilot = event.issue?.user?.login;
  if (!/^[A-Za-z0-9-]+(\[bot\])?$/.test(pilot ?? '')) throw new Error(`unexpected issue author: ${pilot}`);

  const move = parseMove(event.issue?.title);
  if (!move) {
    process.stdout.write('I did not recognise that move. Open an issue titled `lander: up`, `lander: left`, `lander: right` or `lander: coast`.\n');
    return;
  }

  const before = JSON.parse(readFileSync(STATE, 'utf8'));
  const after = play(before, move, pilot);
  writeFileSync(STATE, `${JSON.stringify(after, null, 2)}\n`);
  writeFileSync(SVG, render(after));
  process.stdout.write(`${reply(move, before, after)}\n`);
}

// Imported by the test, run by the workflow. `--reset` writes a fresh game.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--reset') {
    const state = newState();
    writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
    writeFileSync(SVG, render(state));
  } else {
    main();
  }
}
