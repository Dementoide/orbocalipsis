// Datos del juego: personajes, mejoras, objetos, reliquias y logros. Las etapas están en stages.js. Sin DOM: también lo usan las pruebas.
// Versión del juego: el único lugar donde se cambia. La app Android la lee de aquí. Regla y novedades en CAMBIOS.md.
const VERSION = '1.15.1';
const W = 640, H = 360, FLOOR = 324, CEIL = 26, LEFT = 8, RIGHT = 632;

// Todos corren, saltan y disparan igual: lo propio de cada uno es su dash. Cada uno resuelve algo distinto y ninguno es otro con algo de más.
// DASH: segundos que tarda cada uno en recargarse, sin mejoras. ALCANCE: qué crece con Movilidad y cuánto por nivel.
const DASH = { envion: 3, fase: 4, topo: 5, tiempo: 6 }, ALCANCE = { envion: [13, 'de distancia'], fase: [13, 'de distancia'], topo: [13, 'de tiempo bajo tierra'], tiempo: [8, 'de tiempo detenido'] };
const CHARS = {
  maura: { name: 'Maura', role: 'piloto',     dash: 'envion',  trait: 'Dash con envión: salta durante el dash o justo después y ese salto llega casi el doble de lejos', tint: '#ff6b52' },
  bruno: { name: 'Bruno', role: 'ingeniero',  dash: 'topo',    trait: 'Topo: se entierra y avanza bajo el suelo, a salvo y hacia donde quieras, pero ahí no dispara. En el aire cae en picada antes de enterrarse', tint: '#4fa3f5' },
  cosmo: { name: 'Tomy', role: 'explorador', dash: 'fase',    trait: 'Salto de fase: se teletransporta en diagonal hacia arriba y baja lento en paracaídas. Agacharse lo cierra', tint: '#ffc23a' },
  iris:  { name: 'Kata',  role: 'científica', dash: 'tiempo',  trait: 'Detiene el tiempo para todo y todos menos ella. La primera mitad es invulnerable; la segunda, no', tint: '#c77bf0' },
};
const OLD_CHAR = { kira: 'maura', nilo: 'cosmo', vera: 'iris' }; // nombres hasta la 1.10, para leer las runs anteriores
const SKINS = { traje: 'Traje espacial', dina: 'Dinosaurio', rufo: 'Zorro', pipa: 'Pingüino', copo: 'Conejo' };
const CHAR_IDS = Object.keys(CHARS);

// cost: precio del nivel 1; cada nivel siguiente multiplica por grow. was: precio hasta la 1.5, para devolver lo que de verdad se pagó.
const UPGRADES = [
  { id: 'jump',   name: 'Resortes',         max: 5, cost: 80,  was: 45, grow: 1.5, desc: 'Saltas más alto. Con tres niveles pasas sobre los meteoros medianos',                         fmt: l => !l ? 'Normal' : `+${l * 12}% de altura` },
  { id: 'double', name: 'Doble salto',      max: 1, cost: 600, was: 320, grow: 1,   desc: 'Un segundo salto en el aire',             fmt: l => l ? 'Activo' : 'No lo tienes' },
  { id: 'mov',    name: 'Movilidad',        max: 5, cost: 140, was: 140, grow: 1.5, desc: 'Tu dash llega más lejos o dura más, y se recarga antes', fmt: (l, c = 'maura') => { const [k, s] = ALCANCE[CHARS[c].dash], T = n => (DASH[CHARS[c].dash] * (1 - .09 * n)).toFixed(1).replace('.', ','); return l ? `+${l * k}% ${s}, recarga en ${T(l)} s` : `Recarga en ${T(0)} s`; } },
  { id: 'charge', name: 'Doble carga',      max: 1, cost: 700, was: 360, grow: 1,   desc: 'Guardas un segundo dash',                 fmt: l => `${1 + l} ${l ? 'cargas' : 'carga'}` },
  { id: 'cut',    name: 'Dash cortante',    max: 2, cost: 400, was: 220, grow: 1.9, desc: 'El dash rompe cajas y bolas chicas',       fmt: l => ['No corta', 'Cajas y bolas mínimas', 'Cajas, mínimas y pequeñas'][l] },
  { id: 'speed',  name: 'Zapatillas',       max: 4, cost: 90,  was: 45, grow: 1.5, desc: 'Corres más rápido',                       fmt: l => !l ? 'Normal' : `+${l * 5}% de velocidad` },
  { id: 'hp',     name: 'Corazón extra',    max: 3, cost: 220, was: 110, grow: 1.8, desc: 'Aguantas un golpe más por etapa',         fmt: l => !l ? 'Normal' : `+${l} ${l === 1 ? 'corazón' : 'corazones'}` },
  { id: 'shield', name: 'Escudo inicial',   max: 1, cost: 550, was: 300, grow: 1,   desc: 'Empiezas cada etapa con escudo',          fmt: l => l ? 'Activo' : 'No lo tienes' },
  { id: 'hooks',  name: 'Más cadenas',      max: 2, cost: 360, was: 180, grow: 2.2, desc: 'Más cadenas a la vez en pantalla',        fmt: l => `${1 + l} a la vez` },
  { id: 'stick',  name: 'Garfio tenaz',     max: 3, cost: 150,  was: 80, grow: 1.6, desc: 'La cadena queda clavada en el techo',     fmt: l => !l ? 'No se clava' : `${(l * .6).toFixed(1).replace('.', ',')} s clavada` },
  { id: 'magnet', name: 'Imán',             max: 3, cost: 75,  was: 40, grow: 1.6, desc: 'Atraes monedas y objetos',                fmt: l => !l ? 'Normal' : `+${l * 22} de alcance` },
  { id: 'luck',   name: 'Trébol',           max: 3, cost: 130,  was: 70, grow: 1.6, desc: 'Caen más objetos',                        fmt: l => !l ? 'Normal' : `+${l * 25}% de suerte` },
  { id: 'power',  name: 'Batería',          max: 3, cost: 120,  was: 60, grow: 1.6, desc: 'Tu habilidad y el Contragolpe se recargan antes',    fmt: l => !l ? 'Normal' : `-${l * 15}% de recarga` },
  { id: 'revive', name: 'Primeros auxilios',max: 2, cost: 130,  was: 70, grow: 1.7, desc: 'Reanimas antes a tu equipo',              fmt: l => !l ? 'Normal' : `-${l * 30}% de espera` },
];
// Mejoras retiradas: lo pagado por ellas vuelve en monedas al abrir la run. La cadena sube siempre igual, salvo con Punta perforante: calcular el disparo y apartarse es parte del juego. Dash largo y Dash veloz son ahora una sola: Movilidad.
const RETIRADAS = [{ id: 'hook', max: 4, cost: 100, was: 50, grow: 1.5 }, { id: 'dist', max: 5, cost: 85, was: 45, grow: 1.5 }, { id: 'cool', max: 5, cost: 100, was: 50, grow: 1.5 }];
const upCost = (u, lvl, base = u.cost) => Math.round(base * Math.pow(u.grow, lvl) / 5) * 5;
const paidBefore = L => UPGRADES.reduce((a, u) => { for (let i = 0; i < (L[u.id] || 0); i++) a += upCost(u, i, u.was); return a; }, 0);
// Qué parte de lo pagado corresponde a mejoras retiradas. L: niveles tal como se guardaron; pay: lo pagado, o nada en las runs que no lo anotaban.
const giveBack = (L, pay) => { const sum = (U, was) => U.reduce((a, u) => { const n = Math.min(u.max, Math.max(0, Math.floor(+L?.[u.id] || 0))); for (let i = 0; i < n; i++) a += upCost(u, i, was ? u.was : u.cost); return a; }, 0), out = sum(RETIRADAS); return !out ? 0 : pay === undefined ? sum(RETIRADAS, 1) : Math.round(pay * out / (out + sum(UPGRADES))); };

