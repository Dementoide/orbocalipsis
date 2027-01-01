// Sala entre celulares: quién está, qué pantalla ve cada uno y los mensajes que van y vienen. La conexión la pone
// la app (Red.java) a través de NB si están cerca, o js/linea.js (WEB) por internet: NET.web dice cuál. En claude.ai no hay ninguna y esto queda apagado.
const NB = window.Android && window.Android.netPoll ? window.Android : null, PROTO = 25;
const NET = { role: null, guest: false, want: false, code: '', st: '', typed: '', run: null, me: 0, names: {}, peers: {}, gid: 0, k: 0, sent: 0, rep: null, last: null, tries: 0, web: false, ms: 0 };
const LK = { host: c => NET.web ? WEB.netHost(c, PROTO) : NB.netHost(c), join: c => NET.web ? WEB.netJoin(c, PROTO, NET.nick(), uid()) : NB.netJoin(c), send: (id, s) => { if (NET.web) WEB.netSend(id, s); else if (NB) NB.netSend(id, s); }, poll: () => NET.web ? WEB.netPoll() : NB ? NB.netPoll() : '', kick: id => { if (NET.web) WEB.netKick(id); else NB.netKick(id); }, stop: () => { if (NET.web) WEB.netStop(); else if (NB) NB.netStop(); } };
const DESDE = () => IOS ? 'Desde un iPhone' : coarse() ? 'Desde un celular' : 'Desde un computador';
NET.can = !!NB || WEB.ok; NET.nick = () => clip(SV.opts.nom, 24).trim() || (NB ? clip(NB.modelo(), 24) : DESDE()); NET.cod = () => NET.web ? WEB.lindo(NET.code) : NET.code;
const NTXT = { no: 'No encontré esa sala. Revisa el código, acerca los celulares y confirma que la sala siga abierta.', wifi: 'El Wi-Fi está apagado. Enciéndelo; no hace falta conectarse a ninguna red.', falla: 'No pude abrir la sala. Ciérrala y vuelve a intentarlo.', version: 'Tienen versiones distintas del juego. Todos necesitan la misma.', internet: 'No hay conexión a internet, o las redes que usan las salas no responden. Revisa tu conexión y reintenta.', nadie: 'Nadie contestó con ese código. Revísalo y pide a quien creó la sala que la tenga abierta en pantalla.', espera: 'Quien abrió la sala no respondió. Avísale y reintenta.', rechazo: 'Quien abrió la sala no te dejó entrar.', ruta: 'Encontré la sala, pero sus redes no dejan conectarlos directamente. Prueba con otra red, por ejemplo Wi-Fi en vez de datos móviles, o que la sala la abra la otra persona.', llena: 'La sala ya tiene cuatro jugadores.', codigo: 'Ese código ya no corresponde a esta sala.', fuera: 'Te quitaron de la sala.', cerro: 'Se cerró la sala.' };
const NSALA = { viejo: 'Este celular no admite la conexión directa', sin: 'No se pudo crear la conexión directa', permiso: 'Falta el permiso para la conexión directa' };
const clip = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
NET.isDev = d => /^n[1-3]$/.test(d); NET.nameOf = d => NET.names[d] || 'otro jugador';
NET.send = (id, o) => LK.send(id, JSON.stringify(o));
NET.all = o => { if (NET.role === 'host') for (const id in NET.peers) if (NET.peers[id].dev) NET.send(+id, o); };
NET.tell = o => { if (NET.guest) NET.send(0, o); };
NET.peerOf = d => Object.values(NET.peers).find(p => p.dev === d);
NET.input = d => NET.isDev(d) ? (NET.peerOf(d)?.feed.o || NET.idle) : null; NET.idle = blankInput();
NET.away = i => NET.guest ? i !== NET.me : NET.isDev((SV.get()?.team[i] || {}).d);
// Aspecto con que se ve a cada personaje en la sala: el que eligió quien lo maneja. El anfitrión los junta y los reparte.
NET.skin = c => { if (!NET.role) return null; if (NET.guest) return c === NET.myChar() ? SV.opts.skin[c] || 'traje' : NET.sk[c] || 'traje'; const p = NET.peerOf((SV.get()?.team.find(m => m.c === c) || {}).d); return p ? p.sk?.[c] || 'traje' : null; };
NET.skins = () => { const S = {}; for (const m of SV.get()?.team || []) S[m.c] = skinOf(m.c); return cleanSkin(S); };
NET.skinned = () => { if (NET.guest) NET.tell({ t: 'skin', l: SV.opts.skin }); else NET.share(); };
NET.sk = {};
NET.myChar = () => NET.run?.team[NET.me]?.c || 'maura';
const uid = () => { let u = ls.get('rebote.uid'); if (!/^[a-z0-9]{8,16}$/.test(u || '')) { u = Math.random().toString(36).slice(2, 10).padEnd(8, '0') + Date.now().toString(36).slice(-4); ls.set('rebote.uid', u); } return u; };

