// Abschluss einer Welt: Blick vom Himmelstor zurueck auf alle Inseln, dann laeuft
// ein Lichtbogen vom ersten Level bis zum Tor. Rein dekorativ, jederzeit ueberspringbar.
const ease = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const COLORS = ['#9fdcff', '#3fd6d0', '#9bd25a', '#ff8a3d'];

export class Finale {
  constructor(map, still = false) { this.map = map; this.still = still; this.t0 = null; }

  draw(ctx, W, H, time, k, info) {
    if (this.t0 === null) this.t0 = time;
    const t = this.still ? 60 : time - this.t0;
    const map = this.map, last = map.world.maps.length - 1;
    const base = { x: W * 0.03, y: H * 0.3, w: W * 0.94, h: H * 0.42, k };
    // Kamera: nah am Tor beginnen, dann ueber die ganze Welt
    map.layout(W, H, base);
    const end = map.nodes[last];
    const e = ease((t - 0.7) / 2.4), z = 3.4 + (1 - 3.4) * e;
    const tx = W * 0.5 + (end.x - W * 0.5) * e, ty = H * 0.66 + (end.y - H * 0.66) * e;
    map.layout(W, H, { x: tx - (end.x - base.x) * z, y: ty - (end.y - base.y) * z, w: base.w * z, h: base.h * z, k: k * z });
    map.draw(ctx, W, H, time, { ...info, sel: last, unlocked: last + 1 });
    // Abend legt sich ueber die Welt, damit das Licht wirkt
    const g = ctx.createLinearGradient(0, 0, 0, H), a = 0.62 * ease((t - 1.2) / 1.6);
    g.addColorStop(0, `rgba(9,14,46,${a})`); g.addColorStop(0.55, `rgba(9,14,46,${a * 0.55})`); g.addColorStop(1, `rgba(9,14,46,${a * 1.25})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    this._light(ctx, W, H, t);
  }

  _light(ctx, W, H, t) {
    const N = this.map.nodes, U = this.map.unit, SEG = 14;
    const pts = [];
    for (let i = 0; i < N.length - 1; i++) {
      const a = N[i], b = N[i + 1];
      const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - U * 0.25;
      for (let j = 0; j < SEG; j++) {
        const u = j / SEG, v = 1 - u;
        pts.push([v * v * a.x + 2 * v * u * mx + u * u * b.x, v * v * (a.y + U * 0.15) + 2 * v * u * my + u * u * (b.y + U * 0.15)]);
      }
    }
    const end = N[N.length - 1];
    pts.push([end.x, end.y + U * 0.15]);
    const p = ease((t - 2.6) / 2), n = Math.floor(p * (pts.length - 1));
    if (n < 1) return;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    COLORS.forEach((c, i) => {
      const off = (i - 1.5) * U * 0.075;
      ctx.strokeStyle = c;
      for (const [w, a] of [[0.2, 0.13], [0.05, 0.95]]) {
        ctx.globalAlpha = a; ctx.lineWidth = Math.max(1.5, U * w);
        ctx.beginPath();
        for (let j = 0; j <= n; j++) ctx.lineTo(pts[j][0], pts[j][1] + off + Math.sin(j * 0.35 + t * 2 + i) * U * 0.03);
        ctx.stroke();
      }
    });
    // Kopf des Lichts, danach Strahl am Tor
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1;
    const [hx, hy] = pts[n];
    const glow = (x, y, r, col) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(hx, hy, U * 0.6, 'rgba(255,250,220,0.45)');
    const gate = ease((t - 4.4) / 0.8);
    if (gate > 0) {
      const w = U * (0.5 + 0.04 * Math.sin(t * 3)) * gate, x = end.x, y = end.y + U * 0.1;
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, 'rgba(160,220,255,0)'); g.addColorStop(0.5, `rgba(210,240,255,${0.5 * gate})`); g.addColorStop(1, 'rgba(160,220,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - w, 0, w * 2, y);
    }
    ctx.restore();
  }
}