function statsFor(cid, lv = {}) {
  const c = CHARS[cid], l = k => lv[k] || 0;
  return {
    speed: 128 * (1 + .05 * l('speed')),
    jumpH: 50 * (1 + .12 * l('jump')),
    dbl: l('double'), dashDist: 80 * (1 + .13 * l('mov')),
    dashCd: 1 - .09 * l('mov'), dashN: 1 + l('charge'), cut: l('cut'),
    hp: 3 + l('hp'), hookV: 306, hooks: 1 + l('hooks'),
    stick: .6 * l('stick'), magnet: 18 + 22 * l('magnet'), luck: 1 + .25 * l('luck'),
    recharge: 1 - .15 * l('power'), revive: 1.6 * (1 - .3 * l('revive')), shield: l('shield'),
  };
}

// hp: corazones sobre los tres de base: 5, 4 y 3. bolas: bolas por oleada. pronto: la oleada siguiente entra cuando solo quedan mínimas de la anterior.
// jefe: vida de los jefes; fases: cuántas llegan a mostrar; onda: si El Núcleo suelta pulsos por el suelo y los golpes de los demás desprenden trozos del techo. kin: herencia de las corazas. premio: 1 si cada jefe devuelve una vida, 0 si solo el último del mundo.
// La velocidad de las bolas es la misma en todas.
const DIFFS = {
  relajado: { name: 'Relajado', hp: 2,  coin: 1, kin: -1, lives: 5, bolas: -1, pronto: 0, jefe: .75, fases: 2, onda: 0, premio: 1, desc: 'Cinco corazones, menos bolas y jefes de dos fases, sin sus ataques más duros. Sin vidas puedes continuar, con un costo' },
  normal:   { name: 'Normal',   hp: 1,  coin: 1, kin: 0,  lives: 5, bolas: 0,  pronto: 0, jefe: 1,   fases: 3, onda: 1, premio: 0, desc: 'El desafío pensado para el juego: cuatro corazones y jefes de tres fases. Sin vidas termina la run' },
  experto:  { name: 'Experto',  hp: 0,  coin: 1, kin: 1,  lives: 3, bolas: 2,  pronto: 1, jefe: 1.25, fases: 4, onda: 1, premio: 1, desc: 'Más bolas a la vez, jefes con una cuarta fase, tres corazones, tres vidas y todas las corazas se heredan' },
};

// Objetos de efecto inmediato. Todo lo que dura en el tiempo es una habilidad (SKILLS).
const POWERS = { escudo: { name: 'Escudo' }, heart: { name: 'Corazón' } };

// Refuerzos de las bolas. En las etapas se piden con un número: 1 y 2 blindaje, 3 y 4 goma, 5 coraza esquiva, 6 coraza madre, 7 y 8 explosiva, 11 y 12 escarcha (el par se hereda).
const REFS = [null, { name: 'Blindaje', icon: 'blinda', desc: 'Aguanta un golpe sin partirse.' }, { name: 'Goma', icon: 'goma', desc: 'Aguanta dos golpes. Con cada uno sale disparada hacia abajo y más rápida, y al romperse sus trozos también salen veloces.' }, { name: 'Coraza esquiva', icon: 'viva', desc: 'Al golpearla salta a un lado, fuera de tu cadena, y su coraza vuelve a crecer si no la alcanzas pronto.' }, { name: 'Explosiva', icon: 'boom', desc: 'Al romperse hiere a quien esté cerca y suelta el doble de trozos.' }, { name: 'Coraza madre', icon: 'madre', desc: 'Salta y se regenera como la esquiva, y además sus trozos nacen con la misma coraza.' }, { name: 'Escarcha', icon: 'escarcha', desc: 'Aguanta un golpe, pero la costra rota cae derecho hacia abajo: dispara y apártate.' }];
const REGROW = 4.5, BLAST = 28;

