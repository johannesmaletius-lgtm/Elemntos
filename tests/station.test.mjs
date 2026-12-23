// Teamtor und Uhrwerkkaefer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Level, T } from '../public/js/level.js';
import { WORLD1 } from '../public/js/levels/world1.js';
import { neededRunes } from '../public/js/station.js';
import { createEnemies, shellAt, SHELL } from '../public/js/enemies.js';

test('Teamtor braucht genau die anwesenden Elemente', () => {
  const lv = new Level(WORLD1.maps[2]);
  const need = (...ids) => neededRunes(lv, ids.map(charId => ({ charId }))).map(r => r.el).sort();
  assert.deepEqual(need('fire'), ['fire']);
  assert.deepEqual(need('air', 'earth'), ['air', 'earth']);
  assert.equal(need('air', 'earth', 'fire', 'water').length, 4);
});

test('Tor oeffnet einmal und gibt den Weg frei', () => {
  const lv = new Level(WORLD1.maps[2]), g = lv.gate;
  assert.equal(lv.get(g.x, g.y), T.GATE);
  assert.equal(lv.solid(g.x, g.y), true);
  assert.equal(lv.openGate(), true);
  assert.equal(lv.openGate(), false);
  assert.equal(lv.solid(g.x, g.y + g.h - 1), false);
});

test('Uhrwerkkaefer: gleicher Takt fuer alle, Schliessen mindestens 0,5 s angekuendigt', () => {
  const beetles = createEnemies(new Level(WORLD1.maps[5])).filter(e => e.type === 'beetle');
  assert.equal(beetles.length, 3);
  for (const e of beetles) {
    let warned = 0, closed = 0, prev = shellAt(e, 0), n = 0;
    for (let t = 0; t < SHELL.period * 4; t += 0.01) {
      const s = shellAt(e, t);
      assert.deepEqual(s, shellAt(e, t));
      if (s.closed && !prev.closed && t > SHELL.period) { assert.ok(warned >= 0.5, `nur ${warned}s`); closed++; }
      warned = s.warn > 0 ? warned + 0.01 : s.closed ? warned : 0;
      prev = s; n++;
    }
    assert.ok(closed >= 2 && n > 0);
  }
});
