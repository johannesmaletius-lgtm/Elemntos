// Spielstand: neue Kristalle, Zeiten, alte Speicherstaende.
import test from 'node:test';
import assert from 'node:assert/strict';

const db = new Map();
globalThis.localStorage = { getItem: (k) => (db.has(k) ? db.get(k) : null), setItem: (k, v) => db.set(k, String(v)) };
// alter Spielstand (v1), wie ihn das Spiel bisher gespeichert hat
db.set('ew-progress-v1', JSON.stringify({ 'w1-1': { done: true, best: 80, coins: 40, gems: [0, 2] } }));
const P = await import('../public/js/progress.js');
const { WORLD1 } = await import('../public/js/levels/world1.js');

test('alter Spielstand bleibt gueltig', () => {
  assert.deepEqual(P.levelProgress('w1-1'), { done: true, best: 80, coins: 40, gems: [0, 2] });
  assert.equal(P.unlockedCount(WORLD1), 2);
  assert.deepEqual(P.worldGems(WORLD1), { have: 2, total: 50 });
});

test('im Lauf gefundener Kristall ist NEU, obwohl er sofort gespeichert wurde', () => {
  const found = [];
  if (P.recordGem('t1', 1)) found.push(1);
  const r = P.recordRun('t1', { finished: true, time: 50, coins: 5, gemIds: [1], freshIds: found });
  assert.deepEqual(r.fresh, [1]);
});

test('Wiederfund ist nicht NEU', () => {
  assert.equal(P.recordGem('t1', 1), false);
  assert.deepEqual(P.recordRun('t1', { finished: true, time: 60, coins: 5, gemIds: [1], freshIds: [] }).fresh, []);
});

test('Abbruch: Kristall bleibt gespeichert, Level nicht geschafft', () => {
  P.recordGem('t2', 3);
  const saved = JSON.parse(db.get('ew-progress-v1')).t2;
  assert.deepEqual(saved.gems, [3]);
  assert.equal(saved.done, false);
});

test('erste Zeit ist keine neue Bestzeit', () => {
  const a = P.recordRun('t3', { finished: true, time: 50, coins: 0, gemIds: [] });
  assert.deepEqual([a.firstTime, a.newBest], [true, false]);
  const b = P.recordRun('t3', { finished: true, time: 55, coins: 0, gemIds: [] });
  assert.deepEqual([b.firstTime, b.newBest], [false, false]);
  const c = P.recordRun('t3', { finished: true, time: 45, coins: 0, gemIds: [] });
  assert.deepEqual([c.firstTime, c.newBest], [false, true]);
  assert.equal(P.levelProgress('t3').best, 45);
});

test('jedes Level behaelt seine Kennung und fuenf Kristalle', () => {
  WORLD1.maps.forEach((m, i) => {
    assert.equal(m.id, `w1-${i + 1}`);
    assert.deepEqual(P.levelInfo(m).gems.map(g => g.el).sort(), ['air', 'earth', 'fire', 'skill', 'water']);
  });
});