// ---- Objetos que sueltan las bolas ----
// dur: 'etapa' dura toda la etapa; 'run' dura toda la partida guardada, también si pierdes.
// up: rareza de la versión que dura toda la run, para las que tienen ambas. cd: recarga en segundos; auto: recarga sola, sin botón.
// Ninguno repite lo que se compra en Mejoras. old: ya no cae, pero sigue sirviendo en las runs que lo tenían.
const RARITY = { comun: { name: 'Común', w: 66, c: '#f3ead8' }, rara: { name: 'Rara', w: 26, c: '#5fb4ff' }, epica: { name: 'Épica', w: 8, c: '#d58bff' }, legendaria: { name: 'Legendaria', w: 3, c: '#ffc02e' } };
const SKILLS = {
  vendas:   { name: 'Vendas',          rar: 'comun', dur: 'etapa', icon: 'vendas',   desc: 'Tras un golpe quedas invulnerable el doble de tiempo.' },
  ancha:    { name: 'Punta ancha',     rar: 'comun', dur: 'etapa', icon: 'ancha',    desc: 'Tu cadena también golpea un poco hacia los lados.' },
  fiambre:  { name: 'Fiambrera',       rar: 'comun', dur: 'etapa', icon: 'fiambre',  desc: 'Los corazones que recoges curan el doble.' },
  reflejos: { name: 'Reflejos',        rar: 'comun', dur: 'etapa', icon: 'reflejos', desc: 'Al recibir un golpe recuperas tus dashes.' },
  rastrero: { name: 'Gancho rastrero', rar: 'comun', dur: 'etapa', icon: 'rastrero', desc: 'Agachado, tu cadena corre a ras de suelo: rompe las cajas del piso y golpea las bolas bajas.' },
  ancla:    { name: 'Garfio pegajoso', rar: 'comun', dur: 'etapa', icon: 'ancla',    desc: 'Tu cadena queda clavada en el techo hasta 3 segundos. Si disparas otra antes, se suelta sola.' },
  puas:     { name: 'Púas',            rar: 'comun', dur: 'etapa', icon: 'puas',     desc: 'Si tu cadena llega al techo sin romper nada, deja púas ahí por 6 segundos. Golpean hasta a tres bolas.' },
  plomada:  { name: 'Plomada',         rar: 'comun', dur: 'etapa', icon: 'plomada',  desc: 'Si tu cadena llega al techo sin romper nada, desde ahí cae un peso que golpea a la primera bola que toca.' },
  abrojos:  { name: 'Abrojos',         rar: 'comun', dur: 'etapa', icon: 'abrojos',  desc: 'Tu dash deja púas en el piso por 5 segundos. Golpean a la primera bola que las pise.' },
  esquirla: { name: 'Esquirlas',       rar: 'comun', dur: 'etapa', icon: 'esquirla', desc: 'Cada bola que rompes lanza una esquirla hacia cada lado, a la misma altura.' },
  prorroga: { name: 'Prórroga',        rar: 'comun', dur: 'etapa', icon: 'prorroga', desc: 'La etapa te da 25% más de tiempo meta.' },
  curita:   { name: 'Curita',          rar: 'comun', dur: 'etapa', icon: 'curita',   desc: 'La primera vez que quedes con un corazón, recuperas uno.' },
  mira:     { name: 'Mira',            rar: 'comun', dur: 'etapa', icon: 'mira',     desc: 'Una línea muestra por dónde subirá tu cadena y hasta dónde.' },
  chaleco:  { name: 'Chaleco',         rar: 'comun', dur: 'etapa', icon: 'chaleco',  desc: 'Las explosiones no te hieren.' },
  punzon:   { name: 'Punzón',          rar: 'comun', dur: 'etapa', icon: 'punzon',   desc: 'En cada oleada, tu primer golpe a una bola reforzada le quita todo el refuerzo.' },
  corazon:  { uso: 1, name: 'Corazón', rar: 'rara', dur: 'uso', icon: 'heart',       desc: 'Recuperas un corazón. Si no te falta, se lo da a alguien del equipo.' },
  broquel:  { uso: 1, name: 'Escudo',  rar: 'rara', dur: 'uso', icon: 'escudo',      desc: 'Te protege del próximo golpe, venga de donde venga.' },
  dorsal:   { name: 'Disparo doble',   rar: 'rara',  dur: 'etapa', icon: 'dorsal',   desc: 'Cada disparo lanza otra cadena a tu espalda. No ocupa tus disparos.' },
  abanico:  { name: 'Abanico',         rar: 'rara',  dur: 'etapa', icon: 'abanico',  desc: 'Cada disparo lanza además dos dardos en diagonal.' },
  corriente: { name: 'Corriente',      rar: 'rara',  dur: 'etapa', icon: 'corriente', desc: 'Al romper una bola, una descarga golpea a la más cercana.' },
  casco:    { name: 'Casco con púas',  rar: 'rara',  dur: 'etapa', auto: 10, icon: 'casco', desc: 'La bola que te cae en la cabeza revienta sin herirte. Se recarga en 10 segundos.' },
  ventosas: { name: 'Ventosas',        rar: 'rara',  dur: 'etapa', icon: 'ventosas', desc: 'Puedes saltar otra vez apoyándote en una pared.' },
  // act: habilidades. Se usan con su propio botón, duran la etapa y solo se lleva una: tomar otra la reemplaza.
  pulso:    { act: 1, name: 'Pulso',    rar: 'comun', dur: 'etapa', cd: 8,  icon: 'pulso',    key: 'skill', desc: 'Lanza hacia arriba las bolas que tengas cerca.' },
  salva:    { act: 1, name: 'Salva',    rar: 'comun', dur: 'etapa', cd: 7,  icon: 'salva',    key: 'skill', desc: 'Dispara tres cadenas a la vez, sin ocupar tus disparos.' },
  muro:     { act: 1, name: 'Muro',     rar: 'rara',  dur: 'etapa', cd: 12, icon: 'muro',     key: 'skill', desc: 'Pone una pared sobre tu cabeza por 4 segundos.' },
  bomba:    { act: 1, name: 'Bomba',    rar: 'rara',  dur: 'etapa', cd: 10, icon: 'bomba',    key: 'skill', desc: 'Lanza una bomba que golpea todas las bolas cercanas y rompe cajas, también las del piso. A ti no te hiere.' },
  torreta:  { act: 1, name: 'Torreta',  rar: 'rara',  dur: 'etapa', cd: 15, icon: 'torreta',  key: 'skill', desc: 'Deja en el piso una torreta que dispara cadenas por 6 segundos.' },
  pausa:    { act: 1, name: 'Pausa',    rar: 'epica', dur: 'etapa', cd: 20, icon: 'pausa',    key: 'skill', desc: 'Congela todas las bolas por 2,5 segundos.' },
  empuje:   { name: 'Contragolpe',     rar: 'rara',  dur: 'etapa', up: 'epica', cd: 4, icon: 'empuje', key: 'shoot', desc: 'Si no te quedan cadenas, disparar hace rebotar la bola que tengas encima.' },
  reloj:    { name: 'Reloj lento',     rar: 'rara',  dur: 'etapa', icon: 'reloj',    desc: 'Todas las bolas van 15% más lentas.' },
  adrenalina: { name: 'Adrenalina',    rar: 'rara',  dur: 'etapa', icon: 'adrenalina', desc: 'Cada bola que rompes te devuelve un dash.' },
  erizo:    { name: 'Erizo',           rar: 'rara',  dur: 'etapa', icon: 'erizo',    desc: 'La bola que te golpea revienta.' },
  eco:      { name: 'Eco',             rar: 'rara',  dur: 'etapa', icon: 'eco',      desc: 'Tras romper una bola, tu próxima cadena sube el doble de rápido.' },
  metralla: { name: 'Metralla',        rar: 'epica', dur: 'etapa', icon: 'metralla', desc: 'Cada bola que rompes lanza dos dardos hacia arriba.' },
  trueno:   { name: 'Trueno',          rar: 'epica', dur: 'etapa', icon: 'trueno',   desc: 'Cada 6 bolas que rompes, un rayo golpea a la más grande.' },
  colmillo: { name: 'Colmillo',        rar: 'epica', dur: 'etapa', icon: 'colmillo', desc: 'Cada 12 bolas que rompes recuperas un corazón.' },
  filo:     { name: 'Doble filo',      rar: 'epica', dur: 'run',   icon: 'filo',     desc: 'Cada bola que rompes dispara sola otra cadena desde donde estés. No ocupa tus disparos.' },
  aliento:  { name: 'Segundo aliento', rar: 'epica', dur: 'run',   icon: 'aliento',  desc: 'Una vez por etapa, al quedar con un corazón, las bolas se congelan 4 segundos.' },
  cosecha:  { name: 'Cosecha',         rar: 'legendaria', dur: 'run', icon: 'cosecha',  desc: 'Al terminar cada oleada hay un 50% de probabilidad de que salga un corazón.' },
  perfora:  { name: 'Punta perforante', rar: 'legendaria', dur: 'run', icon: 'perfora', desc: 'Tu cadena atraviesa la primera bola, sigue subiendo al triple de velocidad y puedes volver a disparar de inmediato.' },
  reaccion: { name: 'Reacción en cadena', rar: 'legendaria', dur: 'run', icon: 'reaccion', desc: 'Cada bola que rompes explota y golpea a las que tenga cerca. No daña a sus propios trozos ni a ti.' },
  laurel:   { name: 'Laurel',          rar: 'legendaria', dur: 'run', icon: 'laurel', desc: 'La primera vez que ganes cada etapa sin recibir golpes, ganas una vida. También sirve volver a etapas ya superadas.' },
  fenix:    { name: 'Fénix',           rar: 'legendaria', dur: 'run', icon: 'fenix',    desc: 'Una vez por etapa te levantas con dos corazones.' },
  satelite: { name: 'Satélite',        rar: 'legendaria', dur: 'run', auto: 1.5, icon: 'satelite', desc: 'Una esfera gira a tu alrededor y revienta las bolas mínimas que toca.' },
  gemela:   { name: 'Sombra gemela',   rar: 'legendaria', dur: 'run', icon: 'gemela',   desc: 'Tu sombra te sigue casi un segundo más atrás: hace lo mismo que tú y repite cada cadena desde donde la lanzaste.' },
  botas:    { old: 1, name: 'Botas ligeras',   rar: 'comun', dur: 'etapa', icon: 'speed',  desc: 'Corres 15% más rápido.' },
  pluma:    { old: 1, name: 'Pies de pluma',   rar: 'comun', dur: 'etapa', icon: 'jump',   desc: 'Saltas 15% más alto.' },
  imantado: { old: 1, name: 'Bolsillo imantado', rar: 'comun', dur: 'etapa', icon: 'magnet', desc: 'Atraes objetos desde más lejos.' },
  doble:    { old: 1, name: 'Cadena doble',    rar: 'rara',  dur: 'etapa', icon: 'doble',  desc: 'Una cadena más a la vez.' },
  agil:     { old: 1, name: 'Dash ágil',       rar: 'rara',  dur: 'run',   icon: 'cool',   desc: 'El dash se recarga 25% antes.' },
  doblete:  { old: 1, name: 'Cadena extra',    rar: 'epica', dur: 'run',   icon: 'hooks',  desc: 'Una cadena más a la vez.' },
  coraza:   { old: 1, name: 'Coraza',          rar: 'epica', dur: 'run',   icon: 'escudo', desc: 'Empiezas cada etapa con escudo.' },
};
const SKILL_IDS = Object.keys(SKILLS).filter(k => !SKILLS[k].old); // uso: 1, se gasta al recogerlo
// Combinaciones: tener los dos objetos a la vez suma un efecto. Los que faltan para completar una salen más seguido.
const COMBOS = [
  { id: 'estalactita', need: ['puas', 'plomada'],     name: 'Estalactitas',    desc: 'Al acabar su tiempo, las púas del techo caen y golpean hasta a tres bolas en el camino.' },
  { id: 'cable',       need: ['ancla', 'corriente'],  name: 'Cable vivo',      desc: 'Tu cadena clavada en el techo no se gasta con la primera bola que la toca.' },
  { id: 'acero',       need: ['esquirla', 'abanico'], name: 'Acero templado',  desc: 'Tus dardos y esquirlas atraviesan una bola más.' },
];
const abOf = p => Object.keys(p.sk).find(k => SKILLS[k].act); // habilidad que lleva el jugador
const comboOn = (sk, id) => COMBOS.find(c => c.id === id).need.every(k => sk[k]);
// Cada bola rota puede soltar un objeto de etapa (SKILL_P, y seguro tras SKILL_PITY bolas) o, muy rara vez, uno de run (RUN_P, según el mundo).
const BOSS_PAY = 10; // bolas creadas por un jefe que sueltan monedas y objetos; las siguientes no, para que alargar la pelea no sea una granja
const WALL_T = 4, SKILL_P = .05, SKILL_PITY = 18, RUN_P = { puerto: .0008, templo: .0014, orbita: .002, polar: .0025, nodriza: .003, reloj: .0014, bastion: .002, natal: .003, trono: .003, fundicion: .002 };
const ETAPA_W = { comun: 66, rara: 26, epica: 8 }, RUN_W = { epica: 72, legendaria: 28 };

