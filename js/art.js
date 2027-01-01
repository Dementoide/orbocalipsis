// Todo el arte se genera aquí: sprites a partir de texto, bolas, objetos, fondos y bloques.
const mkc = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const OUT = '#1a1626';
function sprite(rows, pal, outline = true) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length, c = mkc(w + 2, h + 2), x = c.getContext('2d');
  const at = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
  if (outline) { x.fillStyle = OUT; for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) x.fillRect(i + 1, j + 1, 1, 1); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (at(i, j)) { x.fillStyle = pal[rows[j][i]] || '#f0f'; x.fillRect(i + 1, j + 1, 1, 1); }
  return c;
}
const flip = c => { const o = mkc(c.width, c.height), x = o.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return o; };
const tint = (c, col) => { const o = mkc(c.width, c.height), x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, o.width, o.height); return o; };

const disc = (x, cx, cy, r, c) => { x.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); x.fillRect(cx - w, cy + j, w * 2, 1); } };
const ART = { chars: {}, balls: {}, icons: {}, bg: {}, glow: {} };
// Los invasores. n: glóbulo de un ojo; h: meteoro con grietas; x: platillo que flota. Paleta de oscuro a claro.
const BALLC = {
  n: ['#1f5a24', '#3b8c26', '#6cc22f', '#9fe046', '#d0f77c', '#f9ffe0'], h: ['#3a2230', '#663c40', '#9c6450', '#cc9068', '#f0c492', '#fff2d6'], x: ['#292a5e', '#474d99', '#7684cf', '#a7b7f0', '#d9e5ff', '#ffffff'],
  globo: ['#571250', '#8a1f7a', '#c638a2', '#ec69c6', '#ffb2e6', '#fff0fb'], geoda: ['#573008', '#8c5310', '#c6881d', '#edb53a', '#ffe08c', '#fffbe0'],
  nucleo: ['#4b1f7e', '#7032b0', '#9a4fe0', '#c07cf7', '#e2b8ff', '#ffffff'], guardian: ['#7a4a12', '#ab6e1b', '#dc9a2c', '#f7c352', '#ffe39a', '#fffbe8'], titan: ['#3a1420', '#6d1f2c', '#a8322f', '#dd5a3a', '#ffa35e', '#fff0cf'],
  globulo: ['#1f5a24', '#3b8c26', '#6cc22f', '#9fe046', '#d0f77c', '#f9ffe0'], boya: ['#153a6b', '#235d9f', '#3a90cf', '#69c3ee', '#b6ebff', '#f4fdff'], ancla: ['#1b2a4a', '#2c4570', '#47699c', '#6f93c2', '#b0cbe8', '#f2f9ff'], idolo: ['#145246', '#1d7a62', '#2fae8a', '#62d6ae', '#b8ffe6', '#f2fff9'], escarabajo: ['#0d3b4a', '#125a6b', '#1c8291', '#35b3b5', '#8fe6d6', '#f0fffb'],
  platillo: ['#4a1d2e', '#8a2f3f', '#c8514a', '#f0855a', '#ffc58a', '#fff4e0'], sonda: ['#3a4058', '#5a6382', '#8791ad', '#b4bdd3', '#dfe6f2', '#ffffff'], cometa: ['#8a2a1a', '#c8481f', '#f57a2c', '#ffae45', '#ffdf8a', '#fffbe6'], pendulo: ['#6e4712', '#9d6a1d', '#d0962f', '#f0be52', '#ffe29a', '#fffbe8'], cucu: ['#4a2a1c', '#74432a', '#a5653b', '#cf8f56', '#f0c48c', '#fff4e0'],
  ariete: ['#2e2a3a', '#4a4560', '#6c6685', '#948eac', '#c8c3da', '#ffffff'], hidra: ['#1b4a22', '#28702f', '#3f9c42', '#6cc95c', '#b5f08e', '#f6ffe8'], reina: ['#0d0716', '#351b57', '#7a4a10', '#f0b83c', '#f3e6cd', '#ffffff'],
  cerebro: ['#5a1f45', '#8c3563', '#c65a86', '#ec8aa8', '#ffc0cf', '#fff2f4'], flor: ['#5e1230', '#93203f', '#d43a55', '#ff6f74', '#ffb0a2', '#fff1e6'], gusano: ['#4a2a16', '#7a4720', '#b8732e', '#e0a04a', '#ffd58a', '#fff8e0'], origen: ['#0c4a3e', '#127a58', '#22b070', '#5fe08a', '#c0ffb0', '#f8fff0'],
  yunque: ['#1c2130', '#343c52', '#56617d', '#8491ad', '#bcc8dc', '#f4f8ff'], grua: ['#5e4208', '#95690e', '#d39a1a', '#f6c534', '#ffe88c', '#fffbe0'], matriz: ['#4a140c', '#862412', '#cf4a18', '#ff8a2c', '#ffd06a', '#fff8d8'],
  morsa: ['#3a2a3c', '#5e4456', '#8a6672', '#b58d90', '#dcbcb4', '#fff4ec'], nevisca: ['#2c4a78', '#4a76ac', '#7ba8d4', '#abd0ee', '#dcf0ff', '#ffffff'], coloso: ['#123a5c', '#1f618c', '#3592bc', '#66c4e0', '#b4ecf6', '#ffffff'],
};
const BPAD = { n: 1, h: 2, x: 5, reina: 26, globo: 14, guardian: 17, titan: 21, ancla: 18, escarabajo: 15, cometa: 12, cucu: 14, ariete: 17, hidra: 20, gusano: 12, origen: 17, yunque: 13, grua: 17, cerebro: 12, matriz: 13 }, HUECO = { reina: 1, yunque: 1, grua: 1, matriz: 1, nucleo: 1, cometa: 1, gusano: 1, origen: 1 }; // margen para anillos y rocas: no cuenta para los choques
function ballArt(key, r, pad = 0) {
  const c = mkc(r * 2 + 3 + pad * 2, r * 2 + 3 + pad * 2), x = c.getContext('2d'), m = r + 1 + pad, P = BALLC[key];
  const edge = key === 'h' ? a => r * (.96 + Math.sin(a * 5 + 1) * .045 + Math.sin(a * 9 + r) * .03) : key === 'idolo' ? a => r * Math.min(1.08, .92 / Math.pow(Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6, 1 / 6)) : key === 'nevisca' ? a => r * (.9 + Math.abs(Math.sin(a * 4 + .6)) * .14) : key === 'coloso' ? a => r * (.93 + (Math.abs((a * 7 / 6.2832 + 20) % 1 - .5)) * .16) : key === 'sonda' ? a => r * .93 / Math.cos((a + 6.676) % .7854 - .3927) : () => r + .2;
  const inside = (i, j) => { const dx = i - m, dy = j - m; return Math.hypot(dx, dy) <= edge(Math.atan2(dy, dx)); };
  if (key === 'globulo') for (const s of [-1, 1]) { const ax = m + s * r * .42, h = r > 12 ? 5 : 4; x.fillStyle = OUT; x.fillRect(ax - 1.5 + s | 0, m - r - h + 1, 3, h + 2); x.fillRect((ax - 2 + s * 2) | 0, m - r - h - 1, 5, 5); x.fillStyle = P[3]; x.fillRect((ax + s) | 0, m - r - h + 2, 1, h + 2); x.fillStyle = '#ff6fd0'; x.fillRect((ax - 1 + s * 2) | 0, m - r - h, 3, 3); }
  if (!HUECO[key]) for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { // HUECO: los de silueta propia no llevan esfera
    if (!inside(i, j)) { if (inside(i - 1, j) || inside(i + 1, j) || inside(i, j - 1) || inside(i, j + 1)) { x.fillStyle = OUT; x.fillRect(i, j, 1, 1); } continue; }
    const dx = (i - m) / r, dy = (j - m) / r, d = Math.hypot(dx, dy), nz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)), q = (i + j) & 1 ? .18 : -.18; let l = (-dx * .45 - dy * .6 + nz * .75) * 4.1 + .4 + q, col = null;
    if (key === 'n' || key === 'globulo') { l = Math.min(l, 4.2); if (d > .84) l = dy > .1 ? 1 : 2.4; for (const [a, b, s] of [[-.62, .42, .17], [-.3, .72, .12], [.6, .5, .2], [.72, -.22, .11]]) if (Math.hypot(dx - a, dy - b) < s) l -= 1.3; }
    if (key === 'h') { l = ((Math.floor((dx + 2) * 3.2 + Math.sin(dy * 4)) * 7 + Math.floor((dy + 2) * 3.2 + Math.sin(dx * 5)) * 3) % 3) * .6 + (-dx * .5 - dy * .8) * 1.7 + 1.5; for (const [a, b, s] of [[-.45, -.5, .2], [.5, .45, .24], [.55, -.45, .13], [-.5, .55, .15]]) { const e = Math.hypot(dx - a, dy - b); if (e < s) l = e > s * .6 && dy > b ? 3.6 : .6; }
      if (r > 5) { const k = Math.abs(dy - .32 - Math.sin(dx * 7) * .13), u = Math.abs(dx + .1 - Math.sin(dy * 8) * .12); if (k < .06 + .3 / r || u < .05 && dy > .3) col = k < .05 ? '#ffd34d' : '#ff7a2a'; } }
    if (key === 'platillo') { if (dy < -.08) { const h = Math.hypot(dx, dy + .1); col = d > .9 ? '#1d6a8c' : h > .74 ? '#4fc4e4' : dx + dy < -.78 ? '#bdf3ff' : '#17486a'; } else l = 2.6 - dy * 2.2 - dx * .8 + q; }
    if (key === 'x') { if (dy < -.1) { const h = Math.hypot(dx, dy + .12), al = Math.hypot(dx / .36, (dy + .34) / .34); col = d > .8 ? '#2b8fb8' : al < 1 && r > 5 ? '#8fe046' : dx < -.3 && dx + dy < -.62 && dx + dy > -.95 ? '#eaffff' : h > .62 ? '#4fc4e4' : '#1c5f86'; } else l = dy > .55 ? 1.6 - dx + q : 3 - dy * 2 - dx + q; }
    if (key === 'geoda') { const u = Math.round((i - m) / 11), v = Math.round((j - m) / 10), hx = i - m - u * 11 - (v & 1 ? 5 : 0), hy = j - m - v * 10, e = Math.max(Math.abs(hx) * .9 + Math.abs(hy) * .5, Math.abs(hy)); if (e < 3.4 && d < .86 && d > .45) col = e < 2 ? '#ffd34d' : P[0]; }
    if (key === 'coloso') { const u = Math.floor((dx * .8 + dy * .5 + 3) * 3.4), v = Math.floor((dy * .9 - dx * .4 + 3) * 2.8); l = l * .55 + (u * 5 + v * 3) % 4 * .55 + .5; if (Math.abs(dx - .28 - Math.sin(dy * 9) * .1) < .03 && dy < -.2 || Math.abs(dy - .5 + Math.sin(dx * 8) * .08) < .025) col = '#0c2a44'; }
    if (key === 'idolo') { if (Math.abs(dx) > .72 && ((j - m + 40) / 5 | 0) % 2) l -= 1.2; if (Math.abs(dy + .62) < .05 || Math.abs(dy - .78) < .05) l = .4; }
    x.fillStyle = col || P[clamp(Math.round(l), 0, 5)]; x.fillRect(i, j, 1, 1);
  }
  const f = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(Math.round(m + a), Math.round(m + b), Math.round(w), Math.round(h)); };
  if (key === 'n') { if (r > 5) { const e = Math.round(r * .42), y = m - Math.round(r * .1); disc(x, m, y, e + 1, P[0]); disc(x, m, y, e, '#fff'); if (r > 12) f(P[1], -r * .3, r * .55, r * .6, 2); } else { f('#fff', -2, -2, 4, 4); f(OUT, 0, -1, 2, 2); } }
  if (key === 'h' && r > 5) for (const s of [-1, 1]) { const w = Math.max(3, r * .3), a = s * r * .34 - w / 2; f(OUT, a - 1, -r * .2 - 1, w + 2, r * .2 + 2); f('#ffd34d', a, -r * .2, w, r * .2); f('#fff', a + w / 2 - 1, -r * .2, 2, r * .2); f(P[0], a - 1, -r * .2 - 2, w + 2, 2); }
  if (key === 'x') { const h = Math.max(2, Math.round(r * .28)), w = r + (r > 5 ? 4 : 2); f(OUT, -w - 1, -1, w * 2 + 3, h + 2); f(P[3], -w, 0, w * 2 + 1, h); f(P[5], -w, 0, w * 2 + 1, 1); if (r > 5) { const n = r > 20 ? 7 : r > 12 ? 5 : 3, s = Math.max(1, h - 3); for (let i = 0; i < n; i++) f(['#ffd34d', '#ff6fd0'][i % 2], (i / (n - 1) - .5) * w * 1.6 - s / 2, 2, s + 1, s); for (const e of [-1, 1]) f(OUT, e * r * .14 - 1, -r * .42, Math.max(1, r * .1), Math.max(2, r * .16)); } }
  if (key.length > 1) face(f, r, key, P);
  return c;
}
function face(f, r, key, P) {
  const eye = (a, b, s, c = '#e8413f') => { for (let j = -s; j <= s; j++) { const w = Math.round(Math.sqrt(s * s - j * j)); f(OUT, a - w - 1, b + j, w * 2 + 3, 1); } for (let j = -s + 1; j < s; j++) { const w = Math.round(Math.sqrt((s - 1) ** 2 - j * j)); f('#fff', a - w, b + j, w * 2 + 1, 1); } const q = Math.max(2, s >> 1); f(c, a - q, b - q + 1, q * 2 + 1, q * 2); f(OUT, a - (q >> 1), b - q + 1, q + 1, q * 2); f('#fff', a - q + 1, b - q + 2, 1, 2); };
  const lid = (a, b, w, s) => { for (let i = 0; i < w; i++) f(P[0], a + i, b + (s > 0 ? i : w - i) * .35, 1, 4); }, slit = (a, b, w, c) => { for (let i = 0; i < w; i++) { const y = b + (a < 0 ? i : w - i) * .4; f(OUT, a + i, y - 1, 1, 6); f(c, a + i, y, 1, 4); f('#fff', a + i, y + 1, 1, 1); } };
  const jaw = (w, b, c = '#fff') => { f(OUT, -w, b, w * 2 + 1, 7); for (let i = -w + 1; i < w - 1; i += 4) { f(c, i, b, 3, 2); f(c, i + 1, b + 2, 1, 2); } }, horn = (a, b, h, c) => { f(OUT, a - 2, b - h, 5, h + 2); f(P[3], a - 1, b - h + 1, 3, h + 1); f(OUT, a - 3, b - h - 5, 7, 7); f(c, a - 2, b - h - 4, 5, 5); };
  // Figuras para las siluetas propias: polígono, elipse y disco con contorno. c puede ser un color o (dx, dy) => color.
  const blob = (in_, x0, y0, x1, y1, c, o = OUT) => { for (let j = y0 - 1; j <= y1 + 1; j++) for (let i = x0 - 1; i <= x1 + 1; i++) if (in_(i, j)) f(typeof c === 'function' ? c(i, j) : c, i, j, 1, 1); else if (o && (in_(i - 1, j) || in_(i + 1, j) || in_(i, j - 1) || in_(i, j + 1))) f(o, i, j, 1, 1); };
  const poly = (L, c, o) => { const X = L.map(q => q[0]), Y = L.map(q => q[1]); blob((i, j) => { let k = false; for (let a = 0, b = L.length - 1; a < L.length; b = a++) if ((L[a][1] > j + .01) !== (L[b][1] > j + .01) && i < (L[b][0] - L[a][0]) * (j + .01 - L[a][1]) / (L[b][1] - L[a][1]) + L[a][0]) k = !k; return k; }, Math.floor(Math.min(...X)), Math.floor(Math.min(...Y)), Math.ceil(Math.max(...X)), Math.ceil(Math.max(...Y)), c, o); };
  const elip = (a, b, w, h, c, o) => blob((i, j) => ((i - a) / w) ** 2 + ((j - b) / h) ** 2 <= 1, a - w | 0, b - h | 0, a + w + 1 | 0, b + h + 1 | 0, c, o), both = fn => { fn(1); fn(-1); }, mir = (L, s) => L.map(([a, b]) => [a * s, b]);
  const luz = (Q, w, h, cx = 0, cy = 0) => (i, j) => Q[clamp(Math.round((-(i - cx) / w * .5 - (j - cy) / h * .75) * 2.2 + (Q.length - 1) / 2 + ((i + j) & 1 ? .2 : -.2)), 0, Q.length - 1)]; // sombreado de arriba a la izquierda
  switch (key) {
    case 'reina': { // máscara de marfil, halo de oro y un manto de sombra que termina en jirones
      const oro = ['#7a4a10', '#c8851d', '#f0b83c', '#ffe08c'], man = ['#0d0716', '#1d0f33', '#351b57', '#56307f'], mar = ['#a8917a', '#d8c4a6', '#f3e6cd', '#ffffff'];
      for (let i = 0; i < 11; i++) { const a = Math.PI + i / 10 * Math.PI, l = i % 2 ? 44 : 54, c = Math.cos(a), s = Math.sin(a); poly([[c * 27 - s * 4, -6 + s * 27 + c * 4], [c * l, -4 + s * l], [c * 27 + s * 4, -6 + s * 27 - c * 4]], oro[i % 2 ? 1 : 2]); if (!(i % 2)) { f(OUT, c * l - 3, -4 + s * l - 3, 6, 6); f('#ff2f5e', c * l - 2, -4 + s * l - 2, 4, 4); f('#ffd0da', c * l - 2, -4 + s * l - 2, 2, 1); } }
      elip(0, -6, 31, 30, luz(oro, 31, 30, 0, -6)); elip(0, -6, 26, 25, '#26123f');
      both(s => { poly(mir([[14, 4], [36, -4], [45, 12], [40, 30], [35, 16], [30, 10], [16, 16]], s), luz(man, 40, 34)); poly(mir([[38, 24], [46, 34], [40, 44], [40, 34], [35, 42], [35, 30]], s), luz(mar, 40, 60, 0, 40)); });
      for (const [a, w, h] of [[-26, 7, 40], [26, 7, 41], [-14, 8, 52], [14, 8, 50], [0, 9, 57]]) poly([[a - w, 8], [a + w, 8], [a + w * .7, h - 14], [a + (a < 0 ? -2 : 2), h], [a - w * .7, h - 14]], (i, j) => j > h - 12 ? '#b01c4c' : man[(Math.abs(i - a) < 2 ? 3 : i < a ? 2 : 1)]);
      poly([[-23, 2], [23, 2], [29, 22], [17, 33], [0, 37], [-17, 33], [-29, 22]], luz(man, 28, 26, 0, 14)); for (let i = -2; i < 3; i++) f('#e0a93a', i * 9 - 1, 24 - Math.abs(i) * 2, 3, 3);
      poly([[0, 12], [6, 19], [0, 28], [-6, 19]], (i, j) => i < 0 && j < 20 ? '#ff8fa8' : '#e0204e');
      poly([[-15, -27], [0, -34], [15, -27], [18, -12], [12, 4], [4, 13], [-4, 13], [-12, 4], [-18, -12]], luz(mar, 18, 26, 0, -10));
      poly([[-13, -28], [0, -44], [13, -28], [5, -25], [0, -16], [-5, -25]], luz(oro, 13, 16, 0, -28)); f(OUT, -2, -33, 5, 7); f('#ff2f5e', -1, -32, 3, 5);
      both(s => { poly(mir([[3, -9], [15, -17], [14, -9], [7, -5]], s), '#1a0a24'); poly(mir([[6, -9], [13, -14], [12, -9], [8, -7]], s), '#ff2f5e'); f('#ffd0da', s * 10 - 1, -11, 2, 2); f('#c21a48', s * 9 - 1, -4, 2, 10); f(OUT, s * 11 - 2, -20, 5, 3); f('#ff2f5e', s * 11 - 1, -19, 3, 1); });
      f('#6a1430', -4, 6, 9, 2); f(OUT, -2, 6, 5, 1); break; }
    case 'globo': { // bicornio negro, monóculo y bigote blanco
      both(s => { poly(mir([[24, 6], [41, 2], [43, 12], [28, 18]], s), '#ffd34d'); for (let i = 0; i < 5; i++) f(i % 2 ? '#d79b25' : '#fff0a8', s * (29 + i * 3) - 1, 13 - i, 2, 6); });
      poly([[-44, -14], [-34, -27], [-14, -38], [0, -45], [14, -38], [34, -27], [44, -14], [22, -20], [0, -22], [-22, -20]], luz(['#120e1c', '#1f1a30', '#352d4c'], 44, 18, 0, -28)); poly([[-44, -14], [-22, -20], [0, -22], [22, -20], [44, -14], [22, -16], [0, -18], [-22, -16]], '#ffd34d'); elip(0, -31, 6, 6, '#ffd34d'); f('#c638a2', -2, -33, 5, 5); f('#fff', -2, -33, 2, 2);
      f(OUT, -19, -9, 12, 8); f('#fff', -18, -8, 10, 6); f('#7032b0', -14, -7, 4, 5); f(P[1], -20, -12, 13, 4); elip(12, -5, 10, 10, '#ffd34d'); elip(12, -5, 8, 8, '#fff'); f('#7032b0', 9, -8, 7, 7); f(OUT, 11, -7, 3, 5); f('#fff', 9, -8, 2, 2); for (let i = 0; i < 6; i++) f('#ffd34d', 21 + i, 3 + i * 3, 2, 2);
      f(P[1], -4, 1, 8, 6); f(P[4], -3, 1, 3, 2); both(s => poly(mir([[0, 9], [8, 7], [20, 11], [28, 5], [25, 17], [14, 20], [3, 16]], s), luz(['#b9b4cc', '#e9e6f4', '#ffffff'], 26, 14, 0, 12))); f(OUT, -5, 21, 11, 3); break; }
    case 'nucleo': { // corazón de plasma sin rostro, entre cuatro garras de metal
      const met = ['#1a1c30', '#343a5c', '#5a6490', '#97a4cf']; elip(0, 0, 27, 27, (i, j) => { const d = Math.hypot(i, j) + Math.sin(Math.atan2(j, i) * 7) * 2.4; return d < 7 ? '#ffffff' : d < 11 ? '#c8fbff' : d < 15 ? '#5fe0ff' : d < 19 ? '#c07cf7' : d < 23 ? '#9a3fe0' : '#4b1f7e'; }, '#2a0f52');
      for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .785, c = Math.cos(a), s = Math.sin(a), R = L => L.map(([u, v]) => [u * c - v * s, u * s + v * c]); poly(R([[17, 0], [25, -14], [36, -15], [42, -6], [42, 6], [36, 15], [25, 14]]), luz(met, 40, 40)); poly(R([[29, -5], [38, -4], [38, 4], [29, 5]]), k % 2 ? '#5fe0ff' : '#ff6fd0'); }
      f(OUT, -2, -13, 5, 27); f('#ff5d8a', -1, -12, 3, 25); f('#fff', -1, -5, 2, 9); break; }
    case 'guardian': { // yelmo cerrado con penacho rojo
      const br = ['#5e3208', '#96591a', '#cf8a2a', '#f3bd58', '#ffe6a0']; poly([[-7, -30], [-20, -42], [-6, -48], [12, -46], [28, -36], [34, -20], [22, -26], [8, -31]], (i, j) => (i * 2 + j + 90) % 6 < 2 ? '#8c1626' : j < -40 ? '#ff6a5a' : '#d8303c');
      f(OUT, -34, -13, 69, 7); f(br[4], -33, -12, 67, 5); f(br[1], -33, -9, 67, 2); for (const a of [-28, -16, 14, 26]) f(br[1], a, -11, 3, 3);
      poly([[-24, -5], [24, -5], [22, 3], [6, 5], [6, 27], [-6, 27], [-6, 5], [-22, 3]], '#140c18'); both(s => { f('#5fe0ff', s * 14 - 5, -3, 10, 5); f('#fff', s * 14 - 1, -3, 3, 5); for (let i = 0; i < 4; i++) f(br[0], s * 17 - 5, 10 + i * 5, 10 - i, 2); }); break; }
    case 'titan': { // toro de lava: cuernos enormes y argolla
      const mar = ['#8a6a48', '#c9a878', '#efdcb0', '#fffaea']; both(s => { poly(mir([[16, -20], [28, -20], [40, -25], [45, -38], [42, -50], [52, -36], [51, -20], [40, -8], [24, -7]], s), luz(mar, 50, 24, 0, -28)); poly(mir([[27, -8], [42, -4], [37, 6], [27, 3]], s), P[1]); });
      both(s => { poly(mir([[5, -5], [21, -14], [21, -5], [10, 0]], s), OUT); poly(mir([[8, -5], [19, -11], [18, -6], [10, -2]], s), '#ffd34d'); f('#fff', s * 14 - 1, -8, 3, 3); }); poly([[-3, -26], [4, -26], [2, -14], [7, -8], [0, -2], [1, -12], [-5, -18]], '#ffb347');
      elip(0, 16, 19, 12, luz(['#4a1420', '#8a2a30', '#c85a48'], 19, 12, 0, 16)); both(s => elip(s * 8, 14, 4, 4, '#140c18')); elip(0, 24, 7, 7, '#ffd34d'); elip(0, 23, 4, 4, '#8a2a30'); break; }
    case 'ancla': { // escafandra con ojo de buey y uñas de ancla
      both(s => { poly(mir([[8, 24], [27, 18], [35, 4], [28, 6], [37, -10], [44, 8], [38, 8], [32, 28], [12, 36]], s), luz(['#1b2a4a', '#3a567e', '#7f9fc6'], 42, 30, 0, 14)); }); f(OUT, -5, -r - 10, 11, 13); f(P[4], -4, -r - 9, 9, 3); f(P[4], -4, -r - 6, 3, 7); f(P[4], 2, -r - 6, 3, 7);
      elip(0, -2, 20, 20, luz(['#7a4a10', '#c8851d', '#f0b83c', '#ffe08c'], 20, 20, 0, -2)); elip(0, -2, 15, 15, (i, j) => i + j < -14 ? '#3f7f9c' : '#0c2236'); for (let i = 0; i < 8; i++) f('#7a4a10', Math.cos(i * .785) * 17 - 1, -2 + Math.sin(i * .785) * 17 - 1, 3, 3);
      both(s => { poly(mir([[2, -3], [11, -8], [10, 0], [4, 1]], s), '#9dffe0'); }); for (let i = -8; i < 9; i += 4) f('#9dffe0', i, 5 + (i / 4 & 1), 2, 2); break; }
    case 'escarabajo': { // élitros partidos, patas y cuerno
      both(s => { for (const [y, h] of [[-8, -14], [2, 3], [11, 17]]) poly(mir([[18, y], [28, h], [33, h + 7], [30, h + 7], [26, h + 3], [17, y + 5]], s), '#0d3b4a'); }); poly([[-3, -18], [-4, -27], [-10, -33], [0, -30], [10, -33], [4, -27], [3, -18]], luz(['#0d3b4a', '#1c8291', '#8fe6d6'], 10, 14, 0, -26));
      elip(0, -14, 13, 7, luz(['#0d3b4a', '#125a6b', '#1c8291'], 13, 8, 0, -14)); both(s => { f(OUT, s * 7 - 3, -17, 6, 5); f('#ffb52e', s * 7 - 2, -16, 4, 3); }); f(OUT, -1, -7, 2, 29); for (const [a, b] of [[-13, 0], [10, 0], [-10, 10], [7, 10]]) { f(P[0], a, b, 4, 4); f('#e9ff9a', a + 1, b + 1, 2, 2); } break; }
    case 'cometa': // melena de fuego, sin ojos redondos
      for (let i = 0; i < 12; i++) { const a = i * .5236 + .2, l = i % 2 ? 32 : 28, c = Math.cos(a), s = Math.sin(a); poly([[c * 20 - s * 6, s * 20 + c * 6], [c * l + s * 3, s * l - c * 3], [c * 20 + s * 6, s * 20 - c * 6]], i % 2 ? '#ffae45' : '#e84a1f'); }
      elip(0, 0, 21, 21, (i, j) => { const d = Math.hypot(i, j + 4) + Math.sin(i * .7) * 1.5; return d < 9 ? '#fff6c8' : d < 14 ? '#ffd34d' : d < 19 ? '#ff9b3d' : '#e84a1f'; }); both(s => poly(mir([[3, -3], [14, -10], [12, 0], [5, 2]], s), '#5a1408')); poly([[-9, 7], [9, 7], [4, 14], [0, 10], [-4, 14]], '#5a1408'); break;
    case 'pendulo': { // reloj de bolsillo con cara de porcelana
      f(OUT, -5, -r - 8, 11, 10); f(P[4], -4, -r - 7, 9, 3); f(P[4], -4, -r - 4, 3, 6); f(P[4], 2, -r - 4, 3, 6); elip(0, 0, 22, 22, luz(['#cfc4b0', '#efe8d8', '#ffffff'], 22, 22)); for (let i = 0; i < 12; i++) { const a = i * .5236, q = i % 3 ? 2 : 4; f('#4a3020', Math.cos(a) * 18 - q / 2, Math.sin(a) * 18 - q / 2, q, q); }
      both(s => { f('#4a3020', s * 7 - 2, -8, 5, 3); f('#1c8291', s * 7 - 1, -5, 3, 5); }); poly([[-1, 1], [-3, -15], [0, -18], [3, -15], [1, 1]], '#1a1430', null); poly([[0, -1], [11, 5], [13, 9], [9, 8], [-1, 2]], '#1a1430', null); elip(0, 0, 3, 3, '#d0962f'); f('#4a3020', -6, 11, 13, 2); f('#4a3020', -7, 9, 2, 2); f('#4a3020', 6, 9, 2, 2); break; }
    case 'cucu': // pájaro de madera: alas, cresta y pico
      both(s => { poly(mir([[18, -6], [36, -14], [34, -4], [38, 0], [33, 6], [34, 13], [18, 14]], s), luz(['#4a2a1c', '#7a4a2c', '#b8783f'], 36, 16, 0, 0)); }); for (const [a, h, c] of [[-7, 9, '#e8413f'], [0, 13, '#ffb52e'], [7, 9, '#3fa8d8']]) poly([[a - 4, -r + 5], [a - 5, -r - h + 5], [a, -r - h], [a + 5, -r - h + 5], [a + 4, -r + 5]], c);
      both(s => { elip(s * 9, -6, 8, 8, '#fff4e0'); elip(s * 9, -6, 4, 4, '#1a1430'); f('#fff', s * 9 - 2, -8, 2, 2); }); poly([[-9, 1], [9, 1], [5, 9], [0, 17], [-5, 9]], (i, j) => j < 6 ? '#ffd34d' : '#e88a1f'); f(OUT, -7, 7, 14, 1); for (let i = 0; i < 4; i++) f(P[1], -8 + i * 5, 18 + (i % 2) * 2, 3, 2); break;
    case 'ariete': { // carnero de hierro: cuernos en espiral y hocico
      const mar = ['#7a5a34', '#b8925a', '#e8d29a', '#fff3cf']; both(s => { elip(s * 24, -2, 14, 14, luz(mar, 14, 14, s * 24, -2)); elip(s * 25, -1, 9, 9, '#8a6a3c'); elip(s * 25, 0, 6, 6, luz(mar, 6, 6, s * 25, 0)); elip(s * 26, 1, 2, 2, OUT); }); poly([[-13, -20], [13, -20], [15, -4], [9, 20], [-9, 20], [-15, -4]], luz(['#4a4560', '#7d7798', '#b4aecb', '#e8e4f4'], 15, 22));
      both(s => { poly(mir([[4, -6], [13, -11], [12, -4], [6, -2]], s), '#ff5d47'); f(OUT, s * 4 - 1, 12, 3, 4); }); f(P[0], -8, -17, 17, 3); f(P[5], -8, -18, 17, 1); f(OUT, -4, 18, 9, 1); break; }
    case 'hidra': { // tres cabezas sobre un mismo cuerpo
      for (const [a, b, s] of [[-26, -26, -1], [26, -26, 1], [0, -38, 0]]) { poly([[a * .4 - 7, -8], [a - 6, b + 6], [a + 6, b + 6], [a * .4 + 7, -8]], (i, j) => j % 5 ? P[2] : P[1]); elip(a, b, 12, 9, luz(P.slice(1, 5), 12, 9, a, b)); both(q => { f(OUT, a + q * 6 - 2, b - 6, 5, 6); f('#ffe14d', a + q * 6 - 1, b - 5, 3, 4); f(OUT, a + q * 6, b - 5, 1, 4); }); f(OUT, a - 8, b + 3, 17, 4); for (let i = -7; i < 8; i += 4) f('#fff', a + i, b + 3, 2, 3); f('#c638a2', a - 1 + s * 4, b + 7, 2, 5); }
      for (let i = 0; i < 4; i++) { const w = 17 - Math.abs(i - 1) * 3; f('#e8f0a0', -w, 4 + i * 6, w * 2 + 1, 4); f('#a8b860', -w, 7 + i * 6, w * 2 + 1, 1); } break; }
    case 'cerebro': // sin cráneo, en una cápsula de vidrio
      f(OUT, 0, -r + 1, 1, 30); both(s => { for (const [a, b, w] of [[6, -27, 13], [16, -21, 11], [5, -19, 9], [13, -13, 14], [22, -6, 8], [4, -8, 12], [12, 0, 14], [4, 6, 9]]) { f(P[0], s > 0 ? a : -a - w + 1, b, w, 2); f(P[4], s > 0 ? a : -a - w + 1, b + 2, w - 3, 1); } });
      poly([[-36, 13], [36, 13], [30, 31], [-30, 31]], luz(['#2b3350', '#56617d', '#8a94aa'], 36, 12, 0, 22)); for (let i = -24; i < 25; i += 12) { f(OUT, i - 3, 18, 7, 7); f(i % 24 ? '#ff6fd0' : '#5fe0ff', i - 2, 19, 5, 5); } for (const a of [-20, -7, 7, 20]) { f(OUT, a - 2, 31, 5, 11); f('#5fe0ff', a - 1, 31, 3, 9); }
      for (let i = 0; i < 60; i++) { const a = Math.PI * (1.02 + i / 60 * .96); f('#bdf6ff', Math.cos(a) * 38, 6 + Math.sin(a) * 43, 2, 2); } for (let i = 0; i < 9; i++) f('#ffffff', -31 + i, -12 - i * 2, 2, 3); break;
    case 'gusano': // garganta redonda con anillos de dientes
      both(s => { poly(mir([[14, -20], [30, -26], [38, -12], [33, 2], [22, 6], [29, -4], [30, -13], [25, -17], [16, -12]], s), luz(['#8a6a48', '#d8bc88', '#fff8e0'], 38, 20, 0, -10)); poly(mir([[16, 16], [28, 14], [33, 24], [24, 32], [27, 23], [22, 21]], s), luz(['#8a6a48', '#d8bc88', '#fff8e0'], 34, 20, 0, 22)); });
      elip(0, 0, 27, 27, luz(P.slice(0, 5), 27, 27)); elip(0, 1, 20, 20, '#8a1f33'); for (const [R, n, c] of [[19, 14, '#fff8e0'], [12, 9, '#e8d0a0']]) { for (let k = 0; k < n; k++) { const a = k / n * 6.283; poly([[Math.cos(a - .2) * R, 1 + Math.sin(a - .2) * R], [Math.cos(a) * (R - 7), 1 + Math.sin(a) * (R - 7)], [Math.cos(a + .2) * R, 1 + Math.sin(a + .2) * R]], c, '#4a0f1c'); } } elip(0, 1, 5, 5, '#1a0508'); break;
    case 'origen': // célula madre: cilios, membrana clara y muchos ojos sin boca
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, l = 9 + i % 3 * 3, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < l; j++) { const q = Math.sin(j * .6 + i) * 1.5; f(j > l - 4 ? '#ff6fd0' : '#22b070', c * (r - 1 + j) - s * q - 1, s * (r - 1 + j) + c * q - 1, 2, 2); } }
      elip(0, 0, r - 2, r - 2, (i, j) => { const d = Math.hypot(i, j); return d > r - 5 ? '#c0ffb0' : d > r - 8 ? '#5fe08a' : (i * 7 + j * 13 & 31) === 0 ? '#9fffc0' : d > 24 ? '#127a58' : '#0c5a48'; }); elip(-2, 1, 17, 16, luz(['#5a1f6a', '#8a35a0', '#c65ad8', '#f0a8ff'], 17, 16, -2, 1)); elip(-2, 1, 10, 10, '#fff'); f('#7a1f9a', -7, -4, 11, 11); f(OUT, -4, -3, 5, 9); f('#fff', -7, -4, 3, 3);
      for (const [a, b, s] of [[-24, -9, 4], [-19, 16, 5], [0, 25, 4], [19, 17, 4], [25, -4, 5], [14, -22, 5], [-9, -25, 4]]) { elip(a, b, s, s, '#f8fff0'); f(OUT, a - 1, b - 1, 3, 3); } break;
    case 'yunque': { // yunque de verdad: cuerno, cintura y base
      const M = ['#1c2130', '#3a435c', '#66738f', '#a3b0c8', '#e6eefa']; f(OUT, -6, -r - 9, 13, 12); f('#8a94aa', -5, -r - 8, 11, 3); f('#8a94aa', -5, -r - 5, 3, 8); f('#8a94aa', 3, -r - 5, 3, 8);
      poly([[-40, -20], [-26, -28], [34, -28], [34, -8], [20, -4], [13, 6], [16, 16], [30, 20], [30, 30], [-30, 30], [-30, 20], [-16, 16], [-13, 6], [-18, -4], [-30, -8]], luz(M, 36, 30)); f(M[4], -25, -27, 58, 2); f('#ff7a2a', -22, -8, 40, 2);
      both(s => { poly(mir([[3, -15], [15, -21], [15, -14], [6, -10]], s), '#ff9b3d'); f('#fff6c8', s * 10 - 1, -17, 3, 2); f(M[0], s * 24 - 2, 24, 4, 4); }); f(OUT, -7, 8, 15, 5); f('#ff9b3d', -6, 9, 13, 3); break; }
    case 'grua': { // cabina cuadrada con franjas de peligro y pinza
      poly([[-26, -26], [26, -26], [30, -20], [30, 14], [24, 20], [-24, 20], [-30, 14], [-30, -20]], luz(P.slice(0, 5), 30, 24)); for (let i = -28; i < 28; i++) for (let j = 11; j < 17; j++) f((i + j + 60) % 10 < 5 ? '#241a2c' : '#ffd34d', i, j, 1, 1);
      f(OUT, -23, -20, 47, 26); f('#17486a', -21, -18, 43, 22); poly([[-19, -16], [-6, -16], [-16, 2], [-20, 2]], '#4fc4e4', null); both(s => { f('#ff5d47', s * 10 - 3, -10, 7, 5); f('#fff', s * 10 - 1, -10, 2, 2); poly(mir([[6, 20], [14, 20], [22, 28], [17, 38], [8, 41], [13, 34], [14, 29], [8, 25]], s), luz(['#343c52', '#66738f', '#bcc8dc'], 20, 14, 0, 30)); }); f(OUT, -8, -33, 17, 7); f('#ff9b3d', -7, -32, 15, 5); break; }
    case 'matriz': { // prensa: dos placas y un crisol abierto entre ellas
      const M = ['#1c2130', '#3a435c', '#66738f', '#a3b0c8']; both(s => { f(OUT, s * 31 - 5, -26, 11, 52); f(M[2], s * 31 - 4, -25, 9, 50); f(M[3], s * 31 - 4, -25, 2, 50); });
      poly([[-26, -16], [26, -16], [22, 17], [-22, 17]], (i, j) => { const d = j + Math.sin(i * .35) * 3; return d < -8 ? '#fff8d8' : d < 0 ? '#ffd06a' : d < 8 ? '#ff8a2c' : '#cf4a18'; }); both(s => poly(mir([[3, -7], [17, -12], [15, -2], [6, 1]], s), '#4a140c')); poly([[-13, 6], [13, 6], [8, 14], [-8, 14]], '#4a140c');
      for (const s of [-1, 1]) { const y = s < 0 ? -33 : 17; poly([[-38, y + (s < 0 ? 4 : 0)], [38, y + (s < 0 ? 4 : 0)], [38, y + 13], [30, y + 17], [-30, y + 17], [-38, y + 13]], luz(M, 38, 10, 0, y + 8)); for (let i = -30; i < 31; i += 15) { f(OUT, i - 2, y + 7, 5, 5); f('#e6eefa', i - 1, y + 8, 3, 3); } } for (const [a, h] of [[-17, 8], [3, 5], [15, 10]]) { f('#ff8a2c', a, 33, 4, h); f('#ffd06a', a + 1, 33, 1, h - 2); } break; }
    case 'platillo': { for (let j = -20; j < 2; j++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - ((j + 9) / 12) ** 2)) * 14); f(OUT, -w - 1, j, w * 2 + 3, 1); f('#8fe046', -w, j, w * 2 + 1, 1); if (w > 3) f('#5fae2c', w - 2, j, 3, 1); } for (const s of [-1, 1]) { f(OUT, s * 7 - 4, -12, 9, 8); f('#fff', s * 7 - 2, -11, 2, 2); f(OUT, s * 9 - 1, -r - 2, 3, 8); f('#ff6fd0', s * 9 - 2, -r - 5, 5, 5); } lid(-13, -16, 9, 1); lid(4, -16, 9, -1); f(OUT, -4, -2, 9, 2);
      f(OUT, -r - 9, 2, r * 2 + 19, 13); f(P[3], -r - 8, 3, r * 2 + 17, 10); f(P[5], -r - 8, 3, r * 2 + 17, 2); f(P[1], -r - 8, 11, r * 2 + 17, 2); for (let i = 0; i < 7; i++) { f(OUT, -34 + i * 11 - 1, 5, 6, 6); f(i % 2 ? '#5fe0ff' : '#ffd34d', -34 + i * 11, 6, 4, 4); } jaw(10, 18); break; }
    case 'globulo': { const e = Math.round(r * .42), y = -Math.round(r * .1); for (const [c, q] of [[P[0], e + 2], [OUT, e + 1], ['#fff', e]]) for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); f(c, -w, y + j, w * 2, 1); } for (let i = 0; i < 26; i++) { const h = Math.abs(i - 12.5) * .5; f(P[0], i - 13, y - e - 5 + (12.5 - Math.abs(i - 12.5)) * .45, 1, 7 - h * .4); } jaw(13, 15); break; }
    case 'boya': for (const a of [-20, -12, -4, 4, 12, 20]) { const y = Math.sqrt(r * r - a * a) - 4; f(OUT, a - 2, y, 5, 13); f(P[3], a - 1, y, 3, 11); f('#ff6fd0', a - 1, y + 8, 3, 3); } for (const s of [-1, 1]) { f(OUT, s * 9 - 5, -7, 11, 14); f(OUT, s * 9 - 3, -9, 7, 18); f('#7fe8ff', s * 9 - 3, -5, 3, 4); } for (const [a, b] of [[-14, -14], [2, -19], [13, -13]]) f(P[4], a, b, 4, 3); f(OUT, -3, 11, 7, 2); break;
    case 'idolo': f(OUT, -7, -r + 1, 15, 11); f('#ffd34d', -6, -r + 2, 13, 9); f('#c77bf0', -3, -r + 4, 7, 5); f('#fff', -2, -r + 5, 2, 2); for (const s of [-1, 1]) { f(OUT, s * 13 - 7, -10, 15, 11); f('#c8ff6a', s * 13 - 5, -8, 11, 7); f(OUT, s * 13 - 1, -8, 3, 7); f(OUT, s * (r + 1) - 4, -5, 9, 16); f('#ffd34d', s * (r + 1) - 3, -4, 7, 14); f(P[1], s * (r + 1) - 1, 3, 3, 4); } f(P[0], -2, 2, 5, 6); f(OUT, -14, 11, 29, 9); for (let i = -12; i < 12; i += 5) f('#ffe08c', i, 12, 4, 7); break;
    case 'sonda': f(OUT, -1, -r - 8, 3, 12); f('#ff5d47', -2, -r - 9, 5, 5); for (const s of [-r - 8, r - 1]) { f(OUT, s, -7, 10, 16); f('#2f7fb8', s + 1, -6, 8, 14); f('#7fd0ff', s + 1, -6, 8, 2); f('#7fd0ff', s + 1, 0, 8, 1); } eye(0, 0, 12, '#ff5d47'); for (const [a, b] of [[-14, -14], [13, -14], [-14, 14], [13, 14]]) { f(OUT, a - 1, b - 1, 4, 4); f(P[5], a, b, 2, 2); } break;
    case 'flor': for (let i = 0; i < 8; i++) { const a = i * .7854, X = Math.cos(a) * (r - 6), Y = Math.sin(a) * (r - 6); f(OUT, X - 8, Y - 8, 17, 17); f(P[i % 2 ? 3 : 4], X - 7, Y - 7, 15, 15); f(P[5], X - 5, Y - 5, 4, 4); f(P[1], X * .8 - 3, Y * .8 - 3, 7, 7); } f(OUT, -16, -14, 33, 29); f('#3a1a10', -15, -13, 31, 27); for (let i = -13; i < 14; i += 6) { f('#fff', i, -13, 4, 5); f('#fff', i + 1, -8, 2, 2); f('#fff', i, 9, 4, 5); f('#fff', i + 1, 7, 2, 2); } eye(0, 0, 7, '#d43a55'); break;
    case 'morsa': for (const s of [-1, 1]) { const q = s > 0 ? r - 6 : -r - 9; f(OUT, q, 6, 16, 11); f(P[1], q + 1, 7, 14, 9); f(P[2], q + 1, 7, 14, 3); eye(s * 13, -9, 5, '#3a2a3c'); f(OUT, s * 11 - 11, 0, 23, 15); f(P[4], s * 11 - 10, 1, 21, 13); f(P[5], s * 11 - 8, 1, 14, 3); for (const [i, j] of [[-5, 6], [0, 9], [5, 6]]) f(P[1], s * 11 + i, j, 2, 2); f(OUT, s * 9 - 4, 13, 9, 19); f('#fff8e0', s * 9 - 3, 13, 7, 14); f('#fff8e0', s * 9 - 2, 27, 5, 4); f('#e0c890', s * 9 + 1, 14, 2, 14); } f(OUT, -5, -5, 11, 8); f('#3a2a3c', -4, -4, 9, 6); f('#b58d90', -3, -4, 3, 2); lid(-20, -17, 12, 1); lid(9, -17, 12, -1); for (const [i, j] of [[-6, -25], [4, -26], [-1, -20]]) f(P[4], i, j, 6, 2); break;
    case 'nevisca': for (const s of [-1, 1]) { f(OUT, s * 11 - 7, -10, 14, 13); f('#bdf6ff', s * 11 - 5, -8, 10, 9); f('#2f7fd0', s * 11 - 3, -5, 6, 6); f('#fff', s * 11 - 3, -5, 2, 2); f(P[2], s * 23 - 4, 4, 8, 3); } lid(-19, -14, 15, 1); lid(4, -14, 15, -1); f(OUT, -8, 7, 17, 12); f('#1c3a66', -6, 9, 13, 8); f('#5fa8e0', -3, 12, 7, 5); for (const [i, h] of [[-22, 9], [-11, 13], [0, 10], [11, 14], [21, 8]]) { const y = Math.sqrt(r * r - i * i) - 4; for (let j = 0; j < h; j++) { const w = Math.max(1, (1 - j / h) * 4 | 0); f(OUT, i - w - 1, y + j, w * 2 + 2, 2); } for (let j = 0; j < h - 1; j++) { const w = Math.max(1, (1 - j / h) * 4 | 0); f('#dcf6ff', i - w, y + j, w * 2, 1); } } break;
    case 'coloso': for (const [i, h] of [[-26, 9], [-14, 13], [0, 17], [14, 13], [26, 9]]) { const y = -Math.sqrt(r * r - i * i) + 4; for (let j = 0; j < h; j++) { const w = (1 - j / h) * 5 | 0; f(OUT, i - w - 1, y - j - 1, w * 2 + 3, 2); } for (let j = 0; j < h; j++) { const w = (1 - j / h) * 5 | 0; f(j % 5 ? P[4] : '#fff', i - w, y - j, w * 2 + 1, 1); } } f(OUT, -25, -15, 51, 6); f(P[4], -24, -14, 49, 3); slit(-22, -8, 17, '#ff5d8a'); slit(6, -8, 17, '#ff5d8a'); f(OUT, -5, 0, 11, 9); f(P[3], -4, 1, 9, 6); jaw(20, 13, '#dcf6ff'); for (const s of [-1, 1]) { const q = s > 0 ? r - 5 : -r - 12; f(OUT, q, 2, 18, 20); f(P[2], q + 1, 3, 16, 18); f(P[4], q + 1, 3, 16, 3); for (const j of [8, 13]) f(OUT, q + 3, j, 12, 1); } break;
    case 'geoda': horn(-12, -r + 4, 3, '#8fe046'); horn(12, -r + 4, 3, '#8fe046'); f(OUT, -15, -13, 31, 25); f('#2a1608', -13, -11, 27, 21); eye(-6, -4, 5, '#c6881d'); eye(6, -4, 5, '#c6881d'); eye(0, 5, 4, '#c6881d'); break;
  }
}
for (const t of ['n', 'h', 'x']) ART.balls[t] = BR.map(r => { const p = BPAD[t], c = ballArt(t, r, p); return { c, p, w: tint(c, '#fff') }; });
for (const t in BOSSES) { const p = BPAD[t] || 11, c = ballArt(t, BOSSES[t].r, p); ART.balls[t] = { c, p, w: tint(c, '#fff') }; }
// Los que la Reina vuelve a levantar: apagados, con pedazos menos, grietas al rojo y remiendos de metal.
function rotoArt(kind, r, p) {
  const s = ART.balls[kind].c, c = mkc(s.width, s.height), x = c.getContext('2d'), m = r + 1 + p, R = seeded('roto' + kind), D = s.getContext('2d').getImageData(0, 0, s.width, s.height), d = D.data, W0 = s.width, on = (i, j) => i >= 0 && j >= 0 && i < W0 && j < s.height && d[(j * W0 + i) * 4 + 3] > 0;
  for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { const g = d[k] * .3 + d[k + 1] * .55 + d[k + 2] * .15; for (let q = 0; q < 3; q++) d[k + q] = (d[k + q] * .55 + g * .45) * (q < 2 ? .74 : .82); }
  const hole = (a, b, q) => { for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (Math.hypot(i, j) + ((i * 5 + j * 3 + 99) % 4) * .8 < q) { const X = Math.round(m + a + i), Y = Math.round(m + b + j); if (on(X, Y)) d[(Y * W0 + X) * 4 + 3] = 0; } };
  for (const [a, q] of [[-.75, .42], [2.5, .3], [.7, .24]]) hole(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, Math.round(r * q)); // mordiscos en el borde
  { const K = new Uint8Array(W0 * s.height), Q = [[m, m]]; while (Q.length) { const [i, j] = Q.pop(), k = j * W0 + i; if (!on(i, j) || K[k]) continue; K[k] = 1; Q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } for (let k = 0; k < K.length; k++) if (!K[k]) d[k * 4 + 3] = 0; } // sin astillas sueltas
  x.putImageData(D, 0, 0); const E = [], solid = (i, j) => on(i, j) && d[(j * W0 + i) * 4 + 3] > 0;
  for (let j = 0; j < s.height; j++) for (let i = 0; i < W0; i++) if (solid(i, j) && !(solid(i - 1, j) && solid(i + 1, j) && solid(i, j - 1) && solid(i, j + 1))) E.push([i, j]); x.fillStyle = OUT; for (const [i, j] of E) x.fillRect(i, j, 1, 1);
  const put = (X, Y, w, h, col) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (solid(X + i, Y + j)) { x.fillStyle = col; x.fillRect(X + i, Y + j, 1, 1); } };
  for (const [a0, n] of [[-.75, 30], [2.5, 26], [.7, 18], [-2.2, 22]]) { let a = a0 + Math.PI, X = m + Math.cos(a0) * r * .85, Y = m + Math.sin(a0) * r * .85, L = []; for (let i = 0; i < n; i++) { L.push([X | 0, Y | 0]); if (i % 4 === 0) a = a0 + Math.PI + (R() - .5) * 1.9; X += Math.cos(a); Y += Math.sin(a); } for (const [i, j] of L) put(i - 1, j - 1, 3, 3, '#1a0c14'); L.forEach(([i, j], k) => put(i, j, 1, 1, k < n * .6 ? '#ffb347' : '#e84a1f')); }
  for (const [a, b, w] of [[-.55, .35, 11], [.3, -.55, 9]]) { const X = Math.round(m + a * r - w / 2), Y = Math.round(m + b * r - 3); put(X - 1, Y - 1, w + 2, 9, OUT); put(X, Y, w, 7, '#7c849e'); put(X, Y, w, 1, '#c9d2e0'); for (const i of [1, w - 2]) for (const j of [1, 5]) put(X + i, Y + j, 1, 1, OUT); }
  return c;
}
for (const t of CORTE.flat()) { const p = ART.balls[t].p, c = rotoArt(t, BOSSES[t].r, p); ART.balls[t + '_roto'] = { c, p, w: tint(c, '#fff') }; }

