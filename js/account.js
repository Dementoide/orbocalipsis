// La cuenta: reliquias, tesoros, logros y objetos descubiertos. Vale para todas las runs y se guarda aparte de ellas.
const ACC = { d: null, roll: null, news: [], told: false, hall: [], fresh: [] };
const cleanAcc = o => {
  const d = { v: 1, tv: 2, rel: {}, tes: {}, pity: {}, c: {}, ach: {}, seen: {}, st: {}, pj: {}, duo: {}, open: {} }; if (!o || typeof o !== 'object') return d;
  for (const k of RELIC_IDS) if (o.rel && (o.rel[k] === 0 || o.rel[k] === 1)) d.rel[k] = o.rel[k];
  for (const k of TES_IDS) if (o.tes && (o.tes[k] === 0 || o.tes[k] === 1)) d.tes[k] = o.tv === 2 ? o.tes[k] : 0; // hasta la 1.9 eran otra cosa: los que se tengan parten apagados
  for (const k in o.pity || {}) if (k === 'any' || STAGE.hasOwnProperty(k)) d.pity[k] = Math.floor(num(o.pity[k], 0, 1e4));
  if (o.sv) d.sv = 1; for (const g of STAGES) { const b = num(o.st?.[g.id], 0, 7) | 0; if (b) d.st[g.id] = b; } for (const g of DUOB) if (o.duo?.[g.id]) d.duo[g.id] = 1;
  for (const c of CHAR_IDS) for (const w of VISIBLE) if (o.pj?.[c + ':' + w]) d.pj[c + ':' + w] = 1; for (const r in SECRETS) if (o.open?.[r]) d.open[r] = num(o.open[r], 1, 1e15, 1);
  if (o.reg) d.reg = 1; for (const k of new Set([...ACHS.map(a => a[4]), ...Object.keys(MOBS), ...STAGES.filter(g => g.boss).map(g => 'b_' + g.id)])) { const n = Math.floor(num(o.c?.[k], 0, 1e9)); if (n) d.c[k] = n; }
  for (const [id] of ACHS) if (o.ach?.[id]) d.ach[id] = num(o.ach[id], 1, 1e15, 1);
  for (const k of SKILL_IDS) if (o.seen?.[k]) d.seen[k] = 1; return d;
};
ACC.boot = () => {
  const o = ls.get('rebote.acc'); ACC.d = cleanAcc(o); if (!ACC.d.reg) ACC.old(!!o); if (!ACC.d.sv) ACC.seed(); if (o) { ACC.check(); return ACC.save(); }
  // primera vez: reconoce lo que ya se había hecho en las runs guardadas
  for (const s of SV.slots) { if (!s || s.deleted) continue; ACC.add('pops', s.pops); ACC.add('stages', Object.keys(s.stars).length); ACC.top('stars', starsOf(s)); for (const g of STAGES) if (g.boss && (s.stars[g.id] || 0) & 1) { ACC.add('b_' + g.id); ACC.add('bosses'); if (g.id === 'g15' && s.diff === 'experto') ACC.add('expert'); } for (const c in s.run.sk) for (const k of s.run.sk[c]) ACC.see(k); }
  ACC.check(); ACC.save();
};
// Hasta la 1.11 lo oculto se abría en cada run. La primera vez se pasan a la cuenta las estrellas y los jefes de las runs guardadas, y nada de lo que ya estaba abierto se cierra.
// Quién venció a cada jefe no quedaba anotado: cuenta para los personajes que hoy forman el equipo de esa run.
ACC.seed = () => {
  const d = ACC.d, won = (s, g) => (s.stars[g.id] || 0) & 1, open = r => { d.open[r] = d.open[r] || Date.now(); }; d.sv = 1;
  for (const s of SV.slots) if (s && !s.deleted) {
    for (const g of STAGES) if (s.stars[g.id]) d.st[g.id] = (d.st[g.id] || 0) | s.stars[g.id]; for (const g of GIRA) if (g.boss && won(s, g)) for (const m of s.team) d.pj[m.c + ':' + g.theme] = 1;
    if (NAVE.some(g => won(s, g)) || GIRA.every(g => !g.boss || g.theme === 'polar' || won(s, g))) open('nodriza'); if (s.stars[SECRET]) open('reina');
  }
  if (d.c.hid) open('nodriza'); if ('corona' in d.rel || d.c['b_' + SECRET]) { open('nodriza'); open('reina'); }
};
// Estrena el registro con lo que ya se venció: las bolas de cada etapa superada y los jefes de la cuenta. Antes de la 1.8 el jefe de p2 era La Medusa, y otros dos cambiaron en la 1.11.2.
ACC.old = had => {
  ACC.d.reg = 1; const won = new Set(), kill = (id, n) => ACC.top('k_' + ({ p2: 'boya', p6: 'ancla', o2: 'sonda' }[id] || STAGE[id].boss.kind), n);
  for (const s of SV.slots) if (s && !s.deleted) for (const g of STAGES) if ((s.stars[g.id] || 0) & 1) { won.add(g.id); for (const b of g.waves.flat()) { ACC.add('t_' + b[0]); if (b[5]) ACC.add('f_' + (b[5] === 6 ? 5 : b[5] + 1 >> 1)); } }
  for (const g of STAGES) if (g.boss) { const n = Math.max(had ? ACC.d.c['b_' + g.id] || 0 : 0, won.has(g.id) ? 1 : 0); if (n) { ACC.top('b_' + g.id, n); kill(g.id, n); } }
  ACC.check();
};
ACC.save = () => { ls.set('rebote.acc', ACC.d); SV.upAcc(); };
// Une dos copias de la cuenta sin perder nada: sirve al sincronizar entre equipos.
ACC.merge = o => { const a = ACC.d, b = cleanAcc(o); for (const k in b.rel) if (!(k in a.rel)) a.rel[k] = b.rel[k]; for (const k in b.tes) if (!(k in a.tes)) a.tes[k] = b.tes[k]; for (const k in b.c) a.c[k] = Math.max(a.c[k] || 0, b.c[k]); for (const k in b.pity) a.pity[k] = Math.max(a.pity[k] || 0, b.pity[k]); Object.assign(a.seen, b.seen); for (const k in b.st) a.st[k] = (a.st[k] || 0) | b.st[k]; Object.assign(a.pj, b.pj); Object.assign(a.duo, b.duo); a.open = { ...b.open, ...a.open }; a.ach = { ...b.ach, ...a.ach }; ls.set('rebote.acc', a); };
ACC.decode = t => { try { const o = JSON.parse(decodeURIComponent(escape(atob(String(t).trim())))); return o && typeof o === 'object' && o.rel && o.tes && o.c ? o : null; } catch { return null; } };
ACC.add = (k, n = 1) => { ACC.d.c[k] = (ACC.d.c[k] || 0) + n; };
ACC.top = (k, n) => { ACC.d.c[k] = Math.max(ACC.d.c[k] || 0, n); };
ACC.see = k => { if (SKILLS[k] && !SKILLS[k].old) ACC.d.seen[k] = 1; };
// Cada run lleva las reliquias y tesoros que se encendieron en ella (run.rel). Las anteriores a la 1.11.2, y quien juega de invitado, usan los de la cuenta.
ACC.runRel = () => !NET.guest && SV.slots[SV.cur]?.run?.rel || null;
ACC.has = k => k in ACC.d.rel || k in ACC.d.tes;
ACC.own = () => [...RELIC_IDS, ...LIBRES].filter(ACC.has);
ACC.on = () => { const R = ACC.runRel(); return unArma(ACC.own().filter(k => R ? R.includes(k) : (ACC.d.rel[k] || ACC.d.tes[k]) === 1)); };
// Enciende o apaga k en una lista; de los tesoros que cambian el arma queda uno.
const flipIn = (L, k) => L.includes(k) ? L.filter(q => q !== k) : [...L.filter(q => !(TESOROS[k]?.arma && TESOROS[q]?.arma)), k];
ACC.pacts = () => PACTOS.filter(k => k in ACC.d.tes); // pactos encontrados: se eligen al empezar una run
ACC.val = k => k === 'open' ? Object.keys(ACC.d.open).length : k === 'seen' ? Object.keys(ACC.d.seen).length : k.startsWith('w_') ? STAGES.filter(s => s.boss && s.theme === k.slice(2) && ACC.d.c['b_' + s.id]).length : k === 'relics' ? Object.keys(ACC.d.rel).length : k === 'tes' ? Object.keys(ACC.d.tes).length : ACC.d.c[k] || 0;
ACC.check = () => { for (const r in SECRETS) if (!ACC.d.open[r] && (!SECRETS[r].after || ACC.d.open[SECRETS[r].after])) { const [n, m] = SECRETS[r].of(ACC.d); if (n >= m) { ACC.d.open[r] = Date.now(); ACC.fresh.push(r); } } for (const [id, , , , k, goal] of ACHS) if (!ACC.d.ach[id] && ACC.val(k) >= goal) { ACC.d.ach[id] = Date.now(); ACC.news.push(id); } };
ACC.flip = k => { const R = ACC.runRel(); if (R) { if (ACC.has(k) && !TESOROS[k]?.pacto) { SV.get().run.rel = flipIn(R, k); SV.put(); } return; } const D = [ACC.d.rel, ACC.d.tes].find(D => k in D); if (D && !TESOROS[k]?.pacto) { D[k] ^= 1; if (D[k] && TESOROS[k]?.arma) for (const o of LIBRES) if (o !== k && TESOROS[o].arma && D[o]) D[o] = 0; ACC.save(); NET.tell({ t: 'rel', l: ACC.on() }); } };

