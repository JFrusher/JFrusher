import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, parseMove, play, render, PAD } from './lander.mjs';

const at = (ship) => ({ ...newState(), ship: { ...newState().ship, ...ship } });

test('parseMove accepts only the four moves', () => {
  assert.equal(parseMove('lander: UP'), 'up');
  assert.equal(parseMove('  lander:coast '), 'coast');
  assert.equal(parseMove('lander: up; rm -rf /'), null);
  assert.equal(parseMove('hello'), null);
});

test('a move applies thrust, gravity and fuel', () => {
  const s = play(newState(), 'up', 'a');
  assert.equal(s.ship.vy, 1.5);
  assert.equal(s.ship.fuel, 90);
  assert.equal(s.ship.y, 91.5);
  assert.deepEqual(s.ship.crew, ['a']);
});

test('thrust without fuel is a coast', () => {
  const s = play(at({ fuel: 5 }), 'up', 'a');
  assert.equal(s.ship.vy, -1);
  assert.equal(s.log[0].move, 'up (no fuel)');
});

test('slow touchdown on the pad lands and starts a new game', () => {
  const s = play(at({ x: PAD[0] + 5, y: 1, vx: 0, vy: -2 }), 'coast', 'a');
  assert.equal(s.last.outcome, 'landed');
  assert.equal(s.landed, 1);
  assert.equal(s.game, 2);
});

test('fast or off-pad touchdown crashes, leaving the sides is lost', () => {
  assert.equal(play(at({ x: PAD[0] + 5, y: 1, vy: -5, vx: 0 }), 'coast', 'a').last.outcome, 'crashed');
  assert.equal(play(at({ x: 10, y: 1, vy: -1, vx: 0 }), 'coast', 'a').last.outcome, 'crashed');
  assert.equal(play(at({ x: 99, vx: 5 }), 'coast', 'a').last.outcome, 'lost');
});

test('render escapes pilot names', () => {
  const s = { ...newState(), log: [{ game: 1, pilot: '<x>', move: 'up' }] };
  assert.ok(render(s).includes('&lt;x&gt;'));
});
