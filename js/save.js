// Hasta doce runs en este navegador, cada una con su nombre y su dificultad fija; publicadas en claude.ai también se copian a la cuenta del jugador.
const MAXR = 12, SV = { slots: Array(MAXR).fill(null), cur: -1, opts: { mus: .5, sfx: .7, shake: true, cfg: null, skin: {} }, cloud: 'local', col: null, pend: {} };
const newRid = () => Math.random().toString(36).slice(2, 6).padEnd(4, '0') + Date.now().toString(36);
const cleanName = (s, d) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 24) : '') || d;
const num = (v, a, b, d = 0) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d);
// Vidas de la run: se pierde una por etapa perdida y se gana una con la primera victoria sobre cada jefe (en Normal, solo sobre el último de cada mundo), hasta dos más de las iniciales.
const livesTop = d => DIFFS[d].lives + 2, isOut = s => !!s && s.lives < 1, livesTxt = n => n === 1 ? '1 vida' : `${n} vidas`;
// rid: identidad de la run, de la que sale lo que hay en cada caja difícil; rel: reliquias y tesoros libres encendidos en ella
// hit: etapas en que alguien perdió un corazón antes de superarlas; lost: vidas perdidas; buy: compró mejoras; pac: pactos, fijos desde el inicio
const newSave = (diff, pac = [], name = '', rel) => ({ v: 1, rid: newRid(), name, lives: DIFFS[diff].lives, updated: Date.now(), play: 0, coins: 0, diff, up: {}, pay: {}, stars: {}, best: {}, fails: {}, team: [{ c: 'maura', d: 'kb' }], pops: 0, run: { n: 0, sk: {}, hit: [], lost: 0, ...(pac.length ? { pac } : {}), ...(rel ? { rel } : {}) } });
// Las runs anteriores a la 1.11 usan los nombres antiguos de los personajes.
const newNames = o => { const K = m => { if (!m || typeof m !== 'object' || Array.isArray(m)) return m; const r = {}; for (const k in m) r[Object.hasOwnProperty.call(OLD_CHAR, k) ? OLD_CHAR[k] : k] = m[k]; return r; }; return { ...o, up: K(o.up), pay: K(o.pay), run: o.run && { ...o.run, sk: K(o.run.sk) }, team: Array.isArray(o.team) ? o.team.map(m => m && { ...m, c: Object.hasOwnProperty.call(OLD_CHAR, m.c) ? OLD_CHAR[m.c] : m.c }) : o.team }; };
const cleanSkin = o => { const S = {}; for (const c of CHAR_IDS) if (o && typeof o === 'object' && typeof o[c] === 'string' && SKINS.hasOwnProperty(o[c]) && o[c] !== 'traje') S[c] = o[c]; return S; };
// Normaliza cualquier partida leída (archivo, código o nube) para que solo queden valores válidos.
function cleanSave(o) {
  if (!o || typeof o !== 'object') return null; if (o.deleted) return { deleted: true, updated: num(o.updated, 0, 1e15) }; if (!o.up || !o.stars) return null; o = newNames(o);
  const s = newSave(typeof o.diff === 'string' && DIFFS.hasOwnProperty(o.diff) ? o.diff : 'normal'); s.name = cleanName(o.name, ''); s.lives = Math.floor(num(o.lives, 0, livesTop(s.diff), s.lives)); s.updated = num(o.updated, 0, 1e15); if (/^[a-z0-9]{6,14}$/.test(o.rid)) s.rid = o.rid; if (o.cop) s.cop = 1; s.play = num(o.play, 0, 1e9); s.coins = Math.floor(num(o.coins, 0, 1e7)); s.pops = Math.floor(num(o.pops, 0, 1e9)); s.run.n = Math.floor(num(o.run?.n, 0, 1e6));
  for (const c of CHAR_IDS) { const L = (Array.isArray(o.run?.sk?.[c]) ? o.run.sk[c] : []).filter(k => typeof k === 'string' && SKILLS.hasOwnProperty(k)); if (L.length) s.run.sk[c] = [...new Set(L)]; }
  const box = (Array.isArray(o.run?.box) ? o.run.box : []).filter(k => typeof k === 'string' && /^[a-z]\d{1,2}:\d{1,2}$/.test(k) && STAGE.hasOwnProperty(k.split(':')[0])).slice(0, 200); if (box.length) s.run.box = [...new Set(box)]; // cajas difíciles que ya dieron su objeto
  const ids = l => [...new Set((Array.isArray(l) ? l : []).filter(k => typeof k === 'string' && STAGE.hasOwnProperty(k)))]; if (Array.isArray(o.run?.hit)) { s.run.hit = ids(o.run.hit); s.run.lost = Math.floor(num(o.run.lost, 0, 1e4)); if (o.run.buy) s.run.buy = 1; } else { delete s.run.hit; delete s.run.lost; } // las runs anteriores a la 1.10 no llevan esta cuenta
  if (Array.isArray(o.run?.rel)) s.run.rel = unArma([...new Set(o.run.rel.filter(k => typeof k === 'string' && (RELICS.hasOwnProperty(k) || LIBRES.includes(k))))]);
  const pac = [...new Set((Array.isArray(o.run?.pac) ? o.run.pac : []).filter(k => PACTOS.includes(k)))]; if (pac.length) s.run.pac = pac;
  const lau = (Array.isArray(o.run?.lau) ? o.run.lau : []).filter(k => typeof k === 'string' && STAGE.hasOwnProperty(k)); if (lau.length) s.run.lau = [...new Set(lau)]; // etapas en las que el Laurel ya dio su vida
  for (const c of CHAR_IDS) { s.up[c] = {}; for (const u of UPGRADES) { const l = Math.floor(num(o.up[c]?.[u.id], 0, u.max)); if (l) s.up[c][u.id] = l; } s.pay[c] = Math.floor(num(o.pay?.[c], 0, 1e6, paidBefore(s.up[c]))); const back = giveBack(o.up[c], typeof o.pay?.[c] === 'number' ? s.pay[c] : undefined); if (back) { s.coins += back; if (typeof o.pay?.[c] === 'number') s.pay[c] -= back; } }
  for (const g of STAGES) { const b = num(o.stars[g.id], 0, 7) | 0, t = num(o.best?.[g.id], 0, 9999), f = num(o.fails?.[g.id], 0, 999) | 0; if (b) s.stars[g.id] = b; if (t) s.best[g.id] = t; if (f) s.fails[g.id] = f; }
  const used = new Set(), team = (Array.isArray(o.team) ? o.team : []).filter(m => m && typeof m.c === 'string' && typeof m.d === 'string' && CHARS.hasOwnProperty(m.c) && (DEVN.hasOwnProperty(m.d) || /^k[34]$/.test(m.d)) && !used.has(m.c) && used.add(m.c)).slice(0, 4).map(m => ({ c: m.c, d: m.d })); for (const m of team) if (!DEVN.hasOwnProperty(m.d)) m.d = ['p0', 'p1', 'p2', 'p3'].find(d => !team.some(o => o.d === d)); if (team.length) s.team = team; return s;
}
// Botones en pantalla: [lado, distancia al borde, distancia al piso, ancho, alto] de la zona que responde, en centésimas del lado corto de la pantalla.
const TLDEF = { tpause: ['r', 1, 86, 14, 13], left: ['l', 0, 14, 25, 24], down: ['l', 0, 0, 25, 14], right: ['l', 25, 0, 25, 24], skill: ['r', 23, 37, 21, 22], dash: ['r', 0, 57, 23, 22], jump: ['r', 23, 5, 21, 32], shoot: ['r', 0, 13, 23, 44] };
const TLIM = { w: [10, 45], h: [10, 70] };
const cleanTL = o => { if (!o || typeof o !== 'object') return null; const L = {}; let own = false; for (const k in TLDEF) { const a = o[k], D = TLDEF[k]; if (Array.isArray(a) && (a[0] === 'l' || a[0] === 'r')) { own = true; L[k] = [a[0], num(a[1], 0, 90, D[1]), num(a[2], 0, 90, D[2]), num(a[3], ...TLIM.w, D[3]), num(a[4], ...TLIM.h, D[4])]; } else L[k] = [...D]; } return own ? L : null; };
const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
// ---- Configuraciones de controles: varias por tipo, con nombre. La elegida se usa y se edita directamente ----
// touch: botones en pantalla (v nulo: los de fábrica); keys: teclado, para una persona (kb) y para dos (k1 y k2); pad: mandos.
const copyOf = o => JSON.parse(JSON.stringify(o)), MAXC = 8, CFN = { touch: 'Botones', keys: 'Teclado', pad: 'Mando' }, CFDEF = { touch: () => null, keys: () => copyOf(KEYDEF), pad: () => copyOf(PADDEF) }, cfKind = lv => IN.keys[lv] ? 'keys' : lv;
const cleanKeys = o => {
  const K = copyOf(KEYDEF); if (!o || typeof o !== 'object') return K; for (const d in K) for (const a of ACTS) if (Array.isArray(o[d]?.[a]) && o[d][a].length && o[d][a].length < 6 && o[d][a].every(c => typeof c === 'string' && /^\w{1,24}$/.test(c))) K[d][a] = [...o[d][a]];
  for (const d in K) if (IN.clash(K[d])) K[d] = copyOf(KEYDEF[d]); if (IN.clash(['k1', 'k2'].flatMap(d => Object.values(K[d])))) for (const d of ['k1', 'k2']) K[d] = copyOf(KEYDEF[d]); return K;
};
const cleanPad = o => { const P = {}; for (const a in PADDEF) { if (!Array.isArray(o?.[a]) || !o[a].length || o[a].length > 5 || !o[a].every(i => Number.isInteger(i) && i >= 0 && i < 40)) return copyOf(PADDEF); P[a] = [...o[a]]; } return IN.clash(P) ? copyOf(PADDEF) : P; };
const cleanCfg = o => {
  const F = { touch: cleanTL, keys: cleanKeys, pad: cleanPad }, C = {}; let old = null;
  // hasta la 1.11 había una sola configuración, y el teclado para una persona se elegía entre tres
  if (!o.cfg) { old = { touch: o.tl, keys: cleanKeys(o.keys), pad: o.pad }; if (o.lay === 'k1' || o.lay === 'k2') old.keys.kb = copyOf(old.keys[o.lay]); }
  for (const k in F) { const L = (Array.isArray(o.cfg?.[k]?.L) ? o.cfg[k].L : [{ v: old?.[k] }]).filter(e => e && typeof e === 'object').slice(0, MAXC).map((e, i) => ({ n: cleanName(e.n, `${CFN[k]} ${i + 1}`), v: F[k](e.v) })); if (!L.length) L.push({ n: CFN[k] + ' 1', v: CFDEF[k]() }); C[k] = { i: Math.floor(num(o.cfg?.[k]?.i, 0, L.length - 1)), L }; } return C;
};
const cfNow = k => { const C = SV.opts.cfg[k]; return C.L[C.i]; };
SV.useCfg = () => { IN.keys = cfNow('keys').v; IN.padb = cfNow('pad').v; IN.remap(); IN.clear(); };
SV.boot = () => {
  // una run dañada no impide abrir las demás
  SV.slots = SV.slots.map((_, i) => { try { const raw = ls.get('rebote.s' + i), s = cleanSave(raw); if (s && !s.deleted) { s.name = s.name || 'Run ' + (i + 1); if (raw.rid !== s.rid || raw.name !== s.name) ls.set('rebote.s' + i, s); } return s; } catch { return null; } });
  let o = ls.get('rebote.opts'); if (!o || typeof o !== 'object') { o = null; if (matchMedia('(prefers-reduced-motion: reduce)').matches) SV.opts.shake = false; }
  if (o) { SV.opts.mus = num(o.mus, 0, 1, .5); SV.opts.sfx = num(o.sfx, 0, 1, .7); SV.opts.shake = o.shake !== false; SV.opts.skin = cleanSkin(o.skin); SV.opts.nom = cleanName(o.nom, ''); } SV.opts.cfg = cleanCfg(o || {}); SV.useCfg();
  AU.mus = SV.opts.mus; AU.sfx = SV.opts.sfx; ACC.boot(); SV.sync();
};
// Quien juega solo usa el teclado completo; con más gente, dos jugadores nunca comparten teclas.
SV.fixKeys = () => {
  const T = SV.get()?.team; if (!T || NET.guest) return; if (T.length === 1) { if (IN.keys[T[0].d]) T[0].d = 'kb'; return; }
  // en un teclado caben dos: cada uno con su lado; el resto juega con mando
  const K = T.filter(m => IN.keys[m.d]), free = L => L.find(d => !T.some(o => o.d === d)); if (K.length > 1) K.forEach((m, i) => { if (i > 1) m.d = free(['p0', 'p1', 'p2', 'p3']); else if (m.d === 'kb') m.d = free(['k1', 'k2']); });
};
// Primer espacio libre (-1 si no queda) y nombre que se propone para una run nueva.
SV.free = () => SV.slots.findIndex(s => !s || s.deleted);
SV.fresh = () => { let n = 1; while (SV.slots.some(s => s && !s.deleted && s.name === 'Run ' + n)) n++; return 'Run ' + n; };
SV.saveOpts = () => ls.set('rebote.opts', SV.opts);
SV.get = () => NET.guest ? NET.run : SV.slots[SV.cur]; // un invitado juega con la run del anfitrión y no guarda nada en las suyas
SV.live = i => SV.slots[i] && !SV.slots[i].deleted ? SV.slots[i] : null;
SV.put = (i = SV.cur) => { if (NET.guest && i === SV.cur) return; const s = SV.slots[i]; if (!s) return; s.updated = Date.now(); if (!ls.set('rebote.s' + i, s)) UI.toast('Este navegador no permite guardar. Copia el código de la run desde Tus runs.'); SV.up(i); if (i === SV.cur) NET.share(); };
SV.del = i => { GM.unlive(i); SV.slots[i] = { deleted: true, updated: Date.now() }; ls.set('rebote.s' + i, SV.slots[i]); SV.up(i); };
// Nube: solo se escribe después de haber leído, y nunca dos escrituras a la vez por partida.
SV.up = async i => { if (SV.cloud !== 'ok') return; const p = SV.pend[i] = SV.pend[i] || {}; if (p.busy) { p.again = true; return; } p.busy = true; try { do { p.again = false; await SV.col.doc('slot' + i).set(JSON.parse(JSON.stringify(SV.slots[i]))); } while (p.again); } catch { SV.cloud = 'error'; } p.busy = false; };
SV.upAcc = async () => { if (SV.cloud !== 'ok') return; const p = SV.pend.acc = SV.pend.acc || {}; if (p.busy) { p.again = true; return; } p.busy = true; try { do { p.again = false; await SV.col.doc('cuenta').set(JSON.parse(JSON.stringify(ACC.d))); } while (p.again); } catch { SV.cloud = 'error'; } p.busy = false; };
SV.sync = async () => {
  if (!window.claude?.use) return; SV.cloud = 'wait';
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && await user.id(); if (!id) { SV.cloud = 'local'; UI.refresh('slots'); return; }
    SV.col = db.collection('data/users/' + id); const snaps = await Promise.all(SV.slots.map((_, i) => SV.col.doc('slot' + i).get()));
    if (snaps.some(s => !s.exists && s.metadata?.fromCache)) { SV.cloud = 'local'; UI.refresh('slots'); return; }
    const acc = await SV.col.doc('cuenta').get(); SV.cloud = 'ok'; if (acc.exists) ACC.merge(acc.data()); const old = acc.exists && !acc.data().sv; if (!old && (acc.exists || !acc.metadata?.fromCache)) SV.upAcc();
    snaps.forEach((sn, i) => { const c = sn.exists ? cleanSave(sn.data()) : null, l = SV.slots[i]; if (c && (!l || (i === SV.cur && !c.deleted ? c.play > l.play : i !== SV.cur && c.updated > l.updated))) { if (!c.deleted) c.name = c.name || 'Run ' + (i + 1); SV.slots[i] = c; ls.set('rebote.s' + i, c); if (i === SV.cur) { UI.toast('Se cargó tu avance más reciente desde tu cuenta.'); UI.refresh('map'); } } else if (l && (!c || l.updated > c.updated)) SV.up(i); }); if (old) { ACC.seed(); ACC.check(); ACC.save(); }
  } catch { SV.cloud = 'error'; } UI.refresh('slots');
};
SV.code = s => btoa(unescape(encodeURIComponent(JSON.stringify(s)))); SV.decode = t => { try { const s = cleanSave(JSON.parse(decodeURIComponent(escape(atob(t.trim()))))); return s && !s.deleted ? s : null; } catch { return null; } };
const starsOf = (s, r) => STAGES.filter(g => !r || g.route === r).reduce((a, g) => a + [1, 2, 4].filter(b => (s.stars[g.id] || 0) & b).length, 0);
// En cada ruta se avanza etapa por etapa; lo oculto (SECRETS) pide además que la cuenta lo haya abierto. Lo ya superado nunca se cierra.
const sees = r => !SECRETS[r] || !!ACC.d.open[r]; // ¿ya se sabe que existe?
function unlocked(s, g) { if ((s.stars[g.id] || 0) & 1) return true; if (!sees(g.route)) return false; const L = STAGES.filter(x => x.route === g.route), i = L.indexOf(g); return !i || !!((s.stars[L[i - 1].id] || 0) & 1); }
