/**
 * Community Lunar Lander. Each issue titled `lander: up|left|right|coast` is one step of a
 * tiny physics sim. State lives in game/lander.json; the board is redrawn to assets/lander.svg.
 *
 * Run by .github/workflows/lander.yml, which passes in the open issues and posts the replies
 * this writes. An unrecognised move gets a help reply and changes nothing.
 *
 * Units are arbitrary: x in 0..100 across, y is altitude, one move is one time step.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sheet, text, line, dimension } from './blueprint.mjs';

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

/** @param {ReturnType<typeof newState>} state */
export function render(state) {
  const { ship } = state;
  const px = (x) => 40 + x * 5.4;
  const py = (y) => 280 - y; // the 150 ceiling sits at 130, under the readout
  const sx = px(Math.min(100, Math.max(0, ship.x)));
  const sy = py(Math.min(150, Math.max(0, ship.y)));
  const ground = py(0);
  const last = state.last
    ? `Game ${state.last.game}: ${state.last.outcome} after ${state.last.moves} moves, ${state.last.crew} pilot${state.last.crew === 1 ? '' : 's'}`
    : 'No games finished yet';
  const hatch = [];
  for (let x = 44; x <= 580; x += 9) hatch.push(line(x, ground + 1, x - 7, ground + 9, { width: 0.6 }));

  const body = [
    text(40, 42, 'DESCENT', { size: 14, extra: 'letter-spacing="3"' }),
    text(580, 42, `game ${state.game}, move ${ship.moves}`, { size: 11, anchor: 'end' }),
    text(40, 68, `ALT ${ship.y}   VX ${ship.vx}   VY ${ship.vy}`, { size: 13 }),
    text(40, 88, 'FUEL', { size: 13 }),
    `<rect x="84" y="78" width="100" height="11" fill="none" stroke-width="0.9"/>`,
    `<rect x="84" y="78" width="${ship.fuel}" height="11" stroke="none" fill-opacity="0.75"/>`,
    text(40, 110, `Landed ${state.landed}, crashed ${state.crashed}. ${last}.`, { size: 11, opacity: 0.8 }),
    text(580, 68, 'recent pilots', { cls: 'h', size: 15, anchor: 'end' }),
    ...state.log.map((entry, i) => text(580, 88 + i * 16, `${entry.pilot}: ${entry.move}`, { size: 11, anchor: 'end', opacity: 0.9 - i * 0.1 })),

    line(40, ground, 580, ground, { width: 1.4 }),
    hatch.join(''),
    line(px(PAD[0]), ground - 1.5, px(PAD[1]), ground - 1.5, { width: 3 }),
    dimension(px(PAD[0]), ground, px(PAD[1]), ground, 26, `pad ${PAD[0]} – ${PAD[1]}`),

    line(sx, sy - 8, sx + ship.vx * 10, sy - 8 - ship.vy * 6, { width: 0.8, extra: 'stroke-dasharray="4 3" marker-end="url(#arrow)"' }),
    text(sx + ship.vx * 10 + 6, sy - 8 - ship.vy * 6, 'v', { cls: 'h', size: 16 }),
    `<g transform="translate(${sx} ${sy})" fill="none" stroke-width="1.3">`,
    '<path d="M-8 -6 L-5 -16 L5 -16 L8 -6 Z"/><path d="M-5 -16 Q0 -24 5 -16"/>',
    '<path d="M-7 -6 L-11 0 M7 -6 L11 0 M-13 0 H-9 M9 0 H13"/>',
    '</g>'
  ];
  return sheet(620, 340, body.join('\n'), `Lunar lander, game ${state.game}: altitude ${ship.y}, horizontal speed ${ship.vx}, vertical speed ${ship.vy}, fuel ${ship.fuel}.`);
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

const HELP = 'I did not recognise that move. Open an issue titled `lander: up`, `lander: left`, `lander: right` or `lander: coast`.';

/**
 * Plays every open `lander:` issue, oldest first, against one board. Each run sweeps them all,
 * so a move whose own run was dropped from the queue is still played by the next one.
 *
 * @param {ReturnType<typeof newState>} state
 * @param {Array<{ number: number, title: string, user: { login: string }, pull_request?: object }>} issues oldest first
 */
export function playAll(state, issues) {
  const replies = [];
  for (const issue of issues) {
    if (issue.pull_request || !/^\s*lander:/i.test(issue.title ?? '')) continue;
    // Issues arrive oldest first, so numbers rise: anything at or below this was played already.
    if (issue.number <= (state.lastIssue ?? 0)) continue;
    const pilot = issue.user?.login;
    if (!/^[A-Za-z0-9-]+(\[bot\])?$/.test(pilot ?? '')) throw new Error(`unexpected issue author: ${pilot}`);
    const move = parseMove(issue.title);
    if (!move) {
      state = { ...state, lastIssue: issue.number };
      replies.push({ number: issue.number, body: HELP });
      continue;
    }
    const before = state;
    state = { ...play(state, move, pilot), lastIssue: issue.number };
    replies.push({ number: issue.number, body: reply(move, before, state) });
  }
  return { state, replies };
}

/** argv: the open issues as JSON (oldest first), and where to write the replies. */
function main(issuesPath, repliesPath) {
  const before = JSON.parse(readFileSync(STATE, 'utf8'));
  const { state, replies } = playAll(before, JSON.parse(readFileSync(issuesPath, 'utf8')));
  if (state !== before) {
    writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
    writeFileSync(SVG, render(state));
  }
  writeFileSync(repliesPath, JSON.stringify(replies));
}

// Imported by the test, run by the workflow. `--reset` writes a fresh game.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--reset') {
    const state = newState();
    writeFileSync(STATE, `${JSON.stringify(state, null, 2)}\n`);
    writeFileSync(SVG, render(state));
  } else {
    main(process.argv[2], process.argv[3]);
  }
}