// ---- Reliquias: las sueltan los jefes, quedan en la cuenta para todas las runs y se activan con un interruptor ----
// boss: etapa del único jefe que la suelta; sin boss, la suelta cualquiera. p: probabilidad propia y fija.
const RELIC_C = '#5dffc9', RELICS = {
  silbato:    { world: 'puerto',  name: 'Silbato del muelle',  desc: 'Al empezar cada etapa, las bolas se quedan quietas 3 segundos.' },
  red:        { world: 'puerto',  name: 'Red de pesca',        desc: 'Las monedas y los objetos que caen no desaparecen.' },
  globo:      { world: 'puerto',  boss: 'g5',  name: 'Globo de emergencia', desc: 'Mantén Saltar en el aire para caer flotando.' },
  idolo:      { world: 'templo',  name: 'Ídolo de jade',       desc: 'Empiezas cada etapa con un objeto raro al azar.' },
  prisma:     { world: 'templo',  name: 'Prisma',              desc: 'Al romper una bola mínima, revientan las otras mínimas que estén cerca.' },
  geoda:      { world: 'templo',  boss: 'g10', name: 'Corazón de la Colmena',    desc: 'Cada disparo lanza dos cadenas paralelas.' },
  visor:      { world: 'orbita',  name: 'Huella estelar',      desc: 'Cada salto deja en el piso una estrella que revienta la primera bola que la toca. La del doble salto queda flotando. Duran 5 segundos.' },
  frenada:    { world: 'orbita',  name: 'Frenada orbital',     desc: 'Si atraviesas una bola con el dash, recuperas esa carga.' },
  nucleo:     { world: 'orbita',  boss: 'g15', name: 'Fragmento del Núcleo', desc: 'Cada 12 bolas que rompes, un pulso lanza hacia arriba las que estén cerca.' },
  aura:       { world: 'polar',   name: 'Aura polar',          desc: 'Las bolas que se te acercan mucho van un cuarto más lento.' },
  copo:       { world: 'polar',   name: 'Copo perpetuo',       desc: 'Cada 12 bolas que rompes, las demás se congelan por un segundo.' },
  coloso:     { world: 'polar',   boss: 'h15', name: 'Corazón del Coloso', desc: 'Al recibir un golpe, una descarga de hielo hiere a las bolas cercanas y congela al resto por 2 segundos.' },
  minutero:   { world: 'reloj',   name: 'Minutero',            desc: 'Al recibir un golpe, las bolas van a la mitad de velocidad por 3 segundos.' },
  resorte:    { world: 'reloj',   name: 'Resorte maestro',     desc: 'Caer sobre una bola mínima la revienta y te impulsa.' },
  guardian:   { world: 'reloj',   boss: 'd6',  name: 'Escudo del Guardián', desc: 'Cada 20 segundos sin recibir golpes ganas un escudo.' },
  estandarte: { world: 'bastion', name: 'Estandarte',          desc: 'El equipo gana 25% más por las monedas que recoge.' },
  mecha:      { world: 'bastion', name: 'Mecha corta',         desc: 'Blindaje, goma y corazas no resisten tus cadenas.' },
  maletin:    { world: 'nodriza', name: 'Maletín del oficial', desc: 'Empiezas cada etapa con una habilidad al azar.' },
  faro:       { world: 'nodriza', name: 'Baliza robada',       desc: 'Dos segundos después de llegar cada oleada, un rayo golpea la bola más grande.' },
  ojo:        { world: 'nodriza', boss: 'z9',  name: 'Ojo del Cerebro', desc: 'Si llevas un segundo quieto, tu disparo sale con dos cadenas más, una a cada lado.' },
  crisalida:  { world: 'natal',   name: 'Crisálida',           desc: 'Al quedarte con el último corazón, un capullo te vuelve invulnerable por 5 segundos. Una vez por etapa.' },
  capara:     { world: 'natal',   name: 'Caparazón',           desc: 'Al agacharte quedas invulnerable un segundo. Se recarga en 10.' },
  feromona:   { world: 'natal',   boss: 'n9',  name: 'Feromona del Origen', desc: 'La primera bola que rompes en cada oleada revienta entera, sin dejar trozos.' },
  lastre:     { world: 'fundicion', name: 'Botas de plomo',    desc: 'Al caer de un salto, el golpe lanza hacia arriba las bolas que estén cerca. Se recarga en 3 segundos.' },
  relevo:     { world: 'fundicion', name: 'Silbato de relevo', desc: 'Cada 10 bolas que rompe el equipo, todos recuperan sus dashes.' },
  molde:      { world: 'fundicion', boss: 'f9', name: 'Molde de la Matriz', desc: 'Cada 8 bolas que rompes, tu próximo disparo sale al rojo: atraviesa todo lo que encuentra.' },
  corona:     { world: 'trono', boss: 'z6', p: .35, name: 'Corona de la Reina', desc: 'Tu cadena atraviesa dos bolas antes de romperse y empiezas cada etapa con dos corazones más.' },
  titan:      { world: 'bastion', boss: 's3',  name: 'Puño del Titán',      desc: 'Tus golpes a los jefes valen el doble.' },
};
// ---- Tesoros: cada uno está siempre en la misma caja o muro agrietado. Quedan en la cuenta y cambian la forma de jugar, nunca dan ventajas sueltas ----
// at: etapa donde está; pista: lo que se lee mientras no se encuentra. pacto: regla que se elige al empezar la run, vale para todo el equipo y no se puede quitar;
// los demás son libres, con interruptor, y cada persona usa los suyos. arma: reemplaza el disparo, así que solo puede haber una encendida.
const TES_C = '#ffb45c', PACTO_C = '#ff7a8a', TESOROS = {
  anclote:  { arma: 1,  world: 'puerto',  at: 'g3',  name: 'Ancla búmeran',        desc: 'En vez de cadenas lanzas anclas que suben derecho y vuelven a tus manos. Golpean de ida y de vuelta, pero no dejan cadena detrás.', pista: 'Sobre el contenedor más alto. Con las piernas que traes al principio no llegas.' },
  plomo:    { arma: 1,  world: 'puerto',  at: 'p4',  name: 'Mortero de abordaje',  desc: 'Disparas balas de plomo en arco, que rebotan y rompen cajas, también las del suelo. Agachado, el tiro sale rasante.', pista: 'La grúa de la izquierda se detiene justo frente a un muro agrietado.' },
  mascaron: { arma: 1,  world: 'puerto',  at: 'p8',  name: 'Mascarón de ariete',   desc: 'No disparas: embistes. Tu dash golpea las bolas y Tirar te lanza hacia arriba. Cada golpe te devuelve el dash.', pista: 'Entre barriles de pólvora, un muro no está tan firme.' },
  mascara:  { pacto: 1, world: 'templo',  at: 'g6',  name: 'Todo o nada',          desc: 'Cualquier bola revienta entera al primer golpe, sin dejar trozos, y los jefes tienen la mitad de la vida. Todos juegan con un solo corazón.', pista: 'En una repisa que los platillos rozan al pasar. Hay que saltar mucho.' },
  quetzal:  { pacto: 1, world: 'templo',  at: 't9',  name: 'Mundo al revés',       desc: 'La gravedad se invierte cada 2 segundos: peleas en el techo y las bolas rebotan hacia arriba. Contra los jefes todo queda de cabeza. No actúa en las rutas cooperativas.', pide: 'Pide puntería con el dash', pista: 'Tras una reja que frena a las bolas, pero no a ti. Deja que te suba el viento de la izquierda y lánzate justo cuando pases frente al hueco.' },
  luna:     { pacto: 1, world: 'orbita',  at: 'g11', name: 'Media gravedad',       desc: 'Todo pesa la mitad: ustedes y las bolas suben más y tardan mucho más en caer.', pide: 'Pide mejoras', pista: 'En lo más alto del taller de blindaje. Hacen falta un doble salto y muy buenos resortes, o un objeto que te suba.' },
  carga:    {           world: 'orbita',  at: 'o9',  name: 'Propulsor',            desc: 'Ya no saltas: mantén Saltar para volar. El combustible dura poco y se recarga en el suelo.', pide: 'Pide puntería con el dash o mejoras de salto', pista: 'En la cámara del centro, tras las rejas. Desde una turbina hay un solo momento en que el dash te deja adentro.' },
  espejo:   {           world: 'orbita',  at: 'o10', name: 'Reflejo',              desc: 'Un doble tuyo se mueve al otro lado de la pantalla y dispara contigo. Si lo golpean, te duele a ti.', pide: 'Pide un objeto o el Dash cortante', pista: 'Apoyado en la cornisa de la izquierda, así que tu cadena no le llega. Sube con algo que corte a ras de piso o que explote.' },
  patines:  {           world: 'polar',   at: 'h4',  name: 'Patines',              desc: 'Te deslizas en vez de correr: tardas en tomar velocidad y en frenar, pero llegas a ir mucho más rápido.', pide: 'Pide mejoras', pista: 'Colgado sobre el centro de la grieta, lejos de los dos bordes. Necesitas saltar dos veces y rematar con el dash.' },
  cierzo:   { pacto: 1, world: 'polar',   at: 'h9',  name: 'Cierzo',               desc: 'Un viento de lado empuja a todos y a las bolas, y cambia de rumbo cada 5 segundos. Agachado no te arrastra. No actúa en las rutas cooperativas.', pide: 'Pide dash y mejoras', pista: 'Tras una reja, lejos del molino de la izquierda. Sal en lo más alto del viento y aprovecha cada paso del dash.' },
  arpon:    { arma: 1,  world: 'polar',   at: 'h14', name: 'Arpón ballenero',      desc: 'Disparas arpones en diagonal hacia donde miras, que rebotan una vez en los costados. Agachado salen rasantes. No dejan cadena detrás.', pista: 'El montacargas sube hasta una repisa que nadie ha limpiado de nieve.' },
  vidrio:   { pacto: 1, world: 'nodriza', at: 'z3',  name: 'Cacería',              desc: 'Cada vez que una bola rebota en el suelo, se vuelve hacia quien tenga más cerca.', pista: 'Encima de los motores.' },
  cuerda:   { pacto: 1, world: 'reloj',   at: 'd1',  name: 'Tiempo prestado',      desc: 'Las bolas casi se detienen si nadie se mueve ni dispara. En cuanto alguien lo hace, van más rápido de lo normal.', pista: 'Donde aprendieron a impulsarse, hay otro lugar al que nadie llega sin ayuda.' },
  bandera:  { pacto: 1, world: 'bastion', at: 'q3',  name: 'Apagón',               desc: 'Se corta la luz: solo se ve lo que está cerca de ustedes y de sus disparos.', pista: 'En la torre, el viento de la izquierda pasa cerca de un muro agrietado.' },
};
// Rarezas de lo que sueltan las cajas: 0 las de madera con sorpresa, 1 las del suelo, 2 las de difícil acceso.
const BOX = [{ comun: 80, rara: 20 }, { comun: 60, rara: 40 }, { rara: 50, epica: 32, legendaria: 18 }];
const PERK = k => RELICS[k] || TESOROS[k], perkIcon = k => (RELICS[k] ? 'r_' : 'x_') + k; // reliquia o tesoro
const TES_IDS = Object.keys(TESOROS), PACTOS = TES_IDS.filter(k => TESOROS[k].pacto), LIBRES = TES_IDS.filter(k => !TESOROS[k].pacto), unArma = l => l.filter((k, i) => !TESOROS[k]?.arma || l.findIndex(q => TESOROS[q]?.arma) === i), RELIC_IDS = Object.keys(RELICS), rarasDe = () => SKILL_IDS.filter(k => SKILLS[k].rar === 'rara' && !SKILLS[k].uso);
// Probabilidad por jefe vencido, y cuánto sube con cada victoria sin reliquia.
const REL_ANY = [.04, .005], REL_BOSS = [.01, .001];