// Un tesoro lo descubre todo el equipo, cada celular en su cuenta.
ACC.find = id => { if (!TESOROS[id] || id in ACC.d.tes) return false; ACC.d.tes[id] = 0; ACC.hall.push(id); ACC.check(); ACC.save(); return true; };

// ---- Sorteo de reliquias ----
// Se decide al empezar la etapa del jefe; solo entran las que faltan.
ACC.draw = id => {
  ACC.roll = null; if (!STAGE[id].boss) return null; const d = ACC.d, miss = RELIC_IDS.filter(k => !(k in d.rel)), own = miss.find(k => RELICS[k].boss === id), L = miss.filter(k => !RELICS[k].boss);
  if (own && Math.random() < (RELICS[own].p || REL_BOSS[0] + REL_BOSS[1] * (d.pity[id] || 0))) ACC.roll = own; else if (L.length && Math.random() < REL_ANY[0] + REL_ANY[1] * (d.pity.any || 0)) ACC.roll = L[Math.random() * L.length | 0]; return ACC.roll;
};
// Una reliquia nueva queda encendida, salvo que esta run se haya empezado sin ninguna de las que ya se tenían.
ACC.grant = id => { if (id !== ACC.roll) return; ACC.roll = null; ACC.got = id; const R = ACC.runRel(); if (R && (R.length || !ACC.own().length)) { SV.get().run.rel = [...R, id]; SV.put(); } ACC.d.rel[id] = 1; ACC.d.pity[RELICS[id].boss || 'any'] = 0; ACC.check(); ACC.save(); };

