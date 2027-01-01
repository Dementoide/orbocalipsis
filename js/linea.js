// Salas por internet. Los equipos se conectan directamente entre sí (WebRTC, siempre cifrado); no hay un servidor del juego.
// Para encontrarse usan dos redes públicas de avisos (MQTT). Por ahí solo pasan unos pocos mensajes, cifrados con el código
// de la sala, y la dirección de cada uno se envía recién cuando quien abrió la sala acepta a la otra persona.
// Ofrece a room.js lo mismo que la app para las salas cercanas (Red.java): netHost, netJoin, netSend, netPoll, netKick y netStop.
const WEB = (() => {
  // dentro de claude.ai el navegador no deja que una página se conecte con otros equipos
  const ok = typeof window !== 'undefined' && !window.claude && !!window.RTCPeerConnection && !!window.WebSocket && !!(window.crypto && crypto.subtle);
  const REDES = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', LARGO = 8; // sin letras ni números que se confundan
  const MAXMSG = 200000, SILENCIO = 7000, te = ok ? new TextEncoder() : null, td = ok ? new TextDecoder() : null;
  const hex = a => Array.from(a, x => (x + 256).toString(16).slice(1)).join(''), azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  const esHex = (s, n) => typeof s === 'string' && s.length === n && /^[0-9a-f]+$/.test(s), firma = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s))));
  const nuevo = () => { let s = ''; while (s.length < LARGO) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) s += ABC[b % ABC.length]; } return s; };
  const limpio = s => String(s || '').toUpperCase().split('').filter(c => ABC.includes(c)).join('').slice(0, LARGO), lindo = s => s.slice(0, 4) + '-' + s.slice(4);

  // ---- Red de avisos: lo mínimo de MQTT 3.1.1 sobre WebSocket ----
  const txt = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const paq = (t, b) => { const l = []; let n = b.length; do { const d = n % 128; n = Math.floor(n / 128); l.push(n ? d | 128 : d); } while (n); return new Uint8Array([t, ...l, ...b]); };
  function aviso(url, tema, llega, cambia) {
    const R = { on: false }; let w = null, buf = [], fin = false, espera = 1000, pulso = 0, plazo = 0, otra = 0;
    const baja = () => { clearInterval(pulso); clearTimeout(plazo); if (R.on) { R.on = false; cambia(); } w = null; if (!fin) { clearTimeout(otra); otra = setTimeout(abre, espera); espera = Math.min(15000, espera * 2); } };
    const abre = () => {
      if (fin || w) return; clearTimeout(otra); let s; try { s = w = new WebSocket(url, 'mqtt'); } catch { return baja(); } s.binaryType = 'arraybuffer'; buf = []; plazo = setTimeout(() => s.close(), 10000);
      s.onopen = () => s.send(paq(16, [...txt('MQTT'), 4, 2, 0, 30, ...txt('orb' + azar(8))])); s.onclose = () => { if (w === s) baja(); }; s.onerror = () => {};
      s.onmessage = e => {
        if (!(e.data instanceof ArrayBuffer) || buf.length + e.data.byteLength > 60000) return s.close(); for (const x of new Uint8Array(e.data)) buf.push(x);
        for (;;) {
          let i = 1, n = 0, k = 0, d; if (buf.length < 2) return; do { d = buf[i++]; if (d === undefined) return; n += (d & 127) * 2 ** k; k += 7; } while (d & 128 && k < 28); if (n > 60000) return s.close(); if (buf.length < i + n) return;
          const t = buf[0] >> 4, b = buf.slice(i, i + n); buf = buf.slice(i + n);
          if (t === 2) { if (b[1]) return s.close(); s.send(paq(130, [0, 1, ...txt(tema), 0])); } else if (t === 9) { clearTimeout(plazo); espera = 1000; pulso = setInterval(() => { if (s.readyState === 1) s.send(new Uint8Array([192, 0])); }, 15000); R.on = true; cambia(); }
          else if (t === 3) llega(new Uint8Array(b.slice((b[0] << 8) + b[1] + 2)));
        }
      };
    };
    R.envia = (a, b) => { if (R.on && w && w.readyState === 1) w.send(paq(48, [...txt(a), ...b])); }; R.sigue = () => { if (!fin && (!w || w.readyState > 1)) { w = null; espera = 1000; abre(); } };
    R.cierra = () => { fin = true; clearInterval(pulso); clearTimeout(plazo); clearTimeout(otra); if (w) { const s = w; w = null; try { s.close(); } catch { /* ya cerrada */ } } R.on = false; }; abre(); return R;
  }

  // ---- Compresión de las fotos del juego: así cada una cabe en un solo paquete ----
  const zip = ok && !!window.CompressionStream && !!window.DecompressionStream;
  const encoge = async s => new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  const estira = async b => { const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), L = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAXMSG) { r.cancel(); throw new Error('foto demasiado grande'); } L.push(value); } return new Blob(L).text(); };

  // ---- Estado de la sala ----
  let S = null; const llaves = {}; // llaves: con qué volver a entrar a una sala sin pedir permiso otra vez
  const W = { ok, nuevo, limpio, lindo, LARGO, pide: [] };
  const cola = (Z, id, m, suelto) => { if (suelto) { const e = Z.sale.find(e => e.id === id && e.suelto); if (e) { e.m = m; return; } } if (Z.sale.length > 3000) { if (id) quita(Z, id); return; } Z.sale.push({ id, m, suelto }); };
  const avisa = (Z, m) => cola(Z, 0, m);
  const manda = async (Z, tema, o) => {
    const c = crypto.getRandomValues(new Uint8Array(12)), b = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: c, additionalData: te.encode(tema) }, Z.clave, te.encode(JSON.stringify({ ...o, m: azar(8) })))); if (Z !== S && !Z.adios) return;
    const p = new Uint8Array(12 + b.length); p.set(c); p.set(b, 12); for (const r of Z.redes) r.envia(tema, p);
  };
  const quita = (Z, id) => { const p = Z.pares.get(id); if (!p) return; Z.pares.delete(id); cierra(p); if (p.listo) avisa(Z, '!sale ' + id); };
  const cierra = p => { p.fin = true; clearTimeout(p.reloj); clearTimeout(p.ultimo); clearInterval(p.repite); try { p.pc.close(); } catch { /* ya cerrada */ } };

  // Conexión directa con una persona. e: ordenado y seguro; f: fotos y controles, donde lo atrasado se descarta.
  function par(Z, id, g, a, ofrece, alListo, alFallar) {
    const pc = new RTCPeerConnection({ iceServers: ICE }), p = { id, g, pc, a, listo: false, antes: [], visto: Date.now(), n: 0, bytes: 0, desde: 0, cands: [], dicho: false };
    p.e = pc.createDataChannel('e', { negotiated: true, id: 0 }); p.f = pc.createDataChannel('f', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); p.e.binaryType = p.f.binaryType = 'arraybuffer';
    const abierto = () => { if (p.listo || p.fin || p.e.readyState !== 'open' || p.f.readyState !== 'open') return; p.listo = true; p.visto = Date.now(); clearTimeout(p.reloj); clearInterval(p.repite); alListo(p); for (const [s, l] of p.antes) entra(Z, p, s, l); p.antes = []; };
    p.e.onopen = p.f.onopen = abierto; p.e.onclose = () => { if (!p.fin && p.listo) quita(Z, id); };
    pc.onconnectionstatechange = () => { if (p.fin) return; if (pc.connectionState === 'failed') { if (p.listo) quita(Z, id); else { cierra(p); alFallar(p); } } };
    const recibe = (d, suelto) => {
      const t = Date.now(), n = typeof d === 'string' ? d.length : d.byteLength; p.visto = t; if (t - p.desde > 1000) { p.desde = t; p.n = 0; p.bytes = 0; } p.n++; p.bytes += n; if (n > MAXMSG || p.n > 600 || p.bytes > 3e6) return quita(Z, id); // nadie que juegue de verdad envía tanto
      if (typeof d === 'string') { if (p.listo) entra(Z, p, d, suelto); else if (p.antes.length < 50) p.antes.push([d, suelto]); } else if (suelto && zip) estira(d).then(s => { if (!p.fin && p.listo) entra(Z, p, '~' + s, true); }).catch(() => {});
    };
    p.e.onmessage = e => recibe(e.data, false); p.f.onmessage = e => recibe(e.data, true);
    let lote = 0; pc.onicecandidate = e => { if (!e.candidate || !e.candidate.candidate) return; p.cands.push({ candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex }); if (p.dicho && !lote) lote = setTimeout(() => { lote = 0; if (!p.fin) manda(Z, a, { t: 'c', g, i: p.i, c: p.cands.slice(-12) }); }, 200); };
    // espera un momento a conocer la propia dirección, para que todo viaje en un solo aviso
    p.di = async t => { await new Promise(r => { const fin = Date.now() + 1500, v = setInterval(() => { if (p.fin || pc.iceGatheringState === 'complete' || p.cands.some(c => c.candidate.includes('srflx')) || Date.now() > fin) { clearInterval(v); r(); } }, 50); }); if (p.fin) return; p.dicho = true; p.msg = () => manda(Z, a, { t, g, i: p.i, sdp: pc.localDescription.sdp }); p.msg(); };
    p.suma = L => { for (const c of (Array.isArray(L) ? L : []).slice(0, 12)) if (c && typeof c.candidate === 'string' && c.candidate.length < 400) { const x = { candidate: c.candidate, sdpMid: typeof c.sdpMid === 'string' ? c.sdpMid.slice(0, 16) : '0', sdpMLineIndex: 0 }; if (pc.remoteDescription) pc.addIceCandidate(x).catch(() => {}); else (p.luego = p.luego || []).push(x); } };
    p.oye = async (type, sdp) => { if (typeof sdp !== 'string' || sdp.length > 20000 || pc.remoteDescription || p.oyo) return false; p.oyo = true; await pc.setRemoteDescription({ type, sdp }); for (const c of p.luego || []) pc.addIceCandidate(c).catch(() => {}); return true; };
    p.reloj = setTimeout(() => { if (!p.listo && !p.fin) { cierra(p); alFallar(p); } }, 20000);
    if (ofrece) pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => p.di('oferta')).catch(() => {}); return p;
  }
  // Mensajes del otro equipo: los que empiezan con ! son de la conexión, no del juego.
  const entra = (Z, p, s, suelto) => { if (s.startsWith('!p')) { if (/^!p\d{1,15}$/.test(s) && p.e.readyState === 'open') p.e.send('!q' + s.slice(2)); return; } if (s.startsWith('!q')) { const m = performance.now() - +s.slice(2); if (m >= 0 && m < 1e4) p.ms = p.ms ? p.ms * .7 + m * .3 : m; return; } if (s.startsWith('!k ')) { if (!Z.host && esHex(s.slice(3), 32)) llaves[Z.codigo] = s.slice(3); return; } if (s[0] === '!') return; cola(Z, p.id, s, suelto); };

  // ---- Quien abre la sala ----
  const anfitrion = async (Z, o) => {
    const g = o.g; if (!esHex(g, 16)) return; const a = Z.tema + '/' + g, di = x => manda(Z, a, { ...x, g }); let q = Z.gente.get(g);
    if (o.t === 'quiero') {
      if (o.v !== Z.v) return di({ t: 'no', w: 'version' }); const i = Number.isInteger(o.i) ? o.i : 0;
      if (!q) {
        if (Z.gente.size > 60) return; const tok = Z.toks.get(String(o.u)), prueba = tok && await firma(tok + g) === o.p; q = Z.gente.get(g); if (q) return;
        if (!prueba && [...Z.gente.values()].filter(q => q.st === 'pide').length > 3) return; if (!prueba && Z.pares.size > 2) return di({ t: 'no', w: 'llena' });
        q = { g, a, u: clip(o.u, 16), n: clip(o.n, 24) || 'Alguien', st: prueba ? 'pasa' : 'pide', i, t: Date.now() }; Z.gente.set(g, q); if (q.st === 'pide') { lista(Z); avisa(Z, '!pide ' + g); }
      }
      q.t = Date.now(); if (q.st === 'pide') return di({ t: 'oido' }); if (q.st === 'no') return di({ t: 'no', w: 'rechazo' }); if (q.st === 'fuera') return;
      if (q.par && !q.par.fin && q.par.i >= i) { if (!q.par.listo && q.par.msg && !q.par.oyo) q.par.msg(); return; } if (i > 3) return; q.i = i; return llama(Z, q);
    }
    if (!q || !q.par || q.par.fin || o.i !== q.par.i) { if (q && o.t === 'chao' && q.st === 'pide') { Z.gente.delete(g); lista(Z); avisa(Z, '!pide'); } return; }
    if (o.t === 'respuesta') q.par.oye('answer', o.sdp).catch(() => {}); else if (o.t === 'c') q.par.suma(o.c);
  };
  const lista = Z => { if (Z === S) W.pide = [...Z.gente.values()].filter(q => q.st === 'pide').map(q => ({ g: q.g, n: q.n })); };
  const llama = (Z, q) => {
    if (q.par) { Z.pares.delete(q.par.id); cierra(q.par); } if (Z.pares.size > 2 && ![...Z.pares.values()].some(p => p.u === q.u)) { q.st = 'fuera'; return manda(Z, q.a, { t: 'no', g: q.g, w: 'llena' }); }
    const p = q.par = par(Z, ++Z.seq, q.g, q.a, true, p => { const k = Z.toks.get(q.u) || azar(16); Z.toks.set(q.u, k); p.e.send('!k ' + k); avisa(Z, '!entra ' + p.id); }, p => { Z.pares.delete(p.id); if (q.i > 0) avisa(Z, '!ruta ' + q.g); }); p.i = q.i; p.u = q.u; Z.pares.set(p.id, p);
  };
  W.deja = (g, si) => { const q = S && S.gente.get(g); if (!q || q.st !== 'pide') return ''; q.st = si ? 'pasa' : 'no'; if (si) llama(S, q); else manda(S, q.a, { t: 'no', g, w: 'rechazo' }); lista(S); return q.n; };
  W.quien = g => { const q = S && S.gente.get(g); return q ? q.n : ''; };

  // ---- Quien se une ----
  const invitado = async (Z, o) => {
    if (o.g !== Z.g || Z.entro) return; if (o.t === 'oido') { if (!Z.oido) { Z.oido = Date.now(); avisa(Z, '!busca espera'); } return; }
    if (o.t === 'no') return falla(Z, /^[a-z]{2,10}$/.test(o.w) ? o.w : 'cerro');
    if (o.t === 'oferta') {
      if (o.i !== Z.i) return; if (Z.par) { if (Z.par.msg && !Z.par.listo) Z.par.msg(); return; } avisa(Z, '!busca conecta');
      const p = Z.par = par(Z, 1, Z.g, Z.tema + '/h', false, p => { Z.entro = true; clearInterval(Z.llama); avisa(Z, '!dentro 1'); }, () => { Z.pares.delete(1); Z.par = null; if (Z.i++ > 0) falla(Z, 'ruta'); else Z.toca(); }); p.i = o.i; Z.pares.set(1, p); p.suma(Z.sueltos); Z.sueltos = [];
      try { if (await p.oye('offer', o.sdp)) { await p.pc.setLocalDescription(await p.pc.createAnswer()); p.di('respuesta'); } } catch { /* el plazo de la conexión lo resuelve */ } return;
    }
    if (o.t === 'c' && o.i === Z.i) { if (Z.par) Z.par.suma(o.c); else if (Array.isArray(o.c)) Z.sueltos = o.c.slice(0, 12); }
  };
  const falla = (Z, w) => { if (Z.muerta) return; avisa(Z, '!error ' + w); Z.muerta = true; Z.cierra(); };

  const abre = async (codigo, host, datos) => {
    W.netStop(); W.pide = []; const Z = S = { codigo, host, ...datos, sale: [], redes: [], pares: new Map(), gente: new Map(), toks: new Map(), seq: 0, vistos: new Set(), sueltos: [], i: 0, t0: Date.now(), g: ok ? azar(8) : '' };
    Z.cierra = () => { clearInterval(Z.vida); clearInterval(Z.llama); for (const r of Z.redes) r.cierra(); for (const p of Z.pares.values()) cierra(p); };
    try {
      const base = await crypto.subtle.importKey('raw', te.encode(codigo), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: te.encode('orbocalipsis/sala/1'), iterations: 250000, hash: 'SHA-256' }, base, 384));
      Z.tema = 'orbo/' + hex(b.slice(0, 16)); Z.clave = await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
    } catch { return falla(Z, 'internet'); } if (Z !== S) return;
    const mio = Z.tema + (host ? '/h' : '/' + Z.g), ad = te.encode(mio); let ritmo = 0, desde = 0;
    const llega = async c => {
      const t = Date.now(); if (t - desde > 1000) { desde = t; ritmo = 0; } if (++ritmo > 60 || c.length < 30 || c.length > 30000 || Z.muerta) return; let o; try { o = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.slice(0, 12), additionalData: ad }, Z.clave, c.slice(12)))); } catch { return; } // no sabe el código
      if (!o || typeof o !== 'object' || !esHex(o.m, 16) || Z.vistos.has(o.m) || Z !== S) return; Z.vistos.add(o.m); if (Z.vistos.size > 4000) Z.vistos = new Set([...Z.vistos].slice(-1000)); (host ? anfitrion : invitado)(Z, o);
    };
    const cambia = () => { if (Z.redes.some(r => r.on) && !Z.lista) { Z.lista = Date.now(); if (host) avisa(Z, '!sala linea'); else Z.toca(); } };
    if (!host) { const k = llaves[codigo], p = k && await firma(k + Z.g); Z.toca = () => manda(Z, Z.tema + '/h', { t: 'quiero', g: Z.g, i: Z.i, v: Z.v, n: Z.n, u: Z.u, ...(p ? { p } : {}) }); Z.llama = setInterval(() => { if (Z.lista && !Z.entro) Z.toca(); }, 3000); avisa(Z, '!busca linea'); }
    if (Z !== S) return; Z.redes = REDES.map(u => aviso(u, mio, llega, cambia)); let ult = Date.now();
    Z.vida = setInterval(() => {
      const t = Date.now(); if (t - ult > 4000) for (const p of Z.pares.values()) p.visto = t; ult = t; // el equipo estuvo dormido: da tiempo a que lleguen noticias
      if (!Z.lista && t - Z.t0 > 15000) { if (host) { if (!Z.dijo) { Z.dijo = true; avisa(Z, '!error internet'); } } else return falla(Z, 'internet'); }
      if (!host && Z.lista && !Z.entro && !Z.par) { if (!Z.oido && t - Z.lista > 45000) return falla(Z, 'nadie'); if (Z.oido && t - Z.oido > 180000) return falla(Z, 'espera'); }
      if (host) { let c = false; for (const [g, q] of Z.gente) if (q.st === 'pide' && t - q.t > 12000) { Z.gente.delete(g); c = true; } if (c) { lista(Z); avisa(Z, '!pide'); } }
      for (const [id, p] of [...Z.pares]) if (p.listo) { if (t - p.visto > SILENCIO) quita(Z, id); else if (p.e.readyState === 'open') p.e.send('!p' + Math.round(performance.now())); }
    }, 1000);
  };

  // ---- Lo que usa room.js ----
  W.netHost = (codigo, v) => { abre(codigo, true, { v }); }; W.netJoin = (codigo, v, n, u) => { abre(codigo, false, { v, n, u }); };
  W.netPoll = () => { if (!S || !S.sale.length) return ''; const L = S.sale; S.sale = []; return L.map(e => e.id + ' ' + e.m + '\n').join(''); };
  W.netSend = (id, m) => {
    if (!S) return; const suelto = m[0] === '~' || m.startsWith('{"t":"i"'); for (const p of S.pares.values()) if (p.listo && (!id || p.id === id)) {
      if (!suelto) { if (p.e.readyState !== 'open') continue; if (p.e.bufferedAmount > 2e6) quita(S, p.id); else p.e.send(m); } else if (p.f.readyState === 'open' && p.f.bufferedAmount < 40000) {
        if (m[0] === '~' && zip) { const q = p; m0(m).then(b => { if (q.f.readyState === 'open') q.f.send(b); }).catch(() => {}); } else p.f.send(m); }
    }
  };
  let ultM = '', ultP = null; const m0 = m => { if (m !== ultM) { ultM = m; ultP = encoge(m.slice(1)); } return ultP; }; // la misma foto va a todos: se comprime una vez
  W.netKick = id => { const Z = S; id = +id; setTimeout(() => { if (Z === S && Z) quita(Z, id); }, 300); };
  W.netStop = () => { const Z = S; S = null; W.pide = []; if (!Z) return; Z.adios = true; if (!Z.host && Z.lista && !Z.entro && !Z.muerta && Z.toca) manda(Z, Z.tema + '/h', { t: 'chao', g: Z.g }); setTimeout(() => Z.cierra(), 300); }; // deja salir el último mensaje
  // cuánto tarda la ida y vuelta con el más lento, en ms
  W.demora = () => { let m = 0; for (const p of S ? S.pares.values() : []) if (p.listo) m = Math.max(m, p.ms || 0); return m; };
  if (ok) { document.addEventListener('visibilitychange', () => { if (!document.hidden && S) for (const r of S.redes) r.sigue(); }); addEventListener('online', () => { if (S) for (const r of S.redes) r.sigue(); }); }
  return W;
})();