// ---- Logros de la cuenta: [id, nombre, qué hay que hacer, ícono, contador, meta, oculto] ----
// ---- Registro de alienígenas ----
// Qué suma cada jefe en la tercera fase (Normal y Experto) y en la furia (Experto). El primero vacío: su tercera fase es la misma rutina, con más de todo.
const FASES = {
  globulo: ['', 'caen balas desde el cielo'], platillo: ['un rayo marca una columna', 'son tres rayos'], globo: ['', 'andanadas en dos tandas: el hueco cambia de lugar'],
  idolo: ['una bala cae sobre su blanco', 'irradia aguijones'], escarabajo: ['caen escombros', 'los escombros caen de a cuatro'], geoda: ['', 'dos anillos de aguijones seguidos'],
  boya: ['una descarga marca una columna', 'son tres columnas'], cometa: ['caen fragmentos a los lados', 'los fragmentos barren toda la sala'], nucleo: ['', 'dos pulsos de energía que nacen junto a los muros'],
  ancla: ['un ancla cae sobre su blanco', 'son dos anclas'], sonda: ['dispara otro abanico de aguijones', 'rayos en columnas alternadas'], cerebro: ['', 'un anillo de aguijones y otros tres apuntados'], reina: ['', 'rayos en columnas alternadas'],
  pendulo: ['una bala cae sobre su blanco', 'irradia aguijones'], cucu: ['escupe dos aguijones', 'irradia aguijones'], guardian: ['un rayo marca una columna', 'son tres columnas'],
  ariete: ['caen dos balas', 'caen tres balas'], hidra: ['escupe un abanico de aguijones', 'el abanico es más ancho y rápido'], titan: ['caen dos balas', 'caen dos anclas'],
  flor: ['', 'llueve néctar por toda la sala'], gusano: ['', 'el techo suelta escombros'], origen: ['', 'alterna rayos y balas en columnas'], yunque: ['', 'tres columnas de rayos'], grua: ['', 'andanadas en dos tandas'], matriz: ['', 'gotea colada sobre toda la sala'],
  morsa: ['', 'carámbanos en dos tandas: el hueco cambia de lugar'], nevisca: ['', 'brotan picos de hielo del suelo'], coloso: ['', 'alterna carámbanos y picos por toda la sala'],
};
// Clave: t_ tipo de bola, f_ refuerzo, k_ jefe. Se llena al derrotarlos; la clave también es su contador en la cuenta.
const MOBS = {
  t_n: ['Glóbulo', 'El soldado raso de la invasión. Rebota alto y parejo, y su ojo sigue al jugador más cercano. Al romperse se parte en dos más chicos.'],
  t_h: ['Meteoro', 'Pesado: rebota bajo y corre más. El chico se salta; el mediano pide mejoras de salto o el momento justo.'],
  t_x: ['Platillo', 'Flota sin caer: va en línea recta y rebota en todo. Espéralo donde va a llegar.'],
  f_1: ['Blindaje', 'El refuerzo más básico: una placa que aguanta un golpe sin partirse. El segundo la rompe.'],
  f_2: ['Goma', 'Dos bandas, dos golpes. Con cada uno pierde una y sale disparada hacia el suelo, más rápido: no te quedes debajo. Al romperse, sus trozos también salen veloces.'],
  f_3: ['Coraza esquiva', 'Violeta. Al primer golpe pierde la coraza y salta a un lado, justo fuera de tu cadena. A los 4,5 segundos le vuelve a crecer, salvo a las mínimas: persíguela.'],
  f_5: ['Coraza madre', 'Roja. Salta y se regenera como la esquiva, pero además se hereda: cada trozo nace con su propia coraza. En Experto todas las corazas son así.'],
  f_4: ['Explosiva', 'Tiene la mecha encendida. Al romperse hiere a quien esté cerca y suelta cuatro trozos en vez de dos.'],
  f_6: ['Escarcha', 'Una costra de hielo que aguanta un golpe. Al romperse, el trozo cae derecho sobre quien esté debajo: dispara en movimiento o rómpelo con otra cadena.'],
  k_globulo: ['Gran Glóbulo', 'El primero en aterrizar. Rebota como los suyos y se encoge cada dos golpes, soltando dos crías.'],
  k_ancla: ['Capitán Ancla', 'Cuelga del techo, destella y cae a plomo. El golpe contra el suelo suelta glóbulos y desprende cascotes a los lados, sobre las marcas rojas. Es vulnerable mientras sube.'],
  k_platillo: ['Gran Platillo', 'El transporte de la segunda oleada. Flota en línea recta, rebota en todo y destella antes de soltar platillos. Con menos de la mitad de la vida suma uno más grande.'],
  k_globo: ['El Almirante', 'Comanda el desembarco desde su nave capitana. Alterna artillería, tropas y ancla; al perder cada tercio de vida suma más de todo. Las marcas rojas avisan dónde cae cada cosa. Tu cadena derriba las balas y los contenedores las detienen, pero el ancla lo atraviesa todo. Mientras está anclado no se mueve.'],
  k_idolo: ['El Ídolo', 'Desaparece y aparece en cinco lugares, siempre en el mismo orden. Al llegar suelta meteoros o una bola explosiva.'],
  k_escarabajo: ['El Escarabajo', 'Rodando es intocable. Cada cierto tiempo abre el caparazón y vuela: ahí se le puede herir.'],
  k_boya: ['La Medusa', 'Rebota bajo y suelta meteoros chicos que se acumulan. Ella misma tapa los disparos. Con poca vida los suelta más grandes y blindados.'],
  k_geoda: ['La Colmena', 'Reina del templo. Alterna aguijones apuntados, charcos de miel y una embestida de lado a lado que se esquiva agachándose, con el dash o desde la plataforma. Tu cadena rompe los aguijones. Al perder cada tercio de vida despierta guardias blindados y ataca más seguido.'],
  k_sonda: ['La Sonda', 'Recorre siempre la misma órbita, cada vez más rápido. Alterna rayos sobre las franjas rojas con abanicos de aguijones, y suelta platillos. La plataforma tapa los rayos.'],
  k_cometa: ['El Cometa', 'Cruza la pantalla de lado a lado. Una flecha avisa la altura. Al pasar por el centro suelta bolas.'],
  k_nucleo: ['El Núcleo', 'El corazón de la invasión. Alterna entre rebotar, soltando meteoros, y flotar, soltando platillos, y entre medio dispara rayos sobre las franjas rojas. Tras perder un tercio de vida, algunos de sus rebotes sueltan un pulso de energía a cada lado del suelo: se ve cómo lo carga, corre despacio y se salta. En el último tercio los rayos vienen en dos tandas: muévete a donde cayó la primera.'],
  k_reina: ['La Reina', 'Planea, ataca y cae en picada sobre el suelo rojo. Apenas la hieren se retira a su trono y levanta a los jefes finales, rotos: media vida, pero todas sus fases. Empieza con El Almirante y La Colmena; cuando cae uno entra El Núcleo, y con el siguiente, El Coloso. Mientras tanto nada la alcanza, y cada tanto cruza la sala con barridos de luz: el bajo se salta y ante el alto hay que agacharse en el suelo. Cada jefe vencido suelta un corazón.'],
  k_cerebro: ['El Cerebro', 'Piensa por toda la flota. Barre la sala con una hilera de rayos, irradia anillos de aguijones y reaparece varias veces sobre alguien, mientras las defensas de la nave siguen disparando. En el último tercio el barrido vuelve de regreso por los huecos.'],
  k_flor: ['La Flor', 'Baja del techo cerrada y así nada la hiere. Abierta escupe abanicos de aguijones y charcos de néctar. Se recoge y vuelve a bajar en otro lugar.'],
  k_gusano: ['El Gusano', 'Cava bajo el suelo hacia alguien y brota de un salto. Es vulnerable en el aire. Al caer desprende terrones del techo; con menos vida, además salpica aguijones y encadena saltos.'],
  k_origen: ['El Origen', 'El primer glóbulo, de donde salieron todos. Junta lo mejor de los demás jefes: aguijones en círculo, caída a plomo, columnas de rayos y charcos. Al perder cada tercio de vida pone blindaje a las bolas que sigan vivas.'],
  k_yunque: ['El Yunque', 'Cuelga de su cadena, sigue a alguien y cae a plomo. El golpe desprende escoria del techo y suelta meteoros; con menos vida, también balas.'],
  k_grua: ['La Grúa', 'Recorre su riel soltando carga explosiva por donde pasa y ganchos sobre quien esté debajo. Las marcas rojas avisan.'],
  k_matriz: ['La Matriz', 'El molde del que salen los invasores. Acuña bolas con un refuerzo distinto cada vez, marca columnas de colada y deja caer gotas al rojo.'],
  k_morsa: ['La Morsa', 'Nada por el aire, avisa y se deja caer sobre alguien. Después cruza la sala a barrigazos: pasa por debajo entre un salto y otro. Al llegar al muro queda aturdida, y ahí es fácil herirla.'],
  k_nevisca: ['La Ventisca', 'Una nube con mal genio. Descarga cortinas de carámbanos con un hueco cerca de ti, abanicos de escarcha y ráfagas que arrastran a todos. Agachado, el viento no te mueve.'],
  k_coloso: ['El Coloso', 'Lo que los invasores buscaban bajo el hielo. Hace brotar picos que recorren el suelo y se saltan, marca columnas de escarcha, tira cortinas de carámbanos y cae a plomo sobre alguien. Mientras tiene el puño clavado es fácil herirlo.'],
  k_pendulo: ['El Péndulo', 'Oscila colgado del techo. Su escudo cae mientras alguien pisa la placa encendida.'],
  k_cucu: ['El Cucú', 'Se esconde y sale por otra ventana. Solo se le hiere afuera y con la placa encendida pisada.'],
  k_guardian: ['El Guardián', 'Protegido por un escudo que cae con la placa encendida. Suelta un glóbulo cada pocos segundos.'],
  k_ariete: ['El Ariete', 'Toma impulso, destella y embiste. Al frenar suelta dos bolas, una de ellas blindada.'],
  k_hidra: ['La Hidra', 'Cada tres golpes le brotan dos crías, una de ellas con un refuerzo distinto.'],
  k_titan: ['El Titán', 'El más pesado. Dos placas a la vez anulan su escudo. Lanza un glóbulo y un meteoro a la vez.'],
};