// ---- Lo que pasa en la partida. mine: le ocurrió a alguien que juega en este equipo ----
ACC.event = (g, e, mine) => {
  switch (e.k) {
    case 'pop': ACC.add('pops'); if (MOBS['t_' + e.type]) ACC.add('t_' + e.type); if (MOBS['f_' + e.rf]) ACC.add('f_' + e.rf); if (e.rf === 4) ACC.add('boom'); ACC.top('combo', e.combo); break;
    case 'revive': ACC.add('revive'); break; case 'boost': ACC.add('boost'); break;
    case 'graze': if (mine) ACC.add('graze'); break;
    case 'skill': if (mine) { ACC.see(e.id); if (e.rar === 'legendaria') ACC.add('legend'); } break;
    case 'power': if (mine && e.got) ACC.see(e.item === 'heart' ? 'corazon' : 'broquel'); break;
    case 'relic': if (mine) ACC.grant(e.id); break;
    case 'tes': e.old = !ACC.find(e.id); break; case 'break': ACC.add('cajas'); break;
  }
};
// Etapa superada: cuenta para los logros y, si era un jefe, entrega la reliquia aunque nadie alcanzara a tomarla.
ACC.win = (g, r) => {
  const A = ACC.add; A('stages'); if (!r.hits) A('clean'); if (r.now === 7) A('perf'); if (r.t <= g.st.par / 2) A('fast'); if (g.n === 1 && g.players[0].hp === 1 && g.players[0].maxHp > 1) A('hair'); if (g.n === 4) A('four'); if (g.st.route === 'nodriza') ACC.top('hid', STAGES.filter(q => q.route === 'nodriza' && !q.boss && (SV.get().stars[q.id] || 0) & 1).length); if (NET.role && (NET.guest || GM.devs.some(NET.isDev))) A('net'); ACC.top('stars', starsOf(SV.get()));
  ACC.d.st[r.id] = (ACC.d.st[r.id] || 0) | r.now; if (g.st.boss && g.st.route === 'gira') for (const p of g.players) if (!p.down) ACC.d.pj[p.cid + ':' + g.st.theme] = 1; if (g.st.boss && g.st.route === 'duo' && !g.fell) ACC.d.duo[r.id] = 1;
  if (g.st.boss) { A('bosses'); A('b_' + r.id); A('k_' + g.st.boss.kind); if (!r.hits) A('duel'); if (r.id === 'g15' && SV.get().diff === 'experto') A('expert'); const P = ACC.d.pity; if (ACC.roll) ACC.grant(ACC.roll); else if (!ACC.got) { P.any = (P.any || 0) + 1; P[r.id] = (P[r.id] || 0) + 1; } }
  // logros ocultos
  const s = SV.get(), R = s.run, won = id => (s.stars[id] || 0) & 1, all = STAGES.filter(q => q.route === 'gira').every(q => won(q.id)), pac = R.pac || [], L = STAGES.filter(q => q.theme === g.st.theme);
  if (R.hit) { if (g.st.route !== 'reina' && L.every(q => won(q.id) && !R.hit.includes(q.id))) A('o_mundo'); if (all) { if (STAGES.every(q => q.route !== 'gira' || !R.hit.includes(q.id))) A('o_run'); if (s.diff === 'experto' && !R.lost) A('o_vidas'); if (!R.buy) A('o_manos'); if (pac.includes('mascara')) A('o_nada'); if (pac.includes('quetzal')) A('o_reves'); } }
  if (g.st.fin && pac.length > 3) A('o_pactos'); if (r.id === SECRET && g.players.every(p => p.rl.mascaron)) A('o_reina');
  ACC.check(); ACC.save();
};