// ---- Abrir, unirse y salir ----
NET.open = () => { const s = SV.get(); if (!NET.can || !s) return; s.rid = s.rid || uid().slice(0, 4) + Date.now().toString(36); NET.reset(); NET.role = 'host'; NET.code = NET.web ? WEB.nuevo() : String(1000 + Math.random() * 9000 | 0); NET.st = 'abre'; NET.names = { me: NET.nick() }; LK.host(NET.code); };
NET.join = code => { NET.reset(); NET.role = 'guest'; NET.code = code; NET.st = NET.web ? 'linea' : 'busca'; LK.join(code); };
NET.reset = () => { NET.role = null; NET.guest = false; NET.run = null; NET.peers = {}; NET.rep = null; NET.last = null; NET.st = ''; NET.names = {}; NET.left = {}; NET.lost = ''; NET.q = []; NET.link = 0; NET.busy = false; NET.ms = 0; };
NET.begin = () => { if (!NET.want) return false; NET.want = false; NET.open(); UI.show('team'); return true; }; // vino desde «Crear sala»
NET.close = () => {
  if (!NET.role) return; if (NET.guest) NET.tell({ t: 'bye' }); else NET.all({ t: 'no', w: 'cerro' }); LK.stop();
  const s = SV.slots[SV.cur], host = NET.role === 'host'; NET.reset(); if (host && s) { s.team = s.team.filter(m => !NET.isDev(m.d)); SV.put(); }
};
NET.leave = (why, act) => { const g = NET.guest; NET.close(); NET.typed = ''; GM.g = null; SV.cur = -1; UI.show('title'); if (why && g) UI.toast(why); };
// Quienes se fueron durante la etapa salen del equipo cuando esta termina.
NET.prune = () => { if (NET.role !== 'host') return; const s = SV.get(), T = s.team.filter(m => !NET.isDev(m.d) || NET.peerOf(m.d)); if (T.length < s.team.length) { s.team = T; SV.put(); } };
NET.kick = d => { const p = NET.peerOf(d), s = SV.get(); if (p) { NET.send(p.id, { t: 'no', w: 'fuera' }); LK.kick(p.id); delete NET.peers[p.id]; } s.team = s.team.filter(m => m.d !== d); SV.put(); };

// ---- Mensajes ----
NET.poll = () => {
  if (!NET.role) return; const t = LK.poll(); if (!t) return;
  for (const l of t.split('\n')) { const i = l.indexOf(' '); if (i < 1) continue; const id = +l.slice(0, i), m = l.slice(i + 1); if (!NET.role) return;
    try { if (!id) NET.status(m); else { const o = JSON.parse(m[0] === '~' ? m.slice(1) : m); if (NET.role === 'host') NET.fromGuest(id, o); else NET.fromHost(id, o); } } catch (e) { console.warn('mensaje descartado', e); } }
};
NET.status = m => {
  const [k, a] = m.split(' '), host = NET.role === 'host';
  if (k === '!sala') { NET.st = a; UI.refresh('team'); }
  else if (k === '!entra') NET.peers[+a] = { id: +a, dev: null, feed: new Feed() };
  else if (k === '!busca') { NET.st = ['red', 'linea', 'espera', 'conecta'].includes(a) ? a : 'busca'; UI.refresh('join'); }
  else if (k === '!pide') { NET.askDraw(); if (a) { sfx('power'); if (UI.playing()) UI.toast(`${WEB.quien(a)} quiere entrar. Pausa para responderle.`); } }
  else if (k === '!ruta') UI.toast(`No se pudo conectar con ${WEB.quien(a) || 'esa persona'}: sus redes no lo permiten.`);
  else if (k === '!dentro') { NET.link = +a; NET.st = 'entra'; NET.send(NET.link, { t: 'hi', v: PROTO, code: NET.code, u: uid(), n: NET.nick(), c: NET.run ? NET.myChar() : UI.ch, rel: ACC.on(), sk: SV.opts.skin }); UI.refresh('join'); }
  else if (k === '!sale') { if (host) NET.gone(+a); else if (+a === NET.link) NET.cut(); }
  else if (k === '!error') { if (host) { NET.st = a === 'internet' ? a : 'falla'; UI.refresh('team'); } else if (NET.guest && NET.tries++ < 2 && a !== 'wifi') setTimeout(() => { if (NET.guest && UI.scr === 'lost') LK.join(NET.code); }, 1500); else { NET.st = 'error ' + a; if (!NET.guest) NET.role = null; UI.refresh('join'); UI.refresh('lost'); } }
};
// Un invitado se desconectó: a mitad de etapa se pausa para que alcance a volver.
NET.gone = id => {
  const p = NET.peers[id]; delete NET.peers[id]; if (!p?.dev) return; const n = NET.nameOf(p.dev), inGame = GM.g && GM.devs.includes(p.dev);
  if (!inGame) { const s = SV.get(); s.team = s.team.filter(m => m.d !== p.dev); SV.put(); UI.toast(`${n} salió de la sala.`); for (const q of ['team', 'map', 'stage', 'shop']) UI.refresh(q); }
  else { NET.lost = p.bye ? '' : n; UI.toast(p.bye ? `${n} dejó la sala. Su personaje queda quieto hasta que termine la etapa.` : `Se cortó la conexión con ${n}.`); if (UI.playing()) UI.pause(); else UI.refresh('pause'); }
};
NET.cut = () => { if (!NET.guest) { NET.role = null; NET.st = 'error no'; return UI.refresh('join'); } NET.st = 'corte'; NET.tries = 0; NET.rep = null; GM.g = null; UI.show('lost'); LK.join(NET.code); };

