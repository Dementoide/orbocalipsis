// Partida entre celulares. El anfitrión simula y decide; cada invitado envía sus entradas y mantiene una copia
// que adelanta con ellas, así su personaje responde al instante y se corrige con cada foto que llega.
const NBITS = ['down', 'jump', 'shoot', 'dash', 'skill', 'up', 'jp', 'sp', 'dp', 'kp'];
const encIn = o => [Math.round(clamp(o.x || 0, -1, 1) * 100), NBITS.reduce((a, k, i) => a | (o[k] ? 1 << i : 0), 0)];
const decIn = ([x, b], o) => { o.x = x / 100; NBITS.forEach((k, i) => { o[k] = !!(b >> i & 1); }); return o; };
const HELD = 63, SNAP = 4; // bits que se mantienen apretados; una foto cada 4 pasos (30 por segundo)

// Cola de entradas de un invitado en el anfitrión: una por paso. Si falta, repite la última; si sobran, junta dos sin perder pulsaciones.
class Feed {
  constructor() { this.o = blankInput(); this.q = []; this.ack = -1; this.low = 99; this.k = 0; }
  push(n, l) { const next = this.ack + this.q.length + 1; for (let i = Math.max(0, next - n); i < l.length; i++) this.q.push(l[i]); }
  next() {
    const q = this.q; let take = q.length ? 1 : 0; this.low = Math.min(this.low, q.length);
    if (++this.k >= 24) { if (this.low > 2) take += Math.max(1, this.low >> 2); this.k = 0; this.low = 99; } if (q.length > 40) take = q.length - 4;
    let b = encIn(this.o)[1] & HELD, x = Math.round(this.o.x * 100); for (let e = 0; take-- > 0;) { const a = q.shift(); this.ack++; x = a[0]; e |= a[1] & ~HELD; b = a[1] & HELD | e; }
    return decIn([x, b], this.o);
  }
}
// Copia del juego en el celular invitado.
class Replica {
  constructor(g, me) { g.rep = true; this.g = g; this.me = me; this.q = g.players.map(blankInput); this.wait = []; this.out = []; this.n = 0; this.tick = -1; this.err = new Map(); this.top = 72; }
  get stalled() { return this.wait.length > this.top; } // 0,6 s (1 s por internet) sin noticias del anfitrión: mejor esperar que inventar
  step(o) { const e = encIn(o); o.jp = o.sp = o.dp = o.kp = false; this.wait.push(e); this.out.push(e); this.n++; this.run(e); }
  run(e) { decIn(e, this.q[this.me]); this.g.step(this.q); }
  things() { return [...this.g.players.map(p => ['p' + p.i, p]), ...this.g.balls.map(b => ['b' + b.id, b])]; }
  snap(s) {
    if (s.k <= this.tick) return; this.tick = s.k; const g = this.g, was = new Map(this.things().map(([k, o]) => { const e = this.err.get(k); return [k, [o.x + (e ? e[0] : 0), o.y + (e ? e[1] : 0)]]; }));
    g.unpack(s.g); s.q.forEach((e, i) => decIn([e[0], e[1] & HELD], this.q[i]));
    const first = this.n - this.wait.length; if (s.a[this.me] >= first) this.wait.splice(0, s.a[this.me] - first + 1);
    const ev = g.ev; g.ev = []; for (const e of this.wait) this.run(e); g.ev = ev;
    // la diferencia con lo que ya se veía se reparte en unos cuadros, para que nada salte
    this.err = new Map(); for (const [k, o] of this.things()) { const w = was.get(k); if (w) { const x = w[0] - o.x, y = w[1] - o.y, d = Math.hypot(x, y); if (d > .05 && d < (this.otro(k) ? 140 : 60)) this.err.set(k, [x, y]); } }
  }
  // Los compañeros se corrigen más de a poco que las bolas: con ellos no se choca, y así no se ven saltar.
  otro(id) { return id[0] === 'p' && id !== 'p' + this.me; }
  // Dibuja con la corrección pendiente aplicada y la va gastando.
  draw(dt, f) {
    const k0 = Math.exp(-dt * 14), k1 = Math.exp(-dt * 6), back = []; for (const [id, o] of this.things()) { const e = this.err.get(id); if (!e) continue; back.push([o, o.x, o.y, o.ox, o.oy]); o.x += e[0]; o.y += e[1]; o.ox += e[0]; o.oy += e[1]; const k = this.otro(id) ? k1 : k0; e[0] *= k; e[1] *= k; }
    f(); for (const [o, x, y, ox, oy] of back) { o.x = x; o.y = y; o.ox = ox; o.oy = oy; }
  }
}
// Revisa una foto recibida antes de usarla: solo números y textos cortos, dentro de lo que el juego puede producir.
const sano = (v, tope, d = 0) => typeof v === 'number' ? isFinite(v) && Math.abs(v) <= tope : typeof v === 'string' ? v.length <= 24 && /^[\w-]*$/.test(v) : v === null || typeof v === 'boolean' ? true : Array.isArray(v) && d < 5 && v.length <= 700 && v.every(o => sano(o, tope, d + 1));
const okFoto = (d, n) => {
  if (!d || typeof d !== 'object' || !Array.isArray(d.G) || !sano(d.G, 1e7) || !Array.isArray(d.P) || d.P.length !== n) return false;
  for (const k of ['s', 'P', 'B', 'H', 'I', 'W', 'Z', 'Y', 'N', 'K', 'D', 'T', 'L', 'C']) if (!Array.isArray(d[k]) || !sano(d[k], 1e5)) return false; if (!sano(d.X, 1e5) || !sano(d.E, 1e5)) return false;
  const at = F => [F.indexOf('x'), F.indexOf('y')], cerca = (L, F) => { const [x, y] = at(F); return L.every(a => Array.isArray(a) && Math.abs(a[x]) < 5000 && Math.abs(a[y]) < 5000); }, sz = BF.indexOf('size'), hp = PF.indexOf('maxHp');
  if (![[d.P, PF], [d.B, BF], [d.H, HF], [d.I, IF], [d.W, WF], [d.Z, SF], [d.Y, TF]].every(([L, F]) => cerca(L, F)) || !d.N.every(q => Array.isArray(q) && Array.isArray(q[1]))) return false;
  if (!(d.G[GF.indexOf('combo')] <= 2000 && d.G[GF.indexOf('best')] <= 2000 && d.G[GF.indexOf('pops')] <= 1e5)) return false;
  const bola = a => Number.isInteger(a[sz]) && a[sz] >= 0 && a[sz] < BR.length; if (!d.B.every(bola) || !d.N.every(q => bola(q[1]))) return false;
  if (!d.P.every(a => a[hp] >= 0 && a[hp] <= 100 && Array.isArray(a[PF.length + 2]) && a[PF.length + 2].every(k => Array.isArray(k) && SKILLS.hasOwnProperty(k[0])))) return false;
  const [k, id, rar] = ['k', 'id', 'rar'].map(q => IF.indexOf(q)); return d.I.every(a => a[k] === 'skill' ? SKILLS.hasOwnProperty(a[id]) && RARITY.hasOwnProperty(a[rar]) : a[k] === 'relic' ? RELICS.hasOwnProperty(a[id]) : a[k] === 'tes' ? TESOROS.hasOwnProperty(a[id]) : true);
};
// Lo que hace el propio personaje se ve y se oye al instante en su celular; el resto lo avisa el anfitrión.
const MINE = new Set(['jump', 'jump2', 'ram', 'dash', 'fase_', 'tiempo', 'tiempoFin', 'topo', 'topoFin', 'picada', 'shoot', 'bullet', 'land', 'ladder', 'skWait', 'dashReady', 'skReady']);
const lite = e => { const o = {}; for (const k in e) if (typeof e[k] !== 'object') o[k] = typeof e[k] === 'number' ? Math.round(e[k] * 10) / 10 : e[k]; return o; };
