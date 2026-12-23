// Teamtor: Jedes Element weckt seine eigene Rune mit seiner Faehigkeit. Leuchten die
// Runen aller anwesenden Elemente, oeffnet sich das Tor (Muenzkammer). Allein genuegt
// die eigene Rune, der Hauptweg fuehrt immer daran vorbei.
import { CHARACTERS } from './config.js';
import { drawGlow } from './entities.js';

// Runen, die mit den anwesenden Figuren gebraucht werden
export function neededRunes(level, players) {
  const here = new Set([...players].map(p => p.charId));
  return level.runes.filter(r => here.has(r.el));
}

// Weckt die Figur gerade ihre Rune? (Feuer trifft mit dem Feuerball, siehe game.js)
export function touchesRune(p, r) {
  if (r.lit || r.el !== p.charId) return false;
  const near = Math.abs(p.x - r.x) < 1 && Math.abs(p.y - p.h / 2 - r.y) < 1.15;
  if (r.el === 'air') return near;
  if (r.el === 'water') return near && p.dashT > 0;
  if (r.el === 'earth') return p.pound === 'slam' && Math.abs(p.x - r.x) < 1.3 && Math.abs(p.y - r.y - 0.5) < 1.6;
  return false;
}

const icons = {};
function icon(el) {
  if (!icons[el]) { icons[el] = new Image(); icons[el].src = new URL(`../assets/visual-pilot/${el}.svg`, import.meta.url).href; }
  return icons[el];
}

function medal(ctx, x, y, r, rune, t) {
  const ch = CHARACTERS[rune.el];
  if (rune.lit) drawGlow(ctx, x, y, r * (2.6 + 0.2 * Math.sin(t * 3)), ch.glow, 0.8);
  const disc = (k, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * k, 0, Math.PI * 2); ctx.fill(); };
  disc(1.16, '#2c2a33'); disc(1, rune.lit ? '#fff6cf' : '#a99f8a'); disc(0.82, rune.lit ? ch.color : '#5d5648');
  const img = icon(rune.el);
  if (img.complete && img.naturalWidth) {
    ctx.save();
    ctx.globalAlpha = rune.lit ? 1 : 0.62 + 0.14 * Math.sin(t * 2.5);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, x - r * 0.74, y - r * 0.74, r * 1.48, r * 1.48);
    ctx.restore();
  }
}

export function drawStation(ctx, level, players, camX, camY, s, t) {
  const g = level.gate;
  if (!g) return;
  const need = neededRunes(level, players);
  for (const r of need) medal(ctx, (r.x - camX) * s, (r.y + 0.08 * Math.sin(t * 2 + r.x) - camY) * s, s * 0.62, r, t);
  // Tor: faehrt nach oben in die Decke
  const x = (g.x - camX) * s, y = (g.y - camY) * s, w = s, h = g.h * s;
  const k = g.open ? Math.min(1, g.t / 0.7) : 0;
  if (k < 1) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const oy = y - h * k * k;
    const R = (px, py, pw, ph, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + px * s), Math.round(oy + py * s), Math.ceil(pw * s), Math.ceil(ph * s)); };
    R(0, 0, 1, g.h, '#2c2a33'); R(0.08, 0.05, 0.84, g.h - 0.1, '#4d5b86'); R(0.08, 0.05, 0.2, g.h - 0.1, '#7486b8');
    for (let i = 0; i < g.h; i++) { R(0.04, i + 0.42, 0.92, 0.16, '#d9a93c'); R(0.04, i + 0.42, 0.92, 0.05, '#ffe08a'); }
    ctx.restore();
  }
  // Lampen ueber dem Tor: welche Elemente noch fehlen
  if (!g.open) need.forEach((r, i) => medal(ctx, x + w / 2 + (i - (need.length - 1) / 2) * s * 0.7, y - s * 1.55, s * 0.26, r, t));
}