const ACHS = [
  ['primera', 'Primer contacto', 'Supera una etapa', 'star', 'stages', 1], ['etapas', 'Resistencia', 'Supera 50 etapas', 'star', 'stages', 50],
  ['pops1', 'Reventador', 'Rompe 500 bolas', 'ancha', 'pops', 500], ['pops2', 'Cazainvasores', 'Rompe 5000 bolas', 'metralla', 'pops', 5000],
  ['combo1', 'En racha', 'Rompe 6 bolas seguidas', 'power', 'combo', 6], ['combo2', 'Imparable', 'Rompe 12 bolas seguidas', 'power', 'combo', 12],
  ['limpia1', 'Intocable', 'Supera una etapa sin golpes', 'escudo', 'clean', 1], ['limpia2', 'Piel de humo', 'Supera 25 etapas sin golpes', 'escudo', 'clean', 25],
  ['perf', 'Etapa perfecta', 'Gana las tres estrellas en un intento', 'star', 'perf', 1], ['rayo', 'Relámpago', 'Supera una etapa en la mitad del tiempo meta', 'trueno', 'fast', 1],
  ['pelo', 'Por un pelo', 'Supera una etapa a solas con el último corazón', 'heart', 'hair', 1], ['estrellas', 'Constelación', 'Junta 45 estrellas en una run', 'star', 'stars', 45], ['estrellas2', 'Galaxia propia', 'Junta 120 estrellas en una run', 'star', 'stars', 120],
  ['b_g5', 'Se acabó la fiesta', 'Vence a El Almirante', 'boss', 'b_g5', 1], ['b_g10', 'Avispero', 'Vence a La Colmena', 'boss', 'b_g10', 1], ['b_g15', 'Silencio en órbita', 'Vence a El Núcleo', 'boss', 'b_g15', 1],
  ['b_d6', 'Relevo de guardia', 'Vence a El Guardián', 'boss', 'b_d6', 1], ['b_s3', 'Cae el gigante', 'Vence a El Titán', 'boss', 'b_s3', 1],
  ['w_puerto', 'Puerto liberado', 'Vence a los tres jefes del puerto', 'r_silbato', 'w_puerto', 3], ['w_templo', 'Templo en silencio', 'Vence a los tres jefes del templo', 'r_idolo', 'w_templo', 3], ['w_orbita', 'Órbita despejada', 'Vence a los tres jefes de la órbita', 'r_visor', 'w_orbita', 3], ['b_h15', 'Deshielo', 'Vence a El Coloso', 'r_coloso', 'b_h15', 1], ['w_polar', 'Base recuperada', 'Vence a los tres jefes de la base polar', 'r_copo', 'w_polar', 3], ['w_reloj', 'Reloj detenido', 'Vence a los tres jefes de la Ruta del dúo', 'r_minutero', 'w_reloj', 3], ['w_bastion', 'Bastión tomado', 'Vence a los tres jefes de la Ruta del escuadrón', 'r_estandarte', 'w_bastion', 3],
  ['oculto', 'Polizón', 'Supera cinco niveles de la Nave nodriza sin jefe', 'lock', 'hid', 5, 1], ['b_z9', 'Sin cabeza', 'Vence a El Cerebro', 'r_ojo', 'b_z9', 1, 1], ['b_n9', 'Desde la raíz', 'Vence a El Origen', 'r_feromona', 'b_n9', 1, 1], ['b_f9', 'Se rompió el molde', 'Vence a La Matriz', 'r_molde', 'b_f9', 1, 1], ['senales', 'Todas las señales', 'Abre todo lo que estaba oculto', 'lock', 'open', 4], ['b_z6', 'Destronada', 'Vence a La Reina', 'r_corona', 'b_z6', 1, 1],
  ['polvora', 'Mecha corta', 'Rompe 50 bolas explosivas', 'boom', 'boom', 50],
  ['duelo', 'Duelo limpio', 'Vence a un jefe sin recibir golpes', 'perfora', 'duel', 1], ['cazador', 'Cazajefes', 'Vence a 30 jefes', 'boss', 'bosses', 30], ['experto', 'Héroe de la Tierra', 'Vence a El Núcleo en Experto', 'fenix', 'expert', 1],
  ['fantasma', 'Fantasma', 'Atraviesa 50 bolas con el dash', 'dist', 'graze', 50], ['dorado', 'Golpe de suerte', 'Recoge un objeto legendario', 'midas', 'legend', 1],
  ['vitrina', 'Vitrina', 'Descubre 12 objetos distintos', 'coleccion', 'seen', 12], ['catalogo', 'Catálogo completo', 'Descubre todos los objetos', 'coleccion', 'seen', SKILL_IDS.length],
  ['rel1', 'Botín de jefe', 'Consigue una reliquia', 'r_prisma', 'relics', 1], ['rel5', 'Anticuario', 'Consigue 5 reliquias', 'r_idolo', 'relics', 5], ['rel15', 'Museo propio', 'Consigue todas las reliquias', 'r_nucleo', 'relics', RELIC_IDS.length],
  ['cajas', 'Aduana', 'Rompe 60 cajas', 'star', 'cajas', 60], ['tes1', 'Buscatesoros', 'Encuentra un tesoro escondido', 'x_mascaron', 'tes', 1], ['tes12', 'Mapa completo', 'Encuentra todos los tesoros', 'x_mascara', 'tes', TES_IDS.length],
  ['ayuda', 'No te dejo', 'Tu equipo se reanima 10 veces', 'revive', 'revive', 10], ['arriba', '¡Arriba!', 'Tu equipo usa 10 impulsos', 'jump', 'boost', 10],
  ['red', 'En sintonía', 'Supera una etapa entre celulares', 'eco', 'net', 1], ['cuatro', 'Los cuatro', 'Supera una etapa con cuatro jugadores', 'gemela', 'four', 1],
  // ocultos: solo se sabe qué piden al conseguirlos. Los de una run entera cuentan en runs empezadas desde la 1.10
  ['o_mundo', 'Ni un rasguño', 'Supera un mundo entero sin que nadie pierda un corazón', 'escudo', 'o_mundo', 1, 1], ['o_run', 'Leyenda intacta', 'Detén la invasión sin que nadie pierda un corazón en toda la run', 'fenix', 'o_run', 1, 1],
  ['o_vidas', 'Sin margen', 'Detén la invasión en Experto sin perder una sola vida', 'vida', 'o_vidas', 1, 1], ['o_manos', 'A mano limpia', 'Detén la invasión sin comprar mejoras', 'coin', 'o_manos', 1, 1],
  ['o_nada', 'Todo, no nada', 'Detén la invasión con Todo o nada', 'x_mascara', 'o_nada', 1, 1], ['o_reves', 'Antípodas', 'Detén la invasión con Mundo al revés', 'x_quetzal', 'o_reves', 1, 1],
  ['o_pactos', 'Letra chica', 'Vence al último jefe de un mundo con cuatro pactos a la vez', 'x_vidrio', 'o_pactos', 1, 1], ['o_reina', 'Arte marcial', 'Vence a La Reina embistiendo, con el Mascarón de ariete', 'r_corona', 'o_reina', 1, 1],
];
