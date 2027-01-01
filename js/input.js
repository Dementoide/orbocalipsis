// Entradas: teclado (entero, o repartido entre dos personas), mandos y táctil. Las pulsaciones quedan en cola hasta que la simulación las usa.
const ACTS = ['left', 'right', 'down', 'jump', 'shoot', 'dash', 'skill'], ACTN = { skill: 'Habilidad', left: 'Izquierda', right: 'Derecha', down: 'Agacharse', jump: 'Saltar', shoot: 'Disparar', dash: 'Dash' };
const KEYDEF = {
  kb: { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], down: ['KeyS', 'ArrowDown'], jump: ['Space', 'KeyW', 'ArrowUp'], shoot: ['KeyJ', 'KeyX'], dash: ['KeyK', 'KeyC', 'ShiftLeft'], skill: ['KeyL', 'KeyV'] },
  k1: { left: ['KeyA'], right: ['KeyD'], down: ['KeyS'], jump: ['KeyW'], shoot: ['KeyF'], dash: ['KeyG'], skill: ['KeyH'] },
  k2: { left: ['ArrowLeft'], right: ['ArrowRight'], down: ['ArrowDown'], jump: ['ArrowUp'], shoot: ['Period', 'Enter'], dash: ['Slash'], skill: ['ShiftRight'] },
};
const DEVN = { kb: 'Teclado', k1: 'Teclado, lado izquierdo', k2: 'Teclado, lado derecho', touch: 'Pantalla táctil', p0: 'Mando 1', p1: 'Mando 2', p2: 'Mando 3', p3: 'Mando 4' };
const keyName = c => ({ Space: 'Espacio', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Period: '.', Slash: '- o /', Comma: ',', Enter: 'Enter', ShiftLeft: 'Mayús izq.', ShiftRight: 'Mayús der.', NumpadDecimal: 'Num .', NumpadEnter: 'Num Enter', NumpadAdd: 'Num +' }[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num '));
const IN = { keys: JSON.parse(JSON.stringify(KEYDEF)), padb: null, map: {}, dev: {}, any: null, capture: null, pads: [] };
IN.remap = () => { IN.map = {}; for (const d in IN.keys) for (const a in IN.keys[d]) for (const c of IN.keys[d][a]) (IN.map[c] = IN.map[c] || []).push([d, a]); };
const devOf = d => IN.dev[d] = IN.dev[d] || { ...blankInput(), left: false, right: false, last: 0, px: 0 };
IN.set = (d, a, v) => {
  const o = devOf(d); if (a === 'left' || a === 'right') { if (v && !o[a] && IN.test) IN.test(d, a); o[a] = v; if (v) o.last = a === 'left' ? -1 : 1; o.x = o.left && o.right ? o.last : o.left ? -1 : o.right ? 1 : 0; return; }
  if (v && !o[a]) { if (a === 'jump') o.jp = true; if (a === 'shoot') o.sp = true; if (a === 'dash') o.dp = true; if (a === 'skill') o.kp = true; if (IN.test) IN.test(d, a); } o[a] = v; if (v && a === 'shoot' && IN.any) IN.any(d);
};
IN.clear = () => { for (const d in IN.dev) Object.assign(IN.dev[d], blankInput(), { left: false, right: false }); };
addEventListener('keydown', e => {
  AU.on(); if (IN.capture) { e.preventDefault(); e.stopPropagation(); const f = IN.capture; IN.capture = null; f(e.code); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return; const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if (!typing && UI.key(e)) { e.preventDefault(); return; }
  const m = IN.map[e.code]; if (!m || typing) return; if (UI.playing()) e.preventDefault(); if (!e.repeat) m.forEach(([d, a]) => IN.set(d, a, true));
}, true);
addEventListener('keyup', e => { (IN.map[e.code] || []).forEach(([d, a]) => IN.set(d, a, false)); });
addEventListener('blur', () => { IN.clear(); if (UI.playing()) UI.pause(); });
// Safari solo deja partir el sonido al levantar el dedo
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, () => AU.on(), true);
// Botones del mando por acción (numeración estándar: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT). Se reasignan en Opciones.
const PADDEF = { jump: [0], shoot: [2, 5, 7], dash: [1, 4, 6], skill: [3] }; IN.padb = JSON.parse(JSON.stringify(PADDEF)); IN.padCap = null;
const padName = i => ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'][i] || 'Botón ' + i;
// Reasigna quitando la tecla de cualquier otra acción de la misma zona; esa acción recibe la tecla que se liberó.
IN.rebind = (map, a, code) => { const old = map[a]; for (const b in map) if (b !== a && map[b].includes(code)) { map[b] = map[b].filter(c => c !== code); if (!map[b].length) map[b] = [old.find(c => c !== code)]; } map[a] = [code]; };
// Las zonas de un mismo teclado se usan a la vez: una tecla tampoco puede repetirse entre ellas.
IN.rebindIn = (keys, d, a, code) => { const old = keys[d][a][0]; IN.rebind(keys[d], a, code); if (d !== 'kb') for (const e in keys) if (e !== 'kb' && e !== d) for (const b in keys[e]) if (keys[e][b].includes(code)) { keys[e][b] = keys[e][b].filter(c => c !== code); if (!keys[e][b].length) keys[e][b] = [old]; } };
IN.clash = map => { const all = Object.values(map).flat(); return new Set(all).size !== all.length || all.some(c => c === undefined); };
IN.poll = () => {
  let gp = []; try { gp = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch {}
  let k = 0; for (const p of gp) {
    if (!p || !p.connected || k > 3) continue; const id = 'p' + k++, o = devOf(id), b = i => !!(p.buttons[i] && p.buttons[i].pressed), was = o.b || {};
    const x = Math.abs(p.axes[0] || 0) > .28 ? Math.sign(p.axes[0]) * Math.min(1, Math.abs(p.axes[0]) * 1.25) : 0, y = p.axes[1] || 0;
    const now = { l: b(14) || x < -.5, r: b(15) || x > .5, u: b(12) || y < -.6, d: b(13) || y > .6, a: b(0), b: b(1), st: b(9) };
    for (const n in now) if (now[n] && !was[n] && !IN.padCap) UI.pad(n); o.b = now;
    o.x = b(14) ? -1 : b(15) ? 1 : x; o.down = now.d; o.up = now.u; if (IN.padCap) { const i = p.buttons.findIndex((q, j) => q.pressed && !(o.raw || [])[j] && ![9, 12, 13, 14, 15].includes(j)); if (i >= 0) { const f = IN.padCap; IN.padCap = null; f(i); } } o.raw = p.buttons.map(q => q.pressed);
    for (const a of ['jump', 'shoot', 'dash', 'skill']) IN.set(id, a, IN.padb[a].some(b));
  }
  const had = IN.pads.length; IN.pads = Array.from({ length: k }, (_, i) => 'p' + i); if (had !== k) UI.refresh('team');
};
IN.buzz = d => { if (d === 'touch') { try { navigator.vibrate?.(45); } catch {} return; } if (d?.[0] !== 'p') return; try { let k = 0; for (const p of navigator.getGamepads()) if (p && p.connected && 'p' + k++ === d) p.vibrationActuator?.playEffect('dual-rumble', { duration: 160, strongMagnitude: .7, weakMagnitude: .5 }); } catch {} };
