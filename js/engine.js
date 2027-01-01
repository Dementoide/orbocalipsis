// Simulación a paso fijo (120 Hz). No toca el DOM: recibe entradas y emite eventos para dibujo y sonido.
const DT = 1 / 120, GRAV = 1050, BGRAV = 430;
const BR = [5, 10, 18, 28], BH = [48, 84, 124, 164], BVX = [70, 65, 59, 53], HB = .62; // HB: rebote de los meteoros; el mediano (52) queda justo sobre el salto sin mejoras (50)
const HW = 6, HT = 23, HT_LOW = 13, BOOST_H = 178;
const STOP = 1.8, DIG = .8, SOMBRA = .85; // segundos: tiempo detenido de Kata, lo que Bruno aguanta bajo tierra y cuánto más atrás va la sombra gemela
const MID = CEIL + FLOOR, FLIP_T = 2, FUEL = .75; // MID: eje sobre el que se da vuelta el mundo; FLIP_T: segundos entre vuelcos
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const over = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
const blankInput = () => ({ x: 0, down: false, jump: false, shoot: false, dash: false, skill: false, up: false, jp: false, sp: false, dp: false, kp: false });

class Game {
  // team: [{cid, lv, run, rel}] en orden de jugador; run: objetos que trae de etapas anteriores; rel: reliquias y tesoros libres encendidos. opt: {diff, help, box, done, pac}; pac: pactos de la run; done: ya superada, así que no suelta objetos de run
  constructor(stage, team, opt = {}) {
    this.st = stage; this.diff = DIFFS[opt.diff] || DIFFS.normal; this.hint = !this.diff.onda && stage.hintR || stage.hint; this.pace = stage.spd || 1; this.n = team.length;
    this.mod = {}; for (const k of opt.pac || []) this.mod[k] = true; this.gflip = false; this.gt = 0; this.flow = 1;
    // Mundo al revés: contra un jefe se pelea de cabeza de principio a fin; en las rutas cooperativas no actúa, para que los acertijos tengan solución
    this.flip = !!(this.mod.quetzal && stage.boss && SOLO[stage.route]); this.turns = !!(this.mod.quetzal && !stage.boss && SOLO[stage.route]);
    this.t = 0; this.state = 'ready'; this.ready = 1.3; this.ev = [];
    this.par = stage.par; this.rush = false; this.slow = 0;
    this.coins = 0; this.pops = 0; this.combo = 0; this.comboT = 0; this.best = 0; this.hits = 0; this.fell = 0; this.pity = 0;
    this.balls = []; this.hooks = []; this.items = []; this.pend = []; this.wave = 0; this.boss = null; this.gi = 0; this.gh = 0; this.walls = []; this.skPity = 0; this.calm = 1; this.frz = 0; this.slo = 0; this.late = []; this.shots = []; this.dft = 5; this.dfk = 0; this.traps = []; this.stp = 0; this.stT = 0; this.stw = 0; this.bp = 0; this.done = !!opt.done;
    this.seed = opt.seed || ''; this.still = !!opt.noBalls; this.nid = 0; this.rep = false; // rep: copia en otro celular; predice el movimiento, pero solo el anfitrión decide
    this.solids = [[-40, -40, 720, 40 + CEIL], [-40, FLOOR, 720, 80], [-40, -40, 40 + LEFT, 440], [RIGHT, -40, 60, 440], ...(stage.solids || [])].map(([x, y, w, h]) => ({ x, y, w, h }));
    // cajas: [x, y, ancho, alto, contenido, clase]. clase 0: madera; 1: metal en el suelo; 2: de difícil acceso; 3: muro agrietado. La cadena rompe las que golpea desde abajo
    this.breaks = (stage.breaks || []).map(([x, y, w, h, item, kind = 0], i) => ({ x, y, w, h, item, kind, i, brk: 1 })); this.box = opt.box || []; this.opened = []; this.breaks0 = [...this.breaks];
    this.plats = (stage.plats || []).map(([x, y, w]) => ({ x, y, w, oy: y, ox: x }));
    this.lifts = (stage.lifts || []).map(l => ({ ...l, x1: l.x, y1: l.y, ox: l.x, oy: l.y, u: 0, dir: 1, hold: 0, lift: 1, len: Math.hypot(l.x2 - l.x, l.y2 - l.y) }));
    this.bals = (stage.balances || []).map(b => ({ ...b, d: 0, A: { x: b.xa, ox: b.xa, y: b.y, oy: b.y, w: b.w, bal: 1 }, B: { x: b.xb, ox: b.xb, y: b.y, oy: b.y, w: b.w, bal: 1 } }));
    this.plats.push(...this.lifts, ...this.bals.flatMap(b => [b.A, b.B]));
    // escaleras: [x del centro, y de arriba, y de abajo]; no frenan bolas ni cadenas, pero se puede estar de pie en su tope
    this.ladders = (stage.ladders || []).map(([cx, y, y2 = FLOOR]) => ({ cx, x: cx - 9, y, w: 18, y2, ox: cx - 9, oy: y })); this.treads = [...this.plats, ...this.ladders];
    this.doors = (stage.doors || []).map(d => ({ ...d, open: 0 }));
    this.plates = (stage.plates || []).map(p => ({ ...p, on: false }));
    this.targets = (stage.targets || []).map(t => ({ ...t, left: 0 }));
    // portales de pie, topes y columnas de viento
    this.ports = (stage.portals || []).map(([x1, y1, x2, y2, h]) => { const A = { x: x1, y: y1, h }, B = { x: x2, y: y2, h }; A.to = B; B.to = A; return [A, B]; }).flat();
    this.veils = (stage.veils || []).map(([x, y, w, h]) => ({ x, y, w, h })); // rejas de energía: solo frenan a las bolas
    { const V = this.veils, a = V.length && (V[1] ? V[0].x : V[0].x < W / 2 ? LEFT : V[0].x), z = V.length && (V[1] ? V[1].x + V[1].w : V[0].x < W / 2 ? V[0].x + V[0].w : RIGHT); this.nido = V.length ? [{ x: a, y: CEIL, w: z - a, h: V[0].y + V[0].h - CEIL }] : []; } // la cámara tras las rejas: ahí no puede nacer una bola
    this.bumps = (stage.bumps || []).map(([x, y, r]) => ({ x, y, r })); this.fans = (stage.fans || []).map(([x, y, w, need]) => ({ x, y, w, y2: FLOOR, need, on: !need }));
    this.ice = stage.ice || []; // tramos de suelo helado: [x1, x2]
    this.exit = stage.exit ? { x: stage.exit[0], y: stage.exit[1], open: false } : null;
    this.sig = {}; this.dyn = this.solids;
    const arms = stage.waves.flat().map(b => b[5] || 0); this.hasArm = arms.some(a => a && (a < 7 || a > 8)); this.hasBoom = arms.some(a => a === 7 || a === 8) || stage.boss?.kind === 'globo';
    const sp = stage.spawn || mid.map(a => [a[0], FLOOR]);
    this.players = team.map((m, i) => {
      const s = statsFor(m.cid, m.lv), hp = Math.max(1, s.hp + this.diff.hp + (opt.help ? 1 : 0));
      const x = this.n === 1 && !stage.spawn ? 320 : sp[i][0]; let y = sp[i][1];
      for (let k = 0; k < 4; k++) for (const o of this.solids.slice(4)) if (over(x - HW, y - HT, 2 * HW, HT, o.x, o.y, o.w, o.h)) y = o.y; // nadie aparece dentro de un bloque
      return { i, cid: m.cid, s, x, y, ox: x, oy: y, vx: 0, vy: 0, h: HT, face: 1, hp, maxHp: hp, inv: 0, ground: true, on: null, coy: 0, jb: 0, sb: 0, db: 0, dbl: s.dbl,
        dash: 0, dashDir: 1, charges: s.dashN, cd: 0, drop: 0, crouch: false, cut: false, boosted: false, shot: 0, shield: s.shield, down: false, rev: 0, anim: 0, cheer: 0, hitT: 0, land: 0, lad: null, ladT: 0, ladO: 0, bs: s, sk: {}, rl: Object.fromEntries((m.rel || []).map(k => [k, true])), eco: 0, gua: 0, pun: 0, car: FUEL, jet: 0, ari: 0, ariU: 0, vt: 0, grz: false, flo: false, seg: 0, rx: 0, ry: 0, env: 0, qu: 0, fer: 0, las: 0, cap: 0, shl: 0, rojo: 0, nb: 0, roll: null, hot: 0, dig: 0, div: 0, par: 0 };
    });
    this.players.forEach(p => { if (p.rl.corona) { p.hp += 2; p.maxHp += 2; }
      if (this.mod.mascara) p.maxHp = p.hp = 1; this.calc(p); p.dbl = p.s.dbl; });
    this.players.forEach((p, i) => { for (const id of team[i].run || []) this.give(p, id, true); if (p.rl.idolo) { const L = rarasDe().filter(k => !p.sk[k] && !(SKILLS[k].act && abOf(p))); if (L.length) this.give(p, L[Math.random() * L.length | 0], false); }
      if (p.rl.maletin && !abOf(p)) { const L = SKILL_IDS.filter(k => SKILLS[k].act); this.give(p, L[Math.random() * L.length | 0], false); } });
    if (this.any('silbato')) this.frz = 3;
    this.maxHooks = 0; this.nextWave();
  }
  e(k, o = {}) { this.ev.push({ k, ...o }); }
  any(id) { return this.players.some(p => p.rl[id]); }
  bv(b) { return Math.sqrt(2 * b.g * b.bh); }
  // Suma una habilidad y recalcula lo que el jugador puede hacer.
  give(p, id, run) {
    const o = p.sk[id]; if (o) { if (!run || o.run) return false; o.run = true; } else { if (SKILLS[id].act) { const h = abOf(p); if (h) { if (p.sk[h].run) p.keep = h; delete p.sk[h]; } } p.sk[id] = { run, cd: 0 }; } // una habilidad reemplaza a la otra; keep: la que venía de la run no se pierde
    this.calc(p); if (id === 'coraza') p.shield = 1; if (id === 'punzon') p.pun = 1; if (id === 'prorroga' && !this.rep) this.par = Math.round(this.par * 1.25); return true;
  }
  calc(p) {
    const s = p.s = { ...p.bs }, k = p.sk; if (k.botas) s.speed *= 1.15; if (k.pluma) s.jumpH *= 1.15; if (k.imantado) s.magnet += 45; if (k.agil) s.dashCd *= .75; if (k.doblete) s.hooks++; if (k.doble) s.hooks++; if (k.ancla) s.stick = Math.max(s.stick, 3); if (k.reloj) this.calm = .85;
    const r = p.rl; s.grav = GRAV; s.smash = s.cut > 0 || !!r.mascaron; if (this.mod.luna) { s.jumpH *= 1.5; s.grav = GRAV * .5; }
    s.dashCd *= DASH[CHARS[p.cid].dash]; s.pierce = (k.perfora ? 1 : 0) + (p.rl.corona ? 2 : 0); s.wide = k.ancha ? 6 : 0;
  }
  cdOf(p, id) { return (SKILLS[id].cd || SKILLS[id].auto) * p.s.recharge * (p.sk[id].run ? .8 : 1); }
  bhOf(type, size) { return BH[size] * (type === 'h' ? HB : 1) * (this.mod.luna ? 1.3 : 1); }
  // arm: refuerzo según REFS (el número par también lo heredan los trozos).
  mk(type, size, x, y, dir, vy = 0, arm = 0) {
    if (arm === 5 || arm === 6) arm = this.diff.kin > 0 ? 6 : this.diff.kin < 0 ? 5 : arm; // en Experto todas las corazas se heredan; en Relajado no se hereda ningún refuerzo
    const h = type === 'h', rf = (arm + 1) >> 1, b = { id: ++this.nid, type, size, r: BR[size], x, y, ox: x, oy: y, g: (h ? 760 : BGRAV) * (this.mod.luna ? .5 : 1), bh: this.bhOf(type, size), vx: BVX[size] * (h ? 1.25 : 1) * dir, vy: this.mod.luna ? vy * .75 : vy, safe: .06, arm: rf === 2 ? 2 : rf && rf !== 4 ? 1 : 0, rf, kin: arm > 0 && arm % 2 === 0 && this.diff.kin >= 0, rg: 0, hot: 0, sq: 0, flash: 0 };
    if (type === 'x') { const v = [84, 78, 70, 62][size]; b.g = 0; b.vx = v * .75 * dir; b.vy = vy < 0 ? -v * .66 : v * .66; }
    b.cv = Math.abs(b.vx); return b;
  }
  nextWave() {
    const w = this.st.waves[this.wave]; if (!w) return false;
    if (this.still) { this.wave++; return true; }
    const extra = [], D = this.st.boss ? 0 : this.diff.bolas; let L = w;
    // Relajado quita una bola de las oleadas grandes (en el primer mundo, también de las de dos) y achica la mayor, salvo en la Nave nodriza; Experto suma bolas a cada oleada, que siempre entran juntas: ninguna en el primer tramo, una en el resto del primer mundo y dos después.
    if (D < 0 && this.st.route !== 'nodriza') { L = (w.length > (this.st.theme === 'puerto' ? 1 : 2) ? w.slice(0, -1) : w).map(b => [...b]); const m = L.reduce((a, b) => b[1] > a[1] ? b : a, L[0]); if (m && m[1] > 1) m[1]--; }
    if (D > 0) for (let i = 0, m = this.st.theme !== 'puerto' ? D : this.st.act ? 1 : 0; i < m; i++) { const b = w[(this.wave + i) % w.length]; extra.push([b[0], clamp(b[1] - (m < 2 ? 1 : 0), 1, 2), W - b[2] + (b[2] < W / 2 ? -34 : 34) * (i + 1), b[3] + 16, -b[4], b[5]]); }
    if (SOLO[this.st.route] && !this.st.boss) for (let i = 1; i < this.n; i++) { const b = w[(i - 1) % w.length]; extra.push([b[0], Math.max(1, b[1] - 1), W - b[2] + (i % 2 ? 26 : -26), b[3] + 12, -b[4], b[5]]); }
    [...L, ...extra].forEach(([ty, s, x, y, d, arm]) => {
      const r = BR[s]; let X = clamp(x, LEFT + r + 2, RIGHT - r - 2), Y = clamp(y, CEIL + r + 2, 300);
      const sd = X < W / 2 ? 14 : -14; for (let k = 0; k < 16 && [...this.solids, ...this.breaks, ...this.nido].some(o => over(X - r, Y - r, 2 * r, 2 * r, o.x, o.y, o.w, o.h)); k++) X = clamp(X + sd, LEFT + r + 2, RIGHT - r - 2);
      this.pend.push({ t: this.wave ? 1.4 : 0, b: this.mk(ty, s, X, Y, d, 0, arm) });
    });
    if (!this.wave && this.st.boss) {
      this.boss = this.jefe(this.st.boss.kind, this.st.boss.hp); this.balls.push(this.boss);
    }
    if (this.wave) { this.e('wave', { n: this.wave + 1, of: this.st.waves.length }); for (const p of this.players) if (p.sk.cosecha && !p.down && Math.random() < .5) this.item('heart', p.x, 70); }
    for (const p of this.players) { if (p.sk.punzon) p.pun = 1; if (p.rl.faro) this.late.push({ t: 2, i: p.i, bolt: 1 }); }
    this.wave++; return true;
  }
  jefe(kind, vida, k = 1) {
    const base = Math.ceil(Math.round(vida * (1 + .55 * (this.n - 1)) * (SOLO[this.st.route] ? 1 : .62)) * (this.mod.mascara ? .5 : 1) * k), hp = Math.ceil(base * this.diff.jefe);
    const b = this.mk('n', 3, 320, 96, 1); Object.assign(b, { boss: kind, g: BGRAV, bh: 150, hp, maxHp: hp, base, xq: 1, xt: 0, xk: 0, mode: 0, mt: 6, at: 4, tele: 0, cool: 0, vx: 62, ph: 0, free: 0, hid: 0 }, BOSSES[kind]); b.ox = b.x; b.oy = b.y; return b;
  }
  // La Reina llama a los jefes finales, rotos: media vida, las mismas fases. Siempre hay dos en pie mientras queden por venir.
  // R.q: 0, aún no se retira; después, uno más que los ya llamados. sd: el lado que cuida cada uno mientras haya otro.
  llama(R) {
    const E = this.balls.filter(o => o.esb), L = [];
    while (E.length < 2 && R.q <= CORTE.length) {
      const kind = CORTE[R.q++ - 1], d = E.length ? -(E[0].sd || (E[0].x > 320 ? 1 : -1)) : -1, b = this.jefe(kind, STAGES.find(s => s.boss && s.boss.kind === kind).boss.hp, .5); if (E.length) E[0].sd = -d;
      Object.assign(b, { esb: 1, sd: d, x: 320 + d * 150, vx: d * b.vx, ph: 0, cool: 1.2 }); b.at += E.length * 1.5; b.ox = b.x; b.oy = b.y; this.balls.push(b); E.push(b); L.push(b);
    }
    this.e('llama', { x: L[0].x, y: 90, a: L[0].boss, b: L[1] && L[1].boss });
  }
  // Barridos de luz desde el trono: el bajo se salta y el alto deja libre solo el ras del suelo. En Normal vienen los dos y en Experto, tres.
  barrido(k) {
    const N = this.diff.fases - 1, v = 230 + N * 15; for (let i = 0; i < N; i++) { const d = (k + i) % 2 ? 1 : -1; this.fire('filo', d > 0 ? LEFT + 4 : RIGHT - 4, FLOOR, d * v, 0, 1.1 + i * 1.4); this.shots[this.shots.length - 1].st = N === 1 ? k % 2 : i % 2; }
    this.e('filo', { x: 320, y: 78 });
  }
  act(o) { if (o.latched) return true; const a = o.need.some(g => g.every(id => this.sig[id])); if (a && o.latch) { o.latched = true; this.e('unlock', { x: o.x + (o.w || 0) / 2, y: o.y }); } return a; }

  // El tiempo detenido de Kata: solo ella se mueve. Todo lo demás espera, pero sigue hiriendo si lo toca pasada la primera mitad.
  halt(inputs) {
    for (const l of [this.balls, this.hooks, this.items, this.players, this.shots, this.traps]) for (const o of l) { o.ox = o.x; o.oy = o.y; o.ob = o.b; } for (const o of this.plats) { o.ox = o.x; o.oy = o.y; }
    const p = this.players[this.stw]; if (!p || p.down) { this.stp = 0; return; } this.players.forEach((o, i) => { const q = inputs[i]; if (o !== p && q) q.jp = q.sp = q.dp = q.kp = false; });
    this.stp -= DT; this.player(p, inputs[p.i] || blankInput()); if (this.stp > 0) this.contact(p); if (this.stp > 0) this.moveShots(p); if (this.stp <= 0) { this.stp = 0; this.e('tiempoFin', { x: p.x, y: p.y, i: p.i }); }
  }
  step(inputs) {
    if (this.stp > 0 && this.state === 'play') return this.halt(inputs);
    this.t += DT;
    const live = this.players.filter(p => !p.down);
    for (const l of [this.balls, this.hooks, this.items, this.players, this.shots, this.traps]) for (const o of l) { o.ox = o.x; o.oy = o.y; o.ob = o.b; }
    if (this.state === 'ready') { this.ready -= DT; if (this.ready <= 0) { this.state = 'play'; this.t = 0; this.e('go'); } }
    if (this.turns && this.state === 'play' && (this.gt += DT) >= FLIP_T) { this.gt = 0; this.turn(); }
    this.world(live);
    this.players.forEach((p, i) => this.player(p, inputs[i] || blankInput()));
    if (this.state === 'win' || this.state === 'fail') { this.moveItems(); return; }
    if (this.state !== 'play') return;
    for (let i = this.walls.length; i--;) if ((this.walls[i].t -= DT) <= 0) { this.e('wallEnd', this.walls[i]); this.walls.splice(i, 1); }
    if (!this.rush && this.t > this.par * 2) { this.rush = true; this.e('rush'); }
    if (this.comboT > 0 && (this.comboT -= DT) <= 0) this.combo = 0;
    for (let i = this.pend.length; i--;) { const q = this.pend[i]; if ((q.t -= DT) <= 0) { this.pend.splice(i, 1); this.balls.push(q.b); this.e('spawn', { x: q.b.x, y: q.b.y, size: q.b.size }); } }
    if (this.rep) this.late = []; for (let i = this.late.length; i--;) { const q = this.late[i]; if ((q.t -= DT) <= 0) { this.late.splice(i, 1); this.echo(q); } }
    if (this.mod.cuerda) { const go = live.some(p => Math.abs(p.vx - this.gale()) > 20 && Math.abs(p.vx) > 20 || !p.ground || p.dash > 0 || p.dig > 0) || this.hooks.some(h => h.stuck === undefined) || this.traps.some(m => m.k === 'mortero' || m.k === 'arpon'); this.flow += clamp((go ? 1.25 : .06) - this.flow, -DT * 7, DT * 7); }
    this.moveHooks(); this.moveBalls(); this.defensa(); this.moveShots(); this.moveItems(); this.contact(); this.moveTraps(); for (const p of live) this.perks(p);
    this.check();
  }

