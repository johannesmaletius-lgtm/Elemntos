// Raum-Logik fuer den Mehrspieler. Wird sowohl vom Node-Server (server/server.js)
// als auch im Browser des Gastgebers (Peer-to-Peer, z.B. auf GitHub Pages) benutzt.
// Eine "Verbindung" ist ein Objekt mit send(obj).

export const MAX_PLAYERS = 4;
export const CHARS = ['air', 'water', 'earth', 'fire'];

export function makeCode(exists = () => false) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
    if (!exists(c)) return c;
  }
}

export function cleanName(s) {
  return String(s || 'Spieler').replace(/[<>&"']/g, '').trim().slice(0, 12) || 'Spieler';
}

// Ereignisse, die nur einmal passieren duerfen (Muenze, Kristall, ...)
function eventKey(ev) {
  switch (ev.t) {
    case 'coin': case 'gem': case 'cp': case 'rune': case 'gate': return `${ev.t}:${ev.id}`;
    case 'finish': return `finish:${ev.by}`;
    case 'break': return `break:${(ev.cells || []).map(c => c.join(',')).join(';')}`;
    case 'burn': return `burn:${(ev.cell || []).join(',')}`;
    case 'enemy': return `enemy:${ev.id}:${ev.how === 'stomp' ? ev.hp : 'x'}`;
    default: return null;
  }
}

// ---------- Pruefung fremder Nachrichten ----------
// Alles, was nicht genau passt, wird still verworfen: ein kaputter oder veralteter
// Client darf das Spiel der anderen nicht abstuerzen lassen.
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const idx = (v) => Number.isInteger(v) && v >= 0 && v < 100000;
const cell = (c) => Array.isArray(c) && c.length === 2 && idx(c[0]) && idx(c[1]);

function validEvent(ev) {
  if (!ev || typeof ev !== 'object') return false;
  switch (ev.t) {
    case 'coin': case 'gem': case 'cp': case 'crumble': case 'rune': case 'gate': return idx(ev.id);
    case 'break': return Array.isArray(ev.cells) && ev.cells.length > 0 && ev.cells.length <= 8 && ev.cells.every(cell);
    case 'burn': return cell(ev.cell);
    case 'enemy': return idx(ev.id) && ['stomp', 'power', 'fire'].includes(ev.how) && num(ev.hp) && (ev.at === undefined || num(ev.at));
    case 'finish': return num(ev.time);
    default: return false;
  }
}
function validFx(fx) {
  if (!fx || typeof fx !== 'object') return false;
  if (fx.k === 'spring') return idx(fx.i);
  if (!num(fx.x) || !num(fx.y)) return false;
  switch (fx.k) {
    case 'wind': case 'shock': return true;
    case 'splash': return num(fx.d);
    case 'fireball': return num(fx.vx) && num(fx.vy);
    default: return false;
  }
}
const validState = (m) => num(m.t) && Array.isArray(m.s) && m.s.length === 10 && m.s.every(num);

export class Room {
  // maps = Anzahl der Level (Start und Auswahl nur innerhalb dieser Grenze)
  constructor(code, now, maps) {
    this.code = code;
    this.maps = maps;
    this.now = now;              // Raumzeit in ms
    this.players = new Map();
    this.hostId = null;
    this.phase = 'lobby';
    this.levelStart = 0;
    this.events = [];
    this.keys = new Set();
    this.map = 0;
    this.sel = 0;                // auf der Karte ausgewaehltes Level
    this.nextId = 1;
  }

  get size() { return this.players.size; }

  lobbyMsg() {
    return {
      type: 'lobby', room: this.code, hostId: this.hostId, phase: this.phase, levelStart: this.levelStart, sel: this.sel, map: this.map,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, charId: p.charId, unlocked: p.unlocked })),
    };
  }

  broadcast(msg, except = null) {
    for (const p of this.players.values()) if (p !== except) p.conn.send(msg);
  }

  freeChar(wish) {
    const taken = new Set([...this.players.values()].map(p => p.charId));
    if (wish && CHARS.includes(wish) && !taken.has(wish)) return wish;
    return CHARS.find(c => !taken.has(c)) || null;
  }

  // Neuer Spieler (Raum erstellen oder beitreten). Gibt den Spieler zurueck oder null.
  add(conn, msg, asHost = false) {
    if (this.players.size >= MAX_PLAYERS) {
      conn.send({ type: 'error', msg: 'Der Raum ist schon voll (4 Spieler).', fatal: true });
      return null;
    }
    const p = { id: 'p' + this.nextId++, conn, name: cleanName(msg.name), charId: this.freeChar(msg.charId), unlocked: Math.max(1, Math.min(99, msg.unlocked | 0)) };
    this.players.set(p.id, p);
    if (asHost || !this.hostId) this.hostId = p.id;
    conn.send({ type: 'joined', room: this.code, id: p.id, host: this.hostId === p.id });
    this.broadcast(this.lobbyMsg());
    if (this.phase === 'play') {
      // Nachzuegler: direkt ins laufende Spiel
      conn.send({ type: 'start', levelStart: this.levelStart, map: this.map, players: this.lobbyMsg().players, events: this.events });
    }
    return p;
  }

  validMap(i) { return Number.isInteger(i) && i >= 0 && i < this.maps; }

  message(p, msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.type) {
      case 'pick': {
        if (!CHARS.includes(msg.charId) || this.phase === 'play') return;
        if ([...this.players.values()].some(o => o !== p && o.charId === msg.charId)) return;
        p.charId = msg.charId;
        this.broadcast(this.lobbyMsg());
        return;
      }
      case 'prog': {
        p.unlocked = Math.max(p.unlocked || 1, Math.min(99, msg.unlocked | 0));
        this.broadcast(this.lobbyMsg());
        return;
      }
      case 'sel': {
        if (p.id !== this.hostId || this.phase === 'play' || !this.validMap(msg.map)) return;
        this.sel = msg.map;
        this.broadcast(this.lobbyMsg());
        return;
      }
      case 'tomap': {
        if (p.id !== this.hostId) return;
        this.phase = 'lobby';
        this.events = []; this.keys = new Set();
        this.broadcast({ type: 'tomap', sel: this.sel });
        this.broadcast(this.lobbyMsg());
        return;
      }
      case 'start': {
        if (p.id !== this.hostId || !this.validMap(msg.map)) return;
        if ([...this.players.values()].some(o => !o.charId)) return;
        this.phase = 'play';
        this.levelStart = this.now() + 600;
        this.events = []; this.keys = new Set();
        this.map = msg.map;
        this.sel = this.map;
        this.broadcast({ type: 'start', levelStart: this.levelStart, map: this.map, players: this.lobbyMsg().players, events: [] });
        this.broadcast(this.lobbyMsg());
        return;
      }
      case 'st': {
        if (this.phase !== 'play' || !validState(msg)) return;
        // Positionen: ueber den schnellen (ungeordneten) Kanal, falls vorhanden
        const out = { type: 'st', id: p.id, t: msg.t, s: msg.s };
        for (const o of this.players.values()) if (o !== p) (o.conn.sendFast || o.conn.send)(out);
        return;
      }
      case 'fx':
        if (this.phase !== 'play' || !validFx(msg.fx)) return;
        this.broadcast({ type: 'fx', id: p.id, fx: msg.fx }, p);
        return;
      case 'ev': {
        const ev = msg.ev;
        if (this.phase !== 'play' || !validEvent(ev)) return;
        ev.by = p.id;
        const key = eventKey(ev);
        if (key) {
          if (this.keys.has(key)) return;
          this.keys.add(key);
          this.events.push(ev);
          if (this.events.length > 2000) this.events.shift();
        }
        this.broadcast({ type: 'ev', id: p.id, ev }, p);
        return;
      }
    }
  }

  // Spieler geht. Gibt true zurueck, wenn der Raum jetzt leer ist.
  remove(p) {
    if (!this.players.has(p.id)) return this.players.size === 0;
    this.players.delete(p.id);
    this.broadcast({ type: 'left', id: p.id });
    if (this.players.size === 0) return true;
    if (this.hostId === p.id) this.hostId = this.players.keys().next().value;
    this.broadcast(this.lobbyMsg());
    return false;
  }
}