const relOk = l => unArma((Array.isArray(l) ? l : []).filter((k, i, L) => typeof k === 'string' && (RELICS.hasOwnProperty(k) || TESOROS.hasOwnProperty(k)) && L.indexOf(k) === i && !TESOROS[k]?.pacto)); // los pactos los pone la run, no cada invitado
NET.fromGuest = (id, m) => {
  const p = NET.peers[id], s = SV.get(); if (!p || !s) return;
  if (m.t === 'hi') {
    if (p.dev) return; const no = w => { NET.send(id, { t: 'no', w }); LK.kick(id); delete NET.peers[id]; };
    if (m.v !== PROTO) return no('version'); if (String(m.code) !== NET.code) return no('codigo'); const u = clip(m.u, 16), old = Object.values(NET.peers).find(q => q !== p && q.dev && q.u === u), back = old ? old.dev : NET.left[u];
    if (old) { LK.kick(old.id); delete NET.peers[old.id]; }
    let dev = back && s.team.some(t => t.d === back) && !NET.peerOf(back) ? back : null;
    if (!dev) { if (s.team.length > 3) return no('llena'); dev = ['n1', 'n2', 'n3'].find(d => !s.team.some(t => t.d === d)); const free = CHAR_IDS.filter(c => !s.team.some(t => t.c === c)); s.team.push({ c: free.includes(m.c) ? m.c : free[0], d: dev }); }
    Object.assign(p, { dev, u, rel: relOk(m.rel), sk: cleanSkin(m.sk) }); NET.left[u] = dev; NET.names[dev] = clip(m.n, 24) || 'otro jugador'; if (NET.lost === NET.names[dev]) NET.lost = ''; SV.put();
    if (GM.g && GM.devs.includes(dev)) { NET.sendGo(p); NET.photo(p.id); } if (NET.last && (GM.g || NET.last.s === 'sala')) NET.send(id, NET.last.s !== 'sala' && !GM.devs.includes(dev) ? { t: 's', s: 'sala', busy: 1 } : NET.last);
    UI.toast(`${NET.names[dev]} entró a la sala.`); sfx('power'); for (const q of ['team', 'map', 'stage', 'pause']) UI.refresh(q); return;
  }
  if (!p.dev) return; const mine = s.team.find(t => t.d === p.dev);
  switch (m.t) {
    case 'i': if (m.g === NET.gid && Array.isArray(m.l) && m.l.length < 200 && Number.isInteger(m.n)) p.feed.push(m.n, m.l.map(e => [clamp(+e[0] || 0, -100, 100), e[1] & 1023])); return;
    case 'p': if (UI.playing() && GM.devs.includes(p.dev)) { UI.toast(`${NET.nameOf(p.dev)} pausó la partida.`); UI.pause(); } return;
    case 'r': if (UI.scr === 'pause') act('resume'); return;
    case 'bye': p.bye = true; return;
    case 'rel': p.rel = relOk(m.l); return;
    case 'skin': p.sk = cleanSkin(m.l); NET.share(); for (const q of ['team', 'map']) UI.refresh(q); return;
    case 'roll': { const i = GM.devs?.indexOf(p.dev); if (GM.g && m.g === NET.gid && i >= 0 && GM.g.boss && RELICS.hasOwnProperty(m.id) && (RELICS[m.id].boss || GM.id) === GM.id) GM.g.players[i].roll = m.id; return; }
    case 'do': if (!mine || GM.g && ['game', 'pause', 'askquit'].includes(UI.scr)) return; if (m.a === 'buy') buyUp(mine.c, m.p); else if (m.a === 'refund') refundUp(mine.c); else if (m.a === 'swap') swapChar(mine); for (const q of ['team', 'map', 'shop', 'win']) UI.refresh(q);
  }
};
NET.share = () => { if (NET.role !== 'host') return; const s = SV.get(); for (const id in NET.peers) { const p = NET.peers[id]; if (p.dev) NET.send(+id, { t: 'run', s, sk: NET.skins(), nm: NET.names, me: s.team.findIndex(m => m.d === p.dev) }); } };
// Pantalla del anfitrión que siguen los demás. En menús propios (mapa, tienda, equipo) los invitados esperan en la sala.
NET.shown = (s, arg) => {
  if (NET.role !== 'host' || s === 'askquit' || (s === 'opts' && UI.back === 'pause') || (s === 'shop' && UI.bk) || (arg && NET.last?.s === s && NET.last.arg === arg)) return; // mirar las mejoras desde el resumen no saca a los demás de él
  if (s === 'game') NET.lost = '';
  const o = ['game', 'pause', 'win', 'fail', 'over', 'end'].includes(s) ? { t: 's', s, arg } : { t: 's', s: 'sala' }; if (o.s === 'sala' && NET.last?.s === 'sala') return; NET.last = o;
  for (const id in NET.peers) { const p = NET.peers[id]; if (p.dev && (o.s === 'sala' || GM.devs.includes(p.dev))) NET.send(+id, o); }
};