// Blindaje: placas de metal con remaches sobre la bola; por las ranuras se ve su color.
ART.shell = BR.map(r => {
  const R = r + 1, c = mkc(R * 2 + 3, R * 2 + 3), x = c.getContext('2d'), m = R + 1, M = ['#4a4f66', '#7c849e', '#a9b3c9', '#dfe6f2'], gap = Math.max(1, r / 6 | 0);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const dx = i - m, dy = j - m, d = Math.hypot(dx, dy); if (d > R + .9) continue; if (d > R) { x.fillStyle = OUT; x.fillRect(i, j, 1, 1); continue; } if (r > 5 && (Math.abs(dx - dy) < gap * 1.5 || Math.abs(dx + dy) < gap * 1.5) && d < R - 1) continue; if (r > 5 && d < r * .34) continue; const l = (-dx * .5 - dy * .75) / R; x.fillStyle = M[l > .45 ? 3 : l > .05 ? 2 : l > -.45 ? 1 : 0]; x.fillRect(i, j, 1, 1); }
  if (r > 5) for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const s = r > 12 ? 2 : 1; x.fillStyle = OUT; x.fillRect(m + a * r * .68 - s / 2 | 0, m + b * r * .68 - s / 2 | 0, s + 1, s + 1); x.fillStyle = '#fff'; x.fillRect(m + a * r * .68 - s / 2 | 0, m + b * r * .68 - s / 2 | 0, s, s); }
  return c;
});