  world(live) {
    for (const p of this.plates) {
      const on = live.some(q => q.ground && Math.abs(q.x - p.x) < 15 && Math.abs(q.y - p.y) < 3);
      if (on !== p.on) this.e(on ? 'plate' : 'plateOff', { x: p.x, y: p.y }); p.on = on; this.sig[p.id] = on;
    }
    for (const t of this.targets) { if (t.left > 0) t.left -= DT; this.sig[t.id] = t.left > 0; }
    for (const d of this.doors) {
      const a = this.act(d), was = d.open;
      if (a) d.open = Math.min(1, d.open + DT * 4);
      else { const o = Math.max(0, d.open - DT * 3), h = d.h * (1 - o); if (!this.players.some(p => !p.down && over(p.x - HW - 1, p.y - p.h, 2 * HW + 2, p.h, d.x, d.y, d.w, h))) d.open = o; }
      if (was === 0 && d.open > 0) this.e('door', { x: d.x, y: d.y + d.h / 2 });
    }
    for (const f of this.fans) if (f.need) { const on = this.act(f); if (on && !f.on) this.e('fan', { x: f.x + f.w / 2, y: FLOOR - 20 }); f.on = on; }
    for (const p of this.plats) { p.ox = p.x; p.oy = p.y; }
    for (const l of this.lifts) {
      const sp = l.v / l.len * DT;
      if (l.need && !this.act(l)) { l.u = Math.max(0, l.u - sp); l.dir = 1; l.hold = 0; }
      else if (l.auto) { if (l.hold > 0) l.hold -= DT; else { l.u += sp * l.dir; if (l.u >= 1 || l.u <= 0) { l.u = clamp(l.u, 0, 1); l.dir = l.u ? -1 : 1; l.hold = l.wait || .5; } } }
      else l.u = Math.min(1, l.u + sp);
    }
    for (const b of this.bals) {
      const t = live.some(p => p.on === b.A) ? 1 : 0, v = DT * .7; // el brazo izquierdo es el de fuerza
      b.d += clamp(t - b.d, -v, v);
    }
    this.place();
  }
  // Ubica lo que se mueve (montacargas, contrapesos y puertas) según su avance.
  place() {
    for (const l of this.lifts) { const e = l.u * l.u * (3 - 2 * l.u); l.x = l.x1 + (l.x2 - l.x1) * e; l.y = l.y1 + (l.y2 - l.y1) * e; }
    for (const b of this.bals) { b.A.y = b.y + b.d * b.down; b.B.y = b.y - b.d * b.up; }
    this.dyn = this.solids.concat(this.breaks);
    for (const d of this.doors) if (d.open < .95) this.dyn.push({ x: d.x, y: d.y, w: d.w, h: d.h * (1 - d.open), door: d });
  }
  // Mundo al revés. El motor siempre simula cayendo hacia abajo: al volcarse refleja el mundo entero y el dibujo lo muestra reflejado.
  mirror() {
    this.gflip = !this.gflip; const r = o => { o.y = MID - o.y - o.h; };
    this.solids.slice(4).forEach(r); this.breaks0.forEach(r); this.ports.forEach(r); this.veils.forEach(r); for (const o of this.bumps) o.y = MID - o.y;
    for (const l of this.lifts) { l.y1 = MID - l.y1 - 9; l.y2 = MID - l.y2 - 9; } for (const l of this.ladders) { const y = MID - l.y2; l.y2 = MID - l.y; l.y = l.oy = y; }
    this.place(); for (const p of this.plats) { p.ox = p.x; p.oy = p.y; }
  }
  turn() {
    this.flip = !this.flip; this.mirror(); const at = (o, y) => { o.y = o.oy = y; if (o.vy) o.vy = -o.vy; };
    for (const p of this.players) { p.ry = MID - p.ry + HT; at(p, p.down ? MID - p.y : MID - p.y + p.h); Object.assign(p, { ground: false, on: null, lad: null, coy: 0, boosted: true, div: 0, par: 0 }); if (p.dig > 0) this.rise(p); if (!p.down) { p.vt = 1; p.inv = Math.max(p.inv, .65); } }
    for (const b of this.balls) at(b, MID - b.y); for (const m of this.items) { at(m, MID - m.y); m.rest = false; } for (const w of this.walls) w.y = MID - w.y - w.h;
    this.hooks = this.hooks.filter(h => !h.lo && !h.bul); for (const h of this.hooks) { const y = h.y; h.y = h.oy = MID - h.b; h.b = h.ob = MID - y; h.dn = h.dn ? 0 : 1; } // las cadenas siguen el rumbo que llevaban
    for (const m of this.traps) if (FLY[m.k]) at(m, MID - m.y); this.late = this.late.filter(q => q.bolt); this.shots = []; this.e('turn', { up: this.flip ? 1 : 0 });
  }
  // Viento de lado, en puntos por segundo: el del pacto cambia de rumbo cada 5 segundos; el de La Ventisca dura lo que su ráfaga.
  gale() { const b = this.boss; let v = 0; if (this.state !== 'play') return 0; if (this.mod.cierzo && SOLO[this.st.route]) v += (Math.floor(this.t / 5) % 2 ? -46 : 46) * Math.min(1, this.t % 5 / .7); if (b && b.boss === 'nevisca' && b.mode === 1 && !(this.frz > 0)) v += b.hid2 * 64 * Math.min(1, (3.2 - b.mt) / .6); return v; }
  icy(p) { return p.y > FLOOR - 1 && !this.gflip && this.ice.some(([a, b]) => p.x > a && p.x < b); }
  // Un tesoro toca una diana.
  ping(x, y, r) { for (const t of this.targets) if (Math.hypot(t.x - x, t.y - y) < r) { if (t.left <= 0) this.e('target', { x: t.x, y: t.y }); t.left = t.t; } }
  blocked(x, y, h) { return this.dyn.some(s => over(x - HW, y - h, 2 * HW, h - .01, s.x, s.y, s.w, s.h)); }

  player(p, q) {
    if (p.down) return this.downed(p, q);
    const s = p.s;
    for (const k of ['inv', 'coy', 'drop', 'shot', 'hitT', 'land', 'ari', 'vt', 'jet', 'seg', 'las', 'shl', 'hot']) if (p[k] > 0) p[k] -= DT;
    if (p.charges < s.dashN && !(p.dig > 0 || this.stp > 0) && (p.cd -= DT) <= 0) { p.charges++; p.cd = p.charges < s.dashN ? s.dashCd : 0; this.e('dashReady', { i: p.i }); }
    p.jb = q.jp ? .12 : p.jb - DT; p.db = q.dp ? .12 : p.db - DT; p.sb = q.sp ? .14 : p.sb - DT; const press = q.sp, cast = q.kp; q.jp = q.dp = q.sp = q.kp = false;
    for (const k in p.sk) if (p.sk[k].cd > 0 && (p.sk[k].cd -= DT) <= 0 && SKILLS[k].cd) this.e('skReady', { i: p.i });
    const ax = Math.abs(q.x) > .25 ? q.x : 0; if (ax && p.dash <= 0) p.face = Math.sign(ax);
    if (p.on) { p.x += p.on.x - p.on.ox; p.y = p.on.y; }
    // agacharse
    const want = q.down && p.ground && p.dash <= 0 && !(p.dig > 0);
    if (want && !p.crouch) { p.crouch = true; p.h = HT_LOW; this.swap(p); if (p.rl.capara && !(p.shl > 0)) { p.shl = 10; p.inv = Math.max(p.inv, 1); this.e('capullo', { x: p.x, y: p.y - 6, i: p.i }); } } else if (!want && p.crouch && !this.blocked(p.x, p.y, HT)) { p.crouch = false; p.h = HT; }
    p.qu = p.ground && Math.abs(p.vx) < 5 && p.dash <= 0 ? p.qu + DT : 0;
    // dash: cada personaje tiene el suyo. hot es el rato en que corta, embiste o cuenta como atravesar una bola
    if (p.dig > 0 && (p.db > 0 || p.sb > 0 || p.jb > 0)) { p.db = 0; this.rise(p); } // saltar, disparar o repetir el dash lo saca antes
    else if (p.db > 0 && p.charges > 0 && p.dash <= 0 && !p.div) {
      const x = p.x, y = p.y, g = p.ground && !p.lad && (!p.on || p.on.cx); p.rx = x; p.ry = y;
      if (this.special(p, ax)) { p.db = 0; if (p.charges === s.dashN) p.cd = s.dashCd; p.charges--; p.grz = false; if (p.sk.abrojos && g) this.trap(p, 'abrojo', x, y, { t: 5 }); }
    }
    if (!this.climb(p, q, ax)) this.walk(p, q, ax);
    if (cast && this.state === 'play') this.cast(p);
    // disparo
    if (this.state === 'play' || this.state === 'ready') {
      if (p.sb > 0 && p.rl.mascaron) this.ram(p);
      else if (p.sb > 0) {
        const wp = p.rl.plomo ? 'p' : p.rl.anclote ? 'b' : p.rl.arpon ? 'a' : '', top = s.hooks + (wp ? 1 : 0);
        let mine = wp === 'p' || wp === 'a' ? this.traps.filter(m => m.p === p.i && m.k === (wp === 'p' ? 'mortero' : 'arpon') && !m.tw).length : this.hooks.filter(h => h.p === p.i && !h.bul && !h.tw).length;
        // una cadena clavada nunca impide disparar: se suelta la más antigua
        if (mine >= top) { const k = this.hooks.findIndex(h => h.p === p.i && !h.bul && !h.tw && h.stuck !== undefined); if (k >= 0) { this.e('chainEnd', { x: this.hooks[k].x, y: this.hooks[k].y + 6 }); this.hooks.splice(k, 1); mine--; } }
        if (mine < top) {
          p.sb = 0; p.shot = .16; const x = clamp(p.x + p.face * 4, LEFT + 1, RIGHT - 1), v = s.hookV * (p.eco ? 2 : 1); p.eco = 0; const nh = this.hooks.length;
          if (p.sk.rastrero && p.crouch) this.hooks.push({ p: p.i, lo: p.face, x: p.x + p.face * 7, x0: p.x + p.face * 7, ox: p.x, y: p.y - 6, oy: p.y - 6, b: p.y - 2, v: v * 1.15, pierce: 0 }); // gancho rastrero: corre a ras de suelo
          else if (p.rl.geoda) { this.chain(p, x - 7, p.y, v); this.chain(p, x + 7, p.y, v, 1); } else this.chain(p, x, p.y, v);
          if (p.rl.espejo && !(p.sk.rastrero && p.crouch)) this.chain(p, W - x, p.y, v, 1, -p.face); // el reflejo dispara a la vez
          if (p.rl.ojo && p.qu >= 1 && !(p.sk.rastrero && p.crouch)) for (const d of [-20, 20]) this.chain(p, x + d, p.y, v, 1); p.qu = 0;
          if (p.rojo && this.hooks.length > nh) { p.rojo = 0; for (const h of this.hooks.slice(nh)) { h.pierce = 9; if (h.bm) h.n = 9; } this.e('rojo', { x, y: p.y - 24, i: p.i }); }
          if (p.sk.dorsal && !(p.sk.rastrero && p.crouch)) this.chain(p, p.x - p.face * 24, p.y, v, 1);
          if (p.sk.abanico) for (const d of [-1, 1]) this.trap(p, 'dardo', x, p.y - 26, { vx: d * 190, vy: -430, t: 2, n: comboOn(p.sk, 'acero') ? 2 : 1 });
          if (p.sk.gemela && !this.rep && !(p.sk.rastrero && p.crouch)) this.late.push({ t: SOMBRA, i: p.i, x, y: p.y, v }); this.e('shoot', { x, y: p.y - 24, i: p.i });
        }
        else if (press && this.push(p)) p.sb = 0;
      }
    }
  }
  special(p, ax) {
    const own = CHARS[p.cid].dash, k = p.s.dashDist / 80;
    if (own === 'tiempo') {
      if (this.state !== 'play') return false; this.stT = this.stp = STOP * (1 + (k - 1) * .6); this.stw = p.i; p.hot = this.stT / 2; p.inv = Math.max(p.inv, this.stT / 2); this.e('tiempo', { x: p.x, y: p.y - 12, i: p.i }); return true;
    }
    if (own === 'topo') { if (p.ground && !p.lad) this.sink(p); else { Object.assign(p, { div: 1, lad: null, ladT: .2, vy: 400, vx: p.vx * .3, boosted: true }); this.e('picada', { x: p.x, y: p.y, i: p.i }); } return true; }
    if (own === 'fase') { // avanza en diagonal hasta donde quepa; ni los techos ni las paredes se atraviesan
      const d = ax ? Math.sign(ax) : p.face, dx = 58 * k * d, dy = 62 * (1 + (k - 1) * .4), N = 30; let x = p.x, y = p.y, n = 0; const way = [[x, y]];
      for (; n < N; n++) { const X = x + dx / N, Y = y - dy / N; if (!this.blocked(X, Y, HT)) { x = X; y = Y; } else if (!this.blocked(x, Y, HT)) y = Y; else if (!this.blocked(X, y, HT)) x = X; else break; way.push([x, y]); }
      if (Math.hypot(x - p.x, y - p.y) < 12) return false; const x0 = p.x, y0 = p.y;
      Object.assign(p, { x, y, ox: x, oy: y, vx: d * p.s.speed * .6, vy: 0, face: d, ground: false, on: null, lad: null, ladT: .2, coy: 0, crouch: false, h: HT, boosted: true, par: 1, hot: .1, inv: Math.max(p.inv, .24) }); this.e('fase_', { x: x0, y: y0, x2: x, y2: y, i: p.i });
      if (p.s.cut || p.rl.mascaron) this.sweep(p, way); return true;
    }
    p.seg = p.ground || p.coy > 0 ? .34 : 0; this.lunge(p, ax); return true;
  }
  lunge(p, ax) { p.dash = p.hot = .15; p.env = 0; p.dashDir = ax ? Math.sign(ax) : p.face; p.face = p.dashDir; p.vy = 0; p.inv = Math.max(p.inv, .24); p.boosted = false; this.e('dash', { x: p.x, y: p.y, d: p.dashDir, i: p.i }); }
  // Lo que corta el salto de fase en su camino.
  sweep(p, way) {
    const near = o => way.some(([x, y]) => Math.hypot(clamp(x, o.x, o.x + o.w) - x, clamp(y - 12, o.y, o.y + o.h) - y + 12) < 12); if (p.s.smash) for (const o of this.breaks.filter(near)) this.smash(o, p);
    for (const b of this.balls.filter(b => !b.hid && b.safe <= 0 && !(b.boss && b.cool > 0) && (p.rl.mascaron || !b.boss && b.size < p.s.cut) && way.some(([x, y]) => Math.hypot(b.x - x, b.y - y + 12) < b.r + 9))) if (this.balls.includes(b)) { this.e('cut', { x: b.x, y: b.y }); if (!p.rl.mascaron) b.arm = 0; else { p.charges = p.s.dashN; p.cd = 0; p.inv = Math.max(p.inv, .5); } this.hit(b, { p: p.i }); }
  }
  // Bruno bajo el suelo: a salvo y con rumbo libre, sin salirse de la superficie en que se enterró.
  sink(p) { p.div = 0; p.dig = p.hot = DIG * p.s.dashDist / 80; p.h = HT_LOW; p.crouch = false; p.vy = 0; p.inv = Math.max(p.inv, .1); this.e('topo', { x: p.x, y: p.y, i: p.i }); }
  rise(p) { p.dig = p.hot = 0; if (this.blocked(p.x, p.y, HT)) p.crouch = true; else p.h = HT; p.inv = Math.max(p.inv, .2); this.e('topoFin', { x: p.x, y: p.y, i: p.i }); }
  firm(x, y) { return y > FLOOR - 1 || [this.dyn, this.treads].some(l => l.some(o => Math.abs(o.y - y) < 1.5 && x > o.x && x < o.x + o.w)); }
  // tw: cadena de regalo, no ocupa lugar entre las que puedes tener a la vez.
  // Con un tesoro de arma encendido, lo que sale es otra cosa: búmeran, bala de mortero o arpón.
  chain(p, x, y, v, tw = 0, dir = p.face) {
    x = clamp(x, LEFT + 1, RIGHT - 1); const n = 1 + (p.s.pierce || 0);
    if (p.rl.plomo) return this.trap(p, 'mortero', x, y - 20, { vx: dir * (p.crouch ? 210 : 135), vy: p.crouch ? -230 : -575, t: 5, n, tw, bo: 0 });
    if (p.rl.arpon) return this.trap(p, 'arpon', x, y - (p.crouch ? 7 : 16), { vx: dir * v * .95, vy: p.crouch ? 0 : -v * .95, t: 4, n, tw, bo: 0 });
    if (p.rl.anclote) return void this.hooks.push({ p: p.i, bm: 1, x, ox: x, y: y - 26, oy: y - 26, b: y - 17, v: v * 1.1, n: n + 1, w: p.s.wide, tw, stick: 0 });
    this.rope(p, x, y, v, tw);
  }
  rope(p, x, y, v, tw = 0) { this.hooks.push({ p: p.i, x, ox: x, y: y - 22, oy: y - 22, b: y, v, stick: p.s.stick, big: !!p.sk.ancla, pierce: p.s.pierce || 0, w: p.s.wide, tw }); }
  // Mascarón de ariete: Tirar es una embestida hacia arriba, una por salto; golpear algo la devuelve.
  ram(p) {
    if (p.ariU || p.dash > 0 || p.crouch && this.blocked(p.x, p.y, HT)) return; p.sb = 0; if (this.blocked(p.x, p.y - 3, HT)) return;
    Object.assign(p, { ariU: 1, ari: .5, vy: -Math.sqrt(2 * p.s.grav * 170), boosted: true, ground: false, on: null, lad: null, ladT: .3, coy: 0, crouch: false, h: HT, inv: Math.max(p.inv, .55) }); this.e('ram', { x: p.x, y: p.y, i: p.i });
  }
  // Lo que ocurre un momento después: el disparo de la sombra gemela y el rayo.
  echo(q) {
    const p = this.players[q.i]; if (!q.bolt) { this.chain(p, q.x, q.y, q.v, 1); this.e('echo', { x: q.x, y: q.y }); return; }
    const b = this.balls.filter(o => !o.boss && o.safe <= 0).sort((a, c) => c.size - a.size)[0] || this.balls.find(o => o.esb) || this.boss; if (b) { this.e('bolt', { x: b.x, y: b.y }); this.hit(b, { p: q.i, x: b.x }); }
  }
  // Objetos y reliquias que actúan solos.
  perks(p) {
    if (p.down) return;
    if (p.rl.guardian) { p.gua = p.shield ? 0 : p.gua + DT; if (p.gua >= 20) { p.gua = 0; p.shield = 1; this.e('power', { x: p.x, y: p.y - 12, item: 'escudo', i: p.i }); } }
    const o = p.sk.satelite; if (o && !(o.cd > 0)) { const [x, y] = this.orb(p), b = this.balls.find(b => !b.boss && !b.size && b.safe <= 0 && Math.hypot(b.x - x, b.y - y) < b.r + 6); if (b) { o.cd = this.cdOf(p, 'satelite'); b.arm = 0; this.e('cut', { x: b.x, y: b.y }); this.hit(b, { p: p.i }); } }
  }
  orb(p, t = this.t) { return [p.x + Math.cos(t * 3.4 + p.i) * 30, p.y - 13 + Math.sin(t * 3.4 + p.i) * 26]; }
  // Escaleras: Saltar (o arriba en el mando) sube, Agacharse baja, y dirección más Saltar se suelta de un salto.
  climb(p, q, ax) {
    if (p.dig > 0 || p.div) return false; const s = p.s, up = q.jump || q.up; if (p.ladT > 0) p.ladT -= DT;
    if (!p.lad) {
      if (!this.ladders.length || p.dash > 0 || p.ladT > 0 || ax) return false;
      const L = this.ladders.find(l => Math.abs(p.x - l.cx) < 9 && p.y > l.y - 2 && p.y <= l.y2 + 1); if (!L) return false;
      const rise = up && p.y > L.y + 2 && (p.ground || p.vy > -60), sink = q.down && p.ground && p.y < L.y + 2;
      if (!rise && !sink || this.blocked(L.cx, p.y, HT)) return false;
      Object.assign(p, { lad: L, ladO: 0, h: HT, crouch: false, vx: 0, vy: 0, on: null, boosted: false, dbl: s.dbl, jb: 0 }); if (sink) p.y += 1; this.e('ladder', { x: p.x, y: p.y, i: p.i });
    }
    const L = p.lad, free = t => { p.lad = null; p.ladT = t; return false; };
    if (p.dash > 0) return free(.1);
    if (p.jb > 0 && ax) { p.coy = .05; return free(.25); } p.jb = 0;
    p.ladO = ax && !up && !q.down ? p.ladO + DT : 0; if (p.ladO > .08) return free(.2);
    const v = (q.down ? 1 : 0) - (up ? 1 : 0), ny = clamp(p.y + v * s.speed * .8 * DT, L.y, L.y2); p.vx = p.vy = 0; p.ground = false; p.coy = 0; p.on = null;
    p.x += clamp(L.cx - p.x, -1.5, 1.5); if (!this.blocked(p.x, ny, HT)) { p.anim += Math.abs(ny - p.y); p.y = ny; }
    if (v < 0 && p.y <= L.y) { p.lad = null; p.ground = true; p.on = L; } else if (v > 0 && p.y >= L.y2) { p.lad = null; p.ground = true; }
    return true;
  }
  walk(p, q, ax) {
    const s = p.s; if (p.dig > 0) return this.burrow(p, ax); if (p.par && (q.down || p.ground)) p.par = 0;
    // con el mundo volcado, una grúa puede subir a alguien contra el techo: en vez de aplastarlo, lo deja caer
    if (this.turns) for (const o of this.dyn) if (over(p.x - HW + .5, p.y - p.h, 2 * HW - 1, p.h / 2, o.x, o.y, o.w, o.h - .01)) { p.y = p.oy = o.y + o.h + p.h; p.vy = Math.max(0, p.vy); p.drop = .3; p.on = null; p.ground = false; }
    // salto
    if (p.rl.carga && !(q.down && p.ground && p.on)) { // propulsor: no hay salto, se vuela mientras quede combustible
      p.jb = 0; if (p.ground) p.car = Math.min(FUEL, p.car + DT * 3);
      if (q.jump && !q.down && p.car > 0 && p.dash <= 0) { if (p.ground) { this.star(p, !!(p.on && p.on.w && !p.on.cx)); this.e('jump', { x: p.x, y: p.y, i: p.i }); } p.vy = Math.max(p.vy - (s.grav * 1.2 + 1500) * DT, -175); p.car -= DT; p.jet = .06; p.ground = false; p.on = null; p.coy = 0; p.boosted = false; p.cutj = true; }
    }
    if (p.jb > 0 && p.seg > 0 && !q.down && CHARS[p.cid].dash === 'envion' && (!ax || Math.sign(ax) === p.dashDir)) { // Maura: el salto se lleva la velocidad del dash, igual de alto pero más largo
      const was = p.on; Object.assign(p, { vy: -Math.sqrt(2 * s.grav * s.jumpH), vx: p.dashDir * s.speed * 1.9, dash: 0, seg: 0, env: 1, ground: false, on: null, coy: 0, jb: 0, boosted: false, cutj: false }); this.star(p, was && was.w && !was.cx); this.e('jump', { x: p.x, y: p.y, i: p.i }); this.e('leap', { x: p.x, y: p.y, d: p.dashDir, i: p.i });
    }
    if (p.jb > 0 && p.dash <= 0) {
      if (q.down && p.ground && p.on !== null) { p.drop = .16; p.jb = 0; p.on = null; p.ground = false; p.y += 1.5; }
      else if (p.ground || p.coy > 0) { const was = p.on, gr = p.ground; p.vy = -Math.sqrt(2 * s.grav * s.jumpH); p.ground = false; p.on = null; p.coy = 0; p.jb = 0; p.boosted = false; p.cutj = false; this.star(p, was && was.w && !was.cx || !gr); this.e('jump', { x: p.x, y: p.y, i: p.i }); }
      else if (p.sk.ventosas && !p.ground && (p.wj = this.blocked(p.x - 2, p.y, p.h) ? 1 : this.blocked(p.x + 2, p.y, p.h) ? -1 : 0)) { p.vy = -Math.sqrt(2 * s.grav * s.jumpH * .8); p.vx = p.wj * s.speed * 1.3; p.face = p.wj; p.jb = 0; p.boosted = false; p.cutj = false; this.star(p, true); this.e('jump2', { x: p.x - p.wj * 6, y: p.y - 8, i: p.i }); }
      else if (p.dbl > 0) { p.dbl--; p.vy = -Math.sqrt(2 * s.grav * s.jumpH * .55); p.jb = 0; p.boosted = false; p.cutj = false; this.star(p, true); this.e('jump2', { x: p.x, y: p.y, i: p.i }); }
    }
    if (!q.jump && p.vy < 0 && !p.boosted && !p.cutj && p.dash <= 0) { p.vy *= .45; p.cutj = true; }
    // movimiento horizontal
    if (p.dash > 0) { p.dash -= DT; p.vx = p.dashDir * s.dashDist / .15; p.vy = 0; if (p.dash <= 0) p.vx = p.dashDir * s.speed; }
    else {
      if (p.env && (p.ground || !p.vx || ax && Math.sign(ax) !== Math.sign(p.vx))) p.env = 0;
      const sk = p.rl.patines && !p.crouch, tv = ax * s.speed * (p.crouch ? .3 : sk ? 1.6 : 1) + (p.crouch ? 0 : this.gale()), ac = (p.env && Math.abs(p.vx) > s.speed ? 90 : sk ? (p.ground ? (ax ? 330 : 120) : (ax ? 260 : 60)) : p.ground ? (this.icy(p) ? (ax ? 620 : 270) : ax ? 1900 : 2300) : (ax ? 1500 : 700)) * DT; // sobre hielo cuesta arrancar y frenar
      p.vx += clamp(tv - p.vx, -ac, ac);
      p.vy = Math.min(p.vy + s.grav * (p.vy > 0 ? 1.2 : 1) * (p.vt > 0 ? 1.6 : 1) * DT, p.vt > 0 ? 700 : 430);
    }
    if (!p.ground && p.dash <= 0 && !q.down) for (const f of this.fans) if (f.on && p.x > f.x && p.x < f.x + f.w && p.y > f.y) p.vy = Math.max(p.vy - (GRAV + 900) * DT, Math.min(p.vy, -190));
    if (p.par && p.dash <= 0) p.vy = Math.min(p.vy, 56); if (p.div) p.vy = 430;
    p.flo = !!p.rl.globo && q.jump && !q.down && !p.ground && p.dash <= 0 && p.vy > 66; if (p.flo) p.vy = 66;
    // colisiones por eje
    let nx = p.x + p.vx * DT;
    for (const o of this.dyn) if (over(nx - HW, p.y - p.h, 2 * HW, p.h - .01, o.x, o.y, o.w, o.h)) { 
      if (o.brk && p.hot > 0 && s.smash) { this.smash(o, p); continue; } // el dash cortante también rompe cajas
      nx = p.x < o.x + o.w / 2 ? o.x - HW : o.x + o.w + HW; p.vx = 0; }
    p.x = nx;
    const was = p.ground, y0 = p.y; let ny = p.y + p.vy * DT; p.ground = false; let on = null;
    for (const o of this.dyn) if (over(p.x - HW, ny - p.h, 2 * HW, p.h, o.x, o.y, o.w, o.h)) {
      if (o.brk && p.ari > 0 && p.vy < 0) { this.smash(o, p); continue; }
      if (p.vy >= 0 && y0 - p.h / 2 < o.y) { ny = o.y; p.ground = true; } else if (p.vy < 0) { ny = o.y + o.h + p.h; } p.vy0 = p.vy; p.vy = p.ground ? 0 : Math.max(0, p.vy);
    }
    if (p.vy >= 0 && p.drop <= 0) for (const o of this.treads) if (p.x + HW > o.x && p.x - HW < o.x + o.w && y0 <= o.oy + 2 && ny >= o.y - .5 && (!p.ground || o.y < ny)) { ny = o.y; p.vy0 = p.vy; p.vy = 0; p.ground = true; on = o; }
    p.y = ny; p.on = on;
    // impulso: caer sobre alguien agachado
    if (p.vy > 60 && !p.ground) for (const m of this.players) if (m !== p && !m.down && m.crouch && Math.abs(m.x - p.x) < 15 && p.y >= m.y - 20 && p.y <= m.y - 4) {
      p.vy = -Math.sqrt(2 * s.grav * BOOST_H); p.boosted = true; p.dbl = s.dbl; p.charges = s.dashN; m.land = .2; p.coy = 0; this.e('boost', { x: m.x, y: m.y - 14 }); break;
    }
    if (p.ground) { p.coy = .09; p.dbl = s.dbl; p.boosted = false; p.ariU = 0; p.ari = 0; p.vt = 0; if (!was) { p.land = .12; this.e('land', { x: p.x, y: p.y, v: p.vy0, i: p.i }); if (p.rl.lastre && p.vy0 > 200 && !(p.las > 0)) this.thud(p); } p.env = 0; p.par = 0; if (p.div) this.sink(p); }
    p.anim += Math.abs(p.vx) * DT;
  }
  burrow(p, ax) {
    const s = p.s, v = ax * s.speed * 1.75; p.vx += clamp(v - p.vx, -2600 * DT, 2600 * DT); p.vy = 0; p.inv = Math.max(p.inv, .05); let nx = p.x + p.vx * DT;
    for (const o of this.dyn) if (over(nx - HW, p.y - p.h, 2 * HW, p.h - .01, o.x, o.y, o.w, o.h)) { if (o.brk && s.smash) { this.smash(o, p); continue; } nx = p.x < o.x + o.w / 2 ? o.x - HW : o.x + o.w + HW; p.vx = 0; }
    if (!this.firm(nx, p.y)) { nx = p.x; p.vx = 0; } p.x = nx; p.ground = true; p.coy = .09; p.dbl = s.dbl; p.anim += Math.abs(p.vx) * DT;
    if ((p.dig -= DT) <= 0 || !this.firm(p.x, p.y)) this.rise(p); // si el piso desaparece, sale
  }
  // Botas de plomo: el golpe al caer levanta las bolas que estén cerca.
  thud(p) { const L = this.balls.filter(o => !o.boss && !o.hid && Math.hypot(o.x - p.x, o.y - p.y + 10) < 90 + o.r); if (!L.length) return; p.las = 3; for (const o of L) { o.vy = o.g ? -this.bv(o) : -Math.abs(o.vy); o.sq = .12; } this.e('pulse', { x: p.x, y: p.y - 6 }); }
  // Habilidad del jugador: solo lleva una.
  cast(p) {
    const id = abOf(p), k = p.sk[id]; if (!k) return; if (k.cd > 0) { this.e('skWait', { i: p.i, id }); return; }
    k.cd = this.cdOf(p, id); const x = p.x, y = p.y;
    if (id === 'muro') return this.castWall(p);
    if (id === 'pulso') { for (const o of this.balls) if (!o.boss && !o.hid && Math.hypot(o.x - x, o.y - y + 12) < 135 + o.r) { o.vy = o.g ? -this.bv(o) : -Math.abs(o.vy); o.vx = Math.abs(o.vx) * (o.x < x ? -1 : 1); o.sq = .12; } return this.e('pulse', { x, y: y - 12 }); }
    if (id === 'salva') { p.shot = .16; for (const d of [-34, 0, 34]) this.chain(p, x + d, y, p.s.hookV, 1); return this.e('shoot', { x, y: y - 24, i: p.i }); }
    if (id === 'bomba') { this.trap(p, 'bomba', x + p.face * 6, y - 20, { vx: p.face * 85, vy: -330, t: 1.3 }); return this.e('echo', { x, y }); }
    if (id === 'torreta') { const f = this.floorAt(x, y); this.trap(p, 'torreta', x, f, { t: 6 }); return this.e('trap', { x, y: f }); }
    if (id === 'pausa') { this.frz = Math.max(this.frz, 2.5); return this.e('freeze', { x, y: y - 12, ab: 1 }); }
  }
  // Agacharse sobre otra habilidad la cambia por la que se lleva, que queda en su lugar con la recarga que tenía.
  swap(p) {
    const h = abOf(p); if (this.rep || !h || this.state !== 'play') return;
    const m = this.items.find(m => m.k === 'skill' && SKILLS[m.id].act && m.id !== h && m.t < 15.7 && Math.abs(m.x - p.x) < 18 && Math.abs(m.y - p.y + 8) < 26); if (!m) return;
    const id = m.id, cd = p.sk[h].cd; this.give(p, id, false); p.sk[id].cd = m.cd || 0; this.e('skill', { x: m.x, y: m.y, id, rar: SKILLS[id].rar, run: false, i: p.i });
    Object.assign(m, { id: h, rar: SKILLS[h].rar, run: false, cd, t: 16 });
  }
  // La bomba: golpea lo que alcanza, sin herir a nadie.
  burst(m) {
    const P = this.players[m.p], R = 58; this.e('onda', { x: m.x, y: m.y, r: R });
    for (const o of this.breaks.filter(o => Math.hypot(m.x - clamp(m.x, o.x, o.x + o.w), m.y - clamp(m.y, o.y, o.y + o.h)) < R)) this.smash(o, P);
    for (const b of this.balls.filter(b => !b.hid && b.safe <= 0 && !(b.boss && b.cool > 0) && Math.hypot(b.x - m.x, b.y - m.y) < R + b.r)) if (this.balls.includes(b) && b.safe <= 0) this.hit(b, { p: m.p, x: m.x, arc: 1 });
  }
  castWall(p) {
    const w = 64, o = { x: clamp(p.x - w / 2, LEFT, RIGHT - w), y: Math.max(CEIL + 4, p.y - 46), w, h: 8, t: WALL_T, i: p.i }; this.walls.push(o);
    for (const b of this.balls) if (b.x + b.r > o.x && b.x - b.r < o.x + o.w && b.y + b.r > o.y && b.y - b.r < o.y + o.h) { b.y = Math.max(CEIL + b.r, o.y - b.r); b.vy = b.g ? -this.bv(b) * .8 : -Math.abs(b.vy); }
    this.e('wall', { x: o.x + w / 2, y: o.y, i: p.i });
  }
  // Contragolpe: la bola que está encima rebota como si chocara contra el suelo.
  push(p) {
    const k = p.sk.empuje; if (!k || k.cd > 0 || this.state !== 'play') return false; let b = null, bd = 1e9;
    for (const o of this.balls) { const gap = p.y - p.h - (o.y + o.r); if (Math.abs(o.x - p.x) < o.r + 24 && o.y < p.y - p.h * .5 && gap < 100 && gap < bd) { bd = gap; b = o; } }
    if (!b) return false; k.cd = this.cdOf(p, 'empuje'); b.vy = b.g ? -this.bv(b) : -Math.abs(b.vy); b.sq = .12; this.e('push', { x: b.x, y: b.y + b.r, r: b.r, i: p.i, px: p.x, py: p.y - p.h }); return true;
  }
  downed(p, q) {
    const near = this.players.filter(o => !o.down).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (!near) return;
    const dx = near.x - p.x, dy = near.y - 26 - p.y, d = Math.hypot(dx, dy) || 1, v = 46 * DT;
    if (d > 14) { p.x += dx / d * v; p.y += dy / d * v; }
    p.x += (q.x || 0) * 30 * DT;
    if (d < 34) { p.rev += DT / near.s.revive; if (p.rev >= 1) { Object.assign(p, { down: false, rev: 0, hp: Math.min(p.maxHp, 2), inv: 2.4, x: near.x, y: near.y, vx: 0, vy: -200, boosted: true, h: HT, crouch: false, dash: 0, on: null }); if (this.st.home) [p.x, p.y] = this.st.spawn[p.i]; // vuelve a su lado de la etapa
      if (this.blocked(p.x, p.y, HT)) { p.h = HT_LOW; p.crouch = true; } this.e('revive', { x: p.x, y: p.y - 12, i: p.i }); } }
    else p.rev = Math.max(0, p.rev - DT * .3);
  }

