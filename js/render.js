// Dibujo del juego sobre un lienzo de 640×360 unidades, con partículas, interpolación y marcador.
const LINK = ['#ffd34d', '#5fe0ff', '#ff8ad0', '#9dff7a'], FONT = '"Jersey 20", "Trebuchet MS", sans-serif';
const lerp = (a, b, t) => a + (b - a) * t;
const DEB = { puerto: ['#46314a', '#8c6266', '#e0a87f'], templo: ['#37493f', '#7a8a68', '#d8e0a0'], orbita: ['#241f4a', '#6f6bb0', '#c8c0ff'], polar: ['#2f7fb0', '#8fd6f5', '#ffffff'], natal: ['#4a2a16', '#a8662e', '#ffd58a'], fundicion: ['#862412', '#ff8a2c', '#fff0b0'], nodriza: ['#26132f', '#8a4f98', '#ffb0e8'], trono: ['#26081f', '#a8256a', '#ffb0c8'], reloj: ['#40321f', '#a8844a', '#ffe2a0'], bastion: ['#331c33', '#8a5468', '#ffb0a0'] }; // sombra, cuerpo y brillo de lo que cae del techo
class View {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d', { alpha: false }); this.parts = []; this.txt = []; this.ghosts = []; this.sg = {}; this.shake = 0; this.flash = 0; this.t = 0; this.S = 2; this.banner = null; }
  size(cssW) { const S = !this.lite && cssW * (devicePixelRatio || 1) > 1420 ? 4 : 2; /* par: cada píxel de los personajes mide media unidad */ if (S !== this.S || this.cv.width !== W * S) { this.S = S; this.cv.width = W * S; this.cv.height = H * S; } }
  load(g) {
    this.me = -1; // en una sala, el personaje de este celular
    this.wf = undefined; this.fl = false; this.parts = []; this.txt = []; this.ghosts = []; this.sg = {}; this.shake = 0; this.flash = 0; this.banner = null; this.card = null; this.T = THEME[g.st.theme];
    const c = this.stat = mkc(W, H), x = c.getContext('2d'), T = this.T; x.drawImage(bgOf(g.st.theme), 0, 0); if (g.st.act) invade(x, g.st.theme, g.st.act); const tc = ACT_TINT[g.st.theme][g.st.act]; if (tc) { x.globalCompositeOperation = 'multiply'; x.fillStyle = tc; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; } if (g.st.song === 'almirante') storm(x); x.globalAlpha = .4 - g.st.act * .07; this.hits = new Map(); x.fillStyle = T.haze; x.fillRect(0, 0, W, H); x.globalAlpha = 1; // la bruma aleja el fondo
    for (const s of g.solids.slice(4)) { x.fillStyle = 'rgba(20,12,30,.25)'; x.fillRect(s.x + 4, s.y + 5, s.w, Math.min(s.h, FLOOR - s.y - 5)); }
    block(x, -12, FLOOR, 664, 60, T); block(x, -12, -14, 664, 14 + CEIL, T); block(x, -14, CEIL - 2, 14 + LEFT, FLOOR - CEIL + 4, T); block(x, RIGHT, CEIL - 2, 40, FLOOR - CEIL + 4, T);
    for (const q of g.ice) icePad(x, q); for (const l of g.ladders) ladder(x, l, T); for (const s of g.solids.slice(4)) wall(x, s.x, s.y, s.w, s.h, T);
    this.link = {}; const add = (ids, k) => ids.forEach(i => { this.link[i] = this.link[i] || LINK[k % 4]; });
    let k = 0; for (const o of [...g.doors, ...g.lifts, ...g.fans]) if (o.need) { const ids = o.need.flat(), had = ids.some(i => this.link[i]); add(ids, k); o.col = this.link[ids[0]]; if (!had) k++; } (g.st.guard || []).forEach((ids, i) => add(ids, i));
  }
  burst(x, y, n, cols, sp, o = {}) { for (let i = 0; i < n && this.parts.length < 420; i++) { const a = Math.random() * 6.283, v = sp * (.35 + Math.random() * .75); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g ?? 320, t: 0, m: (o.life || .5) * (.6 + Math.random() * .6), c: cols[i % cols.length], s: o.s || 1 + Math.random() * 2 }); } }
  text(x, y, s, c = '#fff', z = 11) { this.txt.push({ x: clamp(x, 40, 600), y, s, c, z, t: 0 }); }
  fx(g, e) {
    const B = this;
    switch (e.k) {
      case 'pop': { const P = BALLC[e.type]; B.burst(e.x, e.y, 8 + e.size * 6, [P[2], P[3], P[4], P[1]], 90 + e.size * 34, { s: 1.5 + e.size * .6 }); B.parts.push({ ring: BR[e.size], x: e.x, y: e.y, t: 0, m: .2, c: P[4] }); B.shake = Math.max(B.shake, .8 + e.size * .7); break; }
      case 'warp': for (const [a, b] of [[e.x, e.y], [e.x2, e.y2]]) B.parts.push({ ring: BR[e.size] + 3, x: a, y: b, t: 0, m: .25, c: '#e0f8ff' }); B.burst(e.x2, e.y2, 6, ['#fff', '#5fe0ff'], 70, { g: 0, life: .3 }); break;
      case 'bump': B.hits.set(e.x * 1000 + e.y, B.t); B.parts.push({ ring: e.r, x: e.x, y: e.y, t: 0, m: .22, c: '#ffd34d' }); break;
      case 'fan': B.burst(e.x, e.y, 14, ['#fff', '#bfe9ff'], 110, { g: -200, life: .5 }); break;
      case 'boom': B.shake = Math.max(B.shake, 4.5); B.parts.push({ blast: e.r, x: e.x, y: e.y, t: 0, m: .3 }, { ring: e.r * .6, x: e.x, y: e.y, t: 0, m: .35, c: '#ffd34d' }); B.burst(e.x, e.y, 26, ['#ffd34d', '#ff9b3d', '#ff5d47', '#fff'], 210, { s: 3, life: .6 }); B.burst(e.x, e.y, 10, ['#5a4a5c', '#8a7a88'], 70, { g: -60, s: 4, life: .8 }); break;
      case 'regrow': B.parts.push({ ring: BR[e.size] + 5, x: e.x, y: e.y, t: 0, m: .3, c: '#b795ff' }); break;
      case 'boing': B.parts.push({ ring: BR[e.size] + 4, x: e.x, y: e.y, t: 0, m: .3, c: '#ff6fb0' }); B.burst(e.x, e.y, 10, ['#f0559c', '#ffc4e2'], 130, { life: .4 }); break;
      case 'slam': B.shake = Math.max(B.shake, 6); B.parts.push({ ring: 26, flat: 1, x: e.x, y: e.y, t: 0, m: .35, c: '#fff' }); B.burst(e.x, e.y - 3, 22, ['#fff', B.T.c, B.T.a], 170, { up: 60, life: .5 }); break;
      case 'blink': B.parts.push({ ring: 24, x: e.x, y: e.y, t: 0, m: .3, c: '#fff' }); B.burst(e.x, e.y, 16, ['#fff', B.T.glow], 130, { g: 0, life: .4 }); break;
      case 'crack': if (e.rf === 6) { B.burst(e.x, e.y, 12 + e.size * 4, ['#eafcff', '#8fd6f5', '#fff'], 120, { s: 2 + e.size * .5, life: .55 }); B.parts.push({ ring: BR[e.size] + 2, x: e.x, y: e.y, t: 0, m: .2, c: '#bff2ff' }); break; } if (e.rf === 3) { B.burst(e.x, e.y, 12 + e.size * 4, ['#b795ff', '#8a60e0', '#c8ffe9'], 130, { s: 3, life: .6 }); break; } B.shake = Math.max(B.shake, 1.5); B.burst(e.x, e.y, 10 + e.size * 5, ['#dfe6f2', '#a9b3c9', '#7c849e'], 130 + e.size * 20, { s: 2 + e.size * .6, life: .6 }); B.parts.push({ ring: BR[e.size] + 2, x: e.x, y: e.y, t: 0, m: .2, c: '#dfe6f2' }); break;
      case 'wall': B.burst(e.x, e.y + 4, 14, ['#dfe6f2', CHARS[g.players[e.i].cid].tint], 90, { life: .35 }); break;
      case 'wallEnd': B.burst(e.x + e.w / 2, e.y + 4, 12, ['#a9b3c9', '#7c849e'], 70, { life: .4 }); break;
      case 'push': B.shake = Math.max(B.shake, 2); B.parts.push({ slab: e.r + 10, x: e.x, y: e.y, t: 0, m: .28, c: CHARS[g.players[e.i].cid].tint }); B.burst(e.x, e.y, 12, ['#fff', CHARS[g.players[e.i].cid].tint], 110, { life: .35 }); break;
      case 'pierce': B.burst(e.x, e.y, 6, ['#ffc02e', '#fff'], 90, { life: .25 }); break;
      case 'skWait': B.text(g.players[e.i].x, g.players[e.i].y - 34, `${Math.ceil(g.players[e.i].sk[e.id]?.cd || 0)} s`, '#d9c3d4'); break;
      case 'loot': B.parts.push({ ring: 8, x: e.x, y: e.y, t: 0, m: .4, c: RARITY[e.rar].c }); B.burst(e.x, e.y, e.rar === 'comun' ? 6 : 16, [RARITY[e.rar].c, '#fff'], 100, { life: .6 }); break;
      case 'skill': if (!(B.card && (B.card.relic || B.card.tes) && B.card.t > 0)) B.card = { ...e, t: 4.5 }; B.burst(e.x, e.y, 16, [RARITY[e.rar].c, '#fff'], 110); break;
      case 'tes': B.card = { ...e, tes: true, t: 6 }; B.burst(e.x, e.y, 34, [TES_C, '#fff', '#ffd34d'], 160, { life: .9, s: 3 }); break;
      case 'hop': { const c = e.kin ? ['#ff8f7a', '#fff0a8'] : ['#b795ff', '#c8ffe9'], n = Math.max(2, Math.abs(e.x2 - e.x) / 14 | 0); for (let i = 0; i <= n; i++) B.burst(lerp(e.x, e.x2, i / n), e.y, 2, c, 36, { g: 0, life: .4 }); for (const a of [e.x, e.x2]) B.parts.push({ ring: BR[e.size] + 3, x: a, y: e.y, t: 0, m: .28, c: c[0] }); break; }
      case 'ram': B.parts.push({ ring: 9, flat: 1, x: e.x, y: e.y, t: 0, m: .28, c: '#ffd34d' }); B.burst(e.x, e.y, 10, ['#ffd34d', '#fff'], 110, { life: .35 }); break;
      case 'catch': B.burst(e.x, e.y, 4, ['#ffe27a', '#fff'], 50, { g: 0, life: .2 }); break;
      case 'turn': B.shake = Math.max(B.shake, 2.5); break;
      case 'miel': B.burst(e.x, e.y - 2, 8, ['#ffd34d', '#f0a020'], 70, { up: 40, life: .35 }); break;
      case 'pulso': B.parts.push({ blast: 22, x: e.x, y: e.y, t: 0, m: .16 }, { ring: 30, flat: 1, x: e.x, y: e.y, t: 0, m: .35, c: '#ff9be0' }); B.burst(e.x, e.y - 4, 16, ['#ff9be0', '#c07cf7', '#5fe0ff', '#fff'], 150, { up: 40, life: .4 }); break;
      case 'trozo': { const c = DEB[g.st.theme] || DEB.puerto; B.shake = Math.max(B.shake, 1); B.burst(e.x, e.y, 9, [c[1], c[2], c[0]], 100, { up: 30, life: .35 }); break; }
      case 'pico': B.burst(e.x, e.y - 3, 6, ['#eafcff', '#8fd6f5'], 90, { up: 50, life: .3 }); break;
      case 'rafaga': B.gust = e.d; B.banner = { s: e.d > 0 ? 'Ráfaga hacia la derecha' : 'Ráfaga hacia la izquierda', t: 1.2, c: '#bff2ff' }; break;
      case 'hielo': B.parts.push({ ring: 40, x: e.x, y: e.y, t: 0, m: .4, c: '#bff2ff' }); B.burst(e.x, e.y, 18, ['#eafcff', '#8fd6f5', '#fff'], 130, { g: 0, life: .5 }); break;
      case 'rayo': B.shake = Math.max(B.shake, 3); break;
      case 'defuse': B.burst(e.x, e.y, 12, ['#8a94aa', '#ffd34d', '#fff'], 120, { life: .4 }); break;
      case 'llama': { const N = k => STAGES.find(s => s.boss && s.boss.kind === k).boss.name; B.shake = 7; B.banner = { s: e.b ? `¡Vuelven ${N(e.a)} y ${N(e.b)}!` : `¡Vuelve ${N(e.a)}!`, t: 2.4, c: '#ffd34d' }; for (const d of e.b ? [0, 300] : [0]) { B.parts.push({ ring: 70, x: e.x + d, y: e.y, t: 0, m: .6, c: '#ff2f5e' }); B.burst(e.x + d, e.y, 22, ['#3a3350', '#7c849e', '#ffb347', '#e84a1f'], 170, { s: 3, life: .8 }); } break; }
      case 'vuelve': B.shake = 5; B.banner = { s: '¡La Reina baja del trono!', t: 1.7, c: '#ff8ad0' }; B.parts.push({ ring: 80, x: e.x, y: e.y, t: 0, m: .6, c: '#ffd34d' }); break;
      case 'fase': B.shake = Math.max(B.shake, 5); B.banner = { s: e.n > 2 ? '¡Furia!' : e.mas ? '¡Última fase!' : ({ geoda: ['¡El enjambre despierta!', '¡La Colmena enfurece!'], nucleo: ['¡El Núcleo se sobrecarga!', '¡Núcleo inestable!'] }[e.b] || ['¡Refuerzos al abordaje!', '¡Todo a babor! Última ofensiva'])[e.n > 1 ? 1 : 0], t: 1.7, c: '#ff8ad0' }; B.parts.push({ ring: 60, x: e.x, y: e.y, t: 0, m: .5, c: '#ff8ad0' }); break;
      case 'relicDrop': B.flash = 0; B.parts.push({ ring: 14, x: e.x, y: e.y, t: 0, m: .7, c: RELIC_C }); B.burst(e.x, e.y, 40, [RELIC_C, '#fff', '#ffd34d'], 170, { life: 1, s: 3 }); B.text(e.x, e.y - 26, '¡Una reliquia!', RELIC_C, 16); break;
      case 'relic': B.card = { ...e, relic: true, t: 6 }; B.burst(e.x, e.y, 30, [RELIC_C, '#fff'], 150, { life: .8 }); break;
      case 'echo': B.burst(e.x, e.y - 20, 6, ['#8240ab', '#c77bf0'], 50, { g: 0, life: .35 }); break;
      case 'bolt': B.shake = Math.max(B.shake, 3); B.parts.push({ bolt: [[e.x, CEIL], ...[.25, .5, .75].map(k => [e.x + (Math.random() - .5) * 34, CEIL + (e.y - CEIL) * k]), [e.x, e.y]], x: e.x, y: e.y, t: 0, m: .26, c: '#ffe27a' }); B.burst(e.x, e.y, 14, ['#ffe27a', '#fff'], 150, { life: .35 }); break;
      case 'zap': B.parts.push({ bolt: [[e.x, e.y], [(e.x + e.x2) / 2, (e.y + e.y2) / 2 - 6], [e.x2, e.y2]], x: e.x, y: e.y, t: 0, m: .22, c: '#9fe8ff' }); break;
      case 'graze': B.burst(e.x, e.y, 5, ['#9fe8ff', '#fff'], 70, { g: 0, life: .25 }); break;
      case 'stomp': B.parts.push({ ring: 7, flat: 1, x: e.x, y: e.y, t: 0, m: .25, c: '#ffd34d' }); break;
      case 'pulse': B.shake = Math.max(B.shake, 3); B.parts.push({ ring: 80, x: e.x, y: e.y, t: 0, m: .45, c: '#ff9b3d' }, { ring: 50, x: e.x, y: e.y, t: 0, m: .35, c: '#fff' }); break;
      case 'freeze': B.banner = { s: e.ab ? '¡Pausa!' : '¡Segundo aliento!', t: 1.4, c: '#9fe8ff' }; B.burst(e.x, e.y, 24, ['#9fe8ff', '#fff'], 150, { life: .6 }); break;
      case 'fenix': B.shake = 4; B.burst(e.x, e.y, 34, ['#ffc02e', '#ff7a55', '#fff'], 180, { life: .8, s: 3 }); B.text(e.x, e.y - 20, '¡Fénix!', '#ffc02e', 14); break;
      case 'trap': B.burst(e.x, e.y, 5, ['#dfe6f2', '#8a94aa'], 60, { life: .25, s: 1.5 }); break;
      case 'onda': B.parts.push({ blast: e.r, x: e.x, y: e.y, t: 0, m: .2 }, { ring: e.r * .6, x: e.x, y: e.y, t: 0, m: .28, c: '#ffd34d' }); B.burst(e.x, e.y, 8, ['#ffd34d', '#ff9b3d'], 150, { life: .35 }); break;
      case 'combi': { const c = COMBOS.find(o => o.id === e.id); if (c) { B.text(e.x, e.y - 12, `¡Combinación: ${c.name}!`, '#5fe0ff', 13); B.parts.push({ ring: 16, x: e.x, y: e.y + 18, t: 0, m: .6, c: '#5fe0ff' }); } break; }
      case 'chainEnd': B.burst(e.x, e.y - 2, 4, ['#c9d2e0', '#fff'], 50); break;
      case 'break': B.burst(e.x, e.y, 16 + (e.kind ? 8 : 0), e.kind === 3 ? B.T.wall : e.kind ? ['#dfe6f2', '#8a94aa', e.kind === 2 ? '#ffd34d' : '#5b647a'] : [B.T.plank[0], B.T.plank[1], B.T.plank[2]], 130, { s: 3 }); break;
      case 'jump': case 'land': if (e.k === 'jump' || e.v > 200) B.burst(e.x, e.y, 5, ['#fff', B.T.c], 42, { g: 60, life: .3, s: 2 }); break;
      case 'jump2': B.parts.push({ ring: 5, flat: 1, x: e.x, y: e.y, t: 0, m: .22, c: '#fff' }); break;
      case 'dash': B.burst(e.x - e.d * 6, e.y - 10, 7, ['#fff', CHARS[g.players[e.i].cid].tint], 60, { g: 0, life: .3 }); break;
      case 'leap': for (let i = 0; i < 4; i++) B.burst(e.x - e.d * i * 9, e.y - 4, 3, ['#ff9b7a', '#fff'], 60, { g: 0, life: .35 }); B.parts.push({ ring: 9, flat: 1, x: e.x, y: e.y, t: 0, m: .3, c: '#ff9b7a' }); break;
      case 'capullo': B.parts.push({ ring: 26, x: e.x, y: e.y, t: 0, m: .5, c: '#9dff7a' }); B.burst(e.x, e.y, 14, ['#9dff7a', '#fff'], 80, { g: 0, life: .5 }); break;
      case 'rojo': B.burst(e.x, e.y, 14, ['#ff8a2c', '#ffd34d', '#fff'], 120, { life: .4 }); break;
      case 'entera': B.parts.push({ ring: 30, x: e.x, y: e.y, t: 0, m: .4, c: '#9dff7a' }); break;
      case 'fase_': { const c = CHARS[g.players[e.i].cid].tint; for (let i = 0; i <= 6; i++) B.burst(lerp(e.x, e.x2, i / 6), lerp(e.y, e.y2, i / 6) - 12, 3, [c, '#fff'], 30, { g: 0, life: .35 }); for (const [X, Y] of [[e.x, e.y], [e.x2, e.y2]]) B.parts.push({ ring: 13, x: X, y: Y - 12, t: 0, m: .3, c }); break; }
      case 'tiempo': B.parts.push({ ring: 210, x: e.x, y: e.y, t: 0, m: .45, c: '#c9a6ff' }, { ring: 90, x: e.x, y: e.y, t: 0, m: .3, c: '#fff' }); break;
      case 'tiempoFin': B.parts.push({ ring: 60, x: e.x, y: e.y - 12, t: 0, m: .25, c: '#c9a6ff' }); break;
      case 'topo': case 'topoFin': B.shake = Math.max(B.shake, 1.2); B.burst(e.x, e.y - 2, 13, ['#8a5a34', '#b07c4a', '#5c3a22'], 110, { up: 70, s: 3, life: .45 }); break;
      case 'filo': B.shake = Math.max(B.shake, 2); B.parts.push({ ring: 60, x: e.x, y: e.y, t: 0, m: .6, c: '#ffd34d' }); break;
      case 'boost': B.parts.push({ ring: 8, flat: 1, x: e.x, y: e.y, t: 0, m: .3, c: '#ffd34d' }); B.burst(e.x, e.y, 14, ['#ffd34d', '#fff'], 110, { life: .4 }); B.text(e.x, e.y - 16, '¡Arriba!', '#ffd34d'); break;
      case 'hurt': B.shake = 5; B.flash = .5; B.burst(e.x, e.y, 14, ['#ff5d47', '#fff'], 140); break;
      case 'shieldPop': B.shake = 3; B.burst(e.x, e.y, 18, ['#4fa3f5', '#a4d2ff', '#fff'], 150); break;
      case 'down': B.text(e.x, e.y - 24, g.n > 1 ? '¡Ayuda!' : '¡Ay!', '#ff8a7a', 13); break;
      case 'revive': B.burst(e.x, e.y, 20, ['#9dff7a', '#fff'], 120); B.text(e.x, e.y - 20, '¡De vuelta!', '#9dff7a', 12); break;
      case 'coin': B.burst(e.x, e.y, 4, ['#ffd34d', '#fff'], 50, { life: .3 }); if (e.n) B.text(e.x, e.y - 14, `+${e.n} monedas`, '#ffd34d'); break;
      case 'power': B.burst(e.x, e.y, 12, ['#fff', '#ffd34d', '#5fe0ff'], 90); B.text(e.x, e.y - 18, POWERS[e.item].name, '#fff'); break;
      case 'combo': B.text(e.x, e.y, `Combo x${e.n}`, '#ffd34d', 13); break;
      case 'cut': B.parts.push({ ring: 6, x: e.x, y: e.y, t: 0, m: .16, c: '#fff' }); break;
      case 'clink': case 'stick': B.burst(e.x, e.y + 2, 4, ['#ffe9a8', '#fff'], 60, { life: .22, s: 1 }); break;
      case 'target': case 'unlock': B.burst(e.x, e.y, 14, ['#9dff7a', '#fff'], 90); break;
      case 'bossHit': B.shake = Math.max(B.shake, 2.5); B.burst(e.x, e.y, 12, ['#fff', '#ffd34d', '#ff7a55'], 130); break;
      case 'bossDie': B.shake = 8; B.flash = .6; for (let i = 0; i < 4; i++) B.burst(e.x + (Math.random() - .5) * 40, e.y + (Math.random() - .5) * 40, 24, ['#ffd34d', '#ff7a55', '#fff', '#ff5d47'], 220, { s: 3.5, life: .9 }); break;
      case 'bossShot': case 'mode': B.parts.push({ ring: 30, x: e.x, y: e.y, t: 0, m: .3, c: '#fff' }); break;
      case 'spawn': B.burst(e.x, e.y, 10, ['#fff', B.T.glow], 80, { g: 0, life: .3 }); break;
      case 'go': B.banner = { s: '¡Ya!', t: .6 }; break;
      case 'wave': B.banner = { s: `Oleada ${e.n} de ${e.of}`, t: 1.3 }; break;
      case 'rush': B.banner = { s: 'Tiempo agotado: las bolas se aceleran', t: 2.2, c: '#ff8a7a' }; break;
      case 'exit': B.banner = { s: '¡Todos a la salida!', t: 1.8, c: '#9dff7a' }; break;
      case 'guard': B.banner = { s: '¡Cambio de placa!', t: 1.1, c: '#ffd34d' }; break;
      case 'win': B.banner = { s: '¡Etapa superada!', t: 9, c: '#ffd34d' }; break;
      case 'fail': B.banner = { s: 'Casi…', t: 9, c: '#ff8a7a' }; break;
    }
  }
  // Dibuja reflejado sobre el eje del mundo, para el Mundo al revés.
  inv(f) { const x = this.x; x.save(); x.translate(0, MID); x.scale(1, -1); f(); x.restore(); }
  // Apagón: todo a oscuras salvo alrededor de los jugadores y sus disparos.
  dark(g, a) {
    const c = this.dk = this.dk || mkc(160, 95), d = c.getContext('2d'), L = (X, Y, r, k = 1) => { const G = d.createRadialGradient(X, Y, r * .35, X, Y, r); G.addColorStop(0, `rgba(0,0,0,${k})`); G.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = G; d.fillRect(X - r, Y - r, r * 2, r * 2); };
    d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 160, 95); d.fillStyle = 'rgba(8,4,18,.94)'; d.fillRect(0, 0, 160, 95); d.globalCompositeOperation = 'destination-out'; d.setTransform(.25, 0, 0, .25, 0, 2.5);
    for (const p of g.players) { L(lerp(p.ox, p.x, a), lerp(p.oy, p.y, a) - 14, 100); if (p.rl.espejo && !p.down) L(W - lerp(p.ox, p.x, a), lerp(p.oy, p.y, a) - 14, 60); }
    for (const h of g.hooks) { if (h.lo) { L(h.x, h.y, 50); continue; } for (let y = h.y; y < h.b + 20; y += 34) L(h.x, Math.min(y, h.b), 46, .8); } for (const m of g.traps) L(m.x, m.y, 44, .8);
    if (g.boss && !g.boss.hid) L(lerp(g.boss.ox, g.boss.x, a), lerp(g.boss.oy, g.boss.y, a), g.boss.r + 34, .85); for (const s of g.shots) L(s.x, s.t > 0 ? FLOOR : s.y, 50, .9); for (const i of g.items) L(i.x, i.y, 26, .6);
    const x = this.x; x.imageSmoothingEnabled = true; x.drawImage(c, 0, -10, 640, 380); x.imageSmoothingEnabled = false;
  }
  spr(c, x, y) { this.x.drawImage(c, Math.round(x * this.S) / this.S, Math.round(y * this.S) / this.S); }
  label(s, x, y, z, c = '#fff', al = 'center', o = 3) { const k = this.x; if (this.fl) { k.save(); k.translate(0, y * 2); k.scale(1, -1); } k.font = `${z * 1.22}px ${FONT}`; k.textAlign = al; k.textBaseline = 'middle'; if (o) { k.lineWidth = o; k.strokeStyle = OUT; k.lineJoin = 'round'; k.strokeText(s, x, y); } k.fillStyle = c; k.fillText(s, x, y); if (this.fl) k.restore(); }
  draw(g, a, dt, demo) {
    curGame = g; const x = this.x, S = this.S, T = this.T; this.t += dt; const t = this.t;
    this.shake = Math.max(0, this.shake - dt * 16); this.flash = Math.max(0, this.flash - dt * 2.4);
    const m = SV.opts.shake ? this.shake : 0; x.setTransform(S, 0, 0, S, Math.round((Math.random() - .5) * m * S), Math.round((Math.random() - .5) * m * S)); x.imageSmoothingEnabled = false;
    x.drawImage(this.stat, 0, 0); if (g.flip && !g.gflip) this.inv(() => x.drawImage(this.stat, 0, 0)); // contra un jefe se da vuelta también el escenario
    if (this.wf !== undefined && this.wf !== !!g.flip) { for (const p of this.parts) { p.y = MID - p.y; if (p.vy) p.vy = -p.vy; if (p.bolt) p.bolt = p.bolt.map(q => [q[0], MID - q[1]]); } for (const q of this.txt) q.y = MID - q.y; this.ghosts = []; this.sg = {}; this.hits.clear(); } this.wf = !!g.flip;
    if (this.fl = !!g.flip) { x.translate(0, MID); x.scale(1, -1); }
    for (const f of g.fans) fan(x, f, t, f.need && this.link[f.need[0][0]]);
    for (const v of g.veils) veil(x, v, t); g.ports.forEach((p, i) => portal(x, p, PORTC[(i >> 1) % 3], t)); for (const o of g.bumps) bumper(x, o, Math.max(0, 1 - (t - (this.hits.get(o.x * 1000 + o.y) ?? -9)) * 5));
    if (g.boss) for (const b of g.balls) if (b.boss) this.stage(g, b, a, t);
    for (const b of g.bals) { const A = lerp(b.A.oy, b.A.y, a), C = lerp(b.B.oy, b.B.y, a); x.fillStyle = OUT; x.fillRect(b.xa + b.w / 2 - 1, 34, 3, A - 34); x.fillRect(b.xb + b.w / 2 - 1, 34, 3, C - 34); x.fillStyle = '#e8d29a'; x.fillRect(b.xa + b.w / 2, 34, 1, A - 34); x.fillRect(b.xb + b.w / 2, 34, 1, C - 34); x.fillRect(b.xa + b.w / 2, 34, b.xb - b.xa, 1); for (const q of [b.xa, b.xb]) { disc(x, q + b.w / 2 | 0, 36, 7, OUT); disc(x, q + b.w / 2 | 0, 36, 5, T.plank[0]); } }
    for (const l of g.lifts) { x.fillStyle = l.col || T.c; x.globalAlpha = .28; for (let i = 0; i <= 1; i += 1 / Math.ceil(l.len / 10)) x.fillRect(l.x1 + (l.x2 - l.x1) * i + l.w / 2 - 1 | 0, l.y1 + (l.y2 - l.y1) * i + 3 | 0, 2, 2); x.globalAlpha = 1; }
    for (const p of g.plats) { const X = lerp(p.ox, p.x, a), Y = lerp(p.oy, p.y, a); plank(x, X, Y, p.w, T); if (p.col) { x.fillStyle = p.col; x.fillRect(Math.round(X) + 3, Math.round(Y) + 4, p.w - 6, 2); } }
    for (const b of g.breaks) crate(x, b, T, t);
    for (const d of g.doors) { const h = Math.round(d.h * (1 - d.open)); if (h < 1) continue; x.fillStyle = OUT; x.fillRect(d.x, d.y, d.w, h); x.fillStyle = T.plank[1]; x.fillRect(d.x + 2, d.y, d.w - 4, h - 1); x.fillStyle = d.col; for (let i = 4; i < h - 4; i += 10) x.fillRect(d.x + 3, d.y + i, d.w - 6, 4); }
    for (const p of g.plates) { const act = g.st.guard && !g.st.guard[g.gi].includes(p.id), c = this.link[p.id] || '#fff', h = p.on ? 2 : 5; if (!act && !p.on) { x.globalAlpha = .35 + Math.sin(t * 5) * .15; x.drawImage(glowOf(c), p.x - 20, p.y - 22, 40, 30); x.globalAlpha = 1; } x.fillStyle = OUT; x.fillRect(p.x - 15, p.y - h - 1, 30, h + 2); x.fillStyle = act ? '#7a7488' : c; x.fillRect(p.x - 14, p.y - h, 28, h); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(p.x - 14, p.y - h, 28, 1); }
    for (const q of g.targets) { const on = q.left > 0; disc(x, q.x, q.y, 11, OUT); disc(x, q.x, q.y, 10, on ? '#9dff7a' : '#f4ecff'); disc(x, q.x, q.y, 7, on ? '#2a8250' : '#d8413f'); disc(x, q.x, q.y, 3, '#fff'); if (on) { x.fillStyle = OUT; x.fillRect(q.x - 13, q.y + 14, 26, 5); x.fillStyle = '#9dff7a'; x.fillRect(q.x - 12, q.y + 15, 24 * q.left / q.t, 3); } }
    if (g.exit) { const e = g.exit, o = e.open; if (o) x.drawImage(glowOf('#9dff7a'), e.x - 44, e.y - 58, 88, 80); x.fillStyle = OUT; x.fillRect(e.x - 18, e.y - 40, 36, 40); x.fillStyle = T.plank[0]; x.fillRect(e.x - 16, e.y - 38, 32, 38); x.fillStyle = o ? '#d9ffd0' : T.d; x.fillRect(e.x - 12, e.y - 34, 24, 34); if (o) { x.fillStyle = '#9dff7a'; for (let i = 0; i < 4; i++) x.fillRect(e.x - 12, e.y - ((t * 22 + i * 9) % 34) | 0, 24, 2); this.label(`${e.n || 0}/${g.players.length}`, e.x, e.y - 48, 11, '#9dff7a'); } else x.drawImage(ART.icons.lock, e.x - 6, e.y - 24); }
    // sombras: anticipan dónde caerá cada bola
    for (const b of g.balls) { if (b.hid) continue; const X = lerp(b.ox, b.x, a); let fy = FLOOR; for (const s of g.dyn) if (X > s.x && X < s.x + s.w && s.y >= b.y && s.y < fy) fy = s.y; const n = clamp(1 - (fy - b.y) / 330, .25, 1), w = b.r * (.55 + n * .5); x.fillStyle = `rgba(20,10,30,${.22 + n * .25})`; x.fillRect(X - w, fy, w * 2, 2); x.fillRect(X - w * .7, fy + 2, w * 1.4, 1); }
    for (const q of g.pend) { const r = q.b.r + 3 + Math.sin(t * 16) * 2; x.strokeStyle = Math.sin(t * 22) > 0 ? '#fff' : T.glow; x.lineWidth = 2; x.beginPath(); x.arc(q.b.x, q.b.y, r, 0, 7); x.stroke(); x.globalAlpha = .4; const A = ART.balls[q.b.type][q.b.size].c; x.drawImage(A, q.b.x - A.width / 2, q.b.y - A.height / 2); this.shell(q.b, q.b.x, q.b.y, 1, 1, t); x.globalAlpha = 1; }
    for (const w of g.walls) { if (w.t < .8 && Math.sin(t * 40) > .3) continue; const c = CHARS[g.players[w.i].cid].tint, k = Math.min(1, (WALL_T - w.t) * 8), ww = w.w * k, X = w.x + (w.w - ww) / 2; x.fillStyle = OUT; x.fillRect(X - 1, w.y - 1, ww + 2, w.h + 2); x.fillStyle = '#7c849e'; x.fillRect(X, w.y, ww, w.h); x.fillStyle = '#dfe6f2'; x.fillRect(X, w.y, ww, 2); x.fillStyle = '#4a4f66'; for (let i = 9; i < ww; i += 11) x.fillRect(X + i, w.y + 2, 1, w.h - 2); x.fillStyle = c; x.fillRect(X, w.y + w.h - 2, ww * w.t / WALL_T, 2); }
    for (const p of g.players) if (p.sk.mira && !p.down && (this.me < 0 || p.i === this.me)) this.aim(g, p, a, t);
    for (const s of g.shots) this.shot(g, s, a, t); for (const h of g.hooks) this.hook(h, a, t); for (const m of g.traps) this.trap(g, m, a, t);
    for (const i of g.items) { if (i.t < 2.5 && Math.sin(t * 26) > .2) continue; const c = ART.icons[i.k], X = lerp(i.ox, i.x, a), Y = lerp(i.oy, i.y, a) + (i.rest ? Math.sin(t * 4 + i.x) * 1.2 - 1 : 0); if (i.k === 'skill' || i.k === 'relic' || i.k === 'tes') { this.loot(i, X, Y - 3, t); const K = i.k === 'skill' && SKILLS[i.id]; if (K.act) { const q = g.players.find(p => !p.down && (this.me < 0 || p.i === this.me) && abOf(p) && abOf(p) !== i.id && Math.abs(p.x - i.x) < 24 && Math.abs(p.y - i.y) < 34); this.label(q ? `Agáchate: cambiar ${SKILLS[abOf(q)].name} por ${K.name}` : K.name, clamp(X, q ? 120 : 40, q ? 520 : 600), Y - 21, q ? 11 : 9, q ? '#fff' : RARITY[i.rar].c); } continue; } if (i.k !== 'coin') { x.drawImage(glowOf(RARITY.rara.c), X - 19, Y - 19, 38, 38); this.spr(c, X - 6, Y - 6); } else { const w = Math.max(3, Math.abs(Math.cos(t * 4 + i.x)) * 9); x.drawImage(c, X - w / 2, Y - 4.5, w, 9); } }
    for (const q of this.ghosts) { q.t += dt; x.globalAlpha = Math.max(0, .45 - q.t * 2.4); x.drawImage(q.c, q.x, q.y, q.w, q.h); } this.ghosts = this.ghosts.filter(q => q.t < .19); x.globalAlpha = 1;
    for (const b of g.balls) this.ball(g, b, a, t);
    for (const p of g.players) if (p.down) this.player(g, p, a, t); for (const p of g.players) if (!p.down) { if (p.rl.espejo) { x.globalAlpha = .55; this.player(g, { ...p, x: W - p.x, ox: W - p.ox, vx: -p.vx, face: -p.face, tw: 1 }, a, t); } if (!(g.stp > 0 && p.i === g.stw)) this.player(g, p, a, t); }
    if (g.stp > 0) { // tiempo detenido: todo pierde el color menos Kata, y el anillo cuenta lo que queda: celeste a salvo, rojo ya no
      const p = g.players[g.stw], X = lerp(p.ox, p.x, a), Y = lerp(p.oy, p.y, a) - 13, u = g.stp / g.stT, safe = u > .5; x.globalCompositeOperation = 'saturation'; x.globalAlpha = .85; x.fillStyle = '#808080'; x.fillRect(0, -10, W, H + 20); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .16; x.fillStyle = safe ? '#6a5ad8' : '#a03058'; x.fillRect(0, -10, W, H + 20); x.globalAlpha = 1; if (!p.down) this.player(g, p, a, t);
      for (const [c, w, k] of [[OUT, 6, 1], ['rgba(255,255,255,.25)', 3, 1], [safe ? '#9fe8ff' : '#ff5d47', 3, u]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(X, Y, 24, -1.57, -1.57 + k * 6.283); x.stroke(); }
    }
    for (const p of this.parts) { p.t += dt; const k = p.t / p.m; if (k >= 1) continue; if (p.bolt) { x.globalAlpha = 1 - k; x.lineJoin = 'round'; for (const [w, c] of [[5, p.c], [2, '#fff']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); p.bolt.forEach(q => x.lineTo(q[0], q[1])); x.stroke(); } x.globalAlpha = 1; continue; } if (p.blast) { x.globalAlpha = (1 - k) * .75; disc(x, p.x | 0, p.y | 0, p.blast * (.5 + Math.min(1, k * 4) * .5) | 0, k < .25 ? '#fff' : '#ff9b3d'); x.globalAlpha = 1; continue; } if (p.slab) { x.globalAlpha = 1 - k; x.fillStyle = OUT; x.fillRect(p.x - p.slab - 1, p.y - 1, p.slab * 2 + 2, 7); x.fillStyle = p.c; x.fillRect(p.x - p.slab, p.y, p.slab * 2, 5); x.fillStyle = '#fff'; x.fillRect(p.x - p.slab, p.y, p.slab * 2, 2); x.globalAlpha = 1; continue; } if (p.ring) { x.globalAlpha = 1 - k; x.strokeStyle = p.c; x.lineWidth = 2.5 * (1 - k) + .5; x.beginPath(); x.ellipse(p.x, p.y, p.ring * (1 + k), p.ring * (1 + k) * (p.flat ? .35 : 1), 0, 0, 7); x.stroke(); x.globalAlpha = 1; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const s = Math.max(1, p.s * (1 - k * .7)); x.fillStyle = p.c; x.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
    this.parts = this.parts.filter(p => p.t < p.m);
    for (const q of this.txt) { q.t += dt; x.globalAlpha = clamp(2.6 - q.t * 2.6, 0, 1); this.label(q.s, q.x, q.y - q.t * 24, q.z, q.c); } this.txt = this.txt.filter(q => q.t < 1); x.globalAlpha = 1;
    if (g.mod.cuerda && g.flow < .6 && g.state === 'play') { x.fillStyle = `rgba(110,150,255,${.16 * (.6 - g.flow)})`; x.fillRect(0, -10, W, H + 20); } if (g.mod.bandera && g.state !== 'win') this.dark(g, a);
    if (this.flash > 0) { x.fillStyle = `rgba(255,70,60,${this.flash * .38})`; x.fillRect(0, -10, W, H + 20); }
    const wd = g.gale(); if (wd) { x.fillStyle = '#eafcff'; x.globalAlpha = Math.min(.55, Math.abs(wd) / 90); for (let i = 0; i < 34; i++) { const q = ((i * 97 + t * wd * 7) % 660 + 660) % 660 - 10; x.fillRect(q, 30 + i * 53 % 280, 12 + i % 4 * 6, 1); } x.globalAlpha = 1; }
    if (g.st.theme === 'polar') { x.fillStyle = '#fff'; x.globalAlpha = .5; for (let i = 0; i < 26; i++) { const v = (i * 41 + t * (16 + i % 5 * 6)) % 310; x.fillRect(((i * 83 + Math.sin(t + i) * 9 + t * wd) % 640 + 640) % 640, 16 + v, i % 4 ? 1 : 2, i % 4 ? 1 : 2); } x.globalAlpha = 1; }
    this.fl = false; x.setTransform(S, 0, 0, S, 0, 0); if (!demo) this.hud(g, t, dt);
  }
  // Botín: cápsula con el color de su rareza; las que duran la run llevan un haz de luz.
  loot(i, X, Y, t) {
    const x = this.x, R = i.k !== 'skill', c = i.k === 'tes' ? TES_C : R ? RELIC_C : RARITY[i.rar].c; x.drawImage(glowOf(c), X - 24, Y - 24, 48, 48);
    if (i.run || R) { x.globalAlpha = .22 + Math.sin(t * 6) * .08; x.fillStyle = c; x.fillRect(X - 5, Y - 90, 10, 90); x.fillRect(X - 2, Y - 90, 4, 90); x.globalAlpha = 1; }
    x.fillStyle = OUT; x.fillRect(X - 9, Y - 7, 18, 14); x.fillRect(X - 7, Y - 9, 14, 18); x.fillStyle = c; x.fillRect(X - 8, Y - 6, 16, 12); x.fillRect(X - 6, Y - 8, 12, 16); x.fillStyle = '#2a1a38'; x.fillRect(X - 6.5, Y - 6.5, 13, 13); x.drawImage(ART.icons[R ? perkIcon(i.id) : SKILLS[i.id].icon], X - 5.5, Y - 5.5, 11, 11);
  }
  // Púas, pesos, abrojos, esquirlas y dardos de los objetos.
  trap(g, m, a, t) {
    if (!FLY[m.k] && !!m.fl !== g.gflip) { this.x.globalAlpha = .5; const f = this.fl; this.fl = false; this.inv(() => this.trap(g, { ...m, fl: g.gflip ? 1 : 0 }, a, t)); this.fl = f; this.x.globalAlpha = 1; return; }
    const x = this.x, X = lerp(m.ox, m.x, a), Y = lerp(m.oy, m.y, a), c = CHARS[g.players[m.p].cid].tint; if (['puas', 'abrojo', 'huella', 'flota', 'torreta'].includes(m.k) && m.t < 1.2 && Math.sin(t * 30) > .3) return;
    if (m.k === 'puas' || m.k === 'abrojo' || m.k === 'caida') { const u = m.k === 'abrojo' ? -1 : 1, H = u > 0 ? 11 : 7; for (const [q, k] of [[1, OUT], [0, '#dfe6f2']]) { x.fillStyle = k; for (const d of [-7, 0, 7]) for (let i = 0; i < H + q; i++) { const w = Math.max(1, (1 - i / H) * 3.2) + q; x.fillRect(X + d - w, Y + u * (i + 2) - (u < 0 ? 1 : 0), w * 2, 1); } } x.fillStyle = OUT; x.fillRect(X - 12, u > 0 ? Y - 1 : Y - 4, 24, 5); x.fillStyle = c; x.fillRect(X - 11, u > 0 ? Y : Y - 3, 22, 3); return; }
    if (m.k === 'huella' || m.k === 'flota') { const f = m.k === 'flota', v = f ? Y + Math.sin(t * 4 + X) * 1.5 : Y - 6; x.drawImage(glowOf(RELIC_C), X - 17, v - 17, 34, 34); const S = (q, k) => { x.fillStyle = k; for (const [w, h] of [[2, 7], [7, 2], [4, 4]]) x.fillRect(X - w - q, v - h - q, (w + q) * 2, (h + q) * 2); }; S(1, OUT); S(0, RELIC_C); x.fillStyle = '#fff'; x.fillRect(X - 2, v - 2, 4, 4); if (!f) { x.fillStyle = c; x.fillRect(X - 9, Y - 1, 18, 2); } return; }
    if (m.k === 'torreta') { x.fillStyle = OUT; x.fillRect(X - 11, Y - 7, 22, 7); x.fillRect(X - 7, Y - 17, 14, 12); x.fillRect(X - 4, Y - 24, 8, 9); x.fillStyle = '#5b647a'; x.fillRect(X - 10, Y - 6, 20, 5); x.fillStyle = c; x.fillRect(X - 6, Y - 16, 12, 10); x.fillStyle = '#dfe6f2'; x.fillRect(X - 3, Y - 23, 6, 8); x.fillStyle = '#ffe27a'; x.fillRect(X - 6, Y - 9, 12 * clamp(m.t / 6, 0, 1), 2); return; }
    if (m.k === 'mortero') { disc(x, X | 0, Y | 0, 6, OUT); disc(x, X | 0, Y | 0, 5, '#5b647a'); x.fillStyle = '#c9d2e0'; x.fillRect(X - 3, Y - 3, 2, 3); x.fillStyle = c; x.fillRect(X - 1, Y + 1, 3, 2); return; }
    if (m.k === 'arpon') { x.save(); x.translate(X, Y); x.rotate(Math.atan2(m.vy, m.vx)); for (const [k, q] of [[OUT, 1], ['#c9d2e0', 0]]) { x.fillStyle = k; x.fillRect(-14 - q, -1 - q, 18 + q * 2, 2 + q * 2); x.fillRect(3 - q, -4 - q, 3 + q * 2, 8 + q * 2); x.fillRect(6 - q, -2.5 - q, 4 + q * 2, 5 + q * 2); x.fillRect(10 - q, -1 - q, 3 + q * 2, 2 + q * 2); } x.fillStyle = c; x.fillRect(-14, -1, 7, 2); x.restore(); return; }
    if (m.k === 'bomba') { disc(x, X | 0, Y | 0, 7, OUT); disc(x, X | 0, Y | 0, 6, '#3a3350'); x.fillStyle = '#8a94aa'; x.fillRect(X - 4, Y - 4, 3, 3); x.fillStyle = c; x.fillRect(X - 2, Y - 9, 4, 3); x.fillStyle = Math.sin(t * 40) > 0 ? '#fff' : '#ffd34d'; x.fillRect(X - 1, Y - 13, 3, 4); return; }
    if (m.k === 'plomo') { disc(x, X | 0, Y | 0, 7, OUT); disc(x, X | 0, Y | 0, 6, '#8a94aa'); x.fillStyle = '#dfe6f2'; x.fillRect(X - 4, Y - 4, 3, 4); x.fillStyle = OUT; x.fillRect(X - 3, Y - 10, 6, 4); x.fillStyle = c; x.fillRect(X - 2, Y - 9, 4, 3); return; }
    const L = Math.hypot(m.vx, m.vy) || 1, ux = m.vx / L, uy = m.vy / L; for (const [w, k, l] of [[6, OUT, 8], [3, '#ffe27a', 7], [1, '#fff', 5]]) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.moveTo(X - ux * l, Y - uy * l); x.lineTo(X + ux * l, Y + uy * l); x.stroke(); }
  }
  hook(h, a, t) {
    if (h.dn && !h.bm) { const x = this.x, f = this.fl; x.save(); x.translate(0, lerp(h.oy, h.y, a) + lerp(h.ob ?? h.b, h.b, a)); x.scale(1, -1); this.hook({ ...h, dn: 0 }, a, t); x.restore(); this.fl = f; return; }
    if (h.bm) { const x = this.x, c = CHARS[g_cid(h.p)]?.tint || '#fff'; x.save(); x.translate(lerp(h.ox, h.x, a), lerp(h.oy, h.y, a) + 4); x.rotate(t * 16 * (h.bm > 1 ? -1 : 1)); for (const [q, k] of [[1, OUT], [0, '#ffe27a']]) { x.fillStyle = k; x.fillRect(-1.5 - q, -9 - q, 3 + q * 2, 17 + q * 2); x.fillRect(-9 - q, 5 - q, 18 + q * 2, 3 + q * 2); x.fillRect(-9 - q, 0 - q, 3 + q * 2, 6 + q * 2); x.fillRect(6 - q, 0 - q, 3 + q * 2, 6 + q * 2); } x.fillStyle = c; x.fillRect(-4, -5, 8, 2); x.restore(); return; }
    const x = this.x, X = lerp(h.ox, h.x, a), Y = lerp(h.oy, h.y, h.stuck === undefined ? a : 1);
    if (h.lo) { const A = Math.min(X, h.x0), L = Math.abs(X - h.x0), c = CHARS[g_cid(h.p)]?.tint || '#fff'; x.fillStyle = OUT; x.fillRect(A, h.y - 2, L, 5); for (let i = 0; i < L; i += 3) { x.fillStyle = (i / 3 | 0) % 2 ? c : '#fff'; x.fillRect(A + i, h.y - ((i / 3 | 0) % 2), 3, 2); } x.fillStyle = OUT; x.fillRect(X - 5, h.y - 6, 10, 11); x.fillStyle = '#ffe27a'; x.fillRect(X - 4, h.y - 1, 8, 2); x.fillRect(X + h.lo * 2 - 1, h.y - 5, 2, 9); return; }
    if (h.bul) { x.fillStyle = OUT; x.fillRect(X - 2, Y - 1, 4, 10); x.fillStyle = '#ffe27a'; x.fillRect(X - 1, Y, 2, 8); return; }
    const c = CHARS[g_cid(h.p)]?.tint || '#fff', w = h.big ? 3 : 2, E = lerp(h.ob ?? h.b, h.b, a);
    x.fillStyle = OUT; x.fillRect(X - w - .5, Y + 6, w * 2 + 1, Math.max(0, E - Y - 6)); for (let y = Y + 6, i = 0; y < E; y += 3, i++) { const l = Math.min(3, E - y), o = [-1, 0, 1, 0][i % 4] * (w - 1); x.fillStyle = c; x.fillRect(X - 1.5 + o, y, 3, l); x.fillStyle = '#fff'; x.fillRect(X - .5 - o, y, 1, l); }
    x.fillStyle = OUT; x.fillRect(X - 5, E - 5, 10, 5); x.fillStyle = '#6d68a3'; x.fillRect(X - 4, E - 4, 8, 3); x.fillStyle = c; x.fillRect(X - 1.5, E - 4, 3, 3);
    const G = h.big ? '#dfe6f2' : '#ffe27a'; for (const [k, q] of [[OUT, 1], [G, 0]]) { x.fillStyle = k; x.fillRect(X - 1 - q, Y - q, 2 + q * 2, 9 + q * 2); x.fillRect(X - 5 - q, Y + 5 - q, 10 + q * 2, 2 + q * 2); x.fillRect(X - 6 - q, Y + 1 - q, 2 + q * 2, 5 + q * 2); x.fillRect(X + 4 - q, Y + 1 - q, 2 + q * 2, 5 + q * 2); }
    if (h.stuck !== undefined && h.stuck < .4 && Math.sin(t * 40) > 0) { x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(X - 1, Y, 2, E - Y); }
  }
  // Refuerzo de una bola: su cubierta si aún la tiene, la mecha si es explosiva y el rebrote de las corazas.
  shell(b, X, Y, sx, sy, t) {
    const x = this.x, k = b.rf || (b.arm ? 1 : 0), r = b.r; if (!k || b.boss) return;
    if (b.arm || k === 4) { const M = (k === 2 && b.arm === 1 ? ART.goma1 : ART.refs[k === 3 && b.kin ? 5 : k])[b.size], up = k === 4 ? 5 : 0; x.drawImage(M, X - M.width * sx / 2, Y + r + 2.5 - M.height * sy, M.width * sx, M.height * sy); if (up) { const s = Math.sin(t * 26 + b.id) > 0 ? 3 : 2; x.fillStyle = '#ffd34d'; x.fillRect(X - s / 2 - 1, Y - r - 9, s + 2, s); x.fillStyle = '#fff'; x.fillRect(X - .5, Y - r - 9, 1.5, 1.5); } }
    else if (b.rg > 0) { x.strokeStyle = b.kin ? '#ff8f7a' : '#b795ff'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, r + 2, -1.57, -1.57 + (1 - b.rg / REGROW) * 6.283); x.stroke(); }
    else if (b.hot) { x.strokeStyle = 'rgba(255,111,176,.8)'; x.lineWidth = 1.5; x.beginPath(); x.arc(X, Y, r + 1.5, 0, 7); x.stroke(); }
  }
  // Mira: por dónde subiría la cadena si dispararas ahora.
  aim(g, p, a, t) {
    const x = this.x, X = clamp(lerp(p.ox, p.x, a) + p.face * 4, LEFT + 1, RIGHT - 1), Y = lerp(p.oy, p.y, a) - 24; x.globalAlpha = .55; x.fillStyle = '#ff5d47';
    if (p.sk.rastrero && p.crouch) { for (let i = (t * 40 | 0) % 8; i < 224; i += 8) x.fillRect(X + p.face * i, Y + 18, 4, 1); x.globalAlpha = 1; return; }
    let top = CEIL; for (const o of g.dyn) if (X > o.x && X < o.x + o.w && o.y + o.h <= Y && o.y + o.h > top) top = o.y + o.h; for (let y = Y - (t * 40 | 0) % 8; y > top; y -= 8) x.fillRect(X - .5, y - 4, 1, 4); x.fillRect(X - 4, top, 8, 1); x.globalAlpha = 1;
  }
  // Balas y anclas de El Almirante: primero la marca en el suelo, después el golpe.
  shot(g, s, a, t) {
    if (s.k !== 'bala' && s.k !== 'ancla') return this.shot2(g, s, a, t);
    const x = this.x, X = s.x, Y = lerp(s.oy, s.y, a), big = s.k === 'ancla', w = big ? 20 : 7, f = big ? FLOOR : g.floorAt(X, CEIL + 20), blink = .5 + Math.sin(t * (s.t > .4 ? 14 : 30)) * .5;
    if (s.t > 0 || !big) { const near = clamp(1 - s.t, 0, 1); x.fillStyle = '#ff3b5c'; x.globalAlpha = .1 + near * .1 + blink * .08; x.fillRect(X - w, CEIL, w * 2, f - CEIL); x.globalAlpha = .6 + blink * .4; if (big) x.fillRect(X - w, f - 4, w * 2, 4); else { x.lineWidth = 2; x.strokeStyle = '#ff3b5c'; x.beginPath(); x.ellipse(X, f - 2, BLAST * (.5 + near * .5), 5, 0, 0, 7); x.stroke(); x.fillRect(X - 2, f - 4, 4, 4); } x.globalAlpha = 1; if (s.t > 0) return; }
    if (!big) { disc(x, X | 0, Y | 0, 7, OUT); disc(x, X | 0, Y | 0, 6, '#4a5068'); disc(x, (X | 0) - 2, (Y | 0) - 2, 2, '#c9d2e0'); x.fillStyle = '#ff9b3d'; x.fillRect(X - 2, Y - 13, 4, 5); x.fillStyle = '#ffd34d'; x.fillRect(X - 1, Y - 17, 2, 5); return; }
    for (let y = CEIL, i = 0; y < Y - 32; y += 7, i++) { x.fillStyle = OUT; x.fillRect(X - 4, y, 8, 8); x.fillStyle = i % 2 ? '#8a94aa' : '#dfe6f2'; x.fillRect(X - (i % 2 ? 1 : 3), y + 1, i % 2 ? 2 : 6, 6); }
    const P = (c, q) => { x.fillStyle = c; x.fillRect(X - 3 - q, Y - 32 - q, 6 + q * 2, 28 + q * 2); x.fillRect(X - 11 - q, Y - 26 - q, 22 + q * 2, 4 + q * 2); x.fillRect(X - 18 - q, Y - 8 - q, 36 + q * 2, 6 + q * 2); for (const d of [-1, 1]) x.fillRect(X + d * 17 - 3 - q, Y - 17 - q, 6 + q * 2, 13 + q * 2); }; P(OUT, 1); P('#6f93c2', 0); x.fillStyle = '#b0cbe8'; x.fillRect(X - 3, Y - 32, 2, 26); x.fillRect(X - 18, Y - 8, 36, 1);
  }
  // Pulso de El Núcleo: una carga eléctrica que corre por el suelo. Antes de salir se ve cómo se junta la energía.
  pulse(s, X, t) {
    const x = this.x, d = Math.sign(s.vx), Y = FLOOR - 6;
    if (s.t > 0) { const k = clamp(1.3 - s.t, 0, 1.3) / 1.3; x.globalAlpha = .5 + k * .5; x.drawImage(glowOf('#c07cf7'), X - 26 - k * 14, Y - 26 - k * 14, 52 + k * 28, 52 + k * 28); x.globalAlpha = 1; for (let i = 0; i < 6; i++) { const u = 1 - (t * 1.6 + i / 6) % 1, a = i * 1.05 + t; x.fillStyle = i % 2 ? '#5fe0ff' : '#ff9be0'; x.fillRect(X + Math.cos(a) * u * 34 - 1, Y - Math.abs(Math.sin(a)) * u * 30 - 1, 3, 3); } disc(x, X | 0, Y | 0, 2 + k * 4 | 0, '#fff'); x.fillStyle = '#ff3b5c'; x.globalAlpha = .6 + Math.sin(t * 24) * .4; for (let i = 0; i < 3; i++) x.fillRect(X + d * (14 + i * 9) - 2, FLOOR - 4, 4, 4); x.globalAlpha = 1; return; }
    x.drawImage(glowOf('#c07cf7'), X - 28, Y - 26, 56, 46); x.fillStyle = 'rgba(192,124,247,.5)'; for (let i = 1; i < 6; i++) x.fillRect(X - d * i * 9 - 3, FLOOR - 3 - (i + (t * 20 | 0)) % 3, 6 - i * .7, 3);
    x.lineJoin = 'round'; for (const [c, w, q] of [['#c07cf7', 3, 0], ['#5fe0ff', 1.5, 2]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 6; i++) { const u = i / 6 * 3.14; x.lineTo(X + Math.cos(u) * 11, FLOOR - Math.sin(u) * 14 + Math.sin(t * 47 + i * 5 + q) * 2.4); } x.stroke(); }
    disc(x, X | 0, Y | 0, 5, '#ff9be0'); disc(x, X | 0, Y | 0, 3, '#fff');
  }
  // Trozo que cae derecho: cascote, escoria, terrón o carámbano según el mundo.
  chunk(g, s, X, Y, t, blink) {
    const x = this.x, c = DEB[g.st.theme] || DEB.puerto, ice = g.st.theme === 'polar', f = g.floorAt(X, Math.max(s.y, CEIL + 20)); if (s.t > 1.3) return;
    x.fillStyle = '#ff3b5c'; x.globalAlpha = .08 + clamp(1 - Math.max(0, s.t), 0, 1) * .1 + blink * .05; x.fillRect(X - 5, Y, 10, f - Y); x.globalAlpha = .55 + blink * .4; x.fillRect(X - 9, f - 3, 18, 3); x.globalAlpha = 1; const q = s.t > 0 ? Math.round(Math.sin(t * 60)) : 0, u = Math.round(X) + q, v = Math.round(Y);
    if (ice) { for (const [k, o] of [[OUT, 1], [c[1], 0]]) { x.fillStyle = k; for (let i = 0; i < 18; i++) { const w = Math.max(.5, (1 - i / 18) * 5) + o; x.fillRect(u - w, v - 10 + i, w * 2, 1 + o); } } x.fillStyle = c[2]; x.fillRect(u - 3, v - 9, 2, 9); return; }
    for (const [k, o] of [[OUT, 1], [c[1], 0]]) { x.fillStyle = k; x.fillRect(u - 5 - o, v - 5 - o, 10 + o * 2, 9 + o * 2); x.fillRect(u - 3 - o, v - 7 - o, 7 + o * 2, 13 + o * 2); } x.fillStyle = c[2]; x.fillRect(u - 4, v - 5, 4, 3); x.fillStyle = c[0]; x.fillRect(u - 1, v + 2, 5, 2);
  }
  // Barrido de luz de La Reina: antes de salir se ilumina la franja que va a cortar y una flecha marca hacia dónde va.
  blade(s, X, t, blink) {
    const x = this.x, y = s.st ? CEIL : FLOOR - 13, h = s.st ? FLOOR - 15 - CEIL : 13, d = Math.sign(s.vx);
    if (s.t > 0) { if (s.t > 1.1) return; x.fillStyle = '#ffd34d'; x.globalAlpha = .07 + blink * .07; x.fillRect(LEFT, y, RIGHT - LEFT, h); x.globalAlpha = .5 + blink * .5; x.fillRect(LEFT, s.st ? y + h - 2 : y, RIGHT - LEFT, 2); x.fillRect(X - 3, y, 6, h); x.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const u = X + d * (14 + i * 11 + (t * 30) % 11), v = s.st ? 205 : FLOOR - 7; for (let k = 0; k < 5; k++) x.fillRect(u + d * k, v - 5 + k, 2, (5 - k) * 2); } x.globalAlpha = 1; return; }
    x.globalAlpha = .16; x.fillStyle = '#ffd34d'; x.fillRect(d > 0 ? X - 46 : X, y, 46, h); x.globalAlpha = .3; x.fillRect(d > 0 ? X - 20 : X, y, 20, h); x.globalAlpha = 1;
    for (const [c, w] of [[OUT, 6], ['#f0b83c', 5], ['#fff6c8', 3], ['#ffffff', 1]]) { x.fillStyle = c; x.fillRect(X - w, y, w * 2, h); } x.fillStyle = '#ffd34d'; for (let v = y + (t * 90 | 0) % 14; v < y + h - 4; v += 14) x.fillRect(X + d * 5 - 2, v, 4, 4);
  }
  // Pico de hielo: el suelo se resquebraja, brota y se hunde.
  spike(s, X, t, blink) {
    const x = this.x, F = s.y; if (s.t > 0) { if (s.t > 1.1) return; x.fillStyle = '#ff3b5c'; x.globalAlpha = .55 + blink * .45; x.fillRect(X - 10, F - 3, 20, 3); x.globalAlpha = .1 + blink * .08; x.fillRect(X - 9, F - 22, 18, 22); x.globalAlpha = 1; x.fillStyle = '#eafcff'; for (let i = 0; i < 3; i++) x.fillRect(X - 7 + i * 6, F - 4 - (t * 40 + i * 5) % 9, 2, 2); return; }
    const k = clamp((.4 - s.v) * 16, 0, 1) * clamp(s.v * 7, 0, 1), H = 23 * k; for (const [c, o] of [[OUT, 1], ['#8fd6f5', 0]]) { x.fillStyle = c; for (const [a, h, w0] of [[-7, .55, 4], [7, .6, 4], [0, 1, 6]]) for (let i = 0; i < H * h; i++) { const w = Math.max(.5, (1 - i / (H * h)) * w0) + o; x.fillRect(X + a - w, F - i - 1 - o, w * 2, 1 + o); } } x.fillStyle = '#fff'; x.fillRect(X - 2, F - H * .7, 2, H * .6);
  }
  // Aguijones y miel de La Colmena, rayos de El Núcleo y escarcha de la base polar.
  shot2(g, s, a, t) {
    const x = this.x, X = lerp(s.ox, s.x, a), Y = lerp(s.oy, s.y, a), blink = .5 + Math.sin(t * (s.t > .4 ? 14 : 30)) * .5;
    const cold = g.st.theme === 'polar'; if (s.k === 'aguijon') { x.save(); x.translate(X, Y); x.rotate(Math.atan2(s.v, s.vx)); if (cold) { for (const [c, q] of [[OUT, 1], ['#8fd6f5', 0]]) { x.fillStyle = c; x.fillRect(-7 - q, -3 - q, 7 + q * 2, 6 + q * 2); x.fillRect(0 - q, -2 - q, 5 + q * 2, 4 + q * 2); x.fillRect(5 - q, -1 - q, 4 + q * 2, 2 + q * 2); } x.fillStyle = '#fff'; x.fillRect(-6, -2, 9, 1.5); x.restore(); return; } for (const [c, q] of [[OUT, 1], ['#ffd34d', 0]]) { x.fillStyle = c; x.fillRect(-8 - q, -2.5 - q, 10 + q * 2, 5 + q * 2); x.fillRect(2 - q, -1.5 - q, 5 + q * 2, 3 + q * 2); } x.fillStyle = '#3a1c10'; x.fillRect(-5, -2.5, 2, 5); x.fillRect(-1, -2.5, 2, 5); x.fillStyle = '#fff'; x.fillRect(5, -1, 3, 2); x.restore(); return; }
    if (s.k === 'onda') return this.pulse(s, X, t); if (s.k === 'filo') return this.blade(s, X, t, blink);
    if (s.k === 'trozo') return this.chunk(g, s, X, Y, t, blink); if (s.k === 'pico') return this.spike(s, X, t, blink);
    const f = g.floorAt(s.x, CEIL + 20);
    if (s.k === 'miel') {
      if (s.t > 0) { x.fillStyle = '#ffb52e'; x.globalAlpha = .1 + blink * .08; x.fillRect(X - 17, CEIL, 34, f - CEIL); x.globalAlpha = .55 + blink * .4; x.fillRect(X - 19, f - 3, 38, 3); x.globalAlpha = 1; return; }
      if (!s.st) { disc(x, X | 0, Y | 0, 7, OUT); disc(x, X | 0, Y | 0, 6, '#f0a020'); disc(x, (X | 0) - 2, (Y | 0) - 2, 2, '#ffe9a0'); x.fillStyle = '#f0a020'; x.fillRect(X - 2, Y - 12, 4, 7); return; }
      if (s.v < .7 && blink > .6) x.globalAlpha = .4; x.fillStyle = OUT; x.fillRect(X - 20, s.y - 5, 40, 5); x.fillStyle = '#f0a020'; x.fillRect(X - 19, s.y - 4, 38, 4); x.fillStyle = '#ffd34d'; x.fillRect(X - 15, s.y - 4, 30, 1.5); for (const [o, q] of [[-10, 0], [2, .4], [11, .7]]) { const u = (t * 1.3 + q) % 1; x.fillStyle = '#ffe9a0'; x.fillRect(X + o, s.y - 4 - u * 5, 3, 3); } x.globalAlpha = 1; return;
    }
    if (s.t > 0) { if (s.t > 1.2) return; x.fillStyle = '#ff3b5c'; x.globalAlpha = .12 + clamp(1 - s.t, 0, 1) * .12 + blink * .08; x.fillRect(X - 10, CEIL, 20, f - CEIL); x.globalAlpha = .6 + blink * .4; x.fillRect(X - 10, f - 4, 20, 4); x.fillRect(X - 1, CEIL, 2, f - CEIL); x.globalAlpha = 1; return; }
    const w = clamp(s.v / .4, 0, 1); for (const [c, q] of cold ? [['#5fb8f0', 13], ['#b4ecff', 9], ['#ffffff', 5]] : [['#c07cf7', 13], ['#ff9be0', 9], ['#ffffff', 5]]) { x.fillStyle = c; x.globalAlpha = q > 10 ? .55 : 1; x.fillRect(X - q * w, CEIL, q * 2 * w, f - CEIL); } x.globalAlpha = 1; x.fillStyle = cold ? '#b4ecff' : '#ff9be0'; x.fillRect(X - 17 * w, f - 5, 34 * w, 5);
  }
  // Lo que acompaña a cada jefe y anuncia su próximo golpe.
  stage(g, b, a, t) {
    if (b.boss === 'reina' && b.mode === 0 && b.tele) { const x = this.x, X = lerp(b.ox, b.x, a); x.globalAlpha = .26 + Math.sin(t * 26) * .12; x.fillStyle = '#ff3b5c'; x.fillRect(X - b.r, b.y + b.r, b.r * 2, FLOOR - b.y - b.r); x.globalAlpha = .9; x.fillRect(X - b.r, FLOOR - 4, b.r * 2, 4); x.globalAlpha = 1; }
    if (b.boss === 'reina' && b.hid) { // mira desde el trono mientras pelea su corte
      const x = this.x, A = ART.balls.reina, k = .62, w = A.c.width * k, h = A.c.height * k, y = 78 + Math.sin(t * 1.4) * 3, on = g.shots.some(s => s.k === 'filo' && s.t > 0); x.globalAlpha = on ? 1 : .5; x.drawImage(glowOf('#f0b83c'), 250, y - 70, 140, 140); x.globalAlpha = on ? .95 : .5; x.drawImage(A.c, 320 - w / 2, y - h / 2, w, h); x.globalAlpha = 1; for (const o of g.balls) if (o.esb && o.cool > .6) { x.strokeStyle = `rgba(255,47,94,${(o.cool - .6) * 1.2})`; x.lineWidth = 3; x.beginPath(); x.moveTo(320, y); x.lineTo(o.x, o.y); x.stroke(); } return;
    }
    if (b.esb) { const x = this.x, X = lerp(b.ox, b.x, a), Y = lerp(b.oy, b.y, a); for (let i = 0; i < 6; i++) { const u = (t * .55 + i / 6) % 1, q = Math.sin(i * 2.4) * b.r * .6 + Math.sin(t * 2 + i) * 4; x.globalAlpha = (1 - u) * .5; x.fillStyle = i % 2 ? '#3a3350' : '#5a4f6c'; const s = 4 + u * 7; x.fillRect(X + q - s / 2, Y - b.r * .5 - u * 40 - s / 2, s, s); } x.globalAlpha = 1; for (let i = 0; i < 3; i++) if (Math.sin(t * (17 + i * 5) + i * 2 + b.id) > .75) { const q = i * 2.3 + (t * 3 | 0); x.fillStyle = i % 2 ? '#fff6c8' : '#ffb347'; x.fillRect(X + Math.cos(q) * b.r * 1.05, Y + Math.sin(q) * b.r * 1.05, 4, 2); x.fillRect(X + Math.cos(q) * b.r * 1.05 + 1, Y + Math.sin(q) * b.r * 1.05 - 1, 2, 4); } }
    const x = this.x, X = lerp(b.ox, b.x, a), Y = lerp(b.oy, b.y, a), chain = (x0, y0, x1, y1, c) => { const n = Math.hypot(x1 - x0, y1 - y0) / 6 | 0; for (let i = 0; i < n; i++) { const u = i / n, q = lerp(x0, x1, u), v = lerp(y0, y1, u); x.fillStyle = OUT; x.fillRect(q - 2.5, v - 1, 5, 6); x.fillStyle = i % 2 ? c : '#f3ead8'; x.fillRect(q - 1.5, v, 3, 4); } };
    if (b.boss === 'globo') { const q = Math.sin(t * 1.6) * 1.5; if (!b.esb) x.drawImage(ART.nave, Math.round(X - 75), Math.round(Y - 62 + q)); if (b.mode === 1) for (const s of g.shots) if (s.k === 'ancla' && !(s.t > 0)) { x.strokeStyle = 'rgba(223,230,242,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, Y + 34); x.quadraticCurveTo((X + s.x) / 2, CEIL + 10, s.x, CEIL); x.stroke(); } }
    const warn = (l, w, top = CEIL) => { x.globalAlpha = .2 + Math.sin(t * 26) * .1; x.fillStyle = '#ff3b5c'; x.fillRect(l, top, w, FLOOR - top); x.globalAlpha = .9; x.fillRect(l, FLOOR - 4, w, 4); x.globalAlpha = 1; };
    if (b.boss === 'yunque') { chain(X, CEIL, X, Y - b.r - 6, '#8a94aa'); if (b.mode === 0 && b.tele) warn(X - b.r, b.r * 2, Y + b.r); }
    if (['morsa', 'coloso'].includes(b.boss) && b.mode === 1) warn(X - b.r, b.r * 2, Y + b.r);
    if (b.boss === 'morsa' && (b.mode === 4 || b.mode === 3 && b.mt > 0)) for (let i = 0; i < 3; i++) { const u = t * 4 + i * 2.1; x.drawImage(ART.icons.star, X + Math.cos(u) * 26 - 5, Y - b.r - 8 + Math.sin(u) * 5, 11, 10); }
    if (b.boss === 'nevisca') { const k = b.mode === 1 ? 18 : 9; for (let i = 0; i < k; i++) { const u = t * (b.mode === 1 ? 5 : 2) + i * 6.283 / k, q = b.r + 9 + i % 3 * 5; x.fillStyle = i % 2 ? '#fff' : '#abd0ee'; x.fillRect(X + Math.cos(u) * q - 1, Y + Math.sin(u) * q * .55, 3, 2); } }
    if (b.boss === 'coloso' && b.mode === 3) { x.drawImage(glowOf('#ff5d8a'), X - 60, Y - 60, 120, 120); }
    if (b.boss === 'nucleo' && b.q && g.diff.onda && !b.mode && (b.hid2 || 0) % 3 === 0) { x.globalAlpha = .6 + Math.sin(t * 18) * .3; x.drawImage(glowOf('#ff9be0'), X - 66, Y - 66, 132, 132); x.globalAlpha = 1; for (let i = 0; i < 8; i++) { const u = 1 - (t * 1.4 + i / 8) % 1, q = i * .785 + t, v = b.r + u * 30; x.fillStyle = i % 2 ? '#5fe0ff' : '#ff9be0'; x.fillRect(X + Math.cos(q) * v - 1, Y + Math.sin(q) * v - 1, 3, 3); } }
    if (b.boss === 'origen' && b.mode === 4 && b.tele) warn(X - b.r, b.r * 2, Y + b.r);
    if (b.boss === 'cerebro' && b.mode === 1 && b.mt > 0) { x.globalAlpha = .35; x.drawImage(glowOf('#ff6fd0'), X - 60, Y - 60, 120, 120); x.globalAlpha = 1; }
    if (b.boss === 'grua') { x.fillStyle = OUT; x.fillRect(LEFT, CEIL + 4, RIGHT - LEFT, 7); x.fillStyle = '#ffa04a'; x.fillRect(LEFT, CEIL + 5, RIGHT - LEFT, 2); x.fillStyle = '#7a3a1c'; x.fillRect(LEFT, CEIL + 7, RIGHT - LEFT, 3); for (const d of [-9, 6]) { x.fillStyle = OUT; x.fillRect(X + d - 1, CEIL + 10, 5, Y - b.r - CEIL - 8); x.fillStyle = '#8a94aa'; x.fillRect(X + d, CEIL + 10, 3, Y - b.r - CEIL - 9); } }
    if (b.boss === 'matriz') for (const s of [-1, 1]) { x.fillStyle = OUT; x.fillRect(X + s * 20 - 5, CEIL, 10, Math.max(0, Y - 24 - CEIL)); x.fillStyle = '#56617d'; x.fillRect(X + s * 20 - 4, CEIL, 8, Math.max(0, Y - 24 - CEIL)); x.fillStyle = '#bcc8dc'; x.fillRect(X + s * 20 - 4, CEIL, 2, Math.max(0, Y - 24 - CEIL)); }
    if (b.boss === 'flor') { if (b.hid) { if (b.mt < 1.1) { x.globalAlpha = .5 + Math.sin(t * 20) * .3; x.fillStyle = '#ff6f74'; x.fillRect(X - 24, CEIL, 48, 5); x.globalAlpha = 1; for (let i = 0; i < 5; i++) { x.fillStyle = '#8fe046'; x.fillRect(X - 20 + i * 9, CEIL + 4 + (t * 50 + i * 17) % 34, 2, 3); } } } else for (let v = CEIL, i = 0; v < Y - b.r + 6; v += 6, i++) { const q = Math.sin(v / 17 + t * 1.5) * 3; x.fillStyle = OUT; x.fillRect(X + q - 5, v, 10, 7); x.fillStyle = i % 2 ? '#3b8c26' : '#6cc22f'; x.fillRect(X + q - 4, v, 8, 6); if (i % 5 === 2) { x.fillStyle = '#9fe046'; x.fillRect(X + q + (i % 2 ? 4 : -10), v, 6, 3); } } }
    if (b.boss === 'gusano' && b.hid) { const k = b.tele ? 1 : .55, n = b.tele ? 7 : 4; x.fillStyle = OUT; x.fillRect(X - 26 * k, FLOOR - 7 * k, 52 * k, 7 * k + 1); x.fillStyle = '#b8732e'; x.fillRect(X - 24 * k, FLOOR - 5 * k, 48 * k, 5 * k); x.fillStyle = '#ffd58a'; for (let i = 0; i < n; i++) x.fillRect(X - 22 * k + i * 44 * k / n, FLOOR - 6 - (t * 60 + i * 23) % (b.tele ? 26 : 10), 3, 3); if (b.tele) warn(X - b.r, b.r * 2, 150); }
    if (b.boss === 'gusano' && !b.hid) for (let i = 5; i; i--) { const q = Math.min(FLOOR + 10, Y + i * 19); if (q < FLOOR + 6) { const w = 23 - i * 1.5; disc(x, X - b.vx * i * .035 | 0, q | 0, w + 1 | 0, OUT); disc(x, X - b.vx * i * .035 | 0, q | 0, w | 0, i % 2 ? '#b8732e' : '#e0a04a'); } }
    if (b.boss === 'ancla') { chain(X, CEIL, X, Y - b.r - 6, '#8a94aa'); if (b.mode === 0 && b.tele) { x.globalAlpha = .2 + Math.sin(t * 26) * .1; x.fillStyle = '#ff5d47'; x.fillRect(X - b.r, Y + b.r, b.r * 2, FLOOR - Y - b.r); x.globalAlpha = 1; } }
    if (b.boss === 'geoda' && b.mode === 1) { x.globalAlpha = .16 + Math.sin(t * 24) * .08; x.fillStyle = '#ff3b5c'; x.fillRect(LEFT, 242, RIGHT - LEFT, 68); x.globalAlpha = .9; const d = X > 320 ? -1 : 1; for (const o of [0, 1, 2]) { const q = X + d * (54 + o * 24 + (t * 60 % 24)); x.beginPath(); x.moveTo(q + d * 10, 276); x.lineTo(q, 264); x.lineTo(q, 288); x.fill(); } x.globalAlpha = 1; }
    if (b.boss === 'pendulo') { chain(320, CEIL, X, Y - b.r, '#d0962f'); disc(x, 320, CEIL + 3, 6, OUT); disc(x, 320, CEIL + 3, 5, '#f0be52'); }
    if (b.boss === 'cometa' && b.hid) { const L = b.x < 0, q = L ? 14 : 626, d = L ? 1 : -1; if (Math.sin(t * 16) > -.4) { x.globalAlpha = .16; x.fillStyle = '#ff9b3d'; x.fillRect(LEFT, b.y - b.r, RIGHT - LEFT, b.r * 2); x.globalAlpha = 1; for (const o of [0, 14, 28]) { x.fillStyle = OUT; x.beginPath(); x.moveTo(q + d * (o + 13), b.y); x.lineTo(q + d * (o - 1), b.y - 12); x.lineTo(q + d * (o - 1), b.y + 12); x.fill(); x.fillStyle = '#ffd34d'; x.beginPath(); x.moveTo(q + d * (o + 10), b.y); x.lineTo(q + d * o, b.y - 9); x.lineTo(q + d * o, b.y + 9); x.fill(); } } }
    if (b.boss === 'cometa' && !b.hid) for (let i = 1; i < 9; i++) { x.globalAlpha = .55 - i * .06; const s = b.r * (1.05 - i * .1); disc(x, X - Math.sign(b.vx) * i * 12 | 0, Y + Math.sin(t * 20 + i) * 3 | 0, Math.max(2, s) | 0, i % 2 ? '#ff9b3d' : '#ffd34d'); } x.globalAlpha = 1;
    if (b.boss === 'cucu') for (const [q, v] of [[130, 110], [510, 110], [320, 90], [220, 170], [420, 170]]) { const me = q === b.ox && Math.abs(v - b.y) < 40 || Math.abs(q - b.x) < 30 && Math.abs(v - b.y) < 45; x.fillStyle = OUT; x.fillRect(q - 25, v - 25, 50, 50); x.fillStyle = '#7a5a2c'; x.fillRect(q - 23, v - 23, 46, 46); x.fillStyle = me ? (b.hid && Math.sin(t * 18) > 0 ? '#ffe29a' : '#2a1a14') : '#40321f'; x.fillRect(q - 19, v - 19, 38, 38); if (!me) { x.fillStyle = '#5a4526'; x.fillRect(q - 1, v - 19, 2, 38); x.fillRect(q - 5, v - 2, 2, 4); x.fillRect(q + 3, v - 2, 2, 4); } }
  }
  ball(g, b, a, t) {
    if (b.hid) return; const x = this.x, A = b.boss ? ART.balls[b.esb ? b.boss + '_roto' : b.boss] : ART.balls[b.type][b.size], X = lerp(b.ox, b.x, a), Y = lerp(b.oy, b.y, a), P = A.p || 0, k = b.sq > 0 && !b.free ? b.sq / .12 : 0, z = b.boss === 'globulo' ? b.r / BOSSES.globulo.r : 1, sx = (1 + k * .16) * z, sy = (1 - k * .16) * z, w = A.c.width, h = A.c.height;
    if (['orbita', 'polar', 'nodriza', 'trono', 'fundicion'].includes(g.st.theme) || b.boss) x.drawImage(glowOf(BALLC[b.boss || b.type][3]), X - b.r * 1.8, Y - b.r * 1.8, b.r * 3.6, b.r * 3.6);
    let c = A.c; if (b.flash > 0) c = A.w; if (b.tele && Math.sin(t * 30) > 0) c = A.w;
    const S = this.S; if (b.boss === 'escarabajo' && !b.mode || b.boss === 'ariete' && b.mode) { x.save(); x.translate(X, Y); x.rotate(b.boss === 'ariete' ? Math.sin(t * 40) * .06 : X / b.r); x.drawImage(c, -w / 2, -h / 2); x.restore(); } else if (k || z < 1) x.drawImage(c, X - w * sx / 2, Y + b.r + P * z - h * sy + 1.5 * z, w * sx, h * sy); else x.drawImage(c, Math.round((X - w / 2) * S) / S, Math.round((Y - h / 2) * S) / S); if (b.type === 'n' && (!b.boss || b.boss === 'globulo') && b.size && c !== A.w) this.pupil(g, b, X, Y + b.r * .16 * k); this.shell(b, X, Y, sx, sy, t); x.globalAlpha = 1; if (b.boss && g.closed(b)) { x.strokeStyle = '#dfe6f2'; x.lineWidth = 2.5; x.beginPath(); x.arc(X, Y, b.r + 3, t * 9, t * 9 + 4); x.stroke(); }
    if (g.frz > 0) { x.globalAlpha = g.frz < .8 && Math.sin(t * 30) > 0 ? .2 : .5; disc(x, Math.round(X), Math.round(Y), b.r, '#bfe9ff'); x.globalAlpha = 1; }
    if (b.boss && g.shielded()) { x.strokeStyle = `rgba(95,224,255,${.65 + Math.sin(t * 8) * .25})`; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 9; i++) x.lineTo(X + Math.cos(i * Math.PI / 4 + t) * (b.r + 8), Y + Math.sin(i * Math.PI / 4 + t) * (b.r + 8)); x.stroke(); }
  }
  pupil(g, b, X, Y) {
    let n = 1e9, q = null; for (const p of g.players) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (!p.down && d < n) { n = d; q = p; } } const e = b.r * .42, s = Math.max(2, Math.round(b.r * .2)), u = q ? Math.atan2(q.y - 14 - b.y, q.x - b.x) : 1.57, x = this.x, R = v => Math.round(v * this.S) / this.S, cx = R(X + Math.cos(u) * (e - s) * .8), cy = R(Y - b.r * .1 + Math.sin(u) * (e - s) * .8);
    x.fillStyle = '#7a2fb0'; x.fillRect(cx - s, cy - s + 1, s * 2, s * 2 - 2); x.fillRect(cx - s + 1, cy - s, s * 2 - 2, s * 2); x.fillStyle = OUT; x.fillRect(cx - s / 2, cy - s + 1, s, s * 2 - 2); x.fillStyle = '#fff'; x.fillRect(cx - s + 1, cy - s + 1, Math.max(1, s / 3), Math.max(1, s / 3));
  }
  player(g, p, a, t) {
    const x = this.x, set = ART.charSet(p.cid, skinOf(p.cid)), X = lerp(p.ox, p.x, a), Y = lerp(p.oy, p.y, a), c = CHARS[p.cid], d = p.face > 0 ? 'r' : 'l';
    if (p.down) { const y = Y - 12 + Math.sin(t * 3) * 3; x.drawImage(set.down[d], X - 12.5, y - 18.5, 25, 31.2); x.strokeStyle = '#d8f4ff'; x.lineWidth = 1.5; x.fillStyle = 'rgba(160,220,255,.25)'; x.beginPath(); x.arc(X, y, 18, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(X - 10, y - 11, 4, 2); if (p.rev > 0) { x.strokeStyle = '#9dff7a'; x.lineWidth = 3; x.beginPath(); x.arc(X, y, 21, -1.57, -1.57 + p.rev * 6.283); x.stroke(); } return; }
    if (p.dig > 0) { // Bruno bajo tierra: solo se ve el montículo que avanza
      const w = 15 + Math.sin(t * 30) * 1.5, b = Math.min(1, p.dig / (DIG * p.s.dashDist / 80)); for (const [k, o] of [[OUT, 1], ['#8a5a34', 0]]) { x.fillStyle = k; for (let i = 0; i < 8; i++) { const q = w * Math.sqrt(1 - i / 8); x.fillRect(X - q - o, Y - 1 - i - o, q * 2 + o * 2, 1 + o); } } x.fillStyle = '#b07c4a'; x.fillRect(X - 7, Y - 7, 9, 2); x.fillStyle = '#5c3a22'; x.fillRect(X + 3, Y - 4, 5, 2); x.fillStyle = '#ffd34d'; x.fillRect(X - 3 + p.face * 4, Y - 11, 6, 4); x.fillStyle = '#fff'; x.fillRect(X - 1 + p.face * 5, Y - 10, 3, 2);
      if (Math.abs(p.vx) > 40 && Math.random() < .4) this.burst(X - Math.sign(p.vx) * 10, Y - 4, 1, ['#8a5a34', '#b07c4a'], 60, { up: 60, s: 2, life: .35 }); x.fillStyle = OUT; x.fillRect(X - 9, Y - 19, 18, 4); x.fillStyle = '#ffb347'; x.fillRect(X - 8, Y - 18, 16 * b, 2); if (g.n > 1) this.label(c.name, X, Y - 27, 10, c.tint); return;
    }
    let f = (t * 1.6 + p.i * .4) % 1 < .5 ? 'idle0' : 'idle1'; const aim = p.shot > 0; if (p.lad) f = 'climb' + (p.anim / 8 | 0) % 2; else if (p.crouch) f = 'crouch'; else if (p.dash > 0) f = 'dash'; else if (p.hitT > 0) f = 'hurt'; else if (!p.ground) f = p.vy < 30 ? 'jump' : 'fall'; else if (Math.abs(p.vx) > 24) f = 'run' + (p.anim / 5.5 | 0) % 8; else if (!aim && (t * .7 + p.i * .3) % 2.6 < .1) f = 'blink';
    if (p.cheer && p.ground) f = Math.sin(t * 10 + p.i) > 0 ? 'cheer1' : 'cheer0'; if (aim) f = set[f + '_aim'] ? f + '_aim' : f.startsWith('idle') ? 'idle0_aim' : f;
    const s = set[f], hop = p.cheer && p.ground ? Math.abs(Math.sin(t * 9 + p.i)) * 6 : 0, w0 = RW / 2, h0 = RH / 2; let y0 = Y - (GY + 1) / 2 - hop;
    if (p.dash > 0 || p.ari > 0 || p.env && Math.abs(p.vx) > p.s.speed * 1.15) this.ghosts.push({ c: s[d], x: X - w0 / 2, y: y0, w: w0, h: h0, t: 0 });
    if (p.inv > 0 && p.hitT <= 0 && p.dash <= 0 && !p.tw && Math.sin(t * 38) > .1) x.globalAlpha = .45;
    let sq = 0; if (p.land > 0) sq = Math.min(1, p.land / .12) * .12; else if (!p.ground && Math.abs(p.vy) > 260) sq = -.08;
    const im = p.hitT > .22 ? s['w' + d] : s[d], w = w0 * (1 + sq), h = h0 * (1 - sq), R = v => Math.round(v * this.S) / this.S;
    if (p.sk.gemela && !p.tw) { // la sombra: lo mismo que hizo, casi un segundo después
      const H = this.sg[p.i] = this.sg[p.i] || []; if (!H.length || g.t > H[H.length - 1].t) H.push({ t: g.t, x: X, y: y0, s, d }); while (H.length > 1 && H[1].t <= g.t - SOMBRA) H.shift(); const q = H[0];
      if (g.t - q.t > SOMBRA * .6) { x.globalAlpha = .5; x.drawImage(glowOf('#c77bf0'), q.x - 24, q.y - 6, 48, 48); x.globalAlpha = .8; x.drawImage(q.s['s' + q.d], R(q.x - w0 / 2), R(q.y), w0, h0); x.globalAlpha = 1; }
    }
    if (sq) x.drawImage(im, X - w / 2, Y - (GY + 1) / 2 * (1 - sq) - hop, w, h); else x.drawImage(im, R(X - w0 / 2), R(y0), w0, h0);
    if (p.shot > .1 && set[f] && f.endsWith('_aim')) { const G = X + p.face * 9.4, v = y0 + 7 + (f === 'crouch_aim' ? 7 : 0); x.fillStyle = '#fff6c8'; x.fillRect(G - 4, v - 1, 8, 3); x.fillRect(G - 2, v - 4, 4, 4); }
    x.globalAlpha = 1; if (p.tw) return; y0 += 6;
    if (p.par && !p.ground) { const q = X + Math.sin(t * 3) * 1.5, v = y0 - 17; x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); for (const o of [-13, -5, 5, 13]) { x.moveTo(q + o, v + 2); x.lineTo(X, y0 + 9); } x.stroke(); for (const [k, o] of [[OUT, 1], [c.tint, 0]]) { x.fillStyle = k; for (let i = 0; i < 11; i++) { const w = 16 * Math.sqrt(1 - (i / 11) ** 2); x.fillRect(q - w - o, v + 1 - i - o, w * 2 + o * 2, 1 + o); } } x.fillStyle = '#fff'; for (const o of [-9, 5]) x.fillRect(q + o, v - 6, 4, 8); } if (p.jet > 0) { const k = 5 + Math.sin(t * 50) * 3; x.fillStyle = '#ff7a55'; x.fillRect(X - 4, Y, 8, k + 3); x.fillStyle = '#ffd34d'; x.fillRect(X - 2.5, Y, 5, k); } if (p.flo) { x.fillStyle = '#fff'; x.fillRect(X - .5, y0 - 12, 1, 14); disc(x, X | 0, y0 - 18 | 0, 8, OUT); disc(x, X | 0, y0 - 18 | 0, 7, '#f5484f'); x.fillStyle = '#ffb3a8'; x.fillRect((X | 0) - 4, (y0 | 0) - 23, 3, 3); }
    if (p.sk.satelite) { const [ax, ay] = g.orb(p, g.t + a * DT), qx = ax - p.x + X, qy = ay - p.y + Y, on = !(p.sk.satelite.cd > 0); if (on) x.drawImage(glowOf('#c77bf0'), qx - 13, qy - 13, 26, 26); x.globalAlpha = on ? 1 : .45; disc(x, Math.round(qx), Math.round(qy), 5, OUT); disc(x, Math.round(qx), Math.round(qy), 4, on ? '#e6c4ff' : '#8240ab'); x.globalAlpha = 1; }
    if (p.rl.carga && p.car < FUEL - .01) { x.fillStyle = OUT; x.fillRect(X - 11, y0 + 2, 22, 5); x.fillStyle = p.car < .2 ? '#ff7a55' : '#ffd34d'; x.fillRect(X - 10, y0 + 3, 20 * Math.max(0, p.car) / FUEL, 3); }
    if (p.rojo) { x.fillStyle = '#ff8a2c'; x.fillRect(X - 7, y0 + 2, 2, 5); x.fillRect(X + 5, y0 + 2, 2, 5); x.fillStyle = '#ffd34d'; x.fillRect(X - 7, y0 + 2, 2, 2); x.fillRect(X + 5, y0 + 2, 2, 2); }
    if (p.rl.ojo && p.qu >= 1) { x.fillStyle = '#c77bf0'; for (const s of [-1, 1]) x.fillRect(X + s * 11 - 1, Y - 16, 2, 5); }
    if (p.shield) { x.strokeStyle = `rgba(120,200,255,${.7 + Math.sin(t * 6) * .2})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(X, Y - p.h / 2, 14, p.h * .5 + 6, 0, 0, 7); x.stroke(); }
    if (g.n > 1) { x.fillStyle = OUT; x.beginPath(); x.moveTo(X - 6, y0 - 8); x.lineTo(X + 6, y0 - 8); x.lineTo(X, y0); x.fill(); x.fillStyle = c.tint; x.beginPath(); x.moveTo(X - 4, y0 - 7); x.lineTo(X + 4, y0 - 7); x.lineTo(X, y0 - 1.5); x.fill(); if (p.i === this.me && (g.state === 'ready' || g.t < 6)) this.label('Tú', X, y0 - 15, 11, c.tint); }
    if (p.seg > 0 && c.dash === 'envion' && p.dash <= 0) { x.fillStyle = OUT; x.fillRect(X - 6, Y + 2, 12, 4); x.fillStyle = '#ff9b7a'; x.fillRect(X - 5, Y + 3, 10 * Math.min(1, p.seg / .19), 2); } // aún puede saltar con envión
    else if (p.charges < p.s.dashN && p.charges === 0) { x.fillStyle = OUT; x.fillRect(X - 8, Y + 2, 16, 4); x.fillStyle = '#5fe0ff'; x.fillRect(X - 7, Y + 3, 14 * (1 - p.cd / p.s.dashCd), 2); }
  }
  skillCard(g, dt) {
    const c = this.card, P = c.relic || c.tes, K = P ? { ...PERK(c.id), icon: perkIcon(c.id) } : SKILLS[c.id], R = c.tes ? { name: 'Tesoro escondido', c: TES_C } : c.relic ? { name: 'Reliquia', c: RELIC_C } : RARITY[c.rar], x = this.x; if ((c.t -= dt) <= 0) { this.card = null; return; } if (g.state !== 'play') return;
    const key = K.key ? `${K.key === 'skill' ? 'Úsala con' : 'Se activa al disparar con'} ${keyFor(c.i, K.key)}. ` : '', L = [K.desc, key + (c.tes ? c.old ? 'Ya lo tenías: valió 10 monedas.' : TESOROS[c.id].pacto ? 'Es tuyo para siempre: elígelo al empezar una run.' : 'Es tuyo para siempre: enciéndelo o apágalo en Colección.' : c.relic ? 'Es tuya para siempre: enciéndela o apágala en Colección.' : c.run ? 'Dura toda la run.' : 'Dura toda la etapa.')]; x.globalAlpha = clamp(c.t * 3, 0, 1);
    x.font = `15px ${FONT}`; const w = Math.max(230, ...L.map(l => x.measureText(l).width)) + 40, X = 320 - w / 2, Y = 28; x.fillStyle = R.c; x.fillRect(X - 1, Y - 1, w + 2, 52); x.fillStyle = 'rgba(32,19,41,.96)'; x.fillRect(X, Y, w, 50); x.drawImage(ART.icons[K.icon], X + 6, Y + 13, 22, 20);
    this.label(`${g.n > 1 && c.i !== undefined ? CHARS[g.players[c.i].cid].name + ': ' : ''}${K.name} · ${R.name}`, X + 34, Y + 10, 13, R.c, 'left', 0); L.forEach((l, i) => this.label(l, X + 34, Y + 25 + i * 14, 12, '#fff3e2', 'left', 0)); x.globalAlpha = 1;
  }
  hud(g, t, dt) {
    const x = this.x; x.fillStyle = 'rgba(26,18,38,.72)'; x.fillRect(0, 0, W, 22);
    { const X = 586; this.label(g.st.name, 12, 11.5, 12, '#fff', 'left', 0); if (g.lives !== undefined) { x.drawImage(ART.icons.vida, X - 28, 6); this.label(String(g.lives), X - 14, 11.5, 12, '#9dff7a', 'left', 0); } x.drawImage(ART.icons.coin, X, 5); this.label(String(g.coins), X + 16, 11.5, 12, '#ffd34d', 'left', 0); }
    const b = g.boss, bar = (b, X, w, y, h, c) => { x.fillStyle = OUT; x.fillRect(X, y, w, h); x.fillStyle = '#5c2438'; x.fillRect(X + 2, y + 2, w - 4, h - 4); x.fillStyle = c; x.fillRect(X + 2, y + 2, (w - 4) * b.hp / b.maxHp, h - 4); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(X + 2, y + 2, (w - 4) * b.hp / b.maxHp, 2); x.fillStyle = OUT; for (let i = 1; i < g.diff.fases; i++) x.fillRect(X + 2 + Math.round((w - 4) * (1 - b.base * i / 3 / b.maxHp)), y + 2, 2, h - 4); };
    if (b) { const E = b.boss === 'reina' && b.hid ? g.balls.filter(o => o.esb) : []; if (E.length) for (const o of E) bar(o, E.length > 1 && o.sd > 0 ? 312 : 200, 108, 6, 11, '#ff9b3d'); else bar(b, 200, 220, 6, 11, g.shielded() || g.closed(b) ? '#5fe0ff' : '#ff5d47'); }
    else { const left = Math.max(0, g.par * 2 - g.t), f = left / (g.par * 2), late = g.t > g.par; x.fillStyle = OUT; x.fillRect(240, 7, 160, 9); x.fillStyle = g.rush ? '#ff5d47' : late ? '#ff9b3d' : '#9dff7a'; x.fillRect(242, 9, 156 * f, 5); x.fillStyle = '#fff'; x.fillRect(320, 7, 1, 9); x.drawImage(ART.icons.star, 404, 5); if (late) { x.fillStyle = 'rgba(26,18,38,.65)'; x.fillRect(404, 5, 13, 12); } }
    if (b) this.label(`${Math.floor(g.t)} s`, 425, 11.5, 12, g.t > g.par ? '#ff9b3d' : '#fff', 'left', 0);
    const n = g.players.length, pw = Math.min(n < 3 ? 260 : 200, (this.mid && n > 1 ? 470 : 616) / n - 6); g.players.forEach((p, i) => {
      const X = (this.mid ? n === 1 ? 190 : 323 - n * (pw + 6) / 2 : 12) + i * (pw + 6), Y = 331; // con botones en pantalla, al centro para que no lo tapen los dedos
      x.fillStyle = 'rgba(26,18,38,.82)'; x.fillRect(X, Y, pw, 24); x.fillStyle = CHARS[p.cid].tint; x.fillRect(X, Y, 3, 24); if (i === this.me) x.fillRect(X, Y - 2, pw, 2); if (p.down) x.globalAlpha = .45; x.drawImage(ART.charSet(p.cid, skinOf(p.cid)).head, X + 5, Y + 4, 19, 17); x.globalAlpha = 1;
      const tight = p.maxHp > 5; for (let k = 0; k < p.maxHp; k++) { x.globalAlpha = k < p.hp ? 1 : .22; x.drawImage(ART.icons.heart, X + 26 + k * (tight ? 9 : 13), Y + 2, 12, 11); } x.globalAlpha = 1; if (p.shield) x.drawImage(ART.icons.escudo, X + 26 + p.maxHp * (tight ? 9 : 13), Y + 2);
      for (let k = 0; k < p.s.dashN; k++) { const w = p.s.dashN > 1 ? 23 : 48, xx = X + 27 + k * (w + 2), full = k < p.charges, part = k === p.charges ? 1 - p.cd / p.s.dashCd : 0; x.fillStyle = OUT; x.fillRect(xx, Y + 15, w, 6); x.fillStyle = full ? '#5fe0ff' : '#3f8aa8'; x.fillRect(xx + 1, Y + 16, (w - 2) * (full ? 1 : clamp(part, 0, 1)), 4); }
      // habilidades: las activas primero, con su recarga
      { const ids = Object.keys(p.sk).sort((a, b) => !!SKILLS[b].cd - !!SKILLS[a].cd), x0 = X + 80, lim = Math.max(1, Math.floor((X + pw - 4 - x0) / 14)); ids.slice(0, lim).forEach((id, k) => { const o = p.sk[id], K = SKILLS[id], xx = x0 + k * 14, yy = Y + 11; x.fillStyle = OUT; x.fillRect(xx, yy, 13, 12); x.drawImage(ART.icons[K.icon], xx + 1, yy + .5, 11, 11); if (o.used) { x.fillStyle = 'rgba(26,18,38,.78)'; x.fillRect(xx, yy, 13, 12); } if (o.cd > 0) { const f = o.cd / g.cdOf(p, id); x.fillStyle = 'rgba(26,18,38,.78)'; x.fillRect(xx, yy, 13, 12 * f); } if (o.run) { x.fillStyle = '#ffc02e'; x.fillRect(xx, yy + 12, 13, 1); } }); if (ids.length > lim) this.label('+' + (ids.length - lim), x0 + lim * 14 + 1, Y + 17, 9, '#fff', 'left', 0); }
    });
    if (g.turns && g.state === 'play') { const u = g.gt / FLIP_T, hot = u > .7 && Math.sin(t * 34) > 0, d = g.flip ? 1 : -1; x.fillStyle = OUT; x.beginPath(); x.moveTo(306, 36 - d * 8); x.lineTo(334, 36 - d * 8); x.lineTo(320, 36 + d * 9); x.fill(); x.fillStyle = hot ? '#fff' : '#ff7a8a'; x.globalAlpha = .35 + u * .65; x.beginPath(); x.moveTo(309, 36 - d * 6); x.lineTo(331, 36 - d * 6); x.lineTo(320, 36 + d * 6); x.fill(); x.globalAlpha = 1; } // hacia dónde caerá todo en el próximo vuelco
    if (g.frz > 0 && g.state === 'play') this.label(`Bolas quietas: ${Math.ceil(g.frz)} s`, 320, 112, 13, '#9fe8ff');
    if (g.state === 'ready') { this.label(g.ready > .5 ? '¿Listos?' : '¡Atentos!', 320, 150, 30, '#fff', 'center', 6); } 
    if (g.state === 'ready' || (g.state === 'play' && g.t < 5 && g.showHint)) { x.font = `15px ${FONT}`; const L = []; let l = ''; for (const w of g.hint.split(' ')) { if (x.measureText(l + w).width > 330) { L.push(l); l = ''; } l += w + ' '; } L.push(l); const y = g.turns ? 62 : g.flip ? 190 : 44; // que no tape la flecha de los vuelcos ni a quien pelea en el techo
      x.fillStyle = 'rgba(26,18,38,.78)'; x.fillRect(142, y - 10, 356, L.length * 15 + 8); L.forEach((s, i) => this.label(s.trim(), 320, y + 1 + i * 15, 12, '#fff3e2', 'center', 0)); if (g.help) { const yy = y + L.length * 15 + 12; x.fillStyle = '#ffd34d'; x.fillRect(142, yy - 9, 356, 18); this.label(g.help, 320, yy + 1, 12, '#33230a', 'center', 0); } }
    if (this.card) this.skillCard(g, dt);
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; else if (g.state !== 'ready') this.label(this.banner.s, 320, 128, this.banner.s.length > 24 ? 18 : 26, this.banner.c || '#fff', 'center', 6); }
  }
}
// Tormenta sobre el puerto para la última batalla: cielo oscuro, lluvia y relámpagos quietos en el fondo.
function storm(x) {
  x.fillStyle = 'rgba(24,14,52,.5)'; x.fillRect(0, 0, W, H); for (let j = 0; j < 70; j++) { x.fillStyle = `rgba(40,22,70,${.5 - j * .007})`; x.fillRect(0, CEIL + j, W, 1); }
  for (const [X, s] of [[92, 1], [548, -1], [404, 1]]) { let a = X, y = CEIL + 4; for (let i = 0; i < 9; i++) { const n = a + [9, -13, 7, -6, 14, -10, 5, -12, 8][i] * s; x.strokeStyle = 'rgba(200,170,255,.35)'; x.lineWidth = 5; x.beginPath(); x.moveTo(a, y); x.lineTo(n, y + 14); x.stroke(); x.strokeStyle = 'rgba(250,240,255,.8)'; x.lineWidth = 1.5; x.stroke(); a = n; y += 14; } }
  x.fillStyle = 'rgba(190,200,255,.16)'; for (let i = 0; i < 170; i++) x.fillRect(i * 97 % W, CEIL + i * 61 % (FLOOR - CEIL), 1, 9);
}
let curGame = null; const g_cid = i => curGame?.players[i]?.cid;