// ---- Etapa, en el anfitrión ----
NET.sendGo = p => NET.send(p.id, { t: 'go', g: NET.gid, ...NET.cfg, me: GM.devs.indexOf(p.dev) });
NET.go = () => {
  NET.k = NET.sent = 0; if (NET.role !== 'host') return; NET.gid++; const g = GM.g, s = SV.get(); NET.cfg = { id: GM.id, team: g.players.map(p => ({ cid: p.cid, lv: s.up[p.cid] || {}, run: s.run.sk[p.cid] || [], rel: Object.keys(p.rl) })), diff: s.diff, pac: s.run.pac || [], help: (s.fails[GM.id] || 0) > 1 && !((s.stars[GM.id] || 0) & 1), hint: g.showHint };
  g.help = ''; VW.me = GM.devs.findIndex(d => !NET.isDev(d)); for (const p of Object.values(NET.peers)) if (p.dev) { p.feed = new Feed(); NET.sendGo(p); }
};
NET.feed = () => { if (NET.role !== 'host') return; NET.k++; for (const id in NET.peers) NET.peers[id].feed.next(); };
NET.photo = to => { const F = GM.devs.map(d => NET.isDev(d) ? NET.peerOf(d)?.feed : null); LK.send(to, '~' + JSON.stringify({ t: 'f', f: NET.gid, k: NET.k, a: F.map(f => f ? f.ack : -1), q: F.map((f, i) => encIn(f ? f.o : NET.q[i] || NET.idle)), g: GM.g.pack() })); };
NET.snap = (g, q) => { NET.q = q; if (NET.role !== 'host' || NET.k - NET.sent < SNAP || !Object.keys(NET.peers).length) return; NET.sent = NET.k; NET.photo(0); };
NET.events = l => { if (NET.role === 'host' && l.length) NET.all({ t: 'e', g: NET.gid, l: l.map(lite) }); };