  // Primera superficie donde alguien podría pararse, desde y hacia abajo.
  floorAt(x, y) { let f = FLOOR; for (const l of [this.dyn, this.treads]) for (const o of l) if (x >= o.x && x <= o.x + o.w && o.y >= y - 2 && o.y < f) f = o.y; return f; }

  moveHooks() {
    for (let i = this.hooks.length; i--;) {
      const h = this.hooks[i];
      if (h.lo) { h.x += h.lo * h.v * DT; const o = this.dyn.find(s => h.x > s.x && h.x < s.x + s.w && h.y > s.y && h.y < s.y + s.h); if (o || Math.abs(h.x - h.x0) > 230) { if (o && o.brk) this.smash(o, this.players[h.p]); else this.e('clink', { x: h.x, y: h.y }); this.hooks.splice(i, 1); } continue; }
      if (h.bm) {
        const P = this.players[h.p], v = h.v * DT; if (P.down) { this.hooks.splice(i, 1); continue; }
        if (h.bm === 1) {
          h.y += h.dn ? v : -v; this.ping(h.x, h.y + 4, 14); const o = this.dyn.find(s => h.x > s.x && h.x < s.x + s.w && h.y + 4 < s.y + s.h && h.y + 4 > s.y);
          if (o) { h.bm = 2; if (o.brk) this.smash(o, P); else { if (h.n > n0(P) + 1) this.ceil(h, o); this.e('clink', { x: h.x, y: h.y }); } }
        } else { const dx = P.x - h.x, dy = P.y - 14 - h.y, d = Math.hypot(dx, dy); if (d < 13) { this.e('catch', { x: h.x, y: h.y, i: h.p }); this.hooks.splice(i, 1); continue; } const k = Math.min(1, v * 1.05 / d); h.x += dx * k; h.y += dy * k; this.ping(h.x, h.y + 4, 14); }
        h.b = h.y + 9; continue;
      }
      if (h.dn && h.stuck === undefined) { // cadena que se aleja de quien la lanzó porque el mundo se volcó
        const v = h.v * DT, hit = y => this.dyn.find(s => h.x > s.x && h.x < s.x + s.w && y > s.y && y < s.y + s.h); if (!hit(h.y - v)) h.y -= v; h.b += v; const o = hit(h.b); if (o || h.b > FLOOR + 20) { if (o && o.brk) this.smash(o, this.players[h.p]); else this.e('clink', { x: h.x, y: h.b }); this.hooks.splice(i, 1); } continue;
      }
      if (!h.bul && !h.dn) { const f = this.floorAt(h.x, h.b), b = Math.min(f, h.b + h.v * DT); if (b >= f && h.b < f - 1) this.e('chainEnd', { x: h.x, y: f }); h.b = b; } // el extremo de abajo cae hasta donde se pueda pisar
      if (h.stuck !== undefined) { if ((h.stuck -= DT) <= 0) this.hooks.splice(i, 1); continue; }
      h.y -= h.v * DT; if (h.bul) h.b = h.y + 9;
      for (const t of this.targets) if (Math.abs(t.x - h.x) < 13 && h.y < t.y + 8 && h.b > t.y - 8) { if (t.left <= 0) this.e('target', { x: t.x, y: t.y }); t.left = t.t; }
      const o = this.dyn.find(s => h.x > s.x && h.x < s.x + s.w && h.y < s.y + s.h && h.y > s.y);
      if (!o) { if (h.y < -20) this.hooks.splice(i, 1); continue; }
      if (o.brk && h.oy >= o.y + o.h - 1) { this.smash(o, this.players[h.p]); this.hooks.splice(i, 1); }
      else if (this.ceil(h, o), h.stick > 0) { h.y = o.y + o.h; h.stuck = h.stick; if (comboOn(this.players[h.p].sk, 'cable')) h.pierce = (h.pierce || 0) + 1; this.e('stick', { x: h.x, y: h.y }); }
      else { this.e('clink', { x: h.x, y: o.y + o.h }); this.hooks.splice(i, 1); }
    }
  }
  // Huella estelar: la reliquia deja una estrella donde se salta; en el aire, o sobre algo que se mueve, queda flotando.
  star(p, air) { if (p.rl.visor) this.trap(p, air ? 'flota' : 'huella', p.x, air ? p.y - 6 : p.y, { t: 5 }); }
  // ---- Trampas y proyectiles de los objetos: púas, pesos, abrojos, estrellas, esquirlas, dardos, bombas y torretas. n: bolas que aún puede golpear ----
  // fl: lado del mundo en que quedaron; con el mundo volcado, las que están pegadas a algo esperan a que vuelva.
  trap(p, k, x, y, o = {}) {
    const same = this.traps.filter(m => m.p === p.i && m.k === k); if (['puas', 'abrojo', 'huella', 'flota'].includes(k)) { const q = same.find(m => Math.abs(m.x - x) < 14 && Math.abs(m.y - y) < 4) || (same.length > (k === 'huella' || k === 'flota' ? 2 : 3) && same[0]); if (q) this.traps.splice(this.traps.indexOf(q), 1); }
    this.traps.push({ k, x, y, ox: x, oy: y, vx: 0, vy: 0, t: 9, n: 1, p: p.i, fl: this.gflip ? 1 : 0, ...o }); if (k === 'puas' || k === 'abrojo') this.e('trap', { x, y });
  }
  // La cadena llegó a un techo sin romper nada.
  ceil(h, o) {
    const p = this.players[h.p], y = o.y + o.h; if (h.z || h.bul || o.door) return;
    if (p.sk.puas) this.trap(p, 'puas', h.x, y, { t: 6, n: 3 }); else if (p.sk.plomada) this.trap(p, 'plomo', h.x, y + 5, { vy: 60 });
  }
  moveTraps() {
    for (let i = this.traps.length; i--;) {
      const m = this.traps[i], fall = m.k === 'plomo' || m.k === 'caida', air = fall || m.k === 'esq' || m.k === 'dardo'; let end = (m.t -= DT) <= 0;
      if (!FLY[m.k] && !!m.fl !== this.gflip) { if (end) this.traps.splice(i, 1); continue; }
      if (m.k === 'mortero') {
        const P = this.players[m.p], hit = () => this.dyn.find(s => m.x > s.x - 4 && m.x < s.x + s.w + 4 && m.y > s.y - 4 && m.y < s.y + s.h + 4); let o; m.vy += 700 * DT;
        m.x += m.vx * DT; if (o = hit()) { m.x -= m.vx * DT; m.vx = -m.vx; } else { m.y += m.vy * DT; if (o = hit()) { m.y -= m.vy * DT; if (m.vy > 0) m.bo++; m.vy = m.vy > 0 ? -Math.max(150, m.vy * .6) : 40; } }
        if (o) { if (o.brk) { this.smash(o, P); end = true; } else { this.e('clink', { x: m.x, y: m.y }); if (m.bo > 2) end = true; } } this.ping(m.x, m.y, 16);
        const b = !end && this.balls.find(b => !b.hid && b.safe <= 0 && !(b.boss && b.cool > 0) && Math.hypot(b.x - m.x, b.y - m.y) < b.r + 6 + (P.s.wide || 0)); if (b) { if (--m.n <= 0) end = true; this.e('cut', { x: b.x, y: b.y }); this.hit(b, { p: m.p, x: m.x, v: 1 }); }
        const j = this.traps.indexOf(m); if (end && j >= 0) { this.traps.splice(j, 1); if (!b) this.e('chainEnd', { x: m.x, y: m.y }); } continue;
      }
      if (m.k === 'arpon') { // en diagonal hacia donde miras; rebota una vez en los costados
        const P = this.players[m.p], at = () => this.dyn.find(s => m.x > s.x - 2 && m.x < s.x + s.w + 2 && m.y > s.y - 2 && m.y < s.y + s.h + 2); let o; m.x += m.vx * DT; if (o = at()) { m.x -= m.vx * DT; m.vx = -m.vx; if (m.bo++ || o.brk) end = true; else this.e('clink', { x: m.x, y: m.y }); } else { m.y += m.vy * DT; if (o = at()) end = true; }
        if (o && o.brk) this.smash(o, P); this.ping(m.x, m.y, 16); const b = this.balls.find(b => !b.hid && b.safe <= 0 && !(b.boss && b.cool > 0) && Math.hypot(b.x - m.x, b.y - m.y) < b.r + 5 + (P.s.wide || 0)); if (b) { end = --m.n <= 0; this.e('cut', { x: b.x, y: b.y }); this.hit(b, { p: m.p, x: m.x, v: 1 }); }
        const j = this.traps.indexOf(m); if (end && j >= 0) { this.traps.splice(j, 1); if (!b) this.e('chainEnd', { x: m.x, y: m.y }); } continue;
      }
      if (m.k === 'torreta') { const P = this.players[m.p]; if (!end && Math.ceil(m.t / 1.2) < Math.ceil((m.t + DT) / 1.2) || m.t + DT * 1.5 > 6) { this.chain(P, m.x, m.y, P.s.hookV, 1); this.e('echo', { x: m.x, y: m.y }); } if (end) this.traps.splice(i, 1); continue; }
      if (m.k === 'bomba') { m.vy += 620 * DT; m.x += m.vx * DT; m.y += m.vy * DT; if (end || this.dyn.some(s => m.x > s.x && m.x < s.x + s.w && m.y > s.y - 4 && m.y < s.y + s.h) || this.balls.some(b => !b.hid && b.safe <= 0 && Math.hypot(b.x - m.x, b.y - m.y) < b.r + 5)) { this.traps.splice(i, 1); this.burst(m); } continue; }
      if (end && m.k === 'puas' && comboOn(this.players[m.p].sk, 'estalactita')) { Object.assign(m, { k: 'caida', t: 9, n: 3, vy: 40, y: m.y + 5 }); m.oy = m.y; this.e('trap', { x: m.x, y: m.y }); continue; }
      if (air) { if (fall) m.vy = Math.min(m.vy + 900 * DT, 560); m.x += m.vx * DT; m.y += m.vy * DT; if (this.dyn.some(s => m.x > s.x && m.x < s.x + s.w && m.y + (fall ? 5 : 0) > s.y && m.y < s.y + s.h)) { end = true; if (fall) this.e('clink', { x: m.x, y: m.y }); } }
      const w = m.k === 'plomo' ? 5 : air && !fall ? 3 : 9;
      if (!end) for (const b of this.balls) {
        if (b.safe > 0 || b.hid || b.boss && b.cool > 0 || Math.abs(b.x - m.x) >= b.r + w) continue;
        if (m.k === 'puas' ? b.y < m.y || b.y - b.r > m.y + 9 : m.k === 'abrojo' || m.k === 'huella' ? b.y > m.y || b.y + b.r < m.y - 7 : Math.abs(b.y - m.y) >= b.r + (fall ? 6 : m.k === 'flota' ? 7 : 3)) continue;
        if (--m.n <= 0) end = true; this.e('cut', { x: b.x, y: b.y }); this.hit(b, { p: m.p, x: m.x, frag: m.k === 'esq' ? 1 : 0 }); break;
      }
      const j = this.traps.indexOf(m); if (end && j >= 0) this.traps.splice(j, 1);
    }
  }
  moveBalls() {
    const k = this.pace * (this.rush ? 1.25 : 1) * this.calm * this.flow * (this.slo > 0 ? .5 : 1), dt0 = DT * k, wind = this.gale() * .55, cold = this.players.filter(p => !p.down && p.rl.aura); if (this.slo > 0) this.slo -= DT;
    if (this.frz > 0) { this.frz -= DT; for (const b of this.balls) for (const t of ['safe', 'sq', 'flash', 'cool']) if (b[t] > 0) b[t] -= DT; return; }
    // las plataformas móviles también son sólidas para las bolas, salvo la que baja sobre una
    const hard = this.dyn.concat(this.veils, this.walls, this.plats.map(p => ({ x: p.x, y: p.y, w: p.w, h: 9, falls: p.y > p.oy })));
    for (const b of this.balls) {
      const dt = !b.boss && cold.some(p => Math.hypot(p.x - b.x, p.y - 12 - b.y) < 74 + b.r) ? dt0 * .72 : dt0; // Aura polar
      if (b.safe > 0) b.safe -= DT; if (b.sq > 0) b.sq -= DT; if (b.flash > 0) b.flash -= DT;
      if (b.rg > 0 && (b.rg -= DT) <= 0) { b.arm = 1; this.e('regrow', { x: b.x, y: b.y, size: b.size }); }
      if (b.boss) { this.bossAI(b, dt); if (b.free) continue; }
      else {
        if (Math.abs(b.vx) > b.cv * 1.01) b.vx -= (b.vx - Math.sign(b.vx) * b.cv) * dt * 1.3; // el envión extra se gasta de a poco
        if (b.g) for (const f of this.fans) if (f.on && b.x > f.x && b.x < f.x + f.w && b.y > f.y) b.vy = Math.max(b.vy - (b.g + 620) * dt, Math.min(b.vy, -150));
      }
      const x0 = b.x; b.x += (b.vx + (b.boss ? 0 : wind)) * dt; b.vy += b.g * dt; b.y += b.vy * dt;
      if (!b.boss) { for (const p of this.ports) if (this.warp(b, x0, p)) break; for (const o of this.bumps) this.bump(b, o); }
      for (const o of hard) {
        if (o.falls && b.y > o.y) continue;
        const cx = clamp(b.x, o.x, o.x + o.w), cy = clamp(b.y, o.y, o.y + o.h); let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
        if (d >= b.r) continue;
        if (d === 0) { // centro dentro del bloque: sale por el lado más corto
          const L = b.x - o.x, R = o.x + o.w - b.x, T = b.y - o.y, B = o.y + o.h - b.y, m = Math.min(L, R, T, B);
          if (m === T) { b.y = o.y - b.r; b.vy = b.g ? -this.bv(b) : -Math.abs(b.vy); } else if (m === B) { b.y = o.y + o.h + b.r; b.vy = Math.abs(b.vy); } else if (m === L) { b.x = o.x - b.r; b.vx = -Math.abs(b.vx); } else { b.x = o.x + o.w + b.r; b.vx = Math.abs(b.vx); }
          continue;
        }
        const push = b.r - d; b.x += dx / d * push; b.y += dy / d * push;
        if (Math.abs(dy) >= Math.abs(dx)) { if (dy < 0) { if (b.vy > 0) { if (b.vy > 90) this.e('bounce', { x: b.x, y: b.y + b.r, size: b.boss ? 4 : b.size }); b.vy = b.g ? -this.bv(b) : -Math.abs(b.vy); b.sq = .12; if (b.boss === 'nucleo' && b.q && this.diff.onda && b.y > FLOOR - b.r - 3 && (b.hid2 = ((b.hid2 || 0) + 1) % 3) === 1) { this.pulso(b.x, 108 + b.q * 8); this.e('pulso', { x: b.x, y: FLOOR }); } if (this.mod.vidrio && !b.boss) this.hunt(b); } } else b.vy = Math.abs(b.vy); }
        else b.vx = Math.sign(dx) * Math.abs(b.vx);
      }
      if (!(b.x > -50 && b.x < 700 && b.y > -50 && b.y < 420)) { b.x = 320; b.y = 80; b.vy = 0; }
    }
  }
  // Portal: solo se cruza de lado. Los que están junto a una pared solo reciben lo que va hacia ella.
  warp(b, x0, A) {
    if (!(x0 < A.x && b.x >= A.x || x0 > A.x && b.x <= A.x) || b.y < A.y || b.y > A.y + A.h || A.x < 70 && b.vx > 0 || A.x > 570 && b.vx < 0) return false;
    const B = A.to, x = b.x, y = b.y; b.x = B.x + b.x - A.x + Math.sign(b.vx) * .01; b.y += B.y - A.y; b.ox = b.x; b.oy = b.y; this.e('warp', { x, y, x2: b.x, y2: b.y, size: b.size }); return true;
  }
  bump(b, o) {
    const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1, m = b.r + o.r; if (d >= m) return;
    b.x = o.x + dx / d * m; b.y = o.y + dy / d * m; const side = Math.abs(dx) / d;
    if (side > .3) b.vx = Math.sign(dx) * (b.g ? Math.max(Math.abs(b.vx), b.cv * 1.9) : Math.abs(b.vx)); if (side < .95) b.vy = dy < 0 ? (b.g ? -this.bv(b) * .8 : -Math.abs(b.vy)) : Math.abs(b.vy); b.sq = .12; this.e('bump', { x: o.x, y: o.y, r: o.r });
  }
  // Golpear una coraza la hace saltar a un lado, lejos de donde subió la cadena: hay que ir a buscarla. Sin azar, igual en cada celular.
  hop(b) {
    const d = 2 * b.r + 30, s = Math.sign(b.vx) || 1, r = b.r + 1, X = b.x, Y = b.y, free = x => x > LEFT + r && x < RIGHT - r && ![...this.dyn, ...this.veils].some(o => over(x - r, Y - r, 2 * r, 2 * r, o.x, o.y, o.w, o.h)) && !this.players.some(p => !p.down && Math.hypot(x - p.x, Y - p.y + 11) < b.r + 26);
    for (const [k, m] of [[s, 1], [-s, 1], [s, 1.5], [-s, 1.5], [s, 2], [-s, 2]]) if (free(X + k * d * m)) { b.x = b.ox = X + k * d * m; b.vx = k * Math.abs(b.vx); break; }
    b.safe = .3; this.e('hop', { x: X, y: Y, x2: b.x, size: b.size, kin: b.kin ? 1 : 0 });
  }
  // Pacto de caza: al rebotar, la bola se vuelve hacia quien tenga más cerca.
  hunt(b) { let q = null; for (const p of this.players) if (!p.down && (!q || Math.abs(p.x - b.x) < Math.abs(q.x - b.x))) q = p; if (q && Math.abs(q.x - b.x) > 4) b.vx = Math.sign(q.x - b.x) * Math.abs(b.vx); }
  // Rayos de El Núcleo y La Sonda: columnas marcadas que golpean todas juntas.
  rays(L, t = 1.05) { for (const x of new Set(L.map(Math.round))) if (x > LEFT + 10 && x < RIGHT - 10) this.fire('rayo', x, CEIL, 0, 0, t); }
  // Pulsos de energía de El Núcleo, el único que los usa: corren despacio por el suelo hacia los dos lados y se saltan.
  pulso(x, v) { if (this.diff.onda) for (const d of [-1, 1]) this.fire('onda', x + d * 26, FLOOR, d * v, 0, 0); }
  // Dos pulsos que se cargan junto a los muros y se cruzan en el centro.
  muros(v, t) { this.fire('onda', 90, FLOOR, v, 0, t); this.fire('onda', 550, FLOOR, -v, 0, t); }
  // El golpe de los demás jefes contra el suelo desprende trozos del techo, n a cada lado: cascotes, escoria o hielo según el mundo.
  quake(x, n = 2) { if (this.diff.onda) for (let i = 1; i <= n; i++) for (const d of [-1, 1]) { const X = x + d * (12 + i * 62); if (X > LEFT + 14 && X < RIGHT - 14) this.fire('trozo', X, CEIL, 0, 60, .55 + i * .22); } }
  fire(k, x, y, vx, v, t) { this.shots.push({ k, x, ox: x, y, oy: y, vx, v, t, st: 0 }); }
  // Defensas de la Nave nodriza (st.def: segundos entre descargas): marcan la columna de alguien y dejan caer rayos. Con cada dificultad cubren más ancho.
  defensa() {
    if (!this.st.def || this.state !== 'play' || this.frz > 0 || this.shots.length > 12 /* no se encima con otro ataque grande */ || (this.dft -= DT * this.calm * this.flow * (this.slo > 0 ? .5 : 1)) > 0) return;
    const L = this.players.filter(p => !p.down), k = this.dfk++; this.dft = k % 3 === 1 ? 1.5 : this.st.def; if (!L.length) return; // una de cada tres descargas llega seguida de otra
    const X = L[(k + 1) / 3 * 2 % L.length | 0].x, s = X > W / 2 ? -1 : 1; this.rays([X, X + s * 84, X - s * 84, ...this.diff.fases > 3 ? [X + s * 168] : []], 1.15); this.e('tele', { x: X, y: CEIL });
  }
  // Lo que lanzan los jefes. t: aviso antes de golpear. bala, ancla (st: 0 cae, 1 clavada, 2 sube), aguijon (recto), miel (cae y deja un charco), rayo (columna), onda (pulso por el suelo), trozo (cae derecho) y pico (brota del suelo).
  moveShots(only) {
    if (this.frz > 0 || !this.shots.length) return; const PL = only ? [only] : this.players, dt = only ? 0 : DT * this.pace * this.calm * this.flow * (this.slo > 0 ? .5 : 1);
    for (let i = this.shots.length; i--;) {
      const s = this.shots[i]; if (s.t > 0) { s.t -= dt; continue; }
      if (s.k === 'bala') {
        s.y += s.v * dt; const f = this.floorAt(s.x, CEIL + 20), n = this.hooks.findIndex(h => !h.lo && Math.abs(h.x - s.x) < 10 + (h.w || 0) && h.y < s.y + 7 && h.b > s.y - 7);
        if (n >= 0) { if (this.hooks[n].pierce) this.hooks[n].pierce--; else this.hooks.splice(n, 1); this.shots.splice(i, 1); this.e('defuse', { x: s.x, y: s.y }); if (Math.random() < .3) this.item('coin', s.x, s.y); }
        else if (s.y >= f - 6) { this.shots.splice(i, 1); this.boom({ x: s.x, y: f - 6, r: 0 }, {}); }
        continue;
      }
      if (s.k !== 'ancla') {
        const foe = p => !p.down && p.inv <= 0; let end = false;
        if (s.k === 'aguijon') { s.x += s.vx * dt; s.y += s.v * dt; const n = this.hooks.findIndex(h => !h.lo && Math.abs(h.x - s.x) < 7 + (h.w || 0) && h.y < s.y + 5 && h.b > s.y - 5); if (n >= 0) { if (!this.hooks[n].pierce) this.hooks.splice(n, 1); this.e('defuse', { x: s.x, y: s.y }); end = true; }
          else if (s.x < LEFT + 3 || s.x > RIGHT - 3 || s.y > FLOOR - 3 || this.dyn.some(o => s.x > o.x && s.x < o.x + o.w && s.y > o.y && s.y < o.y + o.h)) end = true; else for (const p of PL) if (foe(p) && Math.abs(p.x - s.x) < HW + 3 && s.y > p.y - p.h - 2 && s.y < p.y + 2) { this.hurt(p, s); end = true; break; } }
        else if (s.k === 'miel') { if (!s.st) { s.v = Math.min(s.v + 700 * dt, 420); s.y += s.v * dt; const f = this.floorAt(s.x, CEIL + 20); if (s.y >= f - 3) { s.y = f; s.st = 1; s.v = 2.8; this.e('miel', { x: s.x, y: f }); } } else if ((s.v -= dt) <= 0) end = true;
          for (const p of PL) if (foe(p) && Math.abs(p.x - s.x) < (s.st ? 19 : 7) + HW - 2 && (s.st ? Math.abs(p.y - s.y) < 5 : s.y > p.y - p.h && s.y < p.y)) this.hurt(p, s); }
        else if (s.k === 'rayo') { if (!s.st) { s.st = 1; s.v = .4; if (!this.shots.some((o, j) => j !== i && o.k === 'rayo' && o.st)) this.e('rayo', { x: s.x, y: CEIL }); } const f = this.floorAt(s.x, CEIL + 20); if ((s.v -= dt) <= 0) end = true; else for (const p of PL) if (foe(p) && s.v > .08 && Math.abs(p.x - s.x) < 9 + HW && p.y <= f + 2) this.hurt(p, s); }
        else if (s.k === 'trozo') { const f = this.floorAt(s.x, Math.max(s.y, CEIL + 20)); s.v = Math.min(s.v + 700 * dt, 400); s.y += s.v * dt; const n = this.hooks.findIndex(h => !h.lo && Math.abs(h.x - s.x) < 8 + (h.w || 0) && h.y < s.y + 8 && h.b > s.y - 8);
          if (n >= 0) { if (!this.hooks[n].pierce) this.hooks.splice(n, 1); this.e('defuse', { x: s.x, y: s.y }); end = true; } else if (s.y >= f - 5) { this.e('trozo', { x: s.x, y: f - 2 }); end = true; } else for (const p of PL) if (foe(p) && Math.abs(p.x - s.x) < HW + 4 && s.y > p.y - p.h - 6 && s.y < p.y + 2) { this.hurt(p, s); end = true; break; } }
        else if (s.k === 'pico') { if (!s.st) { s.st = 1; s.v = .4; this.e('pico', { x: s.x, y: s.y }); } if ((s.v -= dt) <= 0) end = true; else for (const p of PL) if (foe(p) && s.v > .14 && Math.abs(p.x - s.x) < 7 + HW && p.y > s.y - 18 && p.y <= s.y + 2) this.hurt(p, s); }
        else if (s.k === 'filo') { s.x += s.vx * dt; if (s.x < LEFT || s.x > RIGHT) end = true; else for (const p of PL) if (foe(p) && Math.abs(p.x - s.x) < 4 + HW && (s.st ? p.y - p.h < FLOOR - 15 : p.y > FLOOR - 9)) this.hurt(p, s); }
        else { s.x += s.vx * dt; if (s.x < LEFT + 6 || s.x > RIGHT - 6 || this.floorAt(s.x, FLOOR - 6) < FLOOR - 1) end = true; else { if ((s.v += Math.abs(s.vx) * dt) > 52) s.st = 1; if (s.st) for (const p of PL) if (foe(p) && p.y > FLOOR - 6 && Math.abs(p.x - s.x) < 3 + HW) this.hurt(p, s); } } // recién nacida es baja y no hiere
        if (end) this.shots.splice(i, 1); continue;
      }
      if (s.st === 0) { s.v = Math.min(s.v + 1500 * dt, 760); s.y += s.v * dt; if (s.y >= FLOOR) { s.y = FLOOR; s.st = 1; s.v = 0; this.e('slam', { x: s.x, y: FLOOR }); } }
      else if (s.st === 1) { if ((s.v += dt) > .9) s.st = 2; } else { s.y -= 420 * dt; if (s.y < CEIL + 40) { this.shots.splice(i, 1); continue; } }
      if (s.st < 2) for (const p of PL) if (!p.down && p.inv <= 0 && Math.abs(p.x - s.x) < 19 + HW && p.y > s.y - 34 && p.y - p.h < s.y) this.hurt(p, s);
    }
  }
  // Explosión: hiere a quien esté cerca y rompe cajas. Quien la revienta con el cuerpo (dash, satélite) no se hiere a sí mismo.
  boom(b, h) {
    const R = b.r + BLAST; this.e('boom', { x: b.x, y: b.y, r: R });
    for (const p of this.players) if (!p.down && p.inv <= 0 && !p.sk.chaleco && !(this.stp > 0 && p.i !== this.stw) && !(h.x === undefined && h.p === p.i) && Math.hypot(b.x - clamp(b.x, p.x - HW, p.x + HW), b.y - clamp(b.y, p.y - p.h, p.y)) < R) this.hurt(p, b);
    for (const o of this.breaks.filter(o => Math.hypot(b.x - clamp(b.x, o.x, o.x + o.w), b.y - clamp(b.y, o.y, o.y + o.h)) < R)) this.smash(o, this.players[h.p]);
  }
  smash(o, p = this.players[0]) {
    const x = o.x + o.w / 2, y = o.y + o.h / 2, it = o.item; this.breaks.splice(this.breaks.indexOf(o), 1); this.dyn = this.dyn.filter(d => d !== o); this.e('break', { x, y, kind: o.kind }); if (this.rep) return;
    if (TESOROS[it]) return this.item('tes', x, y, it);
    if (it === 'azar') return Math.random() < .5 && this.loot(x, y, p, BOX[0], 'etapa') ? 0 : this.item(Math.random() < .3 ? 'heart' : 'coin', x, y);
    if (it || !o.kind) return this.item(SKILLS[it] ? 'skill' : it || 'coin', x, y, it);
    // Las difíciles dan lo bueno una sola vez por run; las otras, algo útil a veces.
    const coins = n => { for (let i = 0; i < n; i++) this.item('coin', x + (i - (n - 1) / 2) * 5, y); }, r = Math.random();
    if (o.kind === 1) return r < .6 && this.loot(x, y, p, BOX[1], 'etapa') ? 0 : r < .75 ? this.item('heart', x, y) : r < .87 ? this.item('escudo', x, y) : coins(6);
    if (this.box.includes(o.i)) return coins(3); const rng = this.seed ? seeded(`${this.seed}:${this.st.id}:${o.i}`) : Math.random, m = rng() < .7 && this.loot(x, y, p, BOX[2], null, rng); // con la run y la caja como semilla: repetir la etapa no cambia lo que hay dentro
     this.opened.push([o.i, m && m.run ? 1 : 0]); if (!m) { coins(6); this.item('heart', x, y); }
  }
  // Un objeto al azar entre los que a p le faltan. peso: probabilidad de cada rareza; dur: solo los que duran eso ('etapa' o 'run').
  loot(x, y, p, peso, dur, rng = Math.random) {
    const L = []; for (const id of SKILL_IDS) { const s = SKILLS[id], o = p.sk[id]; if (s.uso || id === 'chaleco' && !this.hasBoom || id === 'punzon' && !this.hasArm) continue; if (!o && (!dur || s.dur === dur)) L.push([id, s.rar, s.dur === 'run']); if (dur !== 'etapa' && s.up && !(o && o.run)) L.push([id, s.up, true]); }
    const R = Object.keys(peso).filter(r => L.some(l => l[1] === r)); if (!R.length) return null;
    let t = rng() * R.reduce((a, r) => a + peso[r], 0), r = R[0]; for (const q of R) { r = q; if ((t -= peso[q]) <= 0) break; }
    const C = L.filter(l => l[1] === r); for (const c of COMBOS) for (const l of [...C]) if (!l[2] && c.need.includes(l[0]) && c.need.some(k => k !== l[0] && p.sk[k])) C.push(l, l); if (!abOf(p)) for (const l of [...C]) if (SKILLS[l[0]].act) C.push(l, l); // sin habilidad, sale más seguido una
    const c = C[rng() * C.length | 0]; this.item('skill', x, y); const m = this.items[this.items.length - 1]; m.id = c[0]; m.rar = r; m.run = c[2]; m.t = 16; this.e('loot', { x, y, rar: r }); return m;
  }
  // Jefes de la Nave nodriza, el Planeta natal y La Fundición. f: tercio de vida, de 0 a 2.
  roam2(b, dt, low, emit, few, near, tele, next) {
    const f = low < .34 ? 0 : low < .67 ? 1 : 2, L = this.players.filter(p => !p.down), T = k => L[k % (L.length || 1)] || { x: 320, y: FLOOR }, K = b.boss, shot = () => this.e('bossShot', { x: b.x, y: b.y }), fall = (x, t, k = 'bala') => { if (x > LEFT + 14 && x < RIGHT - 14) this.fire(k, x, CEIL, 0, k === 'bala' ? 330 : k === 'miel' ? 40 : 60, t); };
    const ring = (n, v, t, o = 0) => { for (let i = 0; i < n; i++) { const a = (i + o) / n * 6.283; this.fire('aguijon', b.x + Math.cos(a) * 14, b.y + Math.sin(a) * 14, Math.cos(a) * v, Math.sin(a) * v, t); } };
    const up = b.q < f; if (up) { b.q = f; b.at = Math.min(b.at, 1.4); this.e('fase', { x: b.x, y: b.y, n: f, b: K }); }
    // El Cerebro: barre la sala con rayos, irradia aguijones y se teletransporta sobre alguien.
    if (K === 'cerebro') {
      if (up && few) { emit('x', 1, -1, 1, 1); emit('n', 1, 1, -80, f > 1 ? 7 : 5); }
      if (b.mode === 1) { // saltos: aparece sobre su blanco, marca la columna y dispara
        if (b.mt <= 0) { if ((b.hid2 = (b.hid2 || 0) + 1) > 3 + f) { b.hid2 = 0; next(0, 0); b.at = 1.7 - f * .25; b.ph = 0; return; } this.e('blink', { x: b.x, y: b.y }); b.x = clamp(T(b.hid2).x, 44, 596); b.y = 84; b.ox = b.x; b.oy = b.y; b.safe = .2; this.rays([b.x, b.x + 72, b.x - 72, ...f > 1 ? [b.x + (b.hid2 % 2 ? -144 : 144)] : []], .8); this.e('blink', { x: b.x, y: b.y }); next(1, 1.05 - f * .1); } b.vx = b.vy = 0; return true;
      }
      const s = b.ph * (.6 + f * .1); b.x = near(b.x, 320 + 200 * Math.sin(s), 210); b.y = near(b.y, 100 + 26 * Math.sin(s * 2), 120); b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1; b.tele = 0; b.at = 1.6 - f * .2;
        if (k % 4 === 1) { const n = 10, d = T(k).x > 320; for (let i = 0; i < n; i++) this.fire('rayo', 32 + (d ? i : n - 1 - i) * 64, CEIL, 0, 0, 1 + i * (.15 - f * .015)); if (f > 1) for (let i = 0; i < n - 1; i++) this.fire('rayo', 64 + (d ? n - 2 - i : i) * 64, CEIL, 0, 0, 3 + i * .16); b.at += 1.4 + (f > 1 ? 1.2 : 0); shot(); }
        else if (k % 4 === 2) { ring(12, 190 + f * 10, .1); ring(12, 190 + f * 10, .65, .5); const p = T(k), a = Math.atan2(p.y - 14 - b.y, p.x - b.x); for (const o of [-.2, 0, .2]) this.fire('aguijon', b.x, b.y + 14, Math.cos(a + o) * 250, Math.sin(a + o) * 250, 1); shot(); }
        else if (k % 4 === 3) { if (few) { emit(f ? 'h' : 'x', 1, -1, -60, f ? 1 : 0); emit('n', 1, 1, -80, [0, 3, 7][f]); } shot(); }
        else { next(1, .5); this.e('mode', { x: b.x, y: b.y }); } }
      return true;
    }
    // La Flor: baja del techo cerrada, se abre para escupir esporas y solo entonces se la puede herir.
    if (K === 'flor') {
      if (b.mode === 0) { b.hid = b.y < 34 ? 1 : 0; if (b.mt > 0) { if (!b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: 40 }); } } else { b.hid = 0; b.y = near(b.y, 158, 190); if (b.y === 158) { next(1, 4.6 - f * .3); b.at = .7; this.e('mode', { x: b.x, y: b.y }); } } }
      else if (b.mode === 1) { b.at -= dt; if (b.at < .45 && !b.tele) b.tele = 1; if (b.at <= 0) { const k = b.k = (b.k || 0) + 1; b.tele = 0; b.at = 1.7 - f * .2;
          if (k % 2) { const p = T(k), y = b.y + 16, a = Math.atan2(p.y - 14 - y, p.x - b.x); for (let i = 0; i < 3 + f; i++) { const q = a + (i - (2 + f) / 2) * .24; this.fire('aguijon', b.x, y, Math.cos(q) * (190 + f * 20), Math.sin(q) * (190 + f * 20), 0); } if (few) emit('n', f ? 1 : 0, p.x > b.x ? -1 : 1, -60, f > 1 ? 7 : 0); }
          else { for (const [i, o] of [0, k % 4 ? 110 : -110, k % 4 ? -110 : 110].slice(0, f ? 3 : 2).entries()) fall(T(k).x + o, .95 + i * .14, 'miel'); if (few && f) emit('n', 0, k % 4 ? 1 : -1, -60, 1); } shot(); }
        if (b.mt <= 0) next(2, 9); }
      else { b.y = near(b.y, 14, 240); if (b.y === 14) { b.hid = 1; const S = [110, 250, 390, 530], P = T(b.k || 0).x; b.x = S.slice().sort((q, w) => Math.abs(q - P) - Math.abs(w - P))[(b.k || 0) % 2]; b.ox = b.x; next(0, 1.5 - f * .3); } }
      b.vx = b.vy = 0; return true;
    }
    // El Gusano: cava bajo el suelo hacia alguien, brota de un salto y vuelve a hundirse.
    if (K === 'gusano') {
      if (b.mode === 0) { b.hid = 1; b.y = 318; if (!b.tele) b.x = clamp(near(b.x, T(b.k || 0).x, 190 + f * 35), 40, 600); if (b.mt <= 0) { b.hid = 0; b.mode = 1; b.tele = 0; b.mt = 9; b.vy = -545; const d = b.x > 320 ? -1 : 1; b.vx = d * (95 + Math.abs(b.x - 320) * .35); this.e('slam', { x: b.x, y: FLOOR }); } else tele(1); if (b.hid) b.vx = b.vy = 0; return true; }
      const v0 = b.vy; b.vy += 780 * dt; b.x = clamp(b.x + b.vx * dt, 34, 606); b.y += b.vy * dt;
      if (v0 < 0 && b.vy >= 0) { if (few && !(b.k % 2)) { emit(b.k % 4 ? 'h' : 'n', f ? 1 : 0, b.k % 4 < 2 ? 1 : -1, -60, f > 1 ? 1 : 0); } if (f) for (const a of f > 1 ? [.5, 1.05, 2.09, 2.64] : [.75, 2.39]) this.fire('aguijon', b.x, b.y + 14, Math.cos(a) * 200, Math.sin(a) * 200, 0); shot(); }
      if (b.y >= 318) { b.y = 318; b.hid = 1; b.k = (b.k || 0) + 1; this.quake(b.x); this.e('slam', { x: b.x, y: FLOOR }); b.vx = b.vy = 0; b.mode = 0; b.tele = 0; b.mt = f > 1 && b.k % 3 ? 1.5 : 2.4 - f * .15; } return true;
    }
    // El Origen: el primer glóbulo. Usa todo lo que enseñó a los suyos, y al cambiar de tercio blinda a los que queden.
    if (K === 'origen') {
      if (up) { for (const o of this.balls) if (!o.boss && !o.rf) { o.rf = 1; o.arm = 1; o.flash = .2; } if (few) { emit('n', 1, -1, -100, 5); emit('n', 1, 1, -100, f > 1 ? 5 : 1); } }
      if (b.mode === 1) { b.vy = Math.min(b.vy + 1100 * dt, 620); b.y += b.vy * dt; b.vx = 0; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; next(2, 1.2 - f * .2); this.e('slam', { x: b.x, y: FLOOR }); this.quake(b.x); if (f > 1) ring(9, 190, .25); } return true; }
      if (b.mode === 2) { b.vy = 0; if (b.mt <= 0) next(3, 9); return true; }
      if (b.mode === 3) { b.y = near(b.y, 102, 190); if (b.y === 102) { b.ph = Math.asin(clamp((b.x - 320) / 215, -1, 1)) / (.7 + f * .1); next(0, 0); b.at = 1.3; } return true; }
      if (b.mode === 4) { tele(.8); b.x = near(b.x, clamp(T(b.k).x, 50, 590), b.tele ? 0 : 230); if (b.mt <= 0) { next(1, 9); b.vy = 60; } return true; }
      const s = b.ph * (.7 + f * .1); b.x = near(b.x, 320 + 215 * Math.sin(s), 240); b.y = near(b.y, 102 + 28 * Math.sin(s * 2), 150); b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1, X = T(k).x; b.tele = 0; b.at = 2.7 - f * .4;
        if (k % 5 === 1) { ring(12, 160 + f * 15, .1); if (f) ring(12, 160 + f * 15, .7, .5); shot(); }
        else if (k % 5 === 2) { if (few) { emit('n', 1, -1, -80, [0, 1, 3][f]); emit(f ? 'h' : 'n', f ? 1 : 0, 1, -80); } shot(); }
        else if (k % 5 === 3) { next(4, 1.6); this.e('mode', { x: b.x, y: b.y }); }
        else if (k % 5 === 4) { this.rays([0, 1, 2, 3, 4, 5, 6, 7].map(i => X % 80 + i * 80), 1.1); if (f) for (let i = 0; i < 8; i++) { const x = (X + 40) % 80 + i * 80; if (x > 18 && x < 622) this.fire('rayo', Math.round(x), CEIL, 0, 0, 2.1); } b.at += .8; shot(); }
        else { for (const [i, o] of [0, -100, 100, 200, -200].slice(0, 3 + f).entries()) fall(X + o, .6 + i * .12, 'miel'); if (few) emit('x', f ? 1 : 0, X > b.x ? -1 : 1, 1, f > 1 ? 7 : 1); shot(); } }
      return true;
    }
    // Una cortina de carámbanos con un hueco cerca de cada jugador: se busca el hueco o se abre otro con la cadena.
    const cortina = (k, t) => { const H = (L.length ? L : [{ x: 320 }]).map((p, i) => { const d = (k + i) % 2 ? 100 : -100; return p.x + d < 60 || p.x + d > 580 ? p.x - d : p.x + d; }); for (let i = 0; i < 17; i++) { const x = 32 + i * 36; if (H.every(h => Math.abs(x - h) > 44)) fall(x, t, 'trozo'); } };
    // La Morsa: nada por el aire, se deja caer sobre alguien y cruza la sala a barrigazos. Se pasa por debajo entre un salto y otro.
    if (K === 'morsa') {
      if (up && few) emit('h', 1, b.x > 320 ? -1 : 1, -80, 11);
      if (b.mode === 1) { tele(.8); if (!b.tele) b.x = near(b.x, clamp(T(b.k).x, 60, 580), 240); b.vx = b.vy = 0; if (b.mt <= 0) { next(2, 9); b.vy = 60; } return true; }
      if (b.mode === 2) { b.vy = Math.min(b.vy + 1100 * dt, 600); b.y += b.vy * dt; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; this.e('slam', { x: b.x, y: FLOOR }); this.quake(b.x); next(3, .55); b.vy = 0; b.hid2 = b.x > 320 ? -1 : 1; } return true; }
      if (b.mode === 3) { if (b.mt > 0) { b.vx = b.vy = 0; return true; } b.vx = b.hid2 * (165 + f * 22); if (b.y >= FLOOR - b.r) b.vy = -430; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        const wall = b.x < 44 && b.hid2 < 0 || b.x > 596 && b.hid2 > 0; if (wall) { b.x = clamp(b.x, 44, 596); b.vx = 0; }
        if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; this.e('slam', { x: b.x, y: FLOOR }); if (f) this.quake(b.x, 1); if (b.x < 90 && b.hid2 < 0 || b.x > 550 && b.hid2 > 0) { b.vx = b.vy = 0; if (f && !b.free2) { b.free2 = 1; b.hid2 = -b.hid2; b.mt = .6; } else { b.free2 = 0; next(4, 1.5 - f * .2); } } } return true; }
      if (b.mode === 4) { b.vx = b.vy = 0; if (b.mt <= 0) next(5, 9); return true; }
      if (b.mode === 5) { b.y = near(b.y, 98, 150); if (b.y === 98) { b.ph = Math.asin(clamp((b.x - 320) / 205, -1, 1)) / .75; next(0, 0); b.at = 1.5 - f * .2; } return true; }
      const s = b.ph * .75; b.x = near(b.x, 320 + 205 * Math.sin(s), 230); b.y = near(b.y, 98 + 18 * Math.sin(s * 3), 120); b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1; b.tele = 0; b.at = 2.4 - f * .3;
        if (k % 3 === 1) { const p = T(k), y = b.y + 18, a = Math.atan2(p.y - 14 - y, p.x - b.x), n = 3 + f; for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .21; this.fire('aguijon', b.x, y, Math.cos(q) * (200 + f * 18), Math.sin(q) * (200 + f * 18), 0); } shot(); }
        else if (k % 3 === 2) { if (few) { emit('n', 1, -1, -80, f ? 11 : 0); emit(f > 1 ? 'h' : 'n', f ? 1 : 0, 1, -80, f > 1 ? 1 : 0); } shot(); }
        else { next(1, 1.6); this.e('mode', { x: b.x, y: b.y }); } }
      return true;
    }
    // La Ventisca: una nube que descarga cortinas de hielo y ráfagas de viento (modo 1; agachado no te arrastra).
    if (K === 'nevisca') {
      if (up && few) { emit('x', 1, -1, 1, 11); emit('n', 1, 1, -80, f > 1 ? 11 : 1); }
      const s = b.ph * (.55 + f * .1); b.x = near(b.x, 320 + 215 * Math.sin(s), 220); b.y = near(b.y, 88 + 20 * Math.sin(s * 2.3), 120);
      if (b.mode === 1) { if (b.mt <= 0) { next(0, 0); b.at = 1.3; } return true; }
      b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1, p = T(k); b.tele = 0; b.at = 2.7 - f * .35;
        if (k % 4 === 1) { cortina(k >> 2, 1.25); if (f > 1) cortina((k >> 2) + 1, 2.75); b.at += .8 + (f > 1 ? 1.2 : 0); shot(); }
        else if (k % 4 === 2) { const y = b.y + 18, a = Math.atan2(p.y - 14 - y, p.x - b.x), v = 200 + f * 18; for (let j = 0; j < (f ? 2 : 1); j++) for (let i = 0; i < 5 - j; i++) { const q = a + (i - (4 - j) / 2) * .2; this.fire('aguijon', b.x, y, Math.cos(q) * v, Math.sin(q) * v, j * .35); } shot(); }
        else if (k % 4 === 3) { if (few) { emit('x', f ? 1 : 0, -1, 1, f ? 1 : 0); emit('n', 1, 1, -80, f ? 11 : 0); } shot(); }
        else { next(1, 3.2); b.hid2 = p.x > 320 ? 1 : -1; if (f) for (let i = 0; i < 2 + f; i++) fall(b.hid2 > 0 ? 608 - i * 44 : 32 + i * 44, 1.3 + i * .3, 'trozo'); this.e('rafaga', { d: b.hid2 }); } }
      return true;
    }
    // El Coloso: el gigante bajo el hielo. Picos que recorren el suelo, columnas de escarcha, cortinas y un puñetazo a plomo.
    if (K === 'coloso') {
      if (up && few) { emit('n', 1, -1, -100, 11); emit(f > 1 ? 'x' : 'h', 1, 1, f > 1 ? 1 : -100, f > 1 ? 11 : 1); }
      if (b.mode === 1) { tele(.85); if (!b.tele) b.x = near(b.x, clamp(T(b.k).x, 56, 584), 230); b.vx = b.vy = 0; if (b.mt <= 0) { next(2, 9); b.vy = 60; } return true; }
      if (b.mode === 2) { b.vx = 0; b.vy = Math.min(b.vy + 1150 * dt, 640); b.y += b.vy * dt; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; b.vy = 0; next(3, 1.3 - f * .15); this.e('slam', { x: b.x, y: FLOOR }); this.quake(b.x); if (f) for (const d of [-1, 1]) for (let i = 0; i < 1 + f; i++) { const x = b.x + d * (62 + i * 50); if (x > 22 && x < 618) this.fire('pico', x, FLOOR, 0, 0, .5 + i * .2); } } return true; }
      if (b.mode === 3) { b.vx = b.vy = 0; if (b.mt <= 0) next(4, 9); return true; }
      if (b.mode === 4) { b.y = near(b.y, 100, 170); if (b.y === 100) { b.ph = Math.asin(clamp((b.x - ejeX(b)) / 210 / ejeA(b), -1, 1)) / (.6 + f * .1); next(0, 0); b.at = 1.2; } return true; }
      const s = b.ph * (.6 + f * .1); b.x = near(b.x, ejeX(b) + 210 * ejeA(b) * Math.sin(s), 220); b.y = near(b.y, 100 + 22 * Math.sin(s * 2), 130); b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1, X = T(k).x; b.tele = 0; b.at = 2.6 - f * .35;
        if (k % 5 === 1) { const d = X > 320, st = .19 - f * .02; for (let i = 0; i < 10; i++) this.fire('pico', d ? 32 + i * 64 : 608 - i * 64, FLOOR, 0, 0, .9 + i * st); if (f > 1) for (let i = 0; i < 10; i++) this.fire('pico', d ? 608 - i * 64 : 32 + i * 64, FLOOR, 0, 0, 3.1 + i * st); b.at += 1.2 + (f > 1 ? 1.5 : 0); shot(); }
        else if (k % 5 === 2) { this.rays(f ? [X, X - 88, X + 88, X - 200, X + 200] : [X, X - 104, X + 104], 1.1); if (f > 1) for (const o of [-44, 44, -144, 144]) if (X + o > 20 && X + o < 620) this.fire('rayo', Math.round(X + o), CEIL, 0, 0, 2.1); b.at += f > 1 ? .9 : .3; shot(); }
        else if (k % 5 === 3) { if (few) { emit('n', f ? 2 : 1, X > b.x ? -1 : 1, -80, 11); emit(f > 1 ? 'x' : 'h', f ? 1 : 0, X > b.x ? 1 : -1, f > 1 ? 1 : -80, f ? 1 : 0); } shot(); }
        else if (k % 5 === 4) { cortina(k % 2, 1.2); if (f > 1) cortina(k % 2 + 1, 2.7); b.at += .7 + (f > 1 ? 1.2 : 0); shot(); }
        else { next(1, 1.6); this.e('mode', { x: b.x, y: b.y }); } }
      return true;
    }
    // El Yunque: sigue a alguien colgado de su cadena y cae a plomo. Con poca vida, el golpe suelta escombros.
    if (K === 'yunque') {
      if (b.mode === 0) { const x0 = b.x; if (!b.tele) b.x = near(b.x, clamp(T(b.k || 0).x, 110, 530), 130 + f * 30); b.vx = (b.x - x0) / dt; tele(.8); if (b.mt <= 0) { next(1, 9); b.vy = 60; } }
      else if (b.mode === 1) { b.vx = 0; b.vy = Math.min(b.vy + 1200 * dt, 660); b.y += b.vy * dt; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; b.vy = 0; b.k = (b.k || 0) + 1; next(2, 1.7 - f * .2); this.e('slam', { x: b.x, y: FLOOR }); this.quake(b.x, 1); if (few) { emit('h', f ? 1 : 0, b.k % 2 ? 1 : -1, -170); if (f > 1) emit('n', 1, b.k % 2 ? -1 : 1, -170, 1); } if (f) for (const o of f > 1 ? [-150, -75, 75, 150] : [-90, 90]) fall(b.x + o, .9); } }
      else if (b.mode === 2) { if (b.mt <= 0) next(3, 9); } else { b.y -= 130 * dt; if (b.y <= 72) { b.y = 72; next(0, 2.5 - f * .3); } } return true;
    }
    // La Grúa: recorre su riel soltando carga explosiva por donde pasa y ganchos sobre quien esté debajo.
    if (K === 'grua') {
      const s = b.ph * (.8 + f * .16); b.x = near(b.x, 320 + 232 * Math.sin(s), 260); b.y = near(b.y, 92 + 14 * Math.sin(s * 3), 90); b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1, d = Math.cos(s) > 0 ? 1 : -1; b.tele = 0; b.at = 2.9 - f * .4;
        if (k % 3 === 1) for (let i = 0; i < 4 + f; i++) fall(b.x + d * i * 58, .9 + i * .2);
        else if (k % 3 === 2) { if (few) { emit('n', 1, -d, -60, 7); if (f) emit('h', f - 1, d, -60, 1); } }
        else for (const [i, p] of L.slice(0, 1 + f).entries()) fall(clamp(p.x, 100, 540), .95 + i * .35, 'ancla'); shot(); } return true;
    }
    // La Matriz: el molde de donde salen todos. Acuña bolas con refuerzos distintos, prensa el suelo desde los muros y marca columnas de colada.
    if (K === 'matriz') {
      const s = b.ph * .5; b.x = near(b.x, 320 + (60 + f * 45) * Math.sin(s), 90); b.y = near(b.y, 104 + 12 * Math.sin(s * 3), 60); b.at -= dt; if (b.at < .7 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) { const k = b.k = (b.k || 0) + 1, X = T(k).x; b.tele = 0; b.at = 3.1 - f * .4;
        if (k % 3 === 1) { if (few) { const a = [1, 3, 5, 7][(k / 3 | 0) % 4]; emit('n', 1, -1, -80, a); emit(f > 1 ? 'x' : 'n', f ? 1 : 0, 1, -80, f ? a : 0); } }
        else if (k % 3 === 2) this.rays(f < 1 ? [X, X - 100, X + 100] : [0, 1, 2, 3, 4, 5].map(i => X % 104 + i * 104), 1.15);
        else { for (const [i, o] of (this.diff.onda ? [0, -84, 84, -168, 168] : [-60, 60]).entries()) fall(X + o, .9 + i * .1, 'trozo'); if (f > 1) ring(8, 170, .4); } shot(); } return true;
    }
  }
  // Jefes que siguen su propio recorrido. Sin azar: cada celular calcula lo mismo.
  roam(b, dt, low, emit, few) {
    const x0 = b.x, y0 = b.y, near = (v, to, s) => v + clamp(to - v, -s * dt, s * dt), tele = t => { if (b.mt < t && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); } }, next = (m, t) => { b.mode = m; b.mt = t; b.tele = 0; }; b.ph += dt; b.mt -= dt;
    if (ROAM[b.boss] === 2) { const still = this.roam2(b, dt, low, emit, few, near, tele, next); if (still && ['cerebro', 'origen', 'grua', 'matriz', 'yunque', 'morsa', 'nevisca', 'coloso'].includes(b.boss) && !b.mode && dt > 0) { b.vx = (b.x - x0) / dt; b.vy = (b.y - y0) / dt; } return; }
    if (b.boss === 'ancla') {
      if (b.mode === 0) { b.x += b.vx * (1 + low * .5) * dt; if (b.x > 590) b.vx = -Math.abs(b.vx); if (b.x < 50) b.vx = Math.abs(b.vx); tele(.95); if (b.mt <= 0) { next(1, 9); b.vy = 60; } }
      else if (b.mode === 1) { b.vy = Math.min(b.vy + 1100 * dt, 620); b.y += b.vy * dt; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; next(2, 1.1 - low * .4); this.e('slam', { x: b.x, y: FLOOR }); this.quake(b.x); if (few) { emit('n', low > .5 ? 2 : 1, -1, -170); emit('n', 1, 1, -170, low > .5 ? 3 : 0); } } }
      else if (b.mode === 2) { if (b.mt <= 0) next(3, 9); } else { b.y -= 150 * dt; if (b.y <= 70) { b.y = 70; next(0, 2 - low * .6); } }
      if (b.mode !== 0) return; b.vy = 0; return;
    }
    // La Reina: planea y ataca y cae en picada. Apenas la hieren un poco se retira a su trono (modo 4) y llama a los jefes finales; vuelve cuando caen los cuatro.
    if (b.boss === 'reina') {
      const f = low < .34 ? 0 : low < .67 ? 1 : 2;
      if (!b.q && b.hp <= b.maxHp * .88 && b.mode !== 1 && b.mode !== 4) { b.q = 1; next(4, 0); this.e('mode', { x: b.x, y: b.y }); }
      if (b.mode === 4) {
        if (!b.hid) { b.x = near(b.x, 320, 210); b.y = near(b.y, 84, 210); if (b.x === 320 && b.y === 84) { b.hid = 1; b.k = 0; b.at = 5; this.llama(b); } }
        else if (b.q <= CORTE.length && this.balls.filter(o => o.esb).length < 2) this.llama(b);
        else if (this.balls.some(o => o.esb)) { if ((b.at -= dt) <= 0) { if (this.shots.length > 12) b.at = .4; else { b.at = 10 + 2.5 * this.diff.fases; this.barrido(b.k++); } } }
        else { b.hid = 0; b.k = 0; b.ph = 0; next(0, 3.4); b.at = 1.4; b.cool = .6; this.e('vuelve', { x: b.x, y: b.y }); }
        b.vx = b.vy = 0; return;
      }
      if (b.mode === 0) {
        const s = b.ph * (.75 + f * .12); if (!b.tele) { b.x = near(b.x, 320 + 236 * Math.sin(s), 250); b.y = near(b.y, 98 + 30 * Math.sin(s * 2.3), 160); } tele(.85); b.at -= dt;
        if (b.at <= 0 && !b.tele) { b.at = 3.4 - f * .4; if (few) { b.k = ((b.k || 0) + 1) % 3; const d = b.x > 320 ? -1 : 1; if (b.k === 0) emit('n', 1, d, -80, 7); else if (b.k === 1) { emit('x', 0, -1, 1); emit('x', f ? 1 : 0, 1, 1); } else { emit('n', 1, d, -100, f ? 3 : 0); if (f > 1) emit('h', 0, -d, -120); } this.e('bossShot', { x: b.x, y: b.y }); } }
        if (b.mt <= 0) { next(1, 9); b.vy = 60; }
      }
      else if (b.mode === 1) { b.vy = Math.min(b.vy + 1150 * dt, 640); b.y += b.vy * dt; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; next(2, 1.25 - f * .2); this.e('slam', { x: b.x, y: FLOOR }); if (few) for (const d of [-1, 1]) emit('h', f ? 1 : 0, d, -170, f > 1 && d > 0 ? 1 : 0); } b.vx = 0; return; }
      else if (b.mode === 2) { if (b.mt <= 0) next(3, 9); } else { b.y -= 170 * dt; if (b.y <= 98) { b.y = 98; next(0, 4 - f * .5); } }
    }
    // La Colmena: aguijones apuntados, charcos de miel y una embestida a ras de cabeza. Cada tercio de vida suma más de todo y despierta guardias.
    if (b.boss === 'geoda') {
      const f = low < .34 ? 0 : low < .67 ? 1 : 2, L = this.players.filter(p => !p.down);
      if (b.mode === 0) {
        if (b.q < f) { b.q = f; b.at = 1.3; b.tele = 0; this.e('fase', { x: b.x, y: b.y, n: f, b: b.boss }); if (few) { emit('x', 1, -1, 1, 1); emit('x', f > 1 ? 1 : 0, 1, 1, f > 1 ? 3 : 0); } }
        const s = b.ph * (.78 + f * .14); b.x = near(b.x, ejeX(b) + 222 * ejeA(b) * Math.sin(s), 260); b.y = near(b.y, 102 + 34 * Math.sin(s * 2), 170);
        b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
        if (b.at <= 0) {
          const k = b.k = (b.k || 0) + 1, P = L[k % (L.length || 1)] || { x: 320, y: FLOOR }; b.tele = 0; b.at = 2 - f * .28;
          if (k % 4 === 0) { next(1, 9); b.at = 1.8 - f * .3; this.e('mode', { x: b.x, y: b.y }); }
          else if (k % 4 === 2) { for (const [i, o] of [0, -104, 104, 208].slice(0, f ? 4 : 3).entries()) if (P.x + o > LEFT + 20 && P.x + o < RIGHT - 20) this.fire('miel', P.x + o, CEIL + 6, 0, 40, .7 + i * .12); if (f) { const y = b.y + 22, a = Math.atan2(P.y - 14 - y, P.x - b.x); for (const o of f > 1 ? [-.16, 0, .16] : [-.1, .1]) this.fire('aguijon', b.x, y, Math.cos(a + o) * 250, Math.sin(a + o) * 250, .5); } this.e('bossShot', { x: b.x, y: b.y }); }
          else { // ráfaga en abanico; desde el segundo tercio la sigue otra que tapa los huecos de la primera
            const n = 4 + (f > 1 ? 1 : 0), y = b.y + 22, a = Math.atan2(P.y - 14 - y, P.x - b.x), v = 205 + f * 18; for (let j = 0; j < (f ? 2 : 1); j++) for (let i = 0; i < n - j; i++) { const q = a + (i - (n - 1 - j) / 2) * .19; this.fire('aguijon', b.x, y, Math.cos(q) * v, Math.sin(q) * v, j * .32); }
            if (k % 4 === 3 && few) emit('x', 0, P.x > b.x ? -1 : 1, 1, f ? 1 : 0); this.e('bossShot', { x: b.x, y: b.y });
          }
        }
      } else if (b.mode === 1) { // baja a un costado y avisa
        const X = b.x > 320 ? 584 : 56; b.x = near(b.x, X, 330); b.y = near(b.y, 276, 230); if (b.mt > 1 && b.x === X && b.y === 276) b.mt = .8; tele(.8); if (b.mt <= 0) next(2, 9);
      } else if (b.mode === 2) { if (!b.hid2) b.hid2 = b.x > 320 ? -1 : 1; b.x += b.hid2 * (300 + f * 45) * dt; if (b.x < 56 || b.x > 584) { b.x = clamp(b.x, 56, 584); b.hid2 = 0; if (f && !b.free2) { b.free2 = 1; next(1, 9); } else { b.free2 = 0; next(3, 9); } } }
      else { b.y = near(b.y, 102, 200); if (b.y === 102) { b.ph = Math.asin(clamp((b.x - ejeX(b)) / 222 / ejeA(b), -1, 1)) / (.78 + f * .14); next(0, 0); } }
    }
    // El Almirante: patrulla desde su nave y alterna artillería, desembarco y ancla. Cada tercio de vida cambia de plan.
    if (b.boss === 'globo') {
      const f = low < .34 ? 0 : low < .67 ? 1 : 2, tropa = f < 1 ? [['n', 1, -1, -60, 0], ['n', 0, 1, -60, 0]] : f < 2 ? [['n', 1, -1, -60, 1], ['n', 0, 1, -60, 0]] : [['n', 1, -1, -60, 1], ['h', 0, 1, -60, 0]];
      if (b.mode === 1) { if (!this.shots.some(s => s.k === 'ancla')) { next(0, 0); b.at = 1.9 - f * .4; } b.vx = b.vy = 0; return; }
      if (b.q < f) { b.q = f; b.at = 1.5; b.tele = 0; this.e('fase', { x: b.x, y: b.y, n: f, b: b.boss }); if (few) for (const a of tropa) emit(...a); }
      const s = b.ph * (.62 + f * .14); b.x = near(b.x, ejeX(b) + 212 * ejeA(b) * Math.sin(s), 200 + f * 30); b.y = near(b.y, 84 + f * 8 + 12 * Math.sin(s * 2.1), 90);
      b.at -= dt; if (b.at < .6 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
      if (b.at <= 0) {
        const L = this.players.filter(p => !p.down), k = b.k = (b.k || 0) + 1, X = L.length ? L[k % L.length].x : 320, put = (kind, x, t) => { if (x > LEFT + 14 && x < RIGHT - 14) this.fire(kind, x, CEIL, 0, kind === 'bala' ? 330 : 60, t); };
        b.tele = 0; b.at = 3.3 - f * .4;
        if (k % 3 === 1) { [0, -84, 84, 168, -168, 252, -252].slice(0, 3 + Math.ceil(f * 1.5)).forEach((o, i) => put('bala', X + o, 1.05 + i * .16)); this.e('bossShot', { x: b.x, y: b.y }); }
        else if (k % 3 === 2) { if (few) for (const a of tropa) emit(...a); this.e('bossShot', { x: b.x, y: b.y }); }
        else { b.mode = 1; put('ancla', clamp(X, 34, 606), .95); if (f) put('ancla', clamp(X, 34, 606) + (X > 320 ? -1 : 1) * 130, 1.25); if (f > 1) put('ancla', clamp(X, 34, 606) + (X > 320 ? -1 : 1) * 260, 1.55); this.e('mode', { x: b.x, y: b.y }); }
      }
    }
    if (b.boss === 'idolo' || b.boss === 'cucu') {
      const S = b.boss === 'idolo' ? [[320, 110], [120, 90], [520, 150], [220, 180], [430, 80]] : [[130, 110], [510, 110], [320, 90], [220, 170], [420, 170]];
      if (b.boss === 'idolo') { b.y += Math.cos(b.ph * 2.4) * 22 * dt; b.x += Math.sin(b.ph * 1.7) * 40 * dt; tele(.7); if (b.mt <= 0) { this.e('blink', { x: b.x, y: b.y }); b.k = ((b.k || 0) + 1) % 5; [b.x, b.y] = S[b.k]; b.ox = b.x; b.oy = b.y; b.vx = b.vy = 0; b.safe = .25; next(0, 3.2 - low); this.e('blink', { x: b.x, y: b.y }); if (few) { if (b.k % 2) emit('n', 1, b.x > 320 ? -1 : 1, -80, 7); else { emit('h', 0, -1, -80); emit('h', 0, 1, -80); } } return; } }
      else if (b.hid) { if (b.mt <= 0) { b.hid = 0; b.safe = .3; next(1, 3.4 - low); this.e('blink', { x: b.x, y: b.y }); if (few) emit(b.k % 2 ? 'x' : 'n', 1, b.x > 320 ? -1 : 1, 1, low > .5 ? 1 : 0); } }
      else { b.y += Math.sin(b.ph * 6) * 40 * dt; tele(.6); if (b.mt <= 0) { this.e('blink', { x: b.x, y: b.y }); b.hid = 1; b.k = ((b.k || 0) + 1) % 5; [b.x, b.y] = S[b.k]; b.ox = b.x; b.oy = b.y; b.vx = b.vy = 0; next(0, 1.2); return; } }
    }
    if (b.boss === 'sonda') { const p = b.ph * (1 + low * .25); b.x = near(b.x, 320 + 235 * Math.sin(p * .62), 260); b.y = near(b.y, 135 + 66 * Math.sin(p * 1.27), 200); }
    if (b.boss === 'pendulo') { const a = 1.2 * Math.sin(b.ph * (1.25 + low * .35)); b.x = near(b.x, 320 + 200 * Math.sin(a), 420); b.y = near(b.y, CEIL + 190 * Math.cos(a) - 20, 420); }
    if (b.boss === 'cometa') {
      if (b.mode === 0) { b.hid = 1; const k = b.k || 0; b.x = k % 2 ? 700 : -60; b.y = [180, 256, 120, 282][k % 4]; b.ox = b.x; b.oy = b.y; if (b.mt <= 0) { next(1, 9); b.hid = 0; b.vx = (k % 2 ? -1 : 1) * (215 + low * 60); } return; }
      b.x += b.vx * dt; if (!b.tele && Math.abs(b.x - 320) < 12) { b.tele = 2; if (few) { emit('h', 0, -1, -120); emit('x', low > .4 ? 1 : 0, 1, 1); this.e('bossShot', { x: b.x, y: b.y }); } } if (b.x < -60 || b.x > 700) { b.k = ((b.k || 0) + 1) % 4; next(0, 1.4 - low * .4); } return;
    }
    if (dt > 0) { b.vx = (b.x - x0) / dt; b.vy = (b.y - y0) / dt; }
  }
  // La fase depende del daño recibido, medido contra la vida de Normal: Relajado se queda en la segunda y Experto suma la furia.
  faseDe(b) { const d = (b.maxHp - b.hp) / b.base; return Math.min(d < .34 ? 0 : d < .67 ? 1 : d < .999 ? 2 : 3, this.diff.fases - 1); }
  bossAI(b, dt) {
    if (b.sd) dt *= this.diff.fases > 3 ? .68 : .78; // rotos y de a dos, se mueven y atacan más lento
    if (b.esb && !b.tele && this.shots.some(s => s.k === 'filo')) { b.at = Math.max(b.at, .9); b.xt = Math.max(b.xt, .9); } // mientras dura el barrido no empiezan otro ataque
    const F = this.faseDe(b), low = Math.min((b.maxHp - b.hp) / b.base, this.diff.fases < 3 ? .66 : 1), M = MAS[b.boss];
    if (b.xq < F && M[F - 2]) { b.xq = F; b.xt = 1.7; b.xk = 0; this.e('fase', { x: b.x, y: b.y, n: F, b: b.boss, mas: 1 }); }
    if (F > 1 && M[F - 2] && (b.xt -= dt) <= 0) { const [t, fn] = M[F - 2], L = this.players.filter(p => !p.down); if (b.hid || this.shots.length > 12) b.xt = .3; /* no se encima con otro ataque grande */ else { b.xt = t; fn(this, b, (L[b.xk++ % (L.length || 1)] || { x: 320 }).x, b.xk); this.e('bossShot', { x: b.x, y: b.y }); } }
    if (b.cool > 0) b.cool -= DT;
    const few = this.balls.length + this.pend.length < (b.esb ? 4 : 7) + this.n;
    const emit = (ty, s, dir, vy, arm) => { const c = this.mk(ty, s, clamp(b.x + dir * 20, 30, 610), Math.min(b.y + 8, FLOOR - 20), dir, vy, arm); c.safe = .5; if (++this.bp > BOSS_PAY) c.np = 1; this.balls.push(c); };
    if (b.free) this.roam(b, dt, low, emit, few); if (ROAM[b.boss]) return;
    const f3 = low < .34 ? 0 : low < .67 ? 1 : 2, PX = k => { const L = this.players.filter(p => !p.down); return L.length ? L[k % L.length].x : 320; };
    if (b.boss === 'nucleo' && b.q < f3) { b.q = f3; b.at = Math.min(b.at, 1.6); this.e('fase', { x: b.x, y: b.y, n: f3, b: b.boss }); if (few) { emit('h', 1, -1, -120, 1); emit(f3 > 1 ? 'n' : 'x', 1, 1, -60, f3 > 1 ? 7 : 1); } }
    if (b.boss === 'escarabajo' && (b.mt -= dt) <= 0) { b.mode ^= 1; b.mt = b.mode ? 5.5 : 4.5 - low; if (b.mode) { b.g = 0; b.vy = -95; b.vx = Math.sign(b.vx) * 56; if (few) { emit('h', 1, -1, -120); emit('n', 1, 1, -120, 5); } } else { b.g = 900; b.vy = 0; b.vx = Math.sign(b.vx) * (118 + low * 40); } this.e('mode', { x: b.x, y: b.y }); }
    if (b.boss === 'escarabajo' && b.mode) { if (b.y < 100) b.vy = 34; else if (b.y > 180) b.vy = -46; }
    if (b.boss === 'ariete') { b.mt -= dt; if (!b.mode && b.mt < .8 && !b.tele) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); } if (b.mt <= 0) { b.mode ^= 1; b.tele = 0; b.mt = b.mode ? 2.6 : 2.6 - low; b.vx = Math.sign(b.vx) * (b.mode ? 250 + low * 60 : 40); if (!b.mode && few) { emit('n', 1, -1, -150, 1); emit('n', 1, 1, -150); this.e('bossShot', { x: b.x, y: b.y }); } } return; }
    b.at -= dt * (1 + low * .6);
    if (b.at < .7 && !b.tele && !['globulo', 'hidra'].includes(b.boss)) { b.tele = 1; this.e('tele', { x: b.x, y: b.y }); }
    if (b.at <= 0) {
      b.tele = 0; b.at = 5;
      if (b.boss === 'nucleo') { // un turno de rayos y otro de tropa
        const k = b.k = (b.k || 0) + 1, X = PX(k); b.at = 4 - f3 * .35;
        if (k % 2) { const L = f3 < 1 ? [X, X - 110, X + 110] : f3 < 2 ? [X, X - 84, X + 84, X - 200, X + 200] : [0, 1, 2, 3, 4, 5, 6].map(i => (X % 96) + i * 96); this.rays(L, 1.15 - f3 * .05); if (f3 > 1) for (const x of L) if (x + 48 < RIGHT - 10) this.fire('rayo', Math.round(x + 48), CEIL, 0, 0, 2.2); this.e('bossShot', { x: b.x, y: b.y }); }
        else if (few) { const a = f3 ? 1 : 0; if (b.mode) { emit('x', 0, -1, 1, a); emit('x', f3 > 1 ? 1 : 0, 1, 1); } else { emit('h', 0, -1, -120, a); emit('h', f3 > 1 ? 1 : 0, 1, -120); } this.e('bossShot', { x: b.x, y: b.y }); }
      }
      if (b.boss === 'sonda') { const X = PX(b.k = (b.k || 0) + 1); b.at = 1.9; if (b.k % 2) this.rays(low > .5 ? [X, X - 84, X + 84, X - 168, X + 168] : [X, X - 84, X + 84], .95); else { Z.abanico(this, b, X, low > .5 ? 7 : 5, 235); Z.abanico(this, b, X, 4, 205); } }
      if (few) {
        if (b.boss === 'platillo') { emit('x', 0, -1, 1); emit('x', 0, 1, 1); if (low > .5) emit('x', 1, b.vx > 0 ? -1 : 1, 1); this.e('bossShot', { x: b.x, y: b.y }); }
        if (b.boss === 'boya') { b.at = 3.8; emit('h', 0, -1, -140); emit('h', low > .25 ? 1 : 0, 1, -140, low > .6 ? 1 : 0); if (low > .5) emit('h', 0, b.vx > 0 ? -1 : 1, -200); this.e('bossShot', { x: b.x, y: b.y }); }
        if (b.boss === 'escarabajo' && b.mode) { emit('n', 0, -1, 0); emit('n', 0, 1, 0); this.e('bossShot', { x: b.x, y: b.y }); }
        if (b.boss === 'sonda' && b.k % 2) { emit('x', 1, b.k % 4 === 1 ? -1 : 1, 1, low > .5 ? 1 : 0); this.e('bossShot', { x: b.x, y: b.y }); }
        if (b.boss === 'pendulo') { emit('n', 1, b.vx > 0 ? -1 : 1, -60, low > .5 ? 3 : 0); this.e('bossShot', { x: b.x, y: b.y }); }
        if (b.boss === 'guardian') { emit('n', 1, b.vx > 0 ? -1 : 1, -80); this.e('bossShot', { x: b.x, y: b.y }); }
        if (b.boss === 'titan') { emit('n', 1, -1, -80); emit('h', 1, 1, -80); this.e('bossShot', { x: b.x, y: b.y }); }
      }
    }
    if (b.boss === 'nucleo' && (b.mt -= dt) <= 0) { b.mode ^= 1; b.mt = b.mode ? 7 : 8; if (b.mode) { b.g = 0; b.vy = b.y > 150 ? -42 : 42; b.vx = Math.sign(b.vx) * (78 + f3 * 12); } else { b.g = BGRAV; b.vy = 0; b.vx = Math.sign(b.vx) * (62 + f3 * 12); } this.e('mode', { x: b.x, y: b.y }); }
    if (b.free || b.boss === 'escarabajo') return; if (!b.mode && b.g === 0 && Math.abs(b.vy) < 20) b.vy = 48;
    if (b.mode && b.y > 200) b.vy = -Math.abs(b.vy);
  }
  closed(b) { return b.boss === 'escarabajo' && !b.mode || b.boss === 'reina' && b.mode === 4 || b.boss === 'flor' && b.mode !== 1; } // enrollado, cerrada o tras su guardia, nada lo daña
  shielded() { return !!this.st.guard && !this.st.guard[this.gi].every(id => this.sig[id]); }

  // only: con el tiempo detenido, solo cuenta quien lo detuvo.
  contact(only) {
    // cadenas contra bolas
    if (!only) for (let i = this.hooks.length; i--;) {
      const h = this.hooks[i]; if (h.bm) { const o = h.n > 0 && this.balls.find(b => b.safe <= 0 && !b.hid && !(b.boss && b.cool > 0) && Math.hypot(b.x - h.x, b.y - h.y - 4) < b.r + 7 + (h.w || 0)); if (o) { h.n--; h.bm = 2; this.hit(o, h); } continue; }
      const b = this.balls.find(b => b.safe <= 0 && !b.hid && (h.lo ? b.y + b.r > h.y - 2 && b.y - b.r < h.b && b.x + b.r > Math.min(h.x, h.x0) && b.x - b.r < Math.max(h.x, h.x0) : Math.abs(b.x - h.x) < b.r + (h.big ? 4 : 1.5) + (h.w || 0) + (b.boss === 'globo' ? 10 : 0) && b.y + b.r > h.y && b.y - b.r < h.b));
      if (b) { if (h.pierce && !b.boss) { h.pierce--; if (!h.z && !h.lo && h.stuck === undefined) { h.v = Math.min(h.v * 3, 1400); h.tw = 1; } h.z = 1; this.e('pierce', { x: h.x, y: b.y }); } // tras atravesar sube al triple y ya no ocupa lugar
         else this.hooks.splice(i, 1); this.hit(b, h); }
    }
    for (const p of only ? [only] : this.players) {
      if (p.down) continue; const ram = p.rl.mascaron && (p.hot > 0 || p.ari > 0);
      for (const X of p.rl.espejo ? [p.x, W - p.x] : [p.x]) { if (ram) this.ping(X, p.y - 12, 22); // el reflejo también golpea y también recibe
      for (const b of this.balls) {
        if (b.hid) continue; const cx = clamp(b.x, X - HW + 1.5, X + HW - 1.5), cy = clamp(b.y, p.y - p.h + 2, p.y - 1);
        const d = Math.hypot(b.x - cx, b.y - cy);
        if (ram && d < b.r + 6 && b.safe <= 0 && !(b.boss && b.cool > 0)) { this.e('cut', { x: b.x, y: b.y }); p.inv = Math.max(p.inv, .5); p.charges = p.s.dashN; p.cd = 0; p.ariU = 0; this.hit(b, { p: p.i }); break; }
        if (p.hot > 0 && p.s.cut && !b.boss && b.size < p.s.cut && d < b.r + 5 && b.safe <= 0) { this.e('cut', { x: b.x, y: b.y }); b.arm = 0; this.hit(b, { p: p.i }); break; }
        if (p.hot > 0 && !p.grz && d < b.r) { p.grz = true; this.e('graze', { x: p.x, y: p.y - 12, i: p.i }); if (p.rl.frenada && p.charges < p.s.dashN && ++p.charges === p.s.dashN) p.cd = 0; }
        if (p.rl.resorte && !b.boss && !b.size && b.safe <= 0 && p.vy > 40 && b.y > p.y - 9 && d < b.r + 5) { b.arm = 0; Object.assign(p, { vy: -Math.sqrt(2 * GRAV * 52), boosted: true, ground: false, on: null, dbl: p.s.dbl }); p.inv = Math.max(p.inv, .15); this.e('stomp', { x: p.x, y: p.y, i: p.i }); this.hit(b, { p: p.i }); break; }
        if (d < b.r - 1.5 && p.inv <= 0 && !b.boss && !(b.safe > 0 && b.r < 12)) {
          if (p.sk.casco && !(p.sk.casco.cd > 0) && b.y < p.y - p.h * .7) { p.sk.casco.cd = this.cdOf(p, 'casco'); p.inv = Math.max(p.inv, .6); b.arm = 0; this.e('cut', { x: b.x, y: b.y }); this.hit(b, { p: p.i }); break; }
        }
        if (d < b.r - 1.5 && p.inv <= 0 && !(b.safe > 0 && b.r < 12)) { this.hurt(p, b); if (p.sk.erizo && !b.boss) { b.arm = 0; this.hit(b, { p: p.i }); } break; }
      } }
    }
  }
  // A punto de perder: ya hubo golpes y a nadie en pie le queda más que el último corazón, sin escudo. Solo entonces salir o reintentar cuesta una vida.
  brink() { return this.state === 'play' && this.hits > 0 && this.players.every(p => p.down || p.hp + (p.shield ? 1 : 0) < 2); }
  hurt(p, b) {
    const dir = Math.sign(p.x - b.x) || 1; if (p.dig > 0) this.rise(p); p.dash = 0; p.hot = 0; p.div = 0; p.par = 0; p.seg = 0; if (this.stp > 0) this.stp = 1e-6; /* un golpe suelta el tiempo */ p.env = 0; p.gua = 0; if (p.sk.reflejos) { p.charges = p.s.dashN; p.cd = 0; } if (p.rl.minutero) this.slo = 3;
    if (p.shield) { p.shield = 0; p.inv = p.sk.vendas ? 2.6 : 1.3; p.vx = dir * 160; this.e('shieldPop', { x: p.x, y: p.y - 12 }); return; }
    p.lad = null; p.hp--; this.hits++; p.inv = p.sk.vendas ? 3.4 : 1.7; p.hitT = .35; p.vx = dir * 190; p.vy = -190; p.boosted = true; p.ground = false; p.on = null; this.combo = 0; this.slow = .09;
    this.e('hurt', { x: p.x, y: p.y - 12, i: p.i, hp: p.hp });
    if (p.rl.coloso) { this.burst({ x: p.x, y: p.y - 12, p: p.i }); this.frz = Math.max(this.frz, 2); this.e('hielo', { x: p.x, y: p.y - 12 }); }
    if (p.hp === 1 && p.sk.aliento && !p.sk.aliento.used) { p.sk.aliento.used = true; this.frz = 4; this.e('freeze', { x: p.x, y: p.y - 12 }); }
    if (p.hp === 1 && p.maxHp > 1 && p.sk.curita && !p.sk.curita.used) { p.sk.curita.used = true; p.hp = 2; this.e('power', { x: p.x, y: p.y - 12, item: 'heart', i: p.i }); }
    if (p.hp === 1 && p.maxHp > 1 && p.rl.crisalida && !p.cap) { p.cap = 1; p.inv = 5; this.e('capullo', { x: p.x, y: p.y - 12, i: p.i }); }
    if (p.hp <= 0 && p.sk.fenix && !p.sk.fenix.used) { p.sk.fenix.used = true; p.hp = Math.min(p.maxHp, 2); p.inv = 2.6; this.e('fenix', { x: p.x, y: p.y - 12, i: p.i }); }
    if (p.hp <= 0) {
      p.down = true; this.fell++; p.rev = 0; p.y -= 6; this.e('down', { x: p.x, y: p.y, i: p.i });
      if (!this.rep && this.players.every(o => o.down)) { this.state = 'fail'; this.e('fail'); }
    }
  }
  hit(b, h) {
    const P = this.players[h.p] || this.players[0];
    if (b.boss) {
      if (b.cool > 0) { this.e('clink', { x: h.x || b.x, y: b.y + b.r }); return; }
      if (this.shielded() || this.closed(b)) { this.e('clink', { x: b.x, y: b.y + b.r }); b.flash = .06; return; }
      const was = b.hp; b.hp = Math.max(0, b.hp - (P.rl.titan ? 2 : 1)); b.cool = .6; b.flash = .12; this.pops++; this.e('bossHit', { x: b.x, y: b.y + b.r * .6 }); this.drop(b.x, b.y, .5, .06);
      if (this.st.guard && ++this.gh >= 3) { this.gh = 0; if (this.st.guard.length > 1) { this.gi = (this.gi + 1) % this.st.guard.length; this.e('guard'); } }
      if (b.hp <= 0 && b.esb) {
        this.balls.splice(this.balls.indexOf(b), 1); const E = this.balls.filter(o => o.esb), Q = this.boss ? this.boss.q : 9; if (Q > CORTE.length) for (const o of E) o.sd = 0; if (b.boss === 'globo') this.shots = this.shots.filter(s => s.k !== 'ancla');
        for (let i = 0; i < 4; i++) this.item('coin', b.x + (i - 2) * 6, b.y); for (const p of this.players) if (!p.down) this.item('heart', b.x + p.i * 16, b.y); /* un respiro por cada uno */ this.e('bossDie', { x: b.x, y: b.y }); return;
      }
      if (b.hp <= 0) {
        this.balls.splice(this.balls.indexOf(b), 1); this.boss = null; this.shots = []; this.e('bossDie', { x: b.x, y: b.y });
        for (const c of this.balls) if (c.size > 0) c.size = Math.max(0, c.size - 1), c.r = BR[c.size], c.bh = this.bhOf(c.type, c.size);
        // el último jefe de cada mundo entrega un objeto de run la primera vez; los demás pagan en monedas
        const prize = this.st.fin && !this.done && !this.rep && this.loot(b.x, b.y, P, RUN_W, 'run'), nc = prize ? 8 : 14; for (let i = 0; i < nc; i++) this.item('coin', b.x + (i - nc / 2) * 5, b.y);
        for (const p of this.players) if (p.roll) { this.item('relic', b.x, b.y, p.roll, p.i); p.roll = null; this.e('relicDrop', { x: b.x, y: b.y }); }
        this.balls.push(this.mk('n', 1, clamp(b.x - 14, 30, 610), b.y, -1, -120), this.mk('n', 1, clamp(b.x + 14, 30, 610), b.y, 1, -120)); return;
      }
      if (b.boss === 'hidra' && Math.ceil(b.hp / 3) * 3 < was && this.balls.length < 7 + this.n) for (const d of [-1, 1]) { const c = this.mk('n', 1, clamp(b.x + d * 20, 30, 610), b.y, d, -120, d < 0 ? 0 : [1, 3, 5, 7][Math.ceil(b.hp / 3) % 4]); c.safe = .4; this.balls.push(c); }
      // Gran Glóbulo: se parte de a poco, como los suyos
      if (b.boss === 'globulo' && Math.ceil(b.hp / (b.base / 3)) < Math.ceil(was / (b.base / 3))) { b.r -= 6; b.vx *= 1.12; b.bh -= 12; if (this.balls.length < 6 + this.n) for (const d of [-1, 1]) { const c = this.mk('n', 0, clamp(b.x + d * 20, 30, 610), b.y, d, -120); c.safe = .4; this.balls.push(c); } this.e('mode', { x: b.x, y: b.y }); }
      return;
    }
    if (P.rl.mecha || this.mod.mascara) b.arm = 0; else if (b.arm > 0 && P.pun && h.v) { P.pun = 0; b.arm = 0; this.e('pierce', { x: b.x, y: b.y }); }
    if (b.arm > 0) {
      b.arm--; b.flash = .15; b.safe = .1; if (b.rf === 3 && b.size) b.rg = REGROW; // las mínimas no la recuperan
      if (b.rf === 2) { b.cv *= 1.3; b.vx = (Math.sign(b.vx) || 1) * b.cv; b.vy = b.g ? this.bv(b) * 1.08 : Math.abs(b.vy) * 1.4; b.hot = 1; this.e('boing', { x: b.x, y: b.y, size: b.size }); } else { this.e('crack', { x: b.x, y: b.y, size: b.size, rf: b.rf }); if (b.rf === 3) this.hop(b); if (b.rf === 6) this.fire('trozo', b.x, Math.min(b.y + b.r, FLOOR - 24), 0, 60, .42); } // la escarcha rota cae derecho sobre quien esté debajo
      return;
    }
    this.balls.splice(this.balls.indexOf(b), 1); this.pops++; this.combo++; this.comboT = 1.7; this.best = Math.max(this.best, this.combo);
    this.e('pop', { x: b.x, y: b.y, size: b.size, type: b.type, combo: this.combo, rf: b.rf === 3 && b.kin ? 5 : b.rf }); if (b.rf === 4) this.boom(b, h);
    if (this.combo % 4 === 0) { if (!b.np) for (let i = 0; i < this.combo / 4 && i < 4; i++) this.item('coin', b.x + i * 6, b.y); this.e('combo', { x: b.x, y: b.y - 14, n: this.combo }); }
    const whole = P.rl.feromona && b.size > 0 && P.fer !== this.wave; if (whole) { P.fer = this.wave; this.e('entera', { x: b.x, y: b.y }); }
    if (b.size > 0 && !this.mod.mascara && !whole) { // con Todo o nada no quedan trozos
      const sz = b.size - 1, add = (d, vy, o) => { const c = Object.assign(this.mk(b.type, sz, b.x + d * b.r * .4, b.y, d || 1, vy, b.kin ? b.rf * 2 : 0), o); c.cv = o && o.cv || c.cv; if (b.rf === 2 && b.hot) { c.vx *= 1.25; c.cv *= 1.25; } c.safe = .09; if (b.np) c.np = 1; this.balls.push(c); };
      if (b.rf === 4 && b.type === 'x') { const v = [84, 78, 70, 62][sz]; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add(i, 1, { vx: i * v || 13, vy: j * v || 13, cv: i ? v : 13 }); } // en cruz, con una leve deriva para que ninguna quede fuera de alcance
      else { for (const d of [-1, 1]) add(d, -150); if (b.rf === 4) for (const d of [-1, 1]) add(d, -70, { vx: d * BVX[sz] * 3.2 }); }
    }
    this.drop(b.x, b.y, b.np ? 0 : [.55, .45, .4, .4][b.size], .06, h.p); if (!b.np) this.dropSkill(b.x, b.y, h.p);
    if (P.sk.esquirla && !h.frag) for (const d of [-1, 1]) this.trap(P, 'esq', b.x + d * 4, b.y, { vx: d * 270, t: .42, n: comboOn(P.sk, 'acero') ? 2 : 1 });
    // Golpes que se contagian. Los trozos recién salidos están a salvo (safe), así que una bola nunca daña a los suyos.
    const near = R => this.balls.filter(o => !o.hid && o.safe <= 0 && !(o.boss && o.cool > 0) && Math.hypot(o.x - b.x, o.y - b.y) < R + o.r);
    if (P.sk.corriente && !h.arc) { const o = near(110).sort((q, w) => Math.hypot(q.x - b.x, q.y - b.y) - Math.hypot(w.x - b.x, w.y - b.y))[0]; if (o) { this.e('zap', { x: b.x, y: b.y, x2: o.x, y2: o.y }); this.hit(o, { p: P.i, x: b.x, arc: 1 }); } }
    if (P.sk.reaccion) { this.e('onda', { x: b.x, y: b.y, r: b.r + 42 }); for (const o of near(b.r + 42)) if (this.balls.includes(o) && o.safe <= 0) this.hit(o, { p: P.i, x: b.x, arc: 1 }); }
    if (P.sk.eco) P.eco = 1; if (P.sk.adrenalina && P.charges < P.s.dashN && ++P.charges === P.s.dashN) P.cd = 0;
    if (P.rl.prisma && !b.size) for (const o of this.balls.filter(o => !o.boss && !o.size && o.safe <= 0 && Math.hypot(o.x - b.x, o.y - b.y) < 70)) if (this.balls.includes(o)) { o.arm = 0; this.e('zap', { x: b.x, y: b.y, x2: o.x, y2: o.y }); this.hit(o, { p: P.i }); }
    if (this.rep) return; P.nb++; if (P.rl.molde && P.nb % 8 === 0) P.rojo = 1; if (P.rl.copo && P.nb % 12 === 0) { this.frz = Math.max(this.frz, 1.2); this.e('hielo', { x: b.x, y: b.y }); } if (P.sk.filo && !P.down && !(this.t - P.fT < .12)) { P.fT = this.t; const n = this.hooks.length; this.chain(P, P.x + P.face * 4, P.y, P.s.hookV, 1); if (this.hooks[n]) this.hooks[n].stick = 0; this.e('echo', { x: P.x, y: P.y }); } // de aquí en adelante solo decide el anfitrión
    if (P.sk.metralla && !h.frag) { for (const d of [-9, 9]) this.hooks.push({ p: P.i, bul: 1, frag: 1, x: clamp(b.x + d, LEFT + 1, RIGHT - 1), y: b.y - 4, ox: b.x + d, oy: b.y - 4, b: b.y + 5, v: 520 }); this.e('bullet', { x: b.x, y: b.y }); }
    if (P.sk.trueno && P.nb % 6 === 0) this.late.push({ t: .2, i: P.i, bolt: 1 });
    if (P.sk.colmillo && P.nb % 12 === 0 && !P.down && P.hp < P.maxHp) { P.hp++; this.e('power', { x: P.x, y: P.y - 12, item: 'heart', i: P.i }); }
    if (this.pops % 10 === 0 && this.any('relevo')) for (const p of this.players) if (!p.down && p.charges < p.s.dashN) { p.charges = p.s.dashN; p.cd = 0; this.e('dashReady', { i: p.i }); }
    if (P.rl.nucleo && P.nb % 12 === 0) { for (const o of this.balls) if (Math.hypot(o.x - P.x, o.y - P.y) < 170) { o.vy = o.g ? -this.bv(o) : -Math.abs(o.vy); o.sq = .12; } this.e('pulse', { x: P.x, y: P.y - 12 }); }
  }
  drop(x, y, coin, pow, pi = 0) {
    if (this.rep) return;
    const l = this.players[pi] ? this.players[pi].s.luck : 1, weak = this.players.some(p => p.hp < p.maxHp);
    if (++this.pity > 34 || Math.random() < pow * .3 * l) { // corazones y escudos son raros
      this.pity = 0; const r = Math.random(), hurt = this.players.some(p => p.hp <= 1);
      this.item(weak && r < (hurt ? .8 : .5) || this.players.every(p => p.shield) ? 'heart' : 'escudo', x, y);
    } else if (Math.random() < coin) this.item('coin', x, y);
  }
  // Botín con rareza: seguido lo que dura la etapa; muy de vez en cuando, y nunca al repetir una etapa, algo que dura la run.
  dropSkill(x, y, pi = 0) {
    if (this.rep) return;
    const p = this.players[pi] || this.players[0], l = p.s.luck; if (!this.done && Math.random() < RUN_P[this.st.theme] * l && this.loot(x, y, p, RUN_W, 'run')) return;
    if (++this.skPity <= SKILL_PITY && Math.random() > SKILL_P * l) return; this.skPity = 0; if (!this.loot(x, y, p, ETAPA_W, 'etapa')) this.item('coin', x, y);
  }
  item(k, x, y, id, to) { if (this.rep) return; this.items.push({ k, ...(k === 'skill' && id ? { id, rar: SKILLS[id].rar, run: false } : k === 'relic' ? { id, to } : k === 'tes' ? { id } : {}), x: clamp(x, 16, 624), y, ox: x, oy: y, vx: (Math.random() - .5) * 50, vy: -90, t: k === 'coin' ? 9 : k === 'skill' ? 16 : k === 'relic' || k === 'tes' ? 99 : 11, rest: false }); }
  moveItems() {
    const red = this.any('red');
    for (let i = this.items.length; i--;) {
      const m = this.items[i]; if (!red || m.t > 4) m.t -= DT;
      let near = null, nd = 1e9; const act = m.k === 'skill' && SKILLS[m.id].act; for (const p of this.players) if (!p.down) { if (act && (this.state === 'win' || abOf(p) && abOf(p) !== m.id)) continue; const d = Math.hypot(p.x - m.x, p.y - 11 - m.y); if (d < nd) { nd = d; near = p; } }
      if (near && (nd < near.s.magnet || this.state === 'win') && m.t < (m.k === 'coin' ? 8.7 : m.k === 'skill' ? 15.7 : m.k === 'relic' || m.k === 'tes' ? 98 : 10.7)) { const v = (this.state === 'win' ? 520 : 260) * DT / (nd || 1); m.x += (near.x - m.x) * v; m.y += (near.y - 11 - m.y) * v; m.rest = false; }
      else if (!m.rest) {
        const oy = m.y; m.vy = Math.min(m.vy + 420 * DT, 170); m.x = clamp(m.x + m.vx * DT, 14, 626); m.y += m.vy * DT;
        for (const o of this.dyn) if (m.vy > 0 && m.x > o.x && m.x < o.x + o.w && oy + 6 <= o.y + 3 && m.y + 6 >= o.y) { m.y = o.y - 6; m.rest = true; }
        for (const o of this.dyn) if (!m.rest && over(m.x - 5, m.y - 5, 10, 10, o.x, o.y, o.w, o.h) && o.y + o.h > m.y + 5) { m.x += m.x < o.x + o.w / 2 ? -1 : 1; m.vx = 0; }
      }
      if (near && nd < 15) { this.items.splice(i, 1); this.take(near, m); } else if (m.t <= 0) this.items.splice(i, 1);
    }
  }
  take(p, m) {
    if (m.k === 'relic') { this.e('relic', { x: m.x, y: m.y, id: m.id, i: m.to }); return; }
    if (m.k === 'tes') { this.coins += 10; this.e('tes', { x: m.x, y: m.y, id: m.id }); return; } // lo descubre todo el equipo
    if (m.k === 'coin') { this.coins += 2; this.e('coin', { x: m.x, y: m.y }); return; }
    if (m.k === 'skill') { if (SKILLS[m.id].act && p.sk[m.id]) p.sk[m.id].cd = 0; if (this.give(p, m.id, m.run)) this.e('skill', { x: m.x, y: m.y, id: m.id, rar: m.rar, run: m.run, i: p.i }), COMBOS.forEach(c => c.need.includes(m.id) && comboOn(p.sk, c.id) && this.e('combi', { x: p.x, y: p.y - 30, id: c.id, i: p.i })); else { this.coins += 10; this.e('coin', { x: m.x, y: m.y, n: 10 }); } return; }
    if (m.k === 'heart') { const q = p.hp < p.maxHp ? p : this.players.filter(o => !o.down && o.hp < o.maxHp)[0] || p; q.hp = Math.min(q.maxHp, q.hp + (p.sk.fiambre ? 2 : 1)); }
    else if (m.k === 'escudo') p.shield = 1;
    this.e('power', { x: m.x, y: m.y, item: m.k, i: p.i, got: 1 });
  }
  check() {
    if (this.rep || this.pend.length) return;
    // Experto: la oleada que sigue no espera a que caigan las últimas mínimas
    if (this.balls.length && !(this.diff.pronto && !this.st.boss && this.wave < this.st.waves.length && this.balls.length < 3 && this.balls.every(b => !b.size))) return;
    if (this.nextWave()) return;
    if (this.exit) {
      if (!this.exit.open) { this.exit.open = true; this.e('exit', this.exit); }
      const live = this.players.filter(p => !p.down); this.exit.n = live.filter(p => Math.abs(p.x - this.exit.x) < 24 && Math.abs(p.y - this.exit.y) < 30).length;
      if (this.exit.n < this.players.length) return;
    }
    this.state = 'win'; this.players.forEach(p => { p.cheer = 1; }); this.e('win');
  }

  // Foto completa de lo que cambia, para enviarla a otro celular. unpack deja una copia igual, lista para seguir simulando.
  pack() {
    const L = (l, F) => l.map(o => pick(o, F));
    return { G: pick(this, GF), s: Object.keys(this.sig).filter(k => this.sig[k]), P: this.players.map(p => [...pick(p, PF), this.treads.indexOf(p.on), this.ladders.indexOf(p.lad), Object.keys(p.sk).map(k => [k, p.sk[k].run ? 1 : 0, rnd(p.sk[k].cd), p.sk[k].used ? 1 : 0])]),
      B: L(this.balls, BF), X: this.boss ? [this.boss, ...this.balls.filter(b => b.esb)].map(b => pick(b, XF)) : 0, H: L(this.hooks, HF), I: L(this.items, IF), W: L(this.walls, WF), Z: L(this.shots, SF), Y: L(this.traps, TF), N: this.pend.map(q => [rnd(q.t), pick(q.b, BF)]), K: this.breaks0.map(b => this.breaks.includes(b) ? 1 : 0),
      D: this.doors.map(d => [rnd(d.open), d.latched ? 1 : 0]), T: this.targets.map(t => rnd(t.left)), L: this.lifts.map(l => [rnd(l.u), l.dir, rnd(l.hold), l.latched ? 1 : 0]), C: this.bals.map(b => rnd(b.d)), E: this.exit ? [this.exit.open ? 1 : 0, this.exit.n || 0] : 0 };
  }
  unpack(d) {
    const L = (l, F) => l.map(a => { const o = fill({}, F, a); o.ox = o.x; o.oy = o.y; o.ob = o.b; return o; });
    fill(this, GF, d.G); this.sig = {}; for (const k of d.s) this.sig[k] = true; for (const p of this.plates) p.on = !!this.sig[p.id]; for (const f of this.fans) f.on = !f.need || this.act(f);
    this.players.forEach((p, i) => { const a = d.P[i], n = PF.length; fill(p, PF, a); p.ox = p.x; p.oy = p.y; p.on = this.treads[a[n]] || null; p.lad = this.ladders[a[n + 1]] || null; const was = Object.keys(p.sk).join(); p.sk = {}; for (const [k, run, cd, used] of a[n + 2]) p.sk[k] = { run: !!run, cd, used: !!used }; if (Object.keys(p.sk).join() !== was) this.calc(p); });
    this.balls = L(d.B, BF); this.boss = d.X ? (Array.isArray(d.X[0]) ? d.X : [d.X]).map(a => fill(this.balls.find(b => b.id === a[0]), XF, a))[0] : null; /* antes de la 1.14.3 viajaba un solo jefe */ this.hooks = L(d.H, HF); this.items = L(d.I, IF); this.walls = L(d.W, WF); this.shots = L(d.Z, SF); this.traps = L(d.Y, TF); this.pend = d.N.map(([t, b]) => ({ t, b: L([b], BF)[0] }));
    if (this.turns && !!this.flip !== this.gflip) this.mirror(); this.breaks = this.breaks0.filter((_, i) => d.K[i]); this.doors.forEach((o, i) => { o.open = d.D[i][0]; o.latched = !!d.D[i][1]; }); this.targets.forEach((t, i) => { t.left = d.T[i]; }); this.lifts.forEach((l, i) => { [l.u, l.dir, l.hold, l.latched] = d.L[i]; }); this.bals.forEach((b, i) => { b.d = d.C[i]; }); if (this.exit) { this.exit.open = !!d.E[0]; this.exit.n = d.E[1]; }
    this.place(); for (const p of this.plats) { p.ox = p.x; p.oy = p.y; }
  }
}
// Etapa a medias, para seguirla después de cerrar el juego: la foto y lo que solo sabe quien la simula.
Game.prototype.memo = function () { exact = true; const S = this.pack(); exact = false; return { ...S, M: { o: this.opened, k: this.skPity, y: this.pity, l: this.late, p: this.players.map(p => [p.nb, p.keep || 0, p.roll || 0]) } }; };
Game.prototype.recall = function (d) { this.unpack(d); const M = d.M; this.opened = M.o; this.skPity = M.k; this.pity = M.y; this.late = M.l; this.players.forEach((p, i) => { const [nb, keep, roll] = M.p[i]; p.nb = nb; if (keep) p.keep = keep; p.roll = roll || null; this.calc(p); }); };
// Azar que siempre da lo mismo para un mismo texto.
const seeded = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const GF = ['t', 'state', 'ready', 'rush', 'coins', 'pops', 'combo', 'comboT', 'best', 'hits', 'wave', 'gi', 'gh', 'calm', 'nid', 'bp', 'frz', 'slo', 'par', 'flip', 'gt', 'flow', 'fell', 'dft', 'dfk', 'stp', 'stT', 'stw'];
const FLY = { arpon: 1, bomba: 1, dardo: 1, esq: 1, mortero: 1, plomo: 1, caida: 1 }, n0 = p => p.s.pierce || 0; // FLY: lo que va por el aire y se vuelca con el mundo
const PF = ['x', 'y', 'vx', 'vy', 'h', 'face', 'hp', 'maxHp', 'inv', 'ground', 'coy', 'jb', 'sb', 'db', 'dbl', 'dash', 'dashDir', 'charges', 'cd', 'drop', 'crouch', 'boosted', 'shot', 'shield', 'down', 'rev', 'anim', 'cheer', 'hitT', 'land', 'ladT', 'ladO', 'cutj', 'vy0', 'gua', 'grz', 'flo', 'pun', 'car', 'jet', 'ari', 'ariU', 'vt', 'seg', 'rx', 'ry', 'env', 'qu', 'fer', 'las', 'cap', 'shl', 'rojo', 'eco', 'hot', 'dig', 'div', 'par'];
const BF = ['id', 'type', 'size', 'r', 'x', 'y', 'g', 'bh', 'vx', 'vy', 'safe', 'arm', 'kin', 'sq', 'flash', 'rf', 'rg', 'hot', 'cv', 'np'], XF = ['id', 'boss', 'hp', 'maxHp', 'mode', 'mt', 'at', 'tele', 'cool', 'ph', 'free', 'hid', 'k', 'q', 'hid2', 'free2', 'base', 'xq', 'xt', 'xk', 'esb', 'sd'];
const HF = ['p', 'x', 'y', 'b', 'v', 'stick', 'big', 'pierce', 'bul', 'stuck', 'w', 'tw', 'lo', 'x0', 'z', 'bm', 'n', 'dn'], TF = ['k', 'x', 'y', 'vx', 'vy', 't', 'n', 'p', 'fl', 'bo', 'tw'], SF = ['k', 'x', 'y', 'v', 't', 'st', 'vx'], IF = ['k', 'x', 'y', 'vx', 'vy', 't', 'rest', 'id', 'rar', 'run', 'to'], WF = ['x', 'y', 'w', 'h', 't', 'i'];
// Jefes con recorrido propio que no pasan por los ataques comunes; 2: los que están en roam2.
const ROAM = { ancla: 1, idolo: 1, cucu: 1, cometa: 1, reina: 1, globo: 1, geoda: 1, cerebro: 2, flor: 2, gusano: 2, origen: 2, yunque: 2, grua: 2, matriz: 2, morsa: 2, nevisca: 2, coloso: 2 };
const CORTE = ['globo', 'geoda', 'nucleo', 'coloso'], ejeX = b => 320 + (b.sd || 0) * 145, ejeA = b => b.sd ? .5 : 1; // la corte de la Reina, y dónde se mueve cada uno
let exact = false; // la etapa a medias se guarda sin redondear, para que siga igual; por la red va con cuatro decimales
const rnd = v => typeof v === 'number' && !exact ? Math.round(v * 1e4) / 1e4 : v, pick = (o, F) => F.map(k => rnd(o[k])), fill = (o, F, a) => { F.forEach((k, i) => { o[k] = a[i] === null ? undefined : a[i]; }); return o; };

