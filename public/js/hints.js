// Spielbare Hinweise: kurze Tipps im ersten Abschnitt, passend zur eigenen Figur.
// Ein Hinweis erscheint, solange man in seinem Bereich ist, und verschwindet fuer
// immer, sobald man die Faehigkeit so benutzt hat (auch ueber Neustarts hinweg).
import { load, save } from './storage.js';

const KEY = 'ew-hints-v1';

// x = Bereich (Kacheln), at = Ziel im Level (pulsierender Ring), key = Taste im Hinweis,
// done(s) = erledigt? s = Zaehler der Figur (player.stats)
export const HINTS = {
  air: [
    { id: 'air-double', level: 'w1-1', x: [2, 26], at: [13.5, 12.4, 1.7], key: 'jump', text: 'In der Luft nochmal springen', done: s => s.airJump > 0 },
    { id: 'air-glide', level: 'w1-1', x: [27, 50], key: 'jump', text: 'Gedrückt halten und gleiten', done: s => s.glide > 0.35 },
  ],
  water: [
    { id: 'water-dash', level: 'w1-1', x: [2, 28], key: 'ability', text: 'Mit dem Wasser-Dash nach vorn schießen', done: s => s.dash > 0 },
    { id: 'water-gap', level: 'w1-1', x: [38, 50], at: [48.5, 16.6, 1.9], key: 'ability', text: 'Springen und über der Lücke dashen', done: s => s.airDash > 0 },
  ],
  earth: [
    { id: 'earth-crack', level: 'w1-1', x: [2, 26], at: [11.5, 19.5, 1.9], key: 'ability', text: 'Über dem rissigen Stein stampfen', done: s => s.crack > 0 },
    { id: 'earth-mega', level: 'w1-1', x: [35, 46], at: [41.5, 17.4, 1.2], key: 'ability', text: 'Springen und auf den Pilz stampfen', done: s => s.mega > 0 },
  ],
  fire: [
    { id: 'fire-vine', level: 'w1-1', x: [2, 25], at: [23.5, 13, 1.5], key: 'ability', text: 'Die Ranken mit dem Feuerball verbrennen', done: s => s.burn > 0 },
    { id: 'fire-mummy', level: 'w1-1', x: [25, 33], key: 'ability', text: 'Feuerball auf die Mumie werfen', done: s => s.fireHit > 0 },
  ],
};

export class Coach {
  constructor() {
    let ids = [];
    try { ids = JSON.parse(load(KEY, '[]')); } catch { /* neu anfangen */ }
    this.done = new Set(Array.isArray(ids) ? ids : []);
  }
  // aktueller Hinweis oder null
  update(levelId, player) {
    const steps = HINTS[player.charId] || [];
    for (const h of steps) {
      if (!this.done.has(h.id) && h.done(player.stats)) { this.done.add(h.id); save(KEY, JSON.stringify([...this.done])); }
    }
    if (player.dead || player.finished) return null;
    return steps.find(h => h.level === levelId && !this.done.has(h.id) && player.x >= h.x[0] && player.x <= h.x[1]) || null;
  }
}