// Goma: bandas cruzadas. Corazas: placas con venas claras, violeta la esquiva y roja la madre. Explosiva: franjas de peligro y una mecha.
const refArt = (r, up, fn) => { const R = r + 1, c = mkc(R * 2 + 3, R * 2 + 3 + up), x = c.getContext('2d'), m = R + 1; for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const d = Math.hypot(i, j), q = d > R + .9 ? null : fn(i, j, d, R); if (q) { x.fillStyle = q; x.fillRect(i + m, j + m + up, 1, 1); } } return [c, x, m]; };
// Goma: con los dos arcos aguanta dos golpes; al primero pierde uno (ART.goma1).
const goma = n => BR.map(r => { const k = Math.max(2, r * .26), t = r * .92; return refArt(r, 0, (i, j, d, R) => { if (d > R) return OUT; const a = Math.abs(Math.hypot(i + t, j) - t), b = n > 1 ? Math.abs(Math.hypot(i - t, j) - t) : 99, q = Math.min(a, b); if (q > k) return d > R - 1.6 ? '#ff6fb0' : null; return q > k - 1 && r > 5 ? '#6b1746' : q < k * .35 ? '#ffc4e2' : '#f0559c'; })[0]; });
ART.goma1 = goma(1);
const coraza = (vein, spark, hi, mid, lo) => BR.map(r => refArt(r, 0, (i, j, d, R) => { if (d > R) return OUT; const a = Math.atan2(j, i) * 6 / 6.283 + 6.5, u = Math.abs(a % 1 - .5) * 2, e = d / R; if (r > 5 && e < .3 + u * .22) return null; if (u > .86 || r > 5 && e < .38 + u * .22) return vein; if (u < .12) return spark; return (i * -.5 - j * .75) / R > .2 ? hi : e > .8 ? lo : mid; })[0]);
ART.refs = [null, ART.shell, goma(2),
  coraza('#2a1650', '#c8ffe9', '#b795ff', '#8a60e0', '#5a37a8'),
  BR.map(r => { const up = 5, [c, x, m] = refArt(r, up, (i, j, d, R) => { if (d > R) return OUT; if (Math.abs(j - r * .56) < Math.max(1.5, r * .24) && d < R) return ((i + j + 90) / Math.max(3, r / 3) | 0) % 2 ? '#241a2c' : '#ffd34d'; return null; }); x.fillStyle = OUT; x.fillRect(m - 2, 3, 5, 4); x.fillStyle = '#c9d2e0'; x.fillRect(m - 1, 4, 3, 3); x.fillStyle = '#e8d29a'; x.fillRect(m, 0, 1, 4); return c; }),
  coraza('#4a0f1c', '#fff0a8', '#ff8f7a', '#d8413f', '#9c2436'),
  // Escarcha: casquetes de hielo arriba y abajo con carámbanos; el centro queda a la vista.
  BR.map(r => refArt(r, 0, (i, j, d, R) => { if (d > R) return OUT; const u = i / R, v = j / R, k = Math.abs((u * 2.6 + 9) % 1 - .5) * .5, top = v < -.12 - k * .9, low = v > .52 - k * .5; if (!top && !low) return r < 6 && d > R - 1.6 ? '#9fe6ff' : null; const e = top ? -.12 - k * .9 - v : v - .52 + k * .5; return e < 1.2 / R ? '#3d8fc4' : (i * 2 + j * 3 + 90) % 11 === 0 ? '#fff' : u + v < -.75 ? '#fff' : u - v * .4 < .25 ? '#d3f6ff' : '#8fd6f5'; })[0]),
];