// ---- En el invitado: todo lo recibido se revisa antes de usarlo ----
const int = (v, a, b) => Math.round(num(v, a, b, a));
NET.fromHost = (id, m) => {
  switch (m.t) {
    case 'no': return NET.guest || UI.scr === 'join' ? NET.refused(m.w) : null;
    case 'run': {
      const s = cleanSave(m.s); if (!s) return; const T = (Array.isArray(m.s.team) ? m.s.team : []).filter(t => t && CHARS.hasOwnProperty(t.c)).slice(0, 4).map(t => ({ c: t.c, d: NET.isDev(t.d) ? t.d : 'touch' })), first = !NET.guest;
      s.team = T; NET.run = s; NET.sk = cleanSkin(m.sk); NET.me = int(m.me, 0, 3); NET.guest = true; NET.tries = 0; NET.names = {}; for (const k of ['me', 'n1', 'n2', 'n3']) if (m.nm?.[k]) NET.names[k] = clip(m.nm[k], 24);
      if (first || UI.scr === 'lost') { NET.st = 'ok'; GM.g = null; UI.show('sala'); sfx('power'); } else for (const q of ['sala', 'shop', 'win']) UI.refresh(q); return;
    }
    case 'go': {
      if (!NET.guest || !STAGE.hasOwnProperty(m.id) || !Array.isArray(m.team)) return; const team = m.team.slice(0, 4).filter(t => CHARS.hasOwnProperty(t.cid)).map(t => ({ cid: t.cid, lv: Object.fromEntries(UPGRADES.map(u => [u.id, int(t.lv?.[u.id], 0, u.max)])), run: (Array.isArray(t.run) ? t.run : []).filter(k => SKILLS.hasOwnProperty(k)), rel: relOk(t.rel) }));
      const same = m.g === NET.gid; NET.gid = m.g; NET.me = int(m.me, 0, team.length - 1); const g = GM.g = new Game(STAGE[m.id], team, { diff: m.diff, help: !!m.help, pac: (Array.isArray(m.pac) ? m.pac : []).filter(k => PACTOS.includes(k)) }); GM.id = m.id; GM.over = 0; GM.acc = 0; GM.last = 0; GM.devs = []; g.showHint = !!m.hint; g.lives = NET.run?.lives; NET.rep = new Replica(g, NET.me); if (NET.web) NET.rep.top = 120; NET.done = NET.won = false; IN.clear(); VW.load(g); VW.me = NET.me; if (!same) { ACC.got = null; ACC.hall = []; ACC.draw(m.id); } if (ACC.roll) NET.tell({ t: 'roll', g: m.g, id: ACC.roll }); return UI.show('game');
    }
    case 'f': if (NET.rep && m.f === NET.gid && Number.isInteger(m.k) && okFoto(m.g, GM.g.n) && Array.isArray(m.a) && Array.isArray(m.q) && m.q.length === GM.g.n && m.q.every(e => Array.isArray(e) && Math.abs(e[0]) <= 100 && Number.isInteger(e[1])) && Number.isInteger(m.a[NET.me])) NET.rep.snap(m); return;
    case 'e': if (NET.rep && m.g === NET.gid && Array.isArray(m.l)) for (const e of m.l) if (!(e.i === NET.me && MINE.has(e.k))) NET.fx(e); return;
    case 's': {
      if (!NET.guest) return; const s = m.s; NET.busy = !!m.busy; if (['win', 'fail', 'over', 'end'].includes(s)) NET.done = true;
      if (s === 'game') { if (NET.rep) { IN.clear(); GM.last = 0; UI.show('game'); } } else if (s === 'pause') { if (NET.rep && UI.scr !== 'pause' && !(UI.scr === 'opts' && UI.back === 'pause')) UI.show('pause'); }
      else if (s === 'win' && NET.rep) { const r = m.arg || {}, w = { id: GM.id, now: int(r.now, 0, 7), t: num(r.t, 0, 9999), hits: int(r.hits, 0, 999), pick: int(r.pick, 0, 1e6), base: int(r.base, 0, 1e6), bonus: int(r.bonus, 0, 1e6), first: !!r.first, rec: !!r.rec, life: int(r.life, 0, 2), lau: !!r.lau, par: int(r.par, 1, 9999) }; if (!NET.won) { NET.won = true; ACC.win(GM.g, w); } UI.show('win', w, 450); }
      else if (s === 'over' && NET.run) ACC.check(), ACC.save(), UI.show('over', { left: clip(m.arg?.left, 120) }, 450);
      else if (s === 'fail' && NET.rep) ACC.check(), ACC.save(), UI.show('fail', { pick: int(m.arg?.pick, 0, 1e6), help: !!m.arg?.help, left: clip(m.arg?.left, 120) }, 450); else if (s === 'end' && NET.rep) { if (!NET.won) { NET.won = true; ACC.win(GM.g, { id: GM.id, now: 1 | (GM.g.hits ? 0 : 4), t: GM.g.t, hits: GM.g.hits }); } UI.show('end', { life: int(m.arg?.life, 0, 2), lau: !!m.arg?.lau }, 450); }
      else if (s === 'sala') { GM.g = null; NET.rep = null; if (!['sala', 'shop', 'askleave', 'col'].includes(UI.scr) && !(UI.scr === 'opts' && UI.back !== 'pause')) UI.show('sala'); else UI.refresh('sala'); }
    }
  }
};
NET.refused = w => { const t = NTXT[w] || NTXT.cerro; if (NET.guest) return NET.leave(t); LK.stop(); NET.role = null; NET.st = 'error ' + (NTXT[w] ? w : 'cerro'); UI.refresh('join'); };
NET.fx = e => { const g = GM.g; if (!g || !UI.playing() || !e || typeof e.k !== 'string' || !Object.values(e).every(v => sano(v, 1e5)) || e.k === 'tes' && !g.breaks0.some(b => b.item === e.id) || e.i !== undefined && !g.players[e.i] || e.k === 'skill' && !(SKILLS.hasOwnProperty(e.id) && RARITY.hasOwnProperty(e.rar)) || e.k === 'skWait' && !SKILLS.hasOwnProperty(e.id) || e.k === 'combi' && !COMBOS.some(c => c.id === e.id) || e.k === 'power' && !POWERS.hasOwnProperty(e.item) || e.k === 'relic' && !RELICS.hasOwnProperty(e.id) || e.k === 'tes' && !TESOROS.hasOwnProperty(e.id)) return; ACC.event(g, e, e.i === NET.me); VW.fx(g, e); sfx(e.k, e); if (e.k === 'hurt' && e.i === NET.me) IN.buzz('touch'); };
NET.frame = (g, dt) => {
  const r = NET.rep, on = UI.playing(); if (!r) return;
  if (on) {
    GM.acc += dt; const q = inputs()[0]; let n = 0; while (GM.acc >= DT && n++ < 12) { GM.acc -= DT; if (r.stalled) continue; r.step(q); }
    const ev = g.ev; g.ev = []; for (const e of ev) if (e.i === NET.me && MINE.has(e.k)) NET.fx(e);
    if (r.out.length) { const l = NET.web ? r.wait : r.out; NET.tell({ t: 'i', g: NET.gid, n: r.n - l.length, l }); r.out = []; } // por internet se repite todo lo que el anfitrión aún no confirma: si un envío se pierde, el siguiente lo trae
  }
  r.draw(on ? dt : 0, () => VW.draw(g, on ? clamp(GM.acc / DT, 0, 1) : 1, on ? dt : 0)); if (on && r.stalled) VW.label('Esperando al otro jugador…', 320, 180, 18, '#ffd34d', 'center', 5);
};