// Lo que suma cada jefe al final: [cada cuántos segundos, ataque] en la tercera fase (Normal y Experto) y en la furia (solo Experto). null: esa fase ya la tiene en su propia rutina.
// g: partida, b: jefe, X: a quién apunta, k: turno. Todo avisa antes de golpear y nada depende del azar.
const LANZA = {
  bala: (g, L, t = 1, d = .16) => L.forEach((x, i) => { if (x > LEFT + 14 && x < RIGHT - 14) g.fire('bala', x, CEIL, 0, 330, t + i * d); }),
  ancla: (g, L) => L.forEach((x, i) => g.fire('ancla', clamp(x, 34, 606), CEIL, 0, 60, 1 + i * .35)),
  miel: (g, L) => L.forEach((x, i) => { if (x > LEFT + 20 && x < RIGHT - 20) g.fire('miel', x, CEIL + 6, 0, 40, .8 + i * .13); }),
  anillo: (g, b, n, v, t = .5, o = 0) => { for (let i = 0; i < n; i++) { const a = (i + o) / n * 6.283; g.fire('aguijon', b.x + Math.cos(a) * 14, b.y + Math.sin(a) * 14, Math.cos(a) * v, Math.sin(a) * v, t); } },
  abanico: (g, b, X, n, v = 190) => { const y = b.y + 16, a = Math.atan2(FLOOR - 14 - y, X - b.x); for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * .22; g.fire('aguijon', b.x, y, Math.cos(q) * v, Math.sin(q) * v, .5); } },
  picos: (g, L, t = 1, d = .1) => L.forEach((x, i) => { if (x > LEFT + 12 && x < RIGHT - 12) g.fire('pico', x, FLOOR, 0, 0, t + i * d); }),
  tablero: (g, k, tipo) => { for (const [o, t] of [[k % 2 ? 0 : 66, 1.1], [k % 2 ? 66 : 0, 2.1]]) for (let x = 56 + o; x < RIGHT - 14; x += 132) g.fire(tipo, x, CEIL, 0, tipo === 'bala' ? 330 : tipo === 'trozo' ? 60 : 0, t); }, // columnas alternadas: el sitio seguro cambia una vez
}, Z = LANZA;
const MAS = {
  globulo: [null, [3.6, (g, b, X) => Z.bala(g, [X, X + (X > 320 ? -90 : 90)])]],
  platillo: [[3.4, (g, b, X) => g.rays([X], .95)], [3.4, (g, b, X) => g.rays([X, X - 92, X + 92], 1)]],
  globo: [null, [6.4, (g, b, X, k) => Z.tablero(g, k, 'bala')]],
  idolo: [[4.6, (g, b, X) => Z.bala(g, [X])], [4, (g, b) => Z.anillo(g, b, 10, 160)]],
  escarabajo: [[4, (g, b, X) => Z.bala(g, [X, X - 90])], [3.8, (g, b, X, k) => Z.bala(g, k % 2 ? [X, X - 90, X + 90] : [X + 45, X - 45, X + 135, X - 135])]],
  geoda: [null, [4.4, (g, b) => { Z.anillo(g, b, 9, 165, .5); Z.anillo(g, b, 9, 165, 1.1, .5); }]],
  boya: [[4.4, (g, b, X) => g.rays([X], 1.05)], [4, (g, b, X) => g.rays([X, X - 104, X + 104], 1.05)]],
  cometa: [[3.8, (g, b, X) => Z.bala(g, [X - 70, X + 70])], [3.6, (g, b, X, k) => Z.bala(g, [0, 1, 2, 3, 4, 5].map(i => k % 2 ? 70 + i * 100 : 570 - i * 100), .9, .2)]],
  nucleo: [null, [7.4, g => g.muros(124, 1.3)]],
  ancla: [[5, (g, b, X) => Z.ancla(g, [X])], [4.6, (g, b, X) => Z.ancla(g, [X, X + (X > 320 ? -130 : 130)])]],
  sonda: [[2.8, (g, b, X) => Z.abanico(g, b, X, 3, 225)], [4.4, (g, b, X, k) => Z.tablero(g, k, 'rayo')]],
  cerebro: [null, [5, (g, b, X) => { Z.anillo(g, b, 10, 165, .7); Z.abanico(g, b, X, 3, 215); }]],
  reina: [null, [6, (g, b, X, k) => Z.tablero(g, k, 'rayo')]],
  pendulo: [[4.4, (g, b, X) => Z.bala(g, [X])], [4.2, (g, b) => Z.anillo(g, b, 9, 160)]],
  cucu: [[3.6, (g, b, X) => Z.abanico(g, b, X, 2)], [3.6, (g, b) => Z.anillo(g, b, 9, 165)]],
  guardian: [[4.4, (g, b, X) => g.rays([X], 1.05)], [4.2, (g, b, X) => g.rays([X, X - 96, X + 96], 1.05)]],
  ariete: [[4.2, (g, b, X) => Z.bala(g, [X, X + 90])], [4.4, (g, b, X) => Z.bala(g, [X, X - 90, X + 90])]],
  hidra: [[4.2, (g, b, X) => Z.abanico(g, b, X, 3)], [3.8, (g, b, X) => Z.abanico(g, b, X, 5, 205)]],
  titan: [[4.4, (g, b, X) => Z.bala(g, [X, X - 90])], [4.6, (g, b, X) => Z.ancla(g, [X, X + (X > 320 ? -130 : 130)])]],
  flor: [null, [4.6, (g, b, X) => Z.miel(g, [X, X - 100, X + 100, X - 200, X + 200])]],
  gusano: [null, [3.8, (g, b, X) => Z.bala(g, [X, X - 90, X + 90])]],
  origen: [null, [4.8, (g, b, X, k) => Z.tablero(g, k, k % 2 ? 'bala' : 'rayo')]],
  yunque: [null, [4.6, (g, b, X) => g.rays([X, X - 110, X + 110], 1.05)]],
  grua: [null, [5.2, (g, b, X, k) => Z.tablero(g, k, 'bala')]],
  morsa: [null, [5, (g, b, X, k) => Z.tablero(g, k, 'trozo')]],
  nevisca: [null, [4.6, (g, b, X) => Z.picos(g, [X, X - 74, X + 74, X - 148, X + 148])]],
  coloso: [null, [6, (g, b, X, k) => k % 2 ? Z.tablero(g, k, 'trozo') : Z.picos(g, [X, X - 70, X + 70, X - 140, X + 140])]],
  matriz: [null, [4.6, (g, b, X) => Z.miel(g, [X, X - 104, X + 104, X + 208])]],
};

