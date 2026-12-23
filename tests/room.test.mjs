// Raum: unguetige Nachrichten verwerfen, Ereignisse nur einmal zaehlen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../public/js/room.js';

function setup(n = 2) {
  let t = 0;
  const room = new Room('TEST', () => t, 10);
  const mk = (i) => { const c = { log: [], send: (m) => { c.log.push(m); }, of(type) { return this.log.filter(m => m.type === type); } }; return { c, p: room.add(c, { name: 'S' + i, charId: ['air', 'water', 'earth', 'fire'][i] }, i === 0) }; };
  return { room, mk, s: Array.from({ length: n }, (_, i) => mk(i)) };
}
const start = (room, p, ...m) => room.message(p, { type: 'start', map: m.length ? m[0] : 0 });
const ev = (room, p, e) => room.message(p, { type: 'ev', ev: e });

test('Start nur mit gueltigem Level', () => {
  const { room, s: [a, b] } = setup();
  for (const map of [99, 10, -1, 1.5, NaN, '3', null, undefined, {}]) start(room, a.p, map);
  assert.equal(room.phase, 'lobby');
  assert.equal(b.c.of('start').length, 0);
  start(room, a.p, 9);
  assert.equal(room.phase, 'play');
  assert.equal(b.c.of('start')[0].map, 9);
});

test('Auswahl auf der Karte nur mit gueltigem Level', () => {
  const { room, s: [a] } = setup();
  room.message(a.p, { type: 'sel', map: 4 });
  room.message(a.p, { type: 'sel', map: 99 });
  assert.equal(room.sel, 4);
});

test('nur der Gastgeber startet', () => {
  const { room, s: [, b] } = setup();
  start(room, b.p, 0);
  assert.equal(room.phase, 'lobby');
});

test('Muenze und Kristall zaehlen im Team einmal', () => {
  const { room, s: [a, b] } = setup();
  start(room, a.p);
  ev(room, a.p, { t: 'gem', id: 1 }); ev(room, b.p, { t: 'gem', id: 1 });
  ev(room, a.p, { t: 'coin', id: 7 }); ev(room, a.p, { t: 'coin', id: 7 });
  assert.equal(room.events.length, 2);
  assert.equal(b.c.of('ev').length, 2);
  assert.equal(a.c.of('ev').length, 0);
});

test('kaputte Nachrichten werden ohne Fehler verworfen', () => {
  const { room, s: [a, b] } = setup();
  start(room, a.p);
  const n = b.c.log.length;
  for (const m of [null, 5, 'x', [], {}, { type: 'ev' }, { type: 'st' }, { type: 'fx' }, { type: '__proto__' }]) room.message(a.p, m);
  for (const e of [
    null, 3, { t: 'coin' }, { t: 'coin', id: -1 }, { t: 'coin', id: 'a' }, { t: 'gem', id: 1.5 }, { t: 'nix', id: 1 },
    { t: 'break' }, { t: 'break', cells: [1] }, { t: 'break', cells: [[1]] }, { t: 'burn' }, { t: 'burn', cell: 'ab' },
    { t: 'enemy', id: 1, how: 'zauber', hp: 1 }, { t: 'finish', time: 'x' },
  ]) ev(room, a.p, e);
  room.message(a.p, { type: 'st', t: 1, s: [1, 2] });
  room.message(a.p, { type: 'st', t: 1, s: [1, 2, 3, 4, 5, 6, 7, 8, 9, 'x'] });
  room.message(a.p, { type: 'fx', fx: { k: 'fireball', x: 1 } });
  room.message(a.p, { type: 'pick', charId: 'eis' });
  assert.equal(b.c.log.length, n);
  assert.equal(room.events.length, 0);
});

test('gueltige Spielnachrichten kommen an', () => {
  const { room, s: [a, b] } = setup();
  start(room, a.p);
  const good = [
    { t: 'cp', id: 0 }, { t: 'crumble', id: 3 }, { t: 'break', cells: [[1, 2], [2, 2]] }, { t: 'burn', cell: [4, 5] },
    { t: 'enemy', id: 1, how: 'stomp', hp: 2, at: 3.5 }, { t: 'enemy', id: 1, how: 'fire', hp: 1, at: 4 }, { t: 'finish', time: 60.5 }, { t: 'rune', id: 2 }, { t: 'gate', id: 0 },
  ];
  for (const e of good) ev(room, a.p, e);
  assert.equal(b.c.of('ev').length, good.length);
  room.message(a.p, { type: 'st', t: 5, s: [1, 2, 0, 0, 1, 1, 0, 0, 0, 0] });
  for (const fx of [{ k: 'wind', x: 1, y: 2 }, { k: 'splash', x: 1, y: 2, d: -1 }, { k: 'shock', x: 1, y: 2 }, { k: 'spring', i: 0 }, { k: 'fireball', x: 1, y: 2, vx: 3, vy: 4 }]) room.message(a.p, { type: 'fx', fx });
  assert.equal(b.c.of('st').length, 1);
  assert.equal(b.c.of('fx').length, 5);
});

test('Ereignisse nach der Rueckkehr zur Karte zaehlen nicht mehr', () => {
  const { room, s: [a] } = setup();
  start(room, a.p);
  room.message(a.p, { type: 'tomap' });
  ev(room, a.p, { t: 'coin', id: 1 });
  assert.equal(room.events.length, 0);
});

test('Nachzuegler bekommt Level und Ereignisse, fuenfter Spieler nicht', () => {
  const { room, mk, s: [a] } = setup(1);
  start(room, a.p, 2);
  ev(room, a.p, { t: 'gem', id: 0 });
  const late = mk(1);
  assert.equal(late.c.of('start')[0].map, 2);
  assert.equal(late.c.of('start')[0].events.length, 1);
  mk(2); mk(3);
  const c = { log: [], send(m) { this.log.push(m); } };
  assert.equal(room.add(c, { name: 'X' }), null);
  assert.equal(c.log[0].fatal, true);
});

test('Gastgeber geht: der naechste uebernimmt', () => {
  const { room, s: [a, b] } = setup();
  assert.equal(room.remove(a.p), false);
  assert.equal(room.hostId, b.p.id);
  start(room, b.p, 1);
  assert.equal(room.phase, 'play');
  assert.equal(room.remove(b.p), true);
});
