// Personajes: recorta las hojas de js/sprites.js y prepara cada cuadro al pedirlo. Los dibujos nacen en herramientas/personajes.html.
// Los pijamas se dibujaron con la cara de Maura (NENE); aquí toman la piel, los ojos y las cejas de quien los usa.
const NENE = { s: '#f4b98e', S: '#d9925f', bl: '#f58a78', i: '#7a4526', br: '#6a2a2a' }, CARAS = {
  bruno: { s: '#8a5638', S: '#6d3f27', bl: '#b8543f', i: '#4a2a1c', br: '#3a2438' },
  cosmo: { s: '#bd7c52', S: '#9a5c3b', bl: '#d9705a', i: '#5a3220', br: '#2c1c22' },
  iris: { s: '#ffd6b6', S: '#eeb092', bl: '#f58a78', i: '#8a3fd0', br: '#7a4a9a' },
};
const edgeOf = c => { const [r, g, b] = rgb(c); return '#' + [r * .5 + 18, g * .42 + 8, b * .5 + 22].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }; // tono del contorno junto a cada color
ART.sheet = {}; ART.sets = {};
ART.ready = Promise.all(Object.keys(SHEETS).map(k => new Promise(ok => { const im = ART.sheet[k] = new Image(); im.onload = im.onerror = ok; im.src = 'data:image/png;base64,' + SHEETS[k]; })));
class Frame { // r y l: mirando a cada lado; wr y wl: en blanco, para el destello del golpe
  constructor(src, n) { this.r = mkc(RW, RH); this.r.getContext('2d').drawImage(src, n % SHEET_COLS * RW, (n / SHEET_COLS | 0) * RH, RW, RH, 0, 0, RW, RH); }
  get l() { return this._l || (this._l = flip(this.r)); }
  get wr() { return this._w || (this._w = tint(this.r, '#ffffff')); }
  get wl() { return this._v || (this._v = flip(this.wr)); }
  get sr() { return this._s || (this._s = tint(this.r, '#8f4fd0')); } // sombra gemela
  get sl() { return this._z || (this._z = flip(this.sr)); }
}
ART.charSet = (cid, skin = 'traje') => {
  const key = cid + '.' + skin; if (ART.sets[key]) return ART.sets[key];
  let src = ART.sheet[skin === 'traje' ? cid : skin]; const C = skin !== 'traje' && CARAS[cid];
  if (C) {
    const c = mkc(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); const im = x.getImageData(0, 0, c.width, c.height), D = im.data, M = new Map(), n = h => parseInt(h.slice(1), 16);
    for (const k in NENE) { M.set(n(NENE[k]), rgb(C[k])); M.set(n(edgeOf(NENE[k])), rgb(edgeOf(C[k]))); }
    for (let i = 0; i < D.length; i += 4) { const v = M.get(D[i] << 16 | D[i + 1] << 8 | D[i + 2]); if (v && D[i + 3]) { D[i] = v[0]; D[i + 1] = v[1]; D[i + 2] = v[2]; } } x.putImageData(im, 0, 0); src = c;
  }
  const set = {}; FRAMES.forEach((f, i) => { let F; Object.defineProperty(set, f, { get: () => F || (F = new Frame(src, i)) }); });
  set.head = mkc(38, 34); set.head.getContext('2d').drawImage(set.idle0.r, -13, -13);
  set.hero = mkc(RW, 70); set.hero.getContext('2d').drawImage(set.retrato.r, 0, -8); return ART.sets[key] = set;
};
// Aspecto que lleva cada personaje: el elegido en Opciones; en una sala, cada persona trae el suyo.
const skinOf = cid => NET.skin(cid) || SV.opts.skin[cid] || 'traje';
const charURL = {}, charSrc = (id, part = 'head', skin = skinOf(id)) => { const k = [id, skin, part].join('.'); return charURL[k] || (charURL[k] = ART.charSet(id, skin)[part].toDataURL()); };