// Piloto simple: juega la demo de la portada y las pruebas automáticas.
function botInput(g, p, q) {
  q.x = 0; q.down = false; q.jump = false; q.shoot = false; q.dash = false;
  if (p.down || g.state !== 'play') return q;
  // Dónde estará la bola en t segundos, contando paredes, viento, portales y la caída del Ancla.
  const at = (b, t) => {
    if ((['ancla', 'reina', 'yunque'].includes(b.boss) || b.boss === 'origen' && (b.mode === 1 || b.mode === 4)) && (b.mode === 1 || b.tele)) return [b.x + b.vx * t * (b.mode ? 0 : 1), t > .2 ? FLOOR - b.r : b.y];
    if (['morsa', 'coloso'].includes(b.boss) && (b.mode === 2 || b.mode === 1 && b.tele)) return [b.x, t > .2 ? FLOOR - b.r : b.y];
    if (b.boss === 'morsa' && b.mode === 3) { const q = b.y + b.vy * t + 450 * t * t; return [b.x + b.vx * t, q > FLOOR - b.r ? Math.max(FLOOR - b.r - (q - FLOOR + b.r), 190) : q]; }
    if (b.boss === 'gusano') { if (b.hid) return [b.x, b.tele ? p.y - 11 : -999]; return [b.x + b.vx * t, Math.min(318, b.y + b.vy * t + 390 * t * t)]; } if (b.boss === 'flor' && b.hid) return [b.x, -999];
    let x = b.x, y = b.y, vx = b.vx, vy = b.vy; const k = g.pace * g.calm * (g.mod.cuerda ? 1.1 : 1) * (g.rush ? 1.25 : 1), D = .03;
    for (let s = 0; s < t; s += D) {
      const d = Math.min(D, t - s) * k, x0 = x; x += vx * d; vy += b.g * d; if (b.g && !b.boss) for (const f of g.fans) if (f.on && x > f.x && x < f.x + f.w && y > f.y) vy = Math.max(vy - (b.g + 620) * d, Math.min(vy, -150)); y += vy * d;
      if (!b.boss) for (const A of g.ports) if ((x0 < A.x) !== (x < A.x) && y > A.y && y < A.y + A.h && !(A.x < 70 && vx > 0 || A.x > 570 && vx < 0)) { x = A.to.x + Math.sign(vx) * .01; y += A.to.y - A.y; break; }
      if (!b.boss) for (const o of g.bumps) if (Math.hypot(x - o.x, y - o.y) < b.r + o.r) { const c = Object.assign({}, b, { x, y, vx, vy }), ev = g.ev; g.ev = []; g.bump(c, o); g.ev = ev; x = c.x; y = c.y; vx = c.vx; vy = c.vy; }
      if (y > FLOOR - b.r) { y = FLOOR - b.r; vy = b.g ? -g.bv(b) : -Math.abs(vy); } if (y < CEIL + b.r) { y = CEIL + b.r; vy = Math.abs(vy); } if (x < LEFT + b.r && !b.free) { x = 2 * (LEFT + b.r) - x; vx = Math.abs(vx); } if (x > RIGHT - b.r && !b.free) { x = 2 * (RIGHT - b.r) - x; vx = -Math.abs(vx); }
    } return [x, y];
  };
  const ur = b => Math.abs(b.x - p.x) - b.y * .2 - (b.rg > 0 ? 200 : 0); // a la que perdió su coraza hay que alcanzarla antes de que le crezca
  const tg = g.balls.filter(b => !(b.hid && b.boss === 'reina')).sort((a, b) => ur(a) - ur(b))[0];
  if (!tg) return q;
  const T = [.08, .16, .28, .42, .58], fut = g.balls.filter(b => Math.abs(b.x - p.x) < 230 && !(b.hid && b.boss === 'reina')).map(b => [b, T.map(t => at(b, t))]);
  let best = 0, bs = -1e9, lie = false;
  for (const d of [0, -1, 1]) {
    let sc = 0;
    T.forEach((t, i) => { const x = clamp(p.x + d * p.s.speed * t, 16, 624); for (const [b, f] of fut) { const gap = Math.hypot(Math.max(0, Math.abs(f[i][0] - x) - 6), Math.max(0, Math.abs(f[i][1] - (p.y - 11)) - 11)) - b.r; if (gap < 9) sc -= (9 - gap) * (gap < 0 ? 12 : 5) / (1 + t * 2); } });
    for (const s of g.shots) if (s.k === 'aguijon') T.forEach((t, i) => { const X = clamp(p.x + d * p.s.speed * t, 16, 624), gap = Math.hypot(Math.max(0, Math.abs(s.x + s.vx * t - X) - 6), Math.max(0, Math.abs(s.y + s.v * t - (p.y - 11)) - 11)); if (gap < 10) sc -= (12 - gap) * 7; }); else if (s.k === 'onda') { if (!(s.t > 0) && Math.abs(s.x - p.x) < 8 + Math.abs(s.vx - (p.vx || 0)) * (.24 + (g.lead || 0)) && (s.x - p.x) * s.vx < 0 && p.ground) q.jp = q.jump = true; } else if (s.k === 'filo') { if (!(s.t > 0) && (s.x - p.x) * s.vx < 0) { const D = Math.abs(s.x - p.x) - 10 - Math.abs(s.vx) * (g.lead || 0); if (s.st) { if (D < 70) lie = true; } else if (D < 34 && p.ground && p.y > FLOOR - 12) q.jp = q.jump = true; } } else if (s.k === 'miel' && !s.t) { const f = s.st ? s.y : g.floorAt(s.x, CEIL + 20); if (Math.abs(p.y - f) < 24) for (const t of [.1, .16 + (g.lead || 0)]) { const x = p.x + d * p.s.speed * t; if (Math.abs(x - s.x) < 28 && (s.st || f - s.y < 190)) sc -= (32 - Math.abs(x - s.x)) * 5; } } else if (s.k === 'rayo') { const x = p.x + d * p.s.speed * .3, D = Math.abs(p.x - s.x), E = Math.abs(x - s.x), q = D < 20 ? E : s.t < .45 + (g.lead || 0) * 2 && ((x - s.x) * (p.x - s.x) < 0 || E < 20) ? 0 : 99; if (s.t < 1 && q < 24 && g.floorAt(s.x, CEIL + 20) > p.y - 30) sc -= (28 - q) * 8; } else if (s.k === 'trozo') { const x = p.x + d * p.s.speed * .25; if (s.y < p.y - 4 && s.t < .8 && Math.abs(x - s.x) < 19 && g.floorAt(s.x, Math.max(s.y, CEIL + 20)) > p.y - 24) sc -= (22 - Math.abs(x - s.x)) * 7; } else if (s.k === 'pico') { const x = p.x + d * p.s.speed * .25; if (s.t < .55 && p.y > s.y - 30 && Math.abs(x - s.x) < 22) { sc -= (25 - Math.abs(x - s.x)) * 6; if (s.t < .1 + (g.lead || 0) && Math.abs(p.x - s.x) < 20 && p.ground) q.jp = q.jump = true; } } else { const r = s.k === 'miel' ? 26 : s.k === 'bala' ? BLAST + 10 : 30, x = p.x + d * p.s.speed * .3; if (s.st < 2 && s.t < .9 && Math.abs(x - s.x) < r && (s.k === 'ancla' || s.k === 'miel' || g.floorAt(s.x, CEIL + 20) > p.y - 30)) sc -= (r - Math.abs(x - s.x)) * 6; } // artillería y anclas
    const [tx] = at(tg, .35); sc -= Math.abs(tx - (p.x + d * 30)) * .12; if (sc > bs) { bs = sc; best = d; }
  }
  const B = g.balls.find(b => b.boss === 'geoda'); if (B && p.ground && p.y > FLOOR - 4 && (B.mode === 2 && Math.abs(B.x - p.x) < 150 && (p.x - B.x) * B.hid2 > -40 || B.mode === 1 && B.mt < .25)) { q.down = true; q.x = 0; return q; } // la embestida pasa a ras de cabeza
  if (lie && p.ground && p.y > FLOOR - 4) { q.down = true; q.x = 0; q.jp = q.jump = false; return q; } // la cortina de luz deja libre el ras del suelo
  q.x = best; if (!p.ground && !p.lad && p.vy < 0) q.jump = true;
  if (bs < -70 && p.charges && p.inv <= 0) { q.dp = true; q.x = best || (p.x > 320 ? -1 : 1); }
  if (p.dig > 0) return q; if (q.dp && CHARS[p.cid].dash === 'topo' && !p.ground) q.dp = false;
  const lead = (p.y - tg.y) / p.s.hookV; for (const b of g.balls) { const t0 = Math.max(.03, (p.y - 22 - b.y) / p.s.hookV) + (g.lead || 0), low = b.y > p.y - 60; // a las bolas bajas se les adelanta el disparo: la cadena llega hasta el piso
    if ((low ? [t0, t0 + .06, t0 + .12, t0 + .18] : [t0]).some(t => Math.abs(at(b, t)[0] - p.x - p.face * 4) < b.r + 1)) { q.sp = true; q.shoot = true; } }
  const ab = abOf(p); if (ab && !(p.sk[ab].cd > 0) && (['muro', 'pulso', 'pausa'].includes(ab) ? bs < -40 : g.balls.some(b => Math.abs(b.x - p.x) < 80))) q.kp = true;
  return q;
}