// ---- Botones propios de la sala ----
NET.act = (k, p) => {
  if (UI.scr === 'multi') NET.nom();
  switch (k) {
    case 'roomnew': NET.web = p === 'web'; NET.want = true; UI.show('slots'); return true;
    case 'room': if (!NET.role) NET.web = p === 'web'; NET.open(); UI.again(); return true;
    case 'roomoff': NET.close(); UI.again(); return true;
    case 'wifi': NB.wifi(); return true;
    case 'multi': if (NET.role) NET.close(); NET.want = false; UI.show('multi'); return true;
    case 'join': NET.web = p === 'web'; NET.typed = ''; NET.st = ''; UI.show('join'); return true;
    case 'dig': if (NET.role) return true; NET.st = ''; if (p === 'x') NET.typed = NET.typed.slice(0, -1); else NET.typed = (NET.typed.length > 3 ? '' : NET.typed) + p; if (NET.typed.length === 4 && p !== 'x') NET.join(NET.typed); UI.again(); return true;
    case 'entrar': { NET.nom(); const c = WEB.limpio($('#cod')?.value); NET.typed = c; if (c.length < WEB.LARGO) { UI.toast('El código tiene ocho letras y números. Revisa que esté completo.'); return true; } NET.join(c); UI.again(); return true; }
    case 'codcopy': copyTxt(NET.cod(), 'Código copiado. Envíaselo a quien quieras que entre.'); return true;
    case 'deja': case 'nodeja': { const n = WEB.deja(p, k === 'deja'); NET.askDraw(); if (n && k === 'deja') UI.toast(`Conectando con ${n}…`); return true; }
    case 'again': NET.join(NET.typed || NET.code); UI.show('join'); return true;
    case 'nojoin': LK.stop(); NET.reset(); if (!NET.web) NET.typed = ''; UI.again(); return true;
  }
  if (!NET.guest) return false;
  if (k === 'leave') { NET.leave(); return true; } if (k === 'askleave') { UI.show('askleave'); return true; }
  if (k === 'resume') { NET.tell({ t: 'r' }); return true; }
  if (k === 'buy') { NET.tell({ t: 'do', a: 'buy', p }); sfx('buy'); return true; } if (k === 'refund') { NET.tell({ t: 'do', a: 'refund' }); return true; } if (k === 'myswap') { NET.tell({ t: 'do', a: 'swap' }); return true; }
  if (k === 'back') { NET.st = 'corte'; NET.tries = 0; UI.again(); LK.join(NET.code); return true; }
  if (k === 'keep') { NET.keep(); return true; }
  if (['shop', 'shopback', 'st', 'col', 'ct', 'rel', 'colback', 'opts', 'optback', 'shake', 'bind', 'bindpad', 'botones', 'skins', 'skin', 'skok', 'btw', 'bth', 'bt0', 'btok', 'lv', 'cfg', 'cfgnew', 'cfgname', 'cfgok', 'cfgdel', 'keys0'].includes(k)) return false;
  UI.show(k === 'sala' && UI.scr === 'askleave' && NET.rep && !NET.done ? 'pause' : 'sala'); return true;
};
// Guarda en este equipo una copia de la run, para poder seguirla después sin el anfitrión.
NET.keep = () => {
  const s = cleanSave(JSON.parse(JSON.stringify(NET.run))), c = NET.myChar(); let i = SV.slots.findIndex(o => o && !o.deleted && o.cop && o.rid && o.rid === s.rid); if (i >= 0 && SV.slots[i].play > s.play) return UI.toast(`Tu copia, «${SV.slots[i].name}», tiene más avance. No la reemplacé.`);
  const had = i >= 0; if (i < 0) i = SV.slots.findIndex(o => !o || o.deleted); if (i < 0) return UI.toast('No tienes espacios libres. Borra una run y vuelve a intentarlo.'); s.team = [{ c, d: 'touch' }]; s.name = s.name || SV.fresh(); delete s.run.rel; s.cop = 1; /* solo se actualiza lo que ya era copia: nunca se pisa una run propia */ SV.slots[i] = s; s.updated = Date.now(); UI.toast(ls.set('rebote.s' + i, s) ? `Copia ${had ? 'actualizada' : 'guardada'} en tus runs, como «${s.name}».` : 'No se pudo guardar en ' + HERE + '.');
};