const IP = { y: '#ffd34d', Y: '#d79b25', w: '#ffffff', r: '#f5484f', R: '#b52d44', b: '#4fa3f5', B: '#2a64ab', g: '#4fd07d', G: '#2a8250', m: '#c9d2e0', M: '#8a94aa', o: '#ff9b3d', p: '#c77bf0', P: '#8240ab', k: '#3a3350' };
const ICON = {
  coin: ['...yyyyy...', '..yywwwyy..', '.yywyyyYyy.', '.yywyyyYyY.', '.yywyyyYyY.', '.yywyyyYyY.', '.yywyyyYyY.', '.yyyYYYYyY.', '..yyyyyyY..', '...YYYYY...'],
  heart: ['..rr...rr..', '.rwrr.rrrr.', 'rwrrrrrrrrR', 'rrrrrrrrrrR', 'rrrrrrrrrrR', '.rrrrrrrrR.', '..rrrrrrR..', '...rrrrR...', '....rrR....', '.....R.....'],
  escudo: ['bbbbbbbbbbb', 'bwwbbbbbbbB', 'bwbbbwbbbbB', 'bwbbwwwbbbB', 'bbbbbwbbbbB', 'bbbbbwbbbBB', '.bbbbbbbbB.', '.bbbbbbbBB.', '..bbbbbBB..', '....BBB....'],
  reloj: ['...mmmmm...', '..mwwwwwm..', '.mwwwkwwwm.', 'mwwwwkwwwwm', 'mwwwwkwwwwm', 'mwwwwkkkwwm', 'mwwwwwwwwwm', '.mwwwwwwwm.', '..mwwwwwm..', '...mmmmm...'],
  doble: ['y.y.y.y.y.y', 'yyyyy.yyyyy', '.yyy...yyy.', '..m.....m..', '..M.....M..', '..m.....m..', '..M.....M..', '..m.....m..', '..M.....M..', '..m.....m..'],
  ancla: ['....mmm....', '....m.m....', '....mmm....', '..mmmmmmm..', '.....m.....', 'm....m....m', 'mm...m...mm', 'mMm..m..mMm', '.mMmmmmmMm.', '...mMMMm...'],
  jump: ['.....g.....', '....ggg....', '...ggggg...', '..ggggggg..', '....ggg....', '....GGG....', '..mmmmmmm..', '...M...m...', '..mmmmmmm..', '...M...m...', '..mmmmmmm..'],
  double: ['.....g.....', '....ggg....', '...ggggg...', '..gg.g.gg..', '.....G.....', '.....g.....', '....ggg....', '...ggggg...', '..gg.g.gg..', '.....G.....'],
  dist: ['...........', '......o....', 'mm....oo...', '..yyyyyooo.', 'mmyyyyyoooo', '..yyyyyooo.', 'mm....oo...', '......o....', '...........'],
  cool: ['....ooooo..', '...o.....o.', '..o..o...oo', 'o.o..o..ooo', 'ooo..ooo.o.', '.oo......o.', '..o.....o..', '...ooooo...'],
  charge: ['......yy...', '.....yy....', '....yy.....', '...yyyyyy..', '..yyyyyy...', '.....yy....', '....yy.....', '...yy......', '...y.......'],
  cut: ['.........ww', '........wmw', '.......wmw.', '......wmw..', '.....wmw...', '....wmw....', '.y.wmw.....', '..ymw......', '..kyy......', '.kk..y.....', 'kk.........'],
  speed: ['...........', '..rrr......', '..rwrr.....', '..rrrrr....', 'm.rrrwrrr..', '..rrrrwrrrr', 'm.wwwwwwwww', '..kkkkkkkkk', '...........'],
  hook: ['..y..y..y..', '..y..y..y..', '..yyyyyyy..', '....yyy....', '.....M.....', '.....m.....', 'g....M....g', '.....m.....', 'g....M....g', '.....m.....'],
  stick: ['kkkkkkkkkkk', 'kMkMkMkMkMk', '....yyy....', '.....y.....', '.....m.....', '.....M.....', '.....m.....', '.....M.....', '.....m.....'],
  magnet: ['rrr.....bbb', 'rrr.....bbb', 'www.....www', 'rrr.....bbb', 'rrr.....bbb', 'rrrr...bbbb', '.rrrrrbbbb.', '..rrrrbbb..', '...RRRBB...'],
  luck: ['...gg.gg...', '..gggggggg.', '..gggggggg.', '...gggggg..', '.gggGgGggg.', '.ggggGgggg.', '..ggg.ggg..', '.....G.....', '....G......', '...G.......'],
  power: ['....mmm....', '..mmmmmmm..', '..mkkkkkm..', '..mkgggkm..', '..mkgggkm..', '..mkgggkm..', '..mkgggkm..', '..mkgggkm..', '..mkkkkkm..', '..mmmmmmm..'],
  revive: ['..wwwwwww..', '.wwwwwwwww.', '.wwwrrrwww.', '.wwwrrrwww.', '.wrrrrrrrw.', '.wrrrrrrrw.', '.wwwrrrwww.', '.wwwrrrwww.', '.wwwwwwwww.', '..mmmmmmm..'],
  muro: ['.....g.....', '....ggg....', '...........', 'mmmmmmmmmmm', 'mMmmmMmmmMm', 'MMMMMMMMMMM', '...........', '...y...y...', '....yyy....', '....y.y....'],
  pulso: ['.....b.....', '..b.bwb.b..', '...b...b...', '.b.......b.', 'b...bbb...b', '.b.bwwwb.b.', 'b..bwwwb..b', '....bbb....', '.b.......b.', '...b...b...'],
  salva: ['.y...y...y.', 'yyy.yyy.yyy', '.m...m...m.', '.M...M...M.', '.m...m...m.', '.M...M...M.', '.m...m...m.', '.M...M...M.', '...........', '.ooooooooo.'],
  bomba: ['.......yo..', '......w..r.', '.....m.....', '...kkkkk...', '..kkkkkkk..', '.kkwwkkkkk.', '.kkwkkkkkk.', '.kkkkkkkkk.', '..kkkkkkk..', '...kkkkk...'],
  torreta: ['....www....', '....mmm....', '....mmm....', '..ooooooo..', '..oowowoo..', '..ooooooo..', '...MMMMM...', '..MM.M.MM..', '.MM..M..MM.', '.M...M...M.'],
  pausa: ['...bbbbb...', '..bwwwwwb..', '.bwwwwwwwb.', '.bwkkwkkwb.', '.bwkkwkkwb.', '.bwkkwkkwb.', '.bwkkwkkwb.', '.bwwwwwwwb.', '..bwwwwwb..', '...bbbbb...'],
  empuje: ['....rrr....', '...rwrrr...', '...rrrrr...', '....rrr....', '...........', '.....g.....', '....ggg....', '...ggggg...', '...........', 'yyyyyyyyyyy'],
  perfora: ['..y..y..y..', '..yyyyyyy..', '....yyy....', '.....m.....', '..rr.m.rr..', '.rrr.m.rrr.', '..rr.m.rr..', '.....m.....', '.....M.....', '.....m.....'],
  fenix: ['.....y.....', 'o...yyy...o', 'oo..yyy..oo', 'rooyyyyyoor', 'rroooyooorr', '.rrooooorr.', '..rrooorr..', '....ror....', '...r.o.r...', '..r..r..r..'],
  star: ['.....y.....', '.....y.....', '....yyy....', '....yyy....', 'yyyyyyyyyyy', '.yyyyyyyyY.', '..yyyyyyY..', '..yyyYyyY..', '.yyYY.YYyY.', '.YY.....YY.'],
  lock: ['...mmmmm...', '..mm...mm..', '..m.....m..', '..m.....m..', '.yyyyyyyyy.', '.yyyykyyyY.', '.yyykkkyyY.', '.yyyykyyyY.', '.yyyykyyyY.', '.YYYYYYYYY.'],
  boss: ['.rr.....rr.', '.rrr...rrr.', '..rrrrrrr..', '.rrrrrrrrr.', '.rwwrrrwwr.', '.rwkrrrkwr.', '.rrrrrrrrr.', '.rkwkwkwkr.', '..rrrrrrr..', '...RRRRR...'],
  vendas: ['...........', '..wwwwwww..', '.wwwwwwwww.', '.wrrwwwwww.', '.wwrrwwwMw.', '.wwwrrwwMw.', '.wwwwrrwMw.', '.wwwwwrrMw.', '..MMMMMMM..', '...........'],
  ancha: ['y....y....y', 'y....y....y', 'yy...y...yy', '.yyyyyyyyy.', '.....m.....', '.....M.....', '.....m.....', '.....M.....', '.....m.....', '.....M.....'],
  fiambre: ['....mmm....', '...m...m...', '.rrrrrrrrr.', 'rrrrrrrrrrr', 'rRRRRRRRRRr', 'rrrrwwwrrrr', 'rrrrwwwrrrr', 'rrrrrrrrrrr', '.RRRRRRRRR.', '...........'],
  reflejos: ['...........', '....www....', '..wwbbbww..', '.wwbkkkbww.', 'wwwbkwkbwww', '.wwbkkkbww.', '..wwbbbww..', '....www....', '.y...y...y.', '...........'],
  adrenalina: ['.........mm', '........mm.', '......mmm..', '.....mggm..', '....mggm...', '...mggm....', '..mggm.....', '..mmm......', '.m.........', 'm..........'],
  erizo: ['..o..o..o..', '...o.o.o...', '.o.ooooo.o.', '..oooooooo.', 'ooookoookoo', '..oooooooo.', '.o.oYYYo.o.', '...ooooo...', '..o..o..o..', '...........'],
  eco: ['...b...b...', '..b...b....', '.b...b...y.', 'b...b...yyy', 'b...b....y.', 'b...b....y.', '.b...b...y.', '..b...b....', '...b...b...', '...........'],
  metralla: ['.o.......o.', 'ooo.....ooo', '.y.......y.', '.y..rrr..y.', '.y.rwrrr.y.', '...rrrrr...', '...rrrrr...', '....rrr....', '..r.....r..', '.r.......r.'],
  trueno: ['..mmmmmm...', '.mwwwwwmmm.', 'mwwwwwwwwmm', 'MMMMMMMMMMM', '....yyy....', '...yyy.....', '..yyyyyy...', '....yyy....', '...yy......', '..yy.......'],
  colmillo: ['wwwwwwwwwww', '.wwwwwwwww.', '.www...www.', '.www...www.', '.www...www.', '..ww...ww..', '..ww...ww..', '..w.....w..', '..r.....r..', '...........'],
  aliento: ['.....b.....', '.b...b...b.', '..b..b..b..', '...bbwbb...', 'bbbbwwwbbbb', '...bbwbb...', '..b..b..b..', '.b...b...b.', '.....b.....', '...........'],
  cosecha: ['...rr.rr...', '..rrrrrrr..', '..rrrrrrr..', '...rrrrr...', '....rrr....', '.....g.....', '.gg..g..gg.', '..ggGgGgg..', '....gGg....', '.....G.....'],
  filo: ['w.........w', 'ww.......ww', '.ww.....ww.', '..ww...ww..', '...ww.ww...', '....www....', '...ww.ww...', '.yyw...wyy.', '..yy...yy..', '.k.y...y.k.'],
  satelite: ['.......yy..', '......yyyy.', '.......yy..', '..p........', '.p..ppp....', 'p..pwppp..p', 'p..ppppp..p', '.p..ppp..p.', '..pp...pp..', '....ppp....'],
  gemela: ['..ooo......', '..ooo.PPP..', '...o..PPP..', '.ooooo.P...', 'o.ooo.PPPP.', '..ooo..PPP.', '..o.o..PPP.', '..o.o..P.P.', '.oo.oo.P.P.', '......PP.PP'],
  midas: ['...y.y.y...', '...y.y.y.y.', '...y.y.y.y.', '.y.yyyyyyy.', '.yyywyyyyy.', '..yyyyyyyY.', '...yyyyyY..', '....yyyY...', '....YYYY...', '...rrrrrr..'],
  coleccion: ['.yyyyyyyyy.', 'yYYYYYYYYYy', 'y.........y', 'y.r..g..b.y', 'yYYYYYYYYYy', 'y.........y', 'y.p..y..o.y', 'yYYYYYYYYYy', 'y.........y', 'yyyyyyyyyyy'],
  blinda: ['...mmmmm...', '..mwwmmmM..', '.mwkmmmkmM.', 'mwmmr.rmmmM', 'mmmrrrrrmmM', 'mmm.rrr.mmM', 'mmmrrrrrmMM', '.mkmr.rmkM.', '..mmmmMMM..', '...MMMMM...'],
  escarcha: ['...wwwww...', '..wbwwbbw..', '.wwbbbbbbw.', '.wbwbbwbbw.', '.gwggwggwg.', 'gggggggggg.', '.gwggwggwg.', '.wbbwbbwbw.', '..wbbbbbw..', '...wwwww...'],
  goma: ['..mpppppm..', '.pwpppppPp.', 'pwpp...ppPp', 'ppp.....ppp', 'pp.......pp', 'pp.......pp', 'ppp.....ppp', 'pPpp...ppPp', '.pPpppppPp.', '..mPPPPPm..'],
  madre: ['.....r.....', '...rrwrr...', '..rrRwRrr..', '.rrRrwrRrr.', '.rRrrwwRrr.', '.rrRrwrRrr.', '.rRrrwwRrr.', '..rrRwRrr..', '...rrwrr...', '.....R.....'],
  rastrero: ['...........', '........m..', '.........m.', 'm.m.m.mmmmm', '.m.m.m...mm', '........mm.', '...........', 'MMMMMMMMMMM', 'kkkkkkkkkkk', '...........'],
  casco: ['...........', '....yyy....', '..yyywyyy..', '.yyyywyyyy.', '.yyyywyyyY.', 'yyyyywyyyyY', 'yyyyywyyyYY', 'YYYYYYYYYYY', 'kkkkkkkkkkk', '...........'],
  puas: ['kkkkkkkkkkk', 'MMMMMMMMMMM', '.mwm.mwm.mw', '.mwm.mwm.mw', '..m...m...m', '..m...m...m', '...........', '...........', '.....r.....', '.....r.....'],
  plomada: ['kkkkkkkkkkk', '.....m.....', '.....M.....', '...mmmmm...', '..mwmmmMM..', '..mwmmmMM..', '..mmmmmMM..', '...mmmMM...', '....mMM....', '.....M.....'],
  abrojos: ['...........', '.....m.....', '.....w.....', '....mwM....', '...mmmMM...', '.mm..m..MM.', 'm....m....M', '...........', 'MMMMMMMMMMM', 'kkkkkkkkkkk'],
  esquirla: ['...........', '...........', '....ooo....', '..m.oyo.m..', '.mm.yyy.mm.', 'mww.ywy.wwm', '.mm.yyy.mm.', '..m.oyo.m..', '....ooo....', '...........'],
  dorsal: ['..y.....y..', '.yyy...yyy.', '..m.....m..', '..M.ooo.M..', '..m.ooo.m..', '..M..o..M..', '..m.bbb.m..', '..M.bbb.M..', '..m.b.b.m..', '....k.k....'],
  abanico: ['y....y....y', '.y..yyy..y.', '..m..m..m..', '..m..M..m..', '...m.m.m...', '...m.M.m...', '....mmm....', '....MMM....', '.....m.....', '.....M.....'],
  corriente: ['.....bb....', '....bwb....', '...bwb.....', '..bwwbbb...', '..bbbwwb...', '.....bwb...', 'gg..bwb..rr', 'ggg.bb..rrr', 'ggg.b...rrr', '.gg......r.'],
  reaccion: ['.o...o...o.', '..o.yyy.o..', '...yywyy...', 'o.yywwwyy.o', '...yywyy...', '..o.yyy.o..', '.rr..o..rr.', 'rwrr...rwrr', 'rrrr...rrrr', '.rr.....rr.'],
  laurel: ['..g.....g..', '.gG.....Gg.', 'gg.......gg', 'gG..rrr..Gg', 'gg.rwrrr.gg', 'gG.rrrrr.Gg', '.gg.rrr.gg.', '.gGg.r.gGg.', '..ggg.ggg..', '....gyg....'],
  prorroga: ['...mmmmm...', '..mwwwwwm..', '.mwwkwwwwm.', '.mwwkwwwwm.', '.mwwkkkwwm.', '.mwwwwwggm.', '..mwwwwggg.', '...mmgggggg', '......ggg..', '.......gg..'],
  curita: ['........oo.', '.......oooo', '......oowoo', '.....owowo.', '....owowo..', '...owowo...', '..owowo....', 'oowoo......', 'oooo.......', '.oo........'],
  mira: ['.....r.....', '.....r.....', '...rrrrr...', '..rr...rr..', '..r..r..r..', 'rrr.rrr.rrr', '..r..r..r..', '..rr...rr..', '...rrrrr...', '.....r.....'],
  chaleco: ['.oo.....oo.', '.ooo...ooo.', '.oooo.oooo.', '.ooookoooo.', '.wwwwkwwww.', '.ooookoooo.', '.ooookoooo.', '.wwwwkwwww.', '.ooookoooo.', '.ooookoooo.'],
  punzon: ['.......mm..', '......mwm..', '.....mwm...', '....mwm....', '..k.wm.....', '..kkm......', '..rkk......', '.rrrkk.....', '.rrr.......', '..r........'],
  ventosas: ['kk.........', 'kk..rr.....', 'kk.rrrr....', 'kkrrrmmmm..', 'kkrrrmmmm..', 'kk.rrrr....', 'kk..rr..g..', 'kk.....ggg.', 'kk....ggggg', 'kk.........'],
  vida: ['...ggggg...', '..gg...gg..', '.gg.rrr.gg.', 'gg.rwrrr.gg', 'g..rrrrr..g', 'g...rrr...g', 'gg...r...gg', '.gg.....gg.', '..gg...gg..', '...ggggg...'],
  viva: ['.....p.....', '...ppwpp...', '..ppPwPpp..', '.ppPpwpPpp.', '.pPppwppPp.', '.ppPpwpPpp.', '.pPppwppPp.', '..ppPwPpp..', '...ppwpp...', '.....P.....'],
  boom: ['.....o.....', '.o...y...o.', '..o.yyy.o..', '...yywyy...', '.oyywwwyyo.', '...yywyy...', '..o.yyy.o..', '.o...y...o.', '.....o.....', '...........'],
  r_silbato: ['.......mm..', '......m..m.', 'yyyyyyyy.m.', 'yywwyyyyym.', 'YYYyyykyyy.', '...yykkkyy.', '...yyykyyy.', '...yyyyyyY.', '....YYYYY..', '...........'],
  r_red: ['.kkkkkkkkk.', 'k.........k', 'kmkmkmkmkmk', '.mkmkmkmkm.', '.kmkmkmkmk.', '..kmkmkmk..', '..mkmbmkm..', '...kbbbk...', '....kbk....', '.....k.....'],
  r_globo: ['...rrrrr...', '..rrwrrrr..', '.rrwrrrrrr.', '.rrrrrrrrr.', '.rrrrrrrrR.', '..rrrrrrR..', '...rrrRR...', '.....R.....', '.....w.....', '....w......'],
  r_idolo: ['..ggggggg..', '.ggggggggg.', '.gkkgggkkg.', '.gwkgggwkg.', '.ggggGgggg.', '.ggggGgggg.', '.gkkkkkkkg.', '.gkwkwkwkg.', '..ggggggG..', '.yyyyyyyyy.'],
  r_prisma: ['.....w.....', '....wbw....', '....wbw....', '...wbbbw...', 'm..wbbbw.rr', 'mmmwbbbwooo', '...wbbbbwyy', '..wbbbbbwgg', '..wwwwwwwpp', '...........'],
  r_geoda: ['...MMMMM...', '..MkkkkkM..', '.MkppppkkM.', '.MkpwppPkM.', 'MkppwpppPkM', 'MkpppppPPkM', '.MkppppPkM.', '.MkkpPPkkM.', '..MkkkkkM..', '...MMMMM...'],
  r_visor: ['.....w.....', '....ggg....', '.gggwwwggg.', '..ggwwwgg..', '...ggwgg...', '..gg...gg..', '..g.....g..', '...........', '..mmm.mmm..', '..kkk.kkk..'],
  r_frenada: ['...bbbb....', '..b....b...', '.b..oo..b..', 'b..oooo..b.', 'b..oyyo..bb', 'b..oooo...b', '.b..oo..b.b', '..b....b.b.', '...bbbbbb..', '.....bb....'],
  r_nucleo: ['.....w.....', '..p..o..p..', '...ppopp...', '..ppoyopp..', '.wooywyoow.', '..ppoyopp..', '...ppopp...', '..p..o..p..', '.....w.....', '...........'],
  r_minutero: ['.yyyyyyyyy.', '..mwwwwwm..', '...mooom...', '....mom....', '.....m.....', '....mom....', '...m.o.m...', '..mooooom..', '.yyyyyyyyy.', '...........'],
  r_resorte: ['.yyyyyyyyy.', '..mmmmmmm..', '.........m.', '..mmmmmmm..', '.m.........', '..mmmmmmm..', '.........m.', '..mmmmmmm..', '.YYYYYYYYY.', '...........'],
  r_guardian: ['yyyyyyyyyyy', 'ybbbbybbbby', 'ybwbbybbbby', 'ybbbbybbbby', 'yyyyywyyyyy', 'ybbbbybbbby', '.ybbbybbby.', '.ybbbybbby.', '..yybybyy..', '....yyy....'],
  r_estandarte: ['.y.........', '.mrrrrrrrr.', '.mrrryrrrr.', '.mrryyyrrr.', '.mrrryrrrr.', '.mrrrrrrrr.', '.mrrr..rrr.', '.m.r....r..', '.m.........', '.m.........'],
  r_mecha: ['........yo.', '.......w.r.', '......w....', '...kkkk....', '..kkkkkk...', '.kkwkkkkk..', '.kwkkkkkk..', '.kkkkkkkk..', '..kkkkkk...', '...kkkk....'],
  r_maletin: ['...kkkkk...', '...k...k...', 'ooooooooooo', 'oYoooooooYo', 'ooooyyyoooo', 'kkkkywykkkk', 'ooooyyyoooo', 'ooooooooooo', 'oYoooooooYo', 'kkkkkkkkkkk'],
  r_faro: ['....rrr....', '.y.rwrrr.y.', '..yrrrrry..', 'yy.rrrrr.yy', '..mmmmmmm..', '..mwmmmMm..', '...mmmMm...', '...mmmMm...', '..kkkkkkk..', '.kkkkkkkkk.'],
  r_ojo: ['...ppppp...', '.ppwwwwwpp.', 'ppwwbbbwwpp', 'pwwbbkbbwwp', 'pwwbkkkbwwp', 'pwwbbkbbwwp', 'ppwwbbbwwpp', '.ppwwwwwpp.', '...ppppp...', '....PPP....'],
  r_crisalida: ['.....G.....', '.....G.....', '....ggg....', '...gwggg...', '..gwggggg..', '..yyyyyyy..', '..ggggggG..', '..yyyyyyy..', '...ggggG...', '....gGG....'],
  r_capara: ['...........', '...oooooo..', '..owoYooYo.', '.oooYYYoooo', '.oYYoooYYoo', '.ooYoooYooo', 'oooYYYYYooo', 'YYYYYYYYYYY', '.gg.....gg.', '...........'],
  r_feromona: ['....kkk....', '....mmm....', '.p..mmm..p.', '...gwgggg..', 'p.gwgggggg.', '..gggpgggg.', '..ggpppggg.', '.pgggpggGg.', '...ggggGG..', '....kkkk...'],
  r_lastre: ['..kkkk.....', '..kmmk.....', '..kmmk.....', '..kmmkkkk..', '..kmmmmmmk.', '..kmmmmmMk.', '..kkkkkkkk.', '..MMMMMMMM.', '.y...y...y.', '...y...y...'],
  r_relevo: ['.b.......b.', 'b..mmm...b.', '.b.mwm.....', 'yyyyyyyyy..', 'ywwyyyyyyy.', 'yyyyyYYkYy.', 'YyyyyYkkkY.', '.YyyyyYkYy.', '..YYYYYYY..', '...........'],
  r_molde: ['MMMMMMMMMMM', 'MmmmmmmmmmM', 'MmkkkkkkkmM', 'MmkyyyyykmM', 'MmkywwyokmM', 'MmkyyyookmM', 'MmkoooookmM', 'MmkkkkkkkmM', 'MmmmmmmmmmM', '...r.o.r...'],
  r_corona: ['.....b.....', '.p...y...p.', '.y..yyy..y.', '.yy.yyy.yy.', '.yyyyyyyyy.', '.yyoyyyoyy.', '.ywyybyywy.', '.YYYYYYYYY.', '.yyyyyyyyy.', '...........'],
  r_titan: ['..oo.oo.oo.', '.ooooooooo.', '.ooooooooo.', '.oYoYoYooo.', 'oooooooooo.', 'oooooooooY.', '.oooooooY..', '..mmmmmm...', '..mMMMMm...', '..mmmmmm...'],
  r_aura: ['...wbbbw...', '..b.....b..', '.b...w...b.', 'w..w.w.w..w', 'b...www...b', 'b.wwwbwww.b', 'b...www...b', 'w..w.w.w..w', '.b...w...b.', '..bbwbwbb..'],
  r_copo: ['.....w.....', '..w.www.w..', '..ww.w.ww..', '...w.b.w...', 'ww.wbbbw.ww', '.wwbbwbbww.', 'ww.wbbbw.ww', '...w.b.w...', '..ww.w.ww..', '..w.www.w..'],
  r_coloso: ['...w...w...', '..wbw.wbw..', '.wbbbwbbbw.', '.bbwbbbbbB.', '.bbbrrbbbB.', '.bbrwrrbbB.', '..bbrrbbB..', '...bbbbB...', '....bbB....', '.....B.....'],
  x_patines: ['.rrr.......', '.rrrr......', '.rwrr......', '.rrrrrr....', '.rwrrrrrr..', '.rrrrrrrrr.', '..kkkkkkkk.', '..m.....m..', 'mwwwwwwwwwm', '.mmmmmmmmm.'],
  x_cierzo: ['.....www...', '....w...w..', '........w..', 'wwwwwwww...', '...........', 'bbbbbbbbbb.', '..........b', 'wwwwww...b.', '......w.bb.', '....ww.....'],
  x_arpon: ['.......wwww', '......mwwww', '.......mwww', '......m.mww', '.....m...m.', '....M......', 'y..M.......', '.yM........', '.oyy.......', 'oo..y......'],
  x_anclote: ['....yyy....', '....y.y....', '.m..yyy..m.', 'mm...m...mm', 'mmm..m..mmm', '.mmm.m.mmm.', '..mmmmmmm..', '....mmm....', '.g.......g.', '..ggggggg..'],
  x_plomo: ['.......kkk.', '......kkwkk', '......kkkkk', '.r....kkkkk', '..r....kkk.', '.mmmm......', 'mMMMMm.....', 'mMMMMMm....', '.mMMMMMm...', '..ooooo....'],
  x_mascaron: ['.......yy..', '......yyyy.', '.....yywyy.', '....yyyyyyy', '...yyyyyY..', '..oyyyyY...', '.oooyyY....', 'oooooY.....', 'YoooY......', '.YYY.......'],
  x_mascara: ['.wwwwwwwww.', 'wwbbbbbbbww', 'wbbwbbbwbbw', 'wbbbbrbbbbw', '.wbbbrbbbw.', '.wbbrbrbbw.', '..wbbrbbw..', '..wwbbbww..', '...wwwww...', '.....w.....'],
  x_quetzal: ['..g........', '.ggg.......', 'ggggg...o..', '..g.....o..', '..g.....o..', '..g.....o..', '..g.....o..', '..g...ooooo', '.......ooo.', '........o..'],
  x_luna: ['...wwww....', '.wwww......', '.www.......', 'wwww.....y.', 'wwww....yyy', 'wwww.....y.', 'wwwww......', '.wwwww...w.', '.wwwwwwwww.', '...wwwww...'],
  x_carga: ['....rrr....', '...rwwwr...', '...rwbwr...', '...rwwwr...', '...rwwwr...', '..rrwwwrr..', '..rrmmmrr..', '....yyy....', '....yoy....', '.....o.....'],
  x_espejo: ['.bb..w..pp.', '.bb..w..pp.', 'bbbb.w.pppp', 'bbbb.w.pppp', '.bb..w..pp.', '.bb..w..pp.', '.bb..w..pp.', 'b..b.w.p..p', 'b..b.w.p..p', '.....w.....'],
  x_vidrio: ['.....r.....', '.....r.....', '...rrrrr...', '..r..r..r..', '..r..w..r..', 'rrrrwwwrrrr', '..r..w..r..', '..r..r..r..', '...rrrrr...', '.....r.....'],
  x_cuerda: ['.yyyyyyyyy.', '..bbbbbbb..', '..byyyyyb..', '...byyyb...', '....byb....', '....byb....', '...b.y.b...', '..b.yyy.b..', '..byyyyyb..', '.yyyyyyyyy.'],
  x_bandera: ['....yyy....', '..yyyyyyy..', '..yywyyyy..', '..yyyyyyy..', '..yyyyyyy..', '...yyyyy...', '....mmm....', '....MMM....', '....mmm....', '.....M.....'],
};
ICON.hp = ICON.heart; ICON.shield = ICON.escudo; ICON.hooks = ICON.doble;
ICON.mov = ICON.dist; for (const k in ICON) ART.icons[k] = sprite(ICON[k], IP);
const iconURL = {}; const iconSrc = k => iconURL[k] || (iconURL[k] = ART.icons[k].toDataURL());


