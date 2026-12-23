// Rein visuell: zwei optionale Fernhintergruende. Kein Einfluss auf Kacheln,
// Physik oder Kameraziel. Bei Ladefehler bleibt der prozedurale Hintergrund.
const PILOT = { meadow: 'meadow-far.webp', aurora: 'aurora-far.webp' };
const loaded = new Map();
const asset = (file) => new URL(`../assets/visual-pilot/${file}`, import.meta.url).href;
export function loadPilotSky(biome) {
  const file = PILOT[biome];
  if (!file) return null;
  if (!loaded.has(file)) {
    const img = new Image();
    img.src = asset(file);
    loaded.set(file, img);
  }
  return loaded.get(file);
}

// Panorama horizontal spiegelnd wiederholen: an jeder Kante schliesst
// dieselbe Bildkante an, ohne harte Naht. Die anderen Ebenen laufen separat.
export function drawPilotSky(ctx, img, camX, scale, W, H) {
  if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight || W <= 0 || H <= 0) return false;
  const width = Math.max(1, Math.round(H * img.naturalWidth / img.naturalHeight));
  const shift = Math.floor(camX * scale * 0.045);
  const first = Math.floor(shift / width);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (let i = first; (i * width - shift) < W; i++) {
    const x = i * width - shift;
    if (i % 2 !== 0) {
      ctx.save(); ctx.translate(x + width, 0); ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, width, H); ctx.restore();
    } else ctx.drawImage(img, x, 0, width, H);
  }
  ctx.restore();
  return true;
}

const ICONS = new Set(['air','water','earth','fire','team']);
// Nur bekannte Konstanten: keine Nutzereingabe als HTML/URL interpolieren.
export function elementIcon(id) {
  if (!ICONS.has(id)) return '❔';
  return `<img class="element-icon" src="${asset(`${id}.svg`)}" alt="" aria-hidden="true" draggable="false">`;
}