// ---- Partes de pantalla ----
NET.note = () => (NET.role === 'host' && NET.lost ? `<p><b>Se cortó la conexión con ${esc(NET.lost)}.</b> ${NET.web ? 'Volverá a entrar solo cuando recupere internet.' : 'Volverá a entrar solo si está cerca.'} También puede usar el código ${NET.cod()}.</p>` : NET.guest ? '<p class="soft">La pausa es para todos.</p>' : '') + NET.lag();
// Demora de la conexión por internet, con el jugador más lento.
NET.lag = () => NET.web && NET.role ? `<p class="soft" data-lag>${NET.ms ? `Demora de la conexión: ${NET.ms} ms.` : ''}</p>` : '';
setInterval(() => { if (!NET.web || !NET.role || document.hidden) return; NET.ms = Math.round(WEB.demora()); for (const e of document.querySelectorAll('[data-lag]')) e.textContent = NET.ms ? `Demora de la conexión: ${NET.ms} ms.` : ''; }, 2000);
NET.nom = () => { const e = $('#nom'); if (!e) return; const n = clip(e.value, 24).trim(); if (n !== (SV.opts.nom || '')) { SV.opts.nom = n; SV.saveOpts(); if (NET.role === 'host') { NET.names.me = NET.nick(); NET.share(); } } };
// Quienes piden entrar, encima de cualquier menú. No toma el foco, para que nadie acepte sin querer.
NET.askDraw = () => {
  const u = $('#ui'); $('#pide')?.remove(); if (NET.role !== 'host' || !NET.web || !WEB.pide.length || UI.scr === 'game') return; const { g, n } = WEB.pide[0], d = document.createElement('section'); d.id = 'pide'; d.className = 'card'; d.setAttribute('role', 'alertdialog');
  d.innerHTML = `<p><b>¿Dejar entrar a ${esc(n)}?</b> <span class="soft">Acepta solo si conoces a esa persona.</span></p><div class="acts">${btn('deja:' + g, 'Dejar entrar', 'sun')}${btn('nodeja:' + g, 'No')}</div>`; u.append(d);
};
NET.after = () => `<p class="soft">${esc(NET.nameOf('me'))} elige qué sigue.</p><div class="acts">${btn('shop', 'Mejoras', 'sun')}${btn('sala', 'Ver la sala')}</div>`;
const nomH = () => `<label class="soft" for="nom">Tu nombre, como lo verán los demás</label><input id="nom" type="text" maxlength="24" autocomplete="off" value="${esc(SV.opts.nom || '')}" placeholder="${esc(NB ? clip(NB.modelo(), 24) : DESDE())}">`;
NET.card = () => {
  if (!NET.can) return ''; const a = NET.st, wifi = `<div class="acts">${btn('wifi', 'Encender Wi-Fi', 'main')}${btn('room', 'Reintentar')}</div>`;
  if (NET.role !== 'host') return `<section class="card room"><div><h3>Jugar con otros</h3><p>Cada persona juega en su propia pantalla${NB ? ': por internet, estén donde estén, o cerca, sin internet' : ', por internet'}.</p></div>${WEB.ok ? btn('room:web', 'Sala por internet', 'main') : ''}${NB ? btn('room', 'Sala cercana', WEB.ok ? '' : 'main') : ''}</section>`;
  if (a === 'internet') return `<section class="card room"><div><h3>La sala no se abrió</h3><p>${NTXT.internet}</p></div>${btn('room:web', 'Reintentar', 'main')}</section>`;
  if (a === 'falla' || a === 'wifi') return `<section class="card room"><div><h3>${a === 'wifi' ? 'El Wi-Fi está apagado' : 'La sala no se abrió'}</h3><p>${a === 'wifi' ? 'Enciéndelo y reintenta. No hace falta conectarse a ninguna red.' : NTXT.falla}</p></div>${a === 'wifi' ? wifi : btn('room', 'Reintentar', 'main')}</section>`;
  if (NET.web) return `<section class="card room"><div><h3>${a === 'abre' ? 'Abriendo la sala…' : 'Código de la sala'}</h3><p>${a === 'abre' ? 'Tarda unos segundos.' : 'Envíaselo a quien quieras que entre: en Jugar con otros, Unirme por internet. Después de enviarlo vuelve aquí: te preguntaré antes de dejar pasar a cada persona.'}</p>${NET.lag()}</div>${a === 'abre' ? '' : `<b class="code num">${NET.cod()}</b><div class="acts">${btn('codcopy', 'Copiar código', 'sun')}${btn('roomoff', 'Cerrar sala', 'ghost')}</div>`}</section>`;
  return `<section class="card room"><div><h3>${a === 'abre' ? 'Abriendo la sala…' : 'Código de la sala'}</h3><p>${a === 'abre' ? 'Tarda unos segundos.' : `En los otros celulares: Jugar con otros, Unirme cerca. ${a === 'directo' ? '' : a === 'inversa' ? 'La primera persona puede tardar medio minuto en entrar.' : `<b>${NSALA[a] || NSALA.sin}. ${a === 'sin' ? 'Apaga y enciende el Wi-Fi y abre la sala de nuevo. Si sigue igual, conéctense' : a === 'permiso' ? 'Dale a la app el permiso de dispositivos cercanos o ubicación, o conéctense' : 'Conéctense'} todos a la misma red Wi-Fi o a la zona Wi-Fi de uno de ustedes.</b>`}`}</p></div>${a === 'abre' ? '' : `<b class="code num">${NET.code}</b>`}${btn('roomoff', 'Cerrar sala', 'ghost')}</section>`;
};
const ROOMS = {
  multi: () => { const box = (t, x, w, m) => `<section class="card"><h3>${t}</h3><p>${x}</p><div class="acts push">${btn('roomnew' + w, 'Crear sala', m)}${btn('join' + w, 'Unirme', 'sun')}</div></section>`;
    return `<div class="wrap"><div class="bar"><h2>Jugar con otros</h2>${btn('title', 'Volver', 'ghost')}</div><div class="grid">${WEB.ok ? box('Por internet', 'Cada persona donde esté, en Android, iPhone o computador. Quien crea la sala comparte un código y acepta a cada persona.', ':web', 'main') : ''}${NB ? box('Cerca, sin internet', 'Los celulares Android se conectan directo por Wi-Fi, sin router. Solo hay que tener el Wi-Fi encendido y estar cerca.', '', WEB.ok ? '' : 'main') : ''}</div><p class="soft">Hasta cuatro jugadores. Todos juegan en la run de quien crea la sala, y el avance se guarda en su equipo.</p><section class="card">${nomH()}</section></div>`; },
  join: () => { if (NET.web) { const a = NET.st, busy = NET.role === 'guest' && !a.startsWith('error'), e = a.startsWith('error') && a.slice(6), t = busy ? { espera: 'La sala existe. Esperando a que te dejen entrar…', conecta: 'Te aceptaron. Conectando…', entra: 'Entrando a la sala…' }[a] || 'Buscando la sala…' : e ? NTXT[e] || NTXT.nadie : 'Pídele el código a quien creó la sala.';
      return `<div class="pop"><section class="card"><h2>Unirme por internet</h2>${busy ? `<b class="code num">${NET.cod()}</b>` : `<label class="soft" for="cod">Código de la sala</label><input id="cod" type="text" class="cod" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-2345" value="${esc(NET.typed.length > 4 ? WEB.lindo(NET.typed) : NET.typed)}">`}<p role="status" class="${e ? '' : 'soft'}">${t}</p><div class="acts">${busy ? btn('nojoin', 'Cancelar') : btn('entrar', e ? 'Reintentar' : 'Entrar', 'main') + btn('multi', 'Volver', 'ghost')}</div></section></div>`; }
    const a = NET.st, busy = NET.role === 'guest' && !a.startsWith('error'), e = a.startsWith('error') && a.slice(6), t = busy ? { busca: 'Conectando con el otro celular. Puede tardar hasta medio minuto…', red: 'Buscando la sala en la red Wi-Fi…', entra: 'Entrando a la sala…' }[a] || 'Conectando…' : e ? NTXT[e] || NTXT.no : 'Pídele el código a quien abrió la sala.';
    return `<div class="pop wide"><section class="card join"><div><h2>Unirme</h2><p class="code num" aria-label="Código">${[0, 1, 2, 3].map(i => `<span>${NET.typed[i] || '·'}</span>`).join('')}</p><p role="status" class="${e ? '' : 'soft'}">${t}</p><div class="acts">${busy ? btn('nojoin', 'Cancelar') : (e === 'wifi' ? btn('wifi', 'Encender Wi-Fi', 'main') : '') + (e ? btn('again', 'Reintentar', e === 'wifi' ? '' : 'main') : '') + btn('multi', 'Volver', 'ghost')}</div></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => btn('dig:' + n, n, '', busy ? 'disabled' : '')).join('')}<span></span>${btn('dig:0', 0, '', busy ? 'disabled' : '')}${btn('dig:x', 'Borrar', 'ghost', busy ? 'disabled' : '')}</div></section></div>`; },
  sala: () => { const s = NET.run, T = s.team; return `<div class="wrap"><div class="bar"><h2>Sala ${NET.cod()}</h2>${livesH(s.lives)}${coinsH(s.coins)}${btn('shop', 'Mejoras', 'sun')}${btn('col', 'Colección')}${btn('opts', 'Opciones')}${btn('askleave', 'Dejar la sala', 'ghost')}</div><p role="status"><b>${NET.busy ? 'Hay una etapa en curso. Entras en la próxima.' : `${esc(NET.nameOf('me'))} está eligiendo la etapa.`}</b> <span class="soft">«${esc(s.name)}», ${DIFFS[s.diff].name.toLowerCase()}, ${starsOf(s)} de ${STAGES.filter(g => sees(g.route) || s.stars[g.id]).length * 3} estrellas.</span></p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))">${T.map((m, i) => `<section class="card"><h3>${CHARS[m.c].name}${i === NET.me ? ' (tú)' : ''}</h3>${hero_(m.c)}<p>${CHARS[m.c].trait}.</p>${i === NET.me ? btn('myswap', 'Cambiar', 'push') : `<p class="soft push">${NET.isDev(m.d) ? esc(NET.nameOf(m.d)) : i ? 'Con mando' : esc(NET.nameOf('me'))}</p>`}</section>`).join('')}</div>${s.run.pac || runList(s).length ? `<div class="chips">${pactList(s)}${runList(s).map(([c, k]) => chip(k, true, c)).join('')}</div>` : ''}<div class="row">${btn('keep', 'Guardar una copia de esta run')}<span class="soft">Para seguirla después en ${HERE}.</span></div>${NET.lag()}</div>`; },
  lost: () => { const e = NET.st.startsWith('error'); return `<div class="pop"><section class="card"><h2>Se cortó la conexión</h2><p role="status">${e ? NTXT[NET.st.slice(6)] || NTXT.no : NET.web ? 'Intentando volver a la sala…' : 'Intentando volver a la sala. Acerca los celulares.'}</p><div class="acts">${e ? btn('back', 'Reintentar', 'main') : ''}${btn('leave', 'Dejar la sala', e ? 'ghost' : '')}</div></section></div>`; },
  askleave: () => `<div class="pop"><section class="card"><h2>¿Dejar la sala?</h2><p>Los demás pueden seguir jugando. Puedes volver a entrar con el código ${NET.cod()}.</p><div class="acts">${btn('sala', 'Quedarme', 'main')}${btn('leave', 'Dejar la sala')}</div></section></div>`,
};