// ---- Fondos ----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function sky(x, cols, y0 = 0, y1 = H, steps = 4) {
  const im = x.getImageData(0, y0, W, y1 - y0), C = cols.map(rgb), n = (C.length - 1) * steps;
  const ramp = Array.from({ length: n + 1 }, (_, i) => { const f = i / steps, k = Math.min(C.length - 2, f | 0), u = f - k; return C[k].map((v, j) => v + (C[k + 1][j] - v) * u); });
  for (let j = 0; j < y1 - y0; j++) for (let i = 0; i < W; i++) { const v = j / (y1 - y0) * n, k = Math.min(n, (v | 0) + (v % 1 > (BAYER[(j & 3) * 4 + (i & 3)] + .5) / 16 ? 1 : 0)), o = (j * W + i) * 4; im.data[o] = ramp[k][0]; im.data[o + 1] = ramp[k][1]; im.data[o + 2] = ramp[k][2]; im.data[o + 3] = 255; }
  x.putImageData(im, 0, y0);
}
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const ridge = (x, base, amp, col, seed, st = 3) => { const r = rng(seed), a = r() * 9, b = r() * 9; x.fillStyle = col; for (let i = 0; i < W; i += st) { const h = Math.round((Math.sin(i / 71 + a) + Math.sin(i / 29 + b) * .5 + Math.sin(i / 13 + a) * .18) * amp / 2) * 1; x.fillRect(i, base - h, st, H); } };
const cloud = (x, cx, cy, s, c, d) => { for (const [a, b, r] of [[-1.5, .3, .6], [-.6, 0, .9], [.4, -.2, 1.1], [1.4, .2, .7]]) disc(x, cx + a * s | 0, cy + b * s | 0, r * s | 0, c); x.fillStyle = d; x.fillRect(cx - 2.1 * s | 0, cy + s * .75 | 0, 4.2 * s | 0, Math.max(1, s * .3 | 0)); };
const gear = (x, cx, cy, r, c, d, hole) => { x.fillStyle = c; const n = Math.max(8, r / 5 | 0); for (let i = 0; i < n; i++) { const a = i / n * 6.283; x.fillRect(cx + Math.cos(a) * r - r * .11 | 0, cy + Math.sin(a) * r - r * .11 | 0, r * .24 | 0, r * .24 | 0); } disc(x, cx, cy, r | 0, c); disc(x, cx, cy, r * .74 | 0, d); disc(x, cx, cy, r * .62 | 0, c); disc(x, cx, cy, r * .2 | 0, hole); };
const PAINT = {
  puerto(x) {
    sky(x, ['#2f4f7f', '#7a6a9b', '#e08a7d', '#ffc48a', '#ffe3a8'], 0, 236); disc(x, 440, 190, 46, '#fff0bd'); disc(x, 440, 190, 38, '#fffbe2');
    cloud(x, 120, 84, 20, '#f2b0a0', '#d9918f'); cloud(x, 560, 66, 26, '#efa99c', '#d18a8e'); cloud(x, 300, 124, 14, '#ffd1a8', '#f2b196');
    ridge(x, 226, 26, '#a87896', 5); sky(x, ['#e79f86', '#9c7a94', '#4c6590', '#35507c'], 236, H);
    x.fillStyle = '#ffe9b8'; const r = rng(9); for (let i = 0; i < 70; i++) { const y = 238 + r() * 70 | 0; x.fillRect(440 + (r() - .5) * (30 + (y - 236) * 1.6) | 0, y, 4 + r() * 12 | 0, 1); }
    x.fillStyle = '#5b4d74'; for (const [a, w] of [[40, 130], [500, 110]]) { x.fillRect(a, 222, w, 14); x.fillRect(a + 8, 236, w - 16, 6); x.fillRect(a + w - 34, 196, 22, 26); x.fillRect(a + w - 26, 184, 6, 12); }
    ['#a8566a', '#6b6f9c', '#b57a5e'].forEach((c, k) => { x.fillStyle = c; for (const a of [52, 512]) x.fillRect(a + k * 20, 210 - (k % 2) * 10, 18, 12 + (k % 2) * 10); });
    x.fillStyle = '#4c4168'; for (const a of [206, 350]) { x.fillRect(a, 120, 5, 118); x.fillRect(a + 26, 120, 5, 118); x.fillRect(a - 44, 114, 112, 6); x.fillRect(a + 10, 92, 4, 24); for (let i = 0; i < 6; i++) x.fillRect(a + 3 + i * 4, 140 + i * 14, 6, 2); x.fillRect(a - 36, 120, 1, 38); x.fillRect(a - 41, 158, 11, 8); }
  },
  templo(x) {
    sky(x, ['#1d5a63', '#3f8f82', '#9cc78e', '#f0e2a0'], 0, 290); disc(x, 180, 112, 34, '#fbf3c4'); cloud(x, 470, 70, 18, '#7fb99a', '#64a18c');
    ridge(x, 214, 40, '#6ba68a', 3); ridge(x, 236, 30, '#4b8b7b', 11);
    const pyr = (cx, b, n, w, c, d) => { for (let i = 0; i < n; i++) { const ww = w * (1 - i / n * .78) | 0; x.fillStyle = c; x.fillRect(cx - ww / 2 | 0, b - (i + 1) * 13, ww, 13); x.fillStyle = d; x.fillRect(cx - ww / 2 | 0, b - (i + 1) * 13 + 10, ww, 3); } x.fillStyle = d; x.fillRect(cx - 9, b - n * 13, 18, n * 13); x.fillStyle = '#1f4f52'; x.fillRect(cx - 5, b - n * 13 + 3, 10, 10); };
    pyr(330, 300, 11, 260, '#7a9b7d', '#5b7f6d'); pyr(560, 300, 7, 150, '#5f8874', '#476f62'); pyr(70, 300, 6, 140, '#5f8874', '#476f62');
    ridge(x, 292, 18, '#2b6157', 21); const r = rng(4);
    for (let i = 0; i < 26; i++) { const a = r() * W | 0, l = 20 + r() * 80 | 0; x.fillStyle = r() > .5 ? '#1f5450' : '#28665c'; x.fillRect(a, 0, 2, l); for (let j = 6; j < l; j += 7) x.fillRect(a - 2 + (j % 2) * 3, j, 4, 3); }
    for (const [a, h] of [[24, 130], [604, 150]]) { x.fillStyle = '#1c4a49'; x.fillRect(a, 324 - h, 8, h); for (let i = -5; i < 6; i++) for (let j = 0; j < 8; j++) x.fillRect(a + 4 + i * j * 1.3 | 0, 324 - h + Math.abs(i) * -2 + j * j * .55 | 0, 7, 3); }
  },
  orbita(x) {
    sky(x, ['#17153a', '#2a2460', '#54408c', '#a3629c'], 0, H); const r = rng(7);
    for (let i = 0; i < 150; i++) { x.fillStyle = ['#fff', '#b9b0ff', '#ffd6f2'][r() * 3 | 0]; const s = r() > .92 ? 2 : 1; x.globalAlpha = .4 + r() * .6; x.fillRect(r() * W | 0, r() * 260 | 0, s, s); } x.globalAlpha = 1;
    disc(x, 470, 128, 74, '#7a4fa8'); x.save(); x.beginPath(); x.arc(470, 128, 74, 0, 7); x.clip(); [[-40, '#965fb8', 14], [-14, '#b475c0', 20], [18, '#8f59b2', 12], [40, '#6b4399', 34]].forEach(([y, c, h]) => { x.fillStyle = c; x.fillRect(390, 128 + y, 170, h); }); disc(x, 520, 160, 84, 'rgba(23,21,58,.34)'); x.restore();
    x.fillStyle = '#d69ad0'; for (let i = -120; i < 121; i += 2) { const y = 134 - i * .22; if (Math.abs(i) > 68 || i % 4) if (Math.abs(i) > 60) x.fillRect(470 + i, y | 0, 2, 3); } x.fillRect(404, 145, 132, 0);
    const b = (seed, base, c, l) => { const q = rng(seed); for (let i = -10; i < W;) { const w = 22 + q() * 34 | 0, h = base + q() * 80 | 0; x.fillStyle = c; x.fillRect(i, 324 - h, w, h); if (q() > .6) x.fillRect(i + w / 2 | 0, 324 - h - 16, 2, 16); x.fillStyle = l; for (let a = i + 4; a < i + w - 4; a += 6) for (let k = 324 - h + 6; k < 320; k += 9) if (q() > .62) x.fillRect(a, k, 3, 4); i += w + 3; } };
    b(3, 60, '#352a66', '#6d57a8'); b(8, 24, '#241d4e', '#c98a8a');
  },
  nodriza(x) {
    sky(x, ['#120d26', '#251540', '#43205a', '#6d2c66'], 0, H); const r = rng(12);
    // ventanal con la Tierra
    x.save(); x.beginPath(); x.ellipse(320, 146, 158, 92, 0, 0, 7); x.clip(); x.fillStyle = '#0b1030'; x.fillRect(150, 40, 340, 210); for (let i = 0; i < 70; i++) { x.fillStyle = i % 5 ? '#b9b0ff' : '#fff'; x.fillRect(160 + r() * 320 | 0, 54 + r() * 180 | 0, i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
    disc(x, 330, 246, 118, '#1d4f8c'); disc(x, 326, 250, 114, '#2f78b8'); for (const [a, b, q] of [[280, 176, 22], [304, 190, 26], [262, 200, 16], [378, 168, 18], [396, 188, 24], [352, 220, 16]]) disc(x, a, b, q, '#4f9f63'); for (const [a, b, w] of [[250, 166, 60], [330, 152, 74], [300, 208, 90], [390, 214, 50]]) { x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(a, b, w, 3); x.fillRect(a + 8, b + 3, w - 22, 2); } x.restore();
    x.lineWidth = 9; x.strokeStyle = '#1a0f2c'; x.beginPath(); x.ellipse(320, 146, 162, 96, 0, 0, 7); x.stroke(); x.lineWidth = 3; x.strokeStyle = '#8a3f86'; x.beginPath(); x.ellipse(320, 146, 163, 97, 0, 0, 7); x.stroke(); x.fillStyle = '#1a0f2c'; x.fillRect(317, 50, 5, 192);
    // costillas de la nave
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = 196 + i * 40; for (const [c, w, o] of [['#1d1030', 13, 0], ['#4a2358', 9, 0], ['#7a3a78', 2, -3]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.ellipse(320, 190, q + o, 210 + i * 14, 0, s > 0 ? -1.3 : 1.84, s > 0 ? 1.3 : 4.44); x.stroke(); } }
    // cápsulas del criadero
    for (const [a, h] of [[60, 74], [126, 52], [514, 52], [580, 74]]) { x.drawImage(glowOf('#9dff7a'), a - 40, 324 - h - 24, 80, h + 40); x.fillStyle = '#1a0f2c'; x.fillRect(a - 19, 324 - h - 4, 38, h + 4); x.fillStyle = '#2b5a3a'; x.fillRect(a - 16, 324 - h, 32, h - 8); x.fillStyle = '#4f9a4a'; x.fillRect(a - 13, 324 - h + 3, 5, h - 16); disc(x, a + 2, 324 - h / 2 - 4 | 0, 9, '#8fe046'); disc(x, a + 2, 324 - h / 2 - 5 | 0, 4, '#f9ffe0'); x.fillStyle = OUT; x.fillRect(a + 1, 324 - h / 2 - 7 | 0, 2, 4); x.fillStyle = '#5a2c66'; x.fillRect(a - 19, 316, 38, 8); }
    x.fillStyle = '#2a1640'; x.fillRect(0, 300, W, 24); for (let i = 0; i < W; i += 40) { x.fillStyle = '#4a2358'; x.fillRect(i, 300, 38, 3); x.fillStyle = i % 80 ? '#ff6fd0' : '#9dff7a'; x.fillRect(i + 17, 308, 5, 3); }
  },
  natal(x) {
    sky(x, ['#0f3b46', '#1c6a66', '#5aa77a', '#d8d98a'], 0, 300); const r = rng(31); disc(x, 150, 96, 40, '#ffd9b0'); disc(x, 150, 96, 34, '#ffeccb'); disc(x, 214, 66, 13, '#f4a6a0'); disc(x, 212, 64, 9, '#ffc4b4');
    cloud(x, 430, 74, 20, '#8fc79a', '#6cab8a'); cloud(x, 300, 118, 13, '#a9d59c', '#84bd90'); ridge(x, 236, 44, '#3f8f78', 17); ridge(x, 262, 26, '#2c7368', 23);
    const shroom = (a, h, w, c, d, e) => { x.fillStyle = e; x.fillRect(a - 4, 324 - h, 9, h); x.fillStyle = d; x.fillRect(a + 2, 324 - h, 3, h); for (let j = 0; j < w * .55; j++) { const q = Math.sqrt(1 - (1 - j / (w * .55)) ** 2) * w; x.fillStyle = j > w * .42 ? d : c; x.fillRect(a - q | 0, 324 - h - w * .4 + j | 0, q * 2 | 0, 1); } x.fillStyle = '#ffe6ee'; for (const [p, q, s] of [[-.5, .2, 5], [.1, .02, 6], [.5, .26, 4], [-.15, .3, 3]]) x.fillRect(a + p * w | 0, 324 - h - w * .4 + 5 + q * w * .7 | 0, s, s * .7 | 0); };
    shroom(548, 172, 62, '#b8567e', '#8a3a64', '#d9b8a4'); shroom(76, 128, 46, '#a34f86', '#79386a', '#cdb09f'); shroom(388, 96, 34, '#c26a78', '#93475f', '#d9b8a4'); shroom(250, 72, 26, '#9a4a80', '#6f3466', '#cdb09f');
    ridge(x, 300, 14, '#1c5450', 41); for (let i = 0; i < 46; i++) { const a = r() * W | 0, h = 8 + r() * 26 | 0; x.fillStyle = i % 3 ? '#164744' : '#25685c'; for (let j = 0; j < h; j += 2) x.fillRect(a + Math.sin(j / 6 + a) * 3 | 0, 322 - j, 3, 2); if (i % 5 === 0) { x.drawImage(glowOf('#9dff7a'), a - 9, 322 - h - 10, 20, 20); x.fillStyle = '#d8ffb0'; x.fillRect(a, 320 - h, 3, 3); } }
    for (let i = 0; i < 60; i++) { x.globalAlpha = .3 + r() * .5; x.fillStyle = i % 4 ? '#e8ffc0' : '#ffd0e4'; x.fillRect(r() * W | 0, 30 + r() * 270 | 0, i % 9 ? 1 : 2, i % 9 ? 1 : 2); } x.globalAlpha = 1;
  },
  polar(x) {
    sky(x, ['#101c40', '#1f3f6c', '#4b7fa6', '#a9d3dc', '#e6f2e8'], 0, 300); const r = rng(37);
    for (let i = 0; i < 80; i++) { x.globalAlpha = .4 + r() * .6; x.fillStyle = i % 4 ? '#dff4ff' : '#fff'; x.fillRect(r() * W | 0, r() * 130 | 0, i % 11 ? 1 : 2, i % 11 ? 1 : 2); } x.globalAlpha = 1;
    for (const [y, c, a, k] of [[44, '#5fe0a8', .34, 0], [62, '#7ad8ff', .26, 2.1], [84, '#c79bff', .2, 4]]) for (let i = 0; i < W; i += 4) { const q = y + Math.sin(i / 58 + k) * 17 + Math.sin(i / 23 + k) * 5 | 0, h = 26 + Math.sin(i / 31 + k * 2) * 12 | 0; for (let j = 0; j < h; j += 4) { x.globalAlpha = a * (1 - j / h); x.fillStyle = c; x.fillRect(i, q + j, 4, 4); } } x.globalAlpha = 1;
    const peak = (cx, b, w, h, c, d, s) => { for (let j = 0; j < h; j++) { const u = j / h, q = w * u, m = Math.sin(j / 7 + cx) * 4; x.fillStyle = u < .34 + Math.sin(j + cx) * .04 ? s : c; x.fillRect(cx - q | 0, b - h + j, q + m | 0, 1); x.fillStyle = u < .26 ? '#bfe0ec' : d; x.fillRect(cx + m | 0, b - h + j, q - m | 0, 1); } };
    peak(90, 268, 130, 118, '#7fabc8', '#5f8cb0', '#f2fbff'); peak(520, 268, 170, 146, '#7fabc8', '#5f8cb0', '#f2fbff'); peak(300, 268, 150, 92, '#93bdd4', '#719dbd', '#f7fdff');
    ridge(x, 262, 14, '#c4e2ea', 43); ridge(x, 280, 12, '#a4cddd', 47);
    // estación tomada: domos, antena y luces
    const dome = (a, b, s) => { disc(x, a, b, s, '#2f4d70'); disc(x, a - 1, b - 1, s - 2, '#4a6f94'); disc(x, a - s * .3 | 0, b - s * .35 | 0, s * .35 | 0, '#7fa6c4'); x.fillStyle = '#2f4d70'; x.fillRect(a - s, b, s * 2, H); x.fillStyle = '#6c93b4'; x.fillRect(a - s, b, s * 2, 3); x.fillStyle = '#ffd98a'; for (let i = -s + 6; i < s - 6; i += 11) x.fillRect(a + i, b + 9, 6, 5); };
    dome(196, 280, 27); dome(248, 288, 18); x.fillStyle = '#2f4d70'; x.fillRect(150, 214, 3, 80); x.fillRect(141, 226, 21, 2); x.fillRect(144, 240, 15, 2); x.drawImage(glowOf('#ff5d6a'), 138, 200, 27, 27); x.fillStyle = '#ff5d6a'; x.fillRect(149, 210, 5, 5);
    // el agujero de la invasión, con un trozo de El Núcleo clavado
    x.drawImage(glowOf('#c07cf7'), 380, 214, 150, 110); x.fillStyle = '#20345c'; for (let i = 0; i < 12; i++) x.fillRect(414 + i * 2, 282 + i * 2, 82 - i * 4, 2); for (let j = 0; j < 58; j++) { const w = j < 14 ? j * .85 : 12 + j * .1, q = 462 - j * .28; x.fillStyle = '#3a1766'; x.fillRect(q - w - 2 | 0, 232 + j, w * 2 + 4 | 0, 1); x.fillStyle = '#7032b0'; x.fillRect(q - w | 0, 232 + j, w * 2 | 0, 1); x.fillStyle = '#b26cf0'; x.fillRect(q - w | 0, 232 + j, w * .9 | 0, 1); if (j % 17 < 2) { x.fillStyle = '#5fe0ff'; x.fillRect(q - w | 0, 232 + j, w * 2 | 0, 1); } } x.fillStyle = '#e2b8ff'; x.fillRect(452, 250, 2, 18);
    ridge(x, 304, 9, '#dcf0f3', 53); x.fillStyle = '#b4d6e2'; for (let i = 0; i < 40; i++) x.fillRect(r() * W | 0, 300 + r() * 22 | 0, 6 + r() * 18 | 0, 2);
    for (let i = 0; i < 90; i++) { x.globalAlpha = .35 + r() * .5; x.fillStyle = '#fff'; const s = i % 6 ? 1 : 2; x.fillRect(r() * W | 0, r() * 300 | 0, s, s); } x.globalAlpha = 1;
  },
  fundicion(x) {
    sky(x, ['#1a1220', '#3a1c28', '#7a2f28', '#c8602c'], 0, H); const r = rng(19);
    for (let i = 0; i < W; i += 80) { x.fillStyle = '#241722'; x.fillRect(i, 0, 12, H); x.fillStyle = '#3a2430'; x.fillRect(i, 0, 3, H); } x.fillStyle = '#241722'; for (const y of [70, 148]) { x.fillRect(0, y, W, 9); for (let i = 0; i < W; i += 16) x.fillRect(i + (y > 90 ? 8 : 0), y + 9, 3, 6); }
    gear(x, 96, 220, 54, '#3f2a34', '#2e1e28', '#1a1220'); gear(x, 184, 262, 36, '#4a303a', '#36242e', '#1a1220'); gear(x, 578, 208, 60, '#3f2a34', '#2e1e28', '#1a1220');
    const ladle = (a, y, s) => { x.fillStyle = '#17101a'; x.fillRect(a - 1, 0, 3, y); x.fillRect(a - s, y - 4, s * 2, 5); for (let j = 0; j < s * 1.1; j++) { const w = s * (1 - j / s * .35); x.fillStyle = '#2b1c28'; x.fillRect(a - w | 0, y + j | 0, w * 2 | 0, 1); x.fillStyle = '#4a303a'; x.fillRect(a - w | 0, y + j | 0, 3, 1); } x.fillStyle = '#ffd06a'; x.fillRect(a - s + 3, y, s * 2 - 6, 3); };
    x.drawImage(glowOf('#ff8a2c'), 230, 60, 200, 250); ladle(330, 92, 34); x.fillStyle = '#ff8a2c'; x.fillRect(322, 128, 14, 160); x.fillStyle = '#ffd06a'; x.fillRect(325, 128, 8, 160); x.fillStyle = '#fff8d8'; x.fillRect(328, 128, 3, 160); ladle(470, 60, 20);
    x.fillStyle = '#17101a'; x.fillRect(250, 284, 160, 40); x.fillStyle = '#ff8a2c'; x.fillRect(258, 284, 144, 7); x.fillStyle = '#ffd06a'; x.fillRect(264, 284, 132, 3); x.fillStyle = '#17101a'; x.fillRect(0, 302, W, 22); for (let i = 0; i < W; i += 26) { x.fillStyle = i % 52 ? '#ff7a2a' : '#ffb35c'; x.globalAlpha = .7; x.fillRect(i + 6, 311, 12, 3); } x.globalAlpha = 1;
    for (let i = 0; i < 70; i++) { x.globalAlpha = .4 + r() * .6; x.fillStyle = i % 3 ? '#ffb35c' : '#fff0c0'; x.fillRect(330 + (r() - .5) * 260 | 0, 110 + r() * 190 | 0, i % 7 ? 1 : 2, i % 7 ? 1 : 2); } x.globalAlpha = 1;
  },
  trono(x) {
    PAINT.nodriza(x); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#d890b8'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = 320 + s * (118 + i * 74); x.fillStyle = '#2a0d2c'; x.fillRect(a - 13, 40, 26, 284); x.fillStyle = '#6a1f55'; x.fillRect(a - 10, 40, 5, 284); x.fillStyle = '#ffd34d'; x.fillRect(a - 15, 92, 30, 4); x.fillRect(a - 15, 268, 30, 4); x.fillStyle = '#a8256a'; x.fillRect(a - 9, 100, 18, 92 - i * 14); x.fillStyle = '#ff9ab8'; x.fillRect(a - 2, 116, 4, 12); x.fillRect(a - 5, 120, 10, 4); }
    x.fillStyle = '#2a0d2c'; for (let i = 0; i < 4; i++) x.fillRect(236 + i * 12, 312 - i * 14, 168 - i * 24, 60); x.fillStyle = '#ffd34d'; for (let i = 0; i < 4; i++) x.fillRect(236 + i * 12, 312 - i * 14, 168 - i * 24, 2);
    x.fillStyle = '#4a1240'; x.fillRect(284, 176, 72, 94); x.fillStyle = '#a8256a'; x.fillRect(292, 188, 56, 74); x.fillStyle = '#ffd34d'; for (const [a, h] of [[284, 16], [301, 24], [317, 32], [333, 24], [349, 16]]) { x.fillRect(a, 176 - h, 6, h); x.fillRect(a - 1, 172 - h, 8, 6); }
  },
  reloj(x) {
    sky(x, ['#1f3a44', '#2f5a5c', '#5d7d6b', '#b59a62'], 0, H); disc(x, 320, 150, 96, '#d9c48a'); disc(x, 320, 150, 88, '#8fa583'); disc(x, 320, 150, 82, '#e6d7a3');
    x.fillStyle = '#5d6b58'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.fillRect(320 + Math.cos(a) * 70 - 3 | 0, 150 + Math.sin(a) * 70 - 3 | 0, 6, 6); } x.fillRect(318, 92, 4, 60); for (let i = 0; i < 36; i++) x.fillRect(320 + i, 150 + i * .5 | 0, 3, 3); disc(x, 320, 150, 6, '#5d6b58');
    gear(x, 90, 110, 62, '#38605d', '#2b4d4f', '#23424a'); gear(x, 176, 214, 44, '#456f66', '#355a57', '#2b4d4f'); gear(x, 560, 90, 52, '#38605d', '#2b4d4f', '#23424a'); gear(x, 500, 230, 60, '#456f66', '#355a57', '#2b4d4f'); gear(x, 24, 270, 50, '#4f7a6c', '#3e665d', '#2f5557');
    x.fillStyle = '#29484c'; for (let i = 0; i < W; i += 128) { x.fillRect(i, 0, 10, H); x.fillRect(i, 296, 128, 6); }
  },
  bastion(x) {
    sky(x, ['#2c1b3d', '#5b2a4c', '#a8434a', '#f08a4b'], 0, 300); disc(x, 130, 200, 40, '#ffd08a'); cloud(x, 420, 80, 24, '#74344f', '#5c2a47'); cloud(x, 220, 60, 16, '#6a304e', '#552743'); ridge(x, 250, 46, '#7a3247', 13);
    const tw = (a, w, h, c, d) => { x.fillStyle = c; x.fillRect(a, 324 - h, w, h); for (let i = a - 4; i < a + w + 2; i += 10) x.fillRect(i, 324 - h - 8, 6, 9); x.fillRect(a - 4, 324 - h, w + 8, 6); x.fillStyle = d; for (let k = 324 - h + 20; k < 310; k += 34) x.fillRect(a + w / 2 - 3 | 0, k, 6, 12); };
    tw(300, 220, 90, '#592846', '#ffb35c'); tw(340, 40, 190, '#4c2340', '#ffb35c'); tw(440, 44, 160, '#4c2340', '#ffb35c'); tw(560, 60, 120, '#421e3a', '#ffb35c'); tw(30, 50, 110, '#421e3a', '#ffb35c');
    x.fillStyle = '#d9503f'; for (const [a, y] of [[358, 100], [460, 130]]) { x.fillRect(a, y, 2, 28); x.fillRect(a + 2, y, 18, 6); x.fillRect(a + 2, y + 6, 12, 5); }
  },
};
const THEME = {
  puerto:  { k: 'chapa', a: '#6b4a5a', b: '#8c6266', c: '#c98f72', d: '#46314a', plank: ['#d9a066', '#a86f4a', '#7a4c3c'], glow: '#ffcf8a', haze: '#d99a8c', wall: ['#17606e', '#23808a', '#c9fff0', '#0c3a48'] },
  templo:  { k: 'glifo', a: '#5c6b58', b: '#7a8a68', c: '#b6c07f', d: '#37493f', plank: ['#a7c46a', '#6f8f4c', '#46613b'], glow: '#d8f09a', haze: '#7fae94', wall: ['#a8472f', '#c9633f', '#ffe3b0', '#6b2a20'] },
  orbita:  { k: 'panel', a: '#3d3a6e', b: '#565394', c: '#9a8fe0', d: '#241f4a', plank: ['#8fe3f0', '#4f8fc0', '#2f4f8a'], glow: '#b89cff', haze: '#3b2f6b', wall: ['#1f86a8', '#36a9c6', '#e4fcff', '#125066'] },
  polar:   { k: 'placa', a: '#3a5a7c', b: '#5680a2', c: '#e8f8ff', d: '#1f3550', plank: ['#ffb27a', '#c9683f', '#7d3a2c'], glow: '#aee8ff', haze: '#6f9dbd', wall: ['#a2483a', '#c96a4a', '#ffe9d2', '#64271f'] },
  nodriza: { k: 'panel', a: '#4a2a58', b: '#6b3d78', c: '#d07ac0', d: '#26132f', plank: ['#ffa0d8', '#b05a98', '#6e3466'], glow: '#ff9be0', haze: '#4a2358', wall: ['#2f7d4a', '#49a864', '#e9ffd9', '#164a2b'] },
  natal:   { k: 'glifo', a: '#4a3a5c', b: '#6a5478', c: '#e08fb0', d: '#2b2140', plank: ['#ffb0c8', '#b8567e', '#74345c'], glow: '#c8ff9a', haze: '#5a9a84', wall: ['#8a3a64', '#b8567e', '#ffe6ee', '#54203f'] },
  fundicion: { k: 'placa', a: '#3a3442', b: '#544c5e', c: '#ffa04a', d: '#201a28', plank: ['#ffc06a', '#c06a2c', '#7a3a1c'], glow: '#ffa04a', haze: '#5a2a28', wall: ['#3f6a86', '#5a8ca8', '#eaf8ff', '#22404f'] },
  trono:   { k: 'panel', a: '#4a1240', b: '#7a2460', c: '#ffd34d', d: '#26081f', plank: ['#ffe08c', '#c8902a', '#7a5214'], glow: '#ff9ab8', haze: '#5a1a4a', wall: ['#2f7d6a', '#49a88a', '#e9fff4', '#16463a'] },
  reloj:   { k: 'riel', a: '#6a5236', b: '#8f7045', c: '#dcb465', d: '#40321f', plank: ['#f0cf7a', '#b88a42', '#7a5a2c'], glow: '#ffe29a', haze: '#4d6f68', wall: ['#a63f35', '#c95a45', '#ffe2ae', '#66231f'] },
  bastion: { k: 'placa', a: '#54324a', b: '#744459', c: '#c77a6a', d: '#331c33', plank: ['#f0a070', '#b0604f', '#743a40'], glow: '#ffa968', haze: '#6b3348', wall: ['#3d63a8', '#5682c9', '#e3efff', '#233a6b'] },
};
// Hora del día de cada tramo: tiñe el fondo para que los tres se distingan.
const ACT_TINT = { puerto: [0, '#d0a8e0', '#7382cc'], templo: [0, '#ffd08c', '#8098c4'], orbita: [0, '#ff9cb8', '#8ce8d8'], polar: [0, '#ffc4a8', '#8c94dc'], nodriza: [0, '#c8b8ff', '#ff9aa8'], reloj: [0, '#ffbf86', '#8c9ae0'], bastion: [0, '#ffc0c8', '#9c98f0'], natal: [0, '#ffd0a8', '#a8a0e8'], fundicion: [0, '#d8b8ff', '#ff9a8c'], trono: [0, 0, 0] };
// Portal: arco de pie. Del mismo color que su pareja; las flechas marcan por qué lado se entra.
const PORTC = ['#5fe0ff', '#ff9b3d', '#d08bff'];
function portal(x, p, c, t) {
  const X = Math.round(p.x), Y = p.y, h = p.h; x.drawImage(glowOf(c), X - 26, Y - 14, 52, h + 28); x.fillStyle = OUT; x.fillRect(X - 6, Y - 3, 12, h + 6); x.fillRect(X - 9, Y - 5, 18, 7); x.fillRect(X - 9, Y + h - 2, 18, 7); x.fillStyle = c; x.fillRect(X - 5, Y - 2, 10, h + 4); x.fillRect(X - 8, Y - 4, 16, 5); x.fillRect(X - 8, Y + h - 1, 16, 5); x.fillStyle = '#fff'; x.fillRect(X - 8, Y - 4, 16, 1); x.fillRect(X - 8, Y + h - 1, 16, 1);
  x.fillStyle = '#1b1238'; x.fillRect(X - 3, Y + 2, 6, h - 4); x.fillStyle = c; for (let i = 0; i < h - 8; i += 7) { const q = (i + t * 26) % (h - 8); x.fillRect(X - 2 + Math.round(Math.sin(q * .2 + t * 3) * 1.5), Y + 3 + q | 0, 2, 4); }
  const s = p.x < 70 ? -1 : p.x > 570 ? 1 : 0; for (const d of s ? [s] : [-1, 1]) { const k = Math.sin(t * 5) * 1.5, q = X - d * (13 + k); x.fillStyle = c; for (let i = 0; i < 4; i++) x.fillRect(Math.round(q - d * i), Y + h / 2 - i | 0, 1, i * 2 + 1); }
}
// Reja de energía: un marco con haces que laten; las bolas chocan, la gente pasa.
function veil(x, v, t) {
  const c = '#ff8fd0', X = v.x + v.w / 2 | 0; x.drawImage(glowOf(c), X - 20, v.y - 8, 40, v.h + 16);
  for (const Y of [v.y, v.y + v.h - 3]) { x.fillStyle = OUT; x.fillRect(v.x - 1, Y - 1, v.w + 2, 5); x.fillStyle = '#ffd9f0'; x.fillRect(v.x, Y, v.w, 3); }
  for (let i = 0; i < 3; i++) { x.globalAlpha = .55 + .4 * Math.sin(t * 6 + i * 2.1); x.fillStyle = i === 1 ? '#fff' : c; x.fillRect(v.x + 1 + i * (v.w - 4) / 2 | 0, v.y + 3, 2, v.h - 6); } x.globalAlpha = 1;
}
function bumper(x, o, k) {
  const X = o.x, Y = o.y, r = Math.round(o.r + k * 4), c = k > 0 ? '#ffd34d' : '#5fe0ff'; x.drawImage(glowOf(c), X - r * 1.9, Y - r * 1.9, r * 3.8, r * 3.8);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = r * .74; x.fillStyle = OUT; x.fillRect(Math.round(X + a * q) - 2, Math.round(Y + b * q) - 2, 5, 5); x.fillStyle = '#d9e5ff'; x.fillRect(Math.round(X + a * q) - 1, Math.round(Y + b * q) - 1, 3, 3); }
  disc(x, X, Y, r + 1, OUT); disc(x, X, Y, r, '#474d99'); disc(x, X, Y, r - 2, c); disc(x, X, Y, r - 4, '#1d1f4a'); x.fillStyle = c; for (const [a, b, w] of [[0, -5, 3], [-1, -3, 3], [-2, -1, 6], [0, 1, 3], [-1, 3, 3]]) x.fillRect(X + a, Y + b, w, 2);
}
function fan(x, f, t, c) {
  const h = f.y2 - f.y; if (f.on) { x.globalAlpha = .13; x.fillStyle = '#e8fbff'; x.fillRect(f.x, f.y, f.w, h); x.globalAlpha = .6; x.fillStyle = '#fff'; for (let i = 0; i < f.w / 6; i++) { const l = 9 + i * 5 % 11, q = (i * 53 + t * (150 + i * 17 % 50)) % h; x.globalAlpha = .6 * Math.min(1, (h - q) / 40); x.fillRect(f.x + 3 + i * 6, f.y2 - q | 0, 1.5, Math.min(l, q)); } x.globalAlpha = 1; }
  x.fillStyle = OUT; x.fillRect(f.x - 1, f.y2 - 5, f.w + 2, 6); x.fillStyle = f.on ? c || '#bfe9ff' : '#6a6480'; x.fillRect(f.x, f.y2 - 4, f.w, 4); x.fillStyle = OUT; for (let i = f.on ? (t * 40 % 8) | 0 : 0; i < f.w; i += 8) x.fillRect(f.x + i, f.y2 - 3, 3, 2);
}
// Naves en el cielo: una a lo lejos en el primer tramo, varias con rayos en el segundo y la nodriza en el tercero.
function saucer(x, cx, cy, s, beam, far) {
  const [d, m, l, g] = far ? ['#4a4470', '#6a648f', '#8f8ab0', '#b9d9c0'] : ['#241f42', '#3f3a6b', '#6d68a3', '#8fe046'];
  if (beam) { x.fillStyle = g; for (let y = 0; y < beam; y += 2) { const w = s * (.35 + y / beam * .55); x.globalAlpha = .2 * (1 - y / beam * .5); x.fillRect(cx - w | 0, cy + s * .2 + y | 0, w * 2 | 0, 2); } x.globalAlpha = 1; }
  for (let j = 0; j < s * .42; j++) { const w = Math.sqrt(1 - (1 - j / (s * .42)) ** 2) * s * .46; x.fillStyle = j < s * .12 ? '#bfeaf5' : far ? '#7fa3b8' : '#4f9ab8'; x.fillRect(cx - w | 0, cy - s * .5 + j | 0, w * 2 | 0, 1); }
  for (let j = 0; j < s * .34; j++) { const u = j / (s * .34), w = Math.sqrt(1 - (u * 2 - 1) ** 2) * s; x.fillStyle = u < .3 ? l : u < .62 ? m : d; x.fillRect(cx - w | 0, cy - s * .12 + j | 0, w * 2 | 0, 1); }
  const n = Math.max(3, s / 7 | 0); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#ff6fd0' : '#ffd34d'; x.fillRect(cx + ((i + .5) / n - .5) * s * 1.7 | 0, cy + s * .03 | 0, Math.max(1, s / 16 | 0), Math.max(1, s / 16 | 0)); }
}
const FLEET = { polar: [[[560, 90, 16, 0, 1]], [[150, 90, 34, 160], [400, 60, 14, 0, 1]], [[320, 58, 112, 190], [90, 120, 20, 0, 1], [590, 116, 22, 90]]], nodriza: [[], [], []], natal: [[], [], []], fundicion: [[], [], []], trono: [[], [], []], puerto: [[[250, 78, 17, 0, 1]], [[150, 84, 30, 150], [520, 70, 22, 0, 1]], [[320, 66, 118, 190], [90, 118, 20, 0, 1], [566, 128, 24, 100]]], templo: [[[430, 92, 16, 0, 1]], [[330, 76, 34, 64], [120, 92, 18, 0, 1]], [[330, 62, 104, 80], [560, 112, 24, 100], [96, 128, 18, 0, 1]]], orbita: [[[180, 96, 20, 0, 1], [262, 70, 12, 0, 1]], [[190, 92, 44, 120], [330, 70, 16, 0, 1]], [[250, 78, 130, 150], [572, 60, 22, 0, 1], [70, 160, 20, 90]]], reloj: [[[214, 70, 15, 0, 1]], [[450, 74, 30, 120], [200, 66, 18, 0, 1]], [[320, 60, 100, 150], [60, 160, 20, 80]]], bastion: [[[520, 84, 18, 0, 1], [230, 96, 13, 0, 1]], [[240, 82, 36, 150], [530, 70, 20, 0, 1]], [[330, 64, 122, 60], [120, 120, 26, 110], [590, 116, 20, 60]]] };
const invade = (x, t, act) => { for (const q of [...FLEET[t][act]].reverse()) saucer(x, ...q); };
const bgOf = t => ART.bg[t] || (ART.bg[t] = (() => { const c = mkc(W, H), x = c.getContext('2d', { willReadFrequently: true }); PAINT[t](x); invade(x, t, 0); return c; })());
// Marco de la etapa: planchas remachadas con juntas; cada mundo cambia el dibujo de la plancha.
function plate(x, X, Y, w, h, k, a, b, d) {
  x.fillStyle = a; x.fillRect(X, Y, w, h); x.fillStyle = b; x.fillRect(X, Y, w, 1); x.fillRect(X, Y, 1, h); x.fillStyle = d; x.fillRect(X, Y + h - 1, w, 1); x.fillRect(X + w - 1, Y, 1, h); if (w < 9 || h < 8) return;
  if (k === 'chapa') { for (let i = 6; i < w - 6; i += 6) { x.fillStyle = d; x.fillRect(X + i, Y + 3, 1, h - 6); x.fillStyle = b; x.fillRect(X + i + 1, Y + 3, 1, h - 6); } }
  else if (k === 'glifo') { const g = Math.min(h - 6, w - 6, 12); if (g > 5) { const p = X + (w - g) / 2 | 0, q = Y + (h - g) / 2 | 0; x.fillStyle = d; x.fillRect(p, q, g, 1); x.fillRect(p, q, 1, g); x.fillRect(p + g - 1, q, 1, g - 3); x.fillRect(p + 3, q + g - 1, g - 3, 1); x.fillRect(p + 3, q + 3, g - 6, 1); x.fillRect(p + 3, q + 3, 1, g - 4); } }
  else if (k === 'riel') { x.fillStyle = d; for (let i = 0; i < Math.min(w, h) - 6; i++) { x.fillRect(X + 3 + i * (w - 7) / Math.max(1, Math.min(w, h) - 7) | 0, Y + 3 + i, 2, 1); } }
  else if (k === 'placa') { x.fillStyle = d; x.fillRect(X + 4, Y + (h >> 1) - 1, w - 8, 2); x.fillStyle = b; x.fillRect(X + 4, Y + (h >> 1) + 1, w - 8, 1); }
  else { x.fillStyle = d; x.fillRect(X + w - 11, Y + 4, 6, 1); x.fillRect(X + w - 11, Y + 6, 6, 1); }
  for (const [p, q] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) { x.fillStyle = d; x.fillRect(X + p, Y + q, 2, 2); x.fillStyle = b; x.fillRect(X + p, Y + q, 1, 1); }
}
function block(x, X, Y, w, h, T) {
  x.fillStyle = OUT; x.fillRect(X, Y, w, h); x.save(); x.beginPath(); x.rect(X + 1, Y + 1, w - 2, h - 2); x.clip();
  const pw = w > h ? 44 : w, ph = w > h ? 18 : 44, y0 = Y + h > 300 && w > h ? 0 : (h % ph) - ph; for (let j = y0, r = 0; j < h; j += ph, r++) for (let i = w > h ? -(r % 2) * 22 : 0; i < w; i += pw) plate(x, X + i, Y + j, pw - (w > h ? 1 : 0), ph - 1, T.k, (i / 22 + r * 3 | 0) % 5 ? T.a : T.b, T.b, T.d);
  x.restore(); x.fillStyle = T.c; x.fillRect(X + 1, Y + 1, w - 2, 2); x.fillStyle = 'rgba(20,12,30,.28)'; x.fillRect(X + 1, Y + h - 4, w - 2, 3);
}
// Pared sólida del interior: color opuesto al fondo, contorno grueso y borde claro en los cuatro lados.
function wall(x, X, Y, w, h, T) {
  const [a, b, c, d] = T.wall; x.fillStyle = OUT; x.fillRect(X - 1, Y - 1, w + 2, h + 2); x.fillStyle = c; x.fillRect(X, Y, w, h); x.fillStyle = d; x.fillRect(X + 2, Y + 2, w - 4, h - 4);
  const W0 = w - 6, H0 = h - 6, nx = Math.max(1, Math.round(W0 / 30)), ny = Math.max(1, Math.round(H0 / 26)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = Math.round(i * W0 / nx), q = Math.round(j * H0 / ny); plate(x, X + 3 + p, Y + 3 + q, Math.round((i + 1) * W0 / nx) - p - (i < nx - 1 ? 1 : 0), Math.round((j + 1) * H0 / ny) - q - (j < ny - 1 ? 1 : 0), T.k, a, b, d); }
}
// Cajas: de madera (cede a la cadena), de metal, de metal con oro (difícil de alcanzar) y muro agrietado, que se confunde con la pared.
function crate(x, b, T, t) {
  const { x: X, y: Y, w, h, kind: K } = b, f = (c, i, j, q, r) => { x.fillStyle = c; x.fillRect(X + i, Y + j, q, r); };
  if (K === 3) {
    wall(x, X, Y, w, h, T); for (const [i, j, q, r] of [[11, 2, 2, 4], [9, 6, 2, 4], [11, 10, 2, 3], [13, 12, 4, 2], [17, 14, 2, 4], [7, 9, 2, 2], [5, 11, 2, 5], [12, 13, 2, 5], [10, 18, 2, 4]]) f(OUT, i, j, q, r);
    const g = (t + X * .07) % 4; if (g < .35) { const l = Math.round(Math.sin(g / .35 * 3.14) * 4); f('#fff6c8', 16 - l, 6, l * 2 + 1, 1); f('#fff6c8', 16, 6 - l, 1, l * 2 + 1); } return;
  }
  const [A, B, C] = K ? ['#dfe6f2', '#8a94aa', '#5b647a'] : T.plank; f(OUT, 0, 0, w, h); f(B, 1, 1, w - 2, h - 2); f(A, 1, 1, w - 2, 2); f(A, 1, 1, 2, h - 2);
  if (!K) { for (let i = 4; i < w - 5; i++) { f(C, i, i, 2, 1); f(C, w - 1 - i, i, 2, 1); } if (b.item) x.drawImage(ART.icons.star, X + w / 2 - 6, Y + h / 2 - 6); return; }
  f(C, 1, h - 3, w - 2, 2); f(C, w - 3, 3, 2, h - 4); f(C, 5, 5, w - 10, h - 10); f(OUT, 6, 6, w - 12, h - 12); const g = K === 2 ? '#ffd34d' : '#a9b3c9'; f(g, 7, 7, w - 14, h - 14); f(OUT, 11, 9, 2, 6); // candado
  for (const [i, j] of [[3, 3], [w - 5, 3], [3, h - 5], [w - 5, h - 5]]) f(K === 2 ? '#ffd34d' : '#fff', i, j, 2, 2); if (K === 2) { f('#ffd34d', 1, 1, w - 2, 1); f('#d79b25', 1, h - 2, w - 2, 1); }
}
// Nave capitana de El Almirante: casco con cañones, dos mástiles y velas rasgadas. (0,0) es el centro del jefe.
ART.nave = (() => {
  const c = mkc(150, 116), x = c.getContext('2d'), f = (k, a, b, w, h) => { x.fillStyle = k; x.fillRect(a, b, w, h); }, X = 75;
  for (const s of [-1, 1]) { const m = X + s * 44; f(OUT, m - 3, 6, 6, 70); f('#8c5a3c', m - 2, 7, 3, 68); f(OUT, m - 17, 12, 34, 28); for (let i = 0; i < 26; i++) { const w = 15 - Math.abs(i - 12) * .18; f(i % 9 < 1 ? '#5a1450' : i < 4 ? '#ff8ad0' : '#a82a86', m - w, 13 + i, w * 2, 1); } f('#ffe9f8', m - 4, 20, 8, 7); f(OUT, m - 3, 22, 2, 2); f(OUT, m + 1, 22, 2, 2); f('#ffe9f8', m - 2, 27, 4, 2); f(OUT, m - s * 3 - 6, 34, 5, 7); f(OUT, m, 0, 12, 7); f('#ffd34d', m + 1, 1, 10, 5); }
  for (let j = 0; j < 40; j++) { const w = 72 - (j < 6 ? 0 : (j - 6) ** 1.55 * .34); f(OUT, X - w - 1, 62 + j, w * 2 + 2, 1); f(j < 3 ? '#ffd34d' : j < 5 ? '#d79b25' : j % 8 === 0 ? '#3a2130' : j < 16 ? '#8a4a5c' : j < 28 ? '#6d3650' : '#4f2744', X - w, 62 + j, w * 2, 1); }
  for (const a of [-54, -38, 38, 54]) { f(OUT, X + a - 5, 70, 10, 10); f('#20131f', X + a - 4, 71, 8, 8); f('#8a94aa', X + a - 3, 74, 6, 9); f(OUT, X + a - 2, 79, 4, 4); }
  for (const a of [-20, 0, 20]) { f(OUT, X + a - 4, 90, 8, 7); f('#5fe0ff', X + a - 3, 91, 6, 5); f('#fff', X + a - 3, 91, 2, 2); } return c;
})();
// Tramo de hielo sobre el suelo: capa celeste con brillos y puntas de escarcha.
function icePad(x, [a, b]) {
  const w = b - a, r = rng(a * 7 + b + 3); x.fillStyle = OUT; x.fillRect(a - 1, FLOOR - 1, w + 2, 8); x.fillStyle = '#7fd4f2'; x.fillRect(a, FLOOR, w, 6); x.fillStyle = '#4aa6d0'; x.fillRect(a, FLOOR + 4, w, 2); x.fillStyle = '#eafcff'; x.fillRect(a, FLOOR, w, 2);
  x.fillStyle = '#c9f3ff'; for (let i = a + 4; i < b - 12; i += 11 + r() * 16 | 0) { const n = 4 + r() * 8 | 0; x.fillRect(i, FLOOR + 3, n, 1); } x.fillStyle = '#7fd4f2'; for (let i = a + 3; i < b - 4; i += 9 + r() * 22 | 0) x.fillRect(i, FLOOR + 6, 3, 2 + r() * 4 | 0);
}
// Escalera de madera o metal: abierta y sin borde claro, porque las bolas la atraviesan.
function ladder(x, l, T) {
  const [a, b, c] = T.plank, X = l.x, Y = l.y, h = l.y2 - Y; x.fillStyle = OUT; x.fillRect(X, Y, 5, h); x.fillRect(X + 13, Y, 5, h); for (let y = Y + 5; y < l.y2 - 2; y += 10) x.fillRect(X + 4, y - 1, 10, 5);
  for (let y = Y + 5; y < l.y2 - 2; y += 10) { x.fillStyle = b; x.fillRect(X + 4, y, 10, 3); x.fillStyle = a; x.fillRect(X + 4, y, 10, 1); }
  for (const q of [X + 1, X + 14]) { x.fillStyle = b; x.fillRect(q, Y + 1, 3, h - 1); x.fillStyle = a; x.fillRect(q, Y + 1, 1, h - 1); } x.fillStyle = OUT; x.fillRect(X - 1, Y - 1, 20, 5); x.fillStyle = a; x.fillRect(X, Y, 18, 2); x.fillStyle = c; x.fillRect(X, Y + 2, 18, 1);
}
// Plataforma móvil o de apoyo: mismos colores que las paredes, porque las bolas también rebotan en ella.
function plank(x, X, Y, w, T) {
  const [a, b, c, d] = T.wall; X = Math.round(X); Y = Math.round(Y); x.fillStyle = OUT; x.fillRect(X - 1, Y - 1, w + 2, 11); x.fillStyle = c; x.fillRect(X, Y, w, 9); x.fillStyle = d; x.fillRect(X + 1, Y + 2, w - 2, 6); x.fillStyle = b; x.fillRect(X + 2, Y + 3, w - 4, 4); x.fillStyle = a; for (let i = 6; i < w - 5; i += 10) x.fillRect(X + i, Y + 3, 5, 4);
}
function glowOf(col) { return ART.glow[col] || (ART.glow[col] = (() => { const c = mkc(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); x.globalAlpha = .55; x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })()); }
