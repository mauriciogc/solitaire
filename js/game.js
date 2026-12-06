import { save, persist } from './storage.js';
import { openModal, HEADS, toast, confetti, updateCoins, money, starsHTML, reduced, buzz, sparkle, wait, spendFromWallet, flyToWallet, balloons, lootBubbles, streakWarnHTML, raceWarnHTML, betLoseHTML, shownCoins, popPrize } from './ui.js';
import { worldInfo, packGroups, MECH_NAMES, LEVELS_PER_WORLD, scrollStrip, scrollSpan, scrollCover, SCROLL_VIEW, SCROLL_SHOW, stripGap, NEB_SLOTS, GRAV_SHOWN, W, H } from './levels.js';
import * as E from './engine.js';
import { price, EV_MARKUP, round5, HELPS, buyable } from './economy.js';
import { helpOff } from './meteor.js';
import { cardBackURL, icon, star, coin, lockIcon, keyIcon, arrowIcon, curtainIcon, suitSVG, SUITS as SUIT_PATH, avatarHTML, vineSVG, sproutSVG, ASTRO_ART } from './art.js';
import { tableHTML } from './biomes.js';
import { Coach } from './coach.js';
import { track, missionDef } from './missions.js';

const SUITS = ['s', 'h', 'd', 'c'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const LOCK_HUES = [350, 45, 200]; // color de cada pareja candado/llave
const FLY_MS = 400;
// Banda (12 nov 2026, el usuario: que crezca): paso entre cartas (acostada, parada) con poco aire y lo que miden las
// cajas de cada punta (en CSS 0.46 carta, a 0.5 de la orilla). Antes 1.08/1.55 y cajas de 0.62 a 0.66.
const BELT_STEP = { h: 1.06, v: 1.46 }, BELT_M = 0.54;
const FLY_EASE = 'cubic-bezier(0.33, 0.6, 0.35, 1)';
// Explicación de cada carta especial (11 nov 2026, homologadas a pedido del usuario: simples y por grupos). Es el
// mismo texto en su ventana al aparecer, en Tu camino y en Cómo jugar. Cada una: qué hace y, si hace falta, cuándo.
export const MECH_KINDS = [
  ['Se abren después', ['lock', 'slock', 'curtain', 'ice', 'vine', 'sleep']],
  ['Cambian con los turnos', ['live', 'ghost', 'cham', 'clone']],
  ['Reglas al jugar', ['double', 'arrow', 'ticket', 'domino', 'triple', 'twin', 'tug', 'mirror', 'echo']],
  ['No se juegan', ['pack', 'bomb', 'comet']],
  ['Te ayudan', ['coin', 'turbo', 'bolt', 'cst', 'magnet', 'rainbow', 'paint', 'scope', 'lasso', 'wand', 'bubble']],
];
// Dibujos que viven en main.js y dev.js (la carta de ejemplo y el icono de cada mesa): main.js los pone al arrancar.
export const ART = { mechCard: () => '', tableIcon: () => '' };
export const TIPS = {
  lock: 'No se juega hasta que juegues la carta con la <b>llave</b> del mismo color.',
  // 17 nov 2026 (pedido del usuario): candado con la forma de un palo; al abrirse da monedas.
  slock: 'Está boca abajo y <b>encadenada</b>; su candadito tiene la forma de un <b>palo</b>. Cada carta de ese palo que juegas del tablero <b>rompe una cadena</b>. Con 3 rotas el candado se abre, la carta se voltea y te da <b>monedas</b>.',
  curtain: 'Sigue <b>boca abajo</b> hasta que juegues la carta con el <b>telón</b>.',
  ice: 'No se juega hasta que se <b>derrite</b>: cada carta que juegas del tablero le quita 1.',
  live: 'Su número <b>sube (↑) o baja (↓)</b> con cada jugada o robo. Juégala cuando encaje.',
  ghost: '<b>Aparece y desaparece</b> cada 2 jugadas o robos. Solo se juega cuando se ve.',
  cham: 'Cada 3 jugadas o robos se vuelve <b>comodín</b> y luego regresa a su número. Juégalo cuando esté dorado.',
  double: 'Vale <b>dos números</b>: juégala con cualquiera y sigue desde cualquiera.',
  arrow: 'Después de jugarla, la siguiente tiene que ser <b>uno más (↑)</b> o <b>uno menos (↓)</b>.',
  ticket: 'Tiene <b>dos mitades</b>: juega una y la otra se queda para después.',
  domino: 'Tiene <b>dos números</b>: entra por cualquiera y en el descarte se queda <b>el otro</b>.',
  triple: 'Tiene <b>3 talones</b>: arranca el de una <b>punta</b> cuando encaje. El de en medio sale cuando ya quedó en la orilla.',
  pack: 'No se juega: <b>destápala</b> y mete cartas extra a tu mazo.',
  bomb: 'No se juega: <b>destápala</b> antes de que su cuenta llegue a 0. Si no, explota y quema 3 cartas de tu mazo.',
  comet: 'No se juega: <b>destápalo</b> antes de que su cuenta llegue a 0 y suma puntos a tu racha. Si no, se va.',
  coin: 'Se juega normal y te da <b>monedas</b>.',
  // 17 nov 2026 (pedido del usuario): sin nada nuevo en la mesa; se pinta la orilla del descarte.
  paint: 'Se juega normal y tu descarte se empieza a <b>llenar de pintura</b> de su color. Cada carta que juegas de ese <b>color</b> lo llena más; con <b>3 seguidas</b>, la brocha pinta una <b>carta extra</b> para tu mazo. Si juegas otro color o robas, se vacía.',
  turbo: 'Se juega normal y tus <b>3 jugadas siguientes</b> valen doble en la racha. Si robas, se apaga.',
  bolt: 'Se juega normal y manda de <b>1 a 3</b> cartas enterradas a tu mazo.',
  cst: 'Juega <b>todas</b> las de estrellita seguidas y ganas un premio. Si robas o juegas otra en medio, se apaga.',
  magnet: 'Se juega normal y tu <b>siguiente robo</b> saca del mazo la carta que <b>más te sirve</b>, sin cortar tu racha. La carta que conviene jugar <b>tiembla</b>.',
  rainbow: 'Se juega normal y tus <b>3 jugadas siguientes</b> pueden saltar <b>dos</b> (del 6 al 8). Las que puedes jugar se pintan <b>de colores</b>. Si robas, se apaga.',
  sleep: 'Está <b>dormida</b>: despierta cuando llevas su número de cartas <b>seguidas</b> sin robar. Si robas antes, vuelve a empezar.',
  // 14 nov 2026 (pedido del usuario): sin cuenta a la vista; el texto dice cuántos turnos.
  scope: 'Se juega normal y por <b>3 turnos</b> se ven <b>todas</b> las cartas del tablero, también las tapadas. Planea por dónde ir.',
  // 15 nov 2026 (pedido del usuario): lazo y varita.
  lasso: 'Se juega normal. Después <b>escoges cualquier carta</b> del tablero (libre, tapada o especial) y la lazas: <b>va directo al descarte</b> y sigues desde ella.',
  // (TIP_HELP: la carta presenta también la ayuda Varita.)
  wand: 'Se juega normal. Después tocas una carta libre y le sale una pestaña con <b>+</b> y <b>−</b>: le <b>subes o bajas hasta 3</b>. Con la palomita queda así.',
  twin: 'Van atadas con un <b>lazo</b>. Al jugar una, la otra sale de donde esté, aunque esté tapada, y cae al <b>descarte</b>: sigues desde ella.',
  tug: 'Van unidas con un <b>cable</b>. Al jugar una, el cable <b>jala</b> a la otra de donde esté, aunque esté tapada, y la deja en el <b>lugar</b> de la que jugaste.',
  // 21 nov 2026 (pedido del usuario; escogidas en dev/ideas-21-nov.html).
  mirror: 'Se juega normal, pero al caer en tu descarte <b>se refleja</b> y vale su <b>opuesto</b>: A↔K, 2↔Q, 3↔J, 4↔10, 5↔9, 6↔8. El 7 se queda en 7.',
  echo: 'Se juega normal y tu siguiente jugada también puede ser una carta <b>del mismo número</b> (un 7 sobre el 7). Las que entran así <b>vibran</b>.',
  bubble: 'Se juega normal y tu racha se mete en una <b>burbuja</b>: la próxima vez que robes, <b>revienta la burbuja</b> en lugar de tu racha y sigues contando.',
  clone: 'No tiene número propio: <b>copia</b> a la carta de su <b>izquierda</b> en su fila (si no hay, a la de la derecha). Cuando esa se va, <b>se transforma</b> en la siguiente.',
  vine: 'No se juega mientras la tape la <b>enredadera</b>, que <b>crece</b> cada 5 jugadas o robos. Juega la carta de <b>fuego</b> y las quema todas.',
};
// La ayuda que sirve contra cada carta (11 nov 2026, pedido del usuario): sale con su carta en la ventana de la primera
// carta que la necesite, una sola vez por ayuda (save.seen['ayuda-…']; el escudo usa save.seen.escudo).
export const TIP_HELP = {
  // 13 nov 2026 (pedido del usuario): la carta imán presenta también la ayuda imán, como la mesa de asteroides al láser.
  magnet: ['iman', 'himan', '<b>Imán:</b> también lo compras en tus ayudas, para usarlo cuando quieras.'],
  wand: ['varita', 'hvarita', '<b>Varita:</b> también la compras en tus ayudas, para usarla cuando quieras.'],
  bubble: ['burbuja', 'hburbuja', '<b>Burbuja:</b> también la compras en tus ayudas, para cuidar tu racha cuando quieras.'],
  scope: ['tele', 'htele', '<b>Telescopio:</b> también lo compras en tus ayudas y deja ver todo <b>5 turnos</b>.'],
  lock: ['llave', 'hllave', '<b>Llave maestra:</b> abre todos los candados y cortinas.'],
  slock: ['llave', 'hllave', '<b>Llave maestra:</b> abre todos los candados y cortinas.'],
  curtain: ['llave', 'hllave', '<b>Llave maestra:</b> abre todos los candados y cortinas.'],
  comet: ['reloj', 'hreloj', '<b>Reloj de arena:</b> congela 3 turnos todo lo que cuenta.'],
  bomb: ['reloj', 'hreloj', '<b>Reloj de arena:</b> congela 3 turnos todo lo que cuenta.'],
  live: ['reloj', 'hreloj', '<b>Reloj de arena:</b> congela 3 turnos todo lo que cuenta.'],
  ghost: ['reloj', 'hreloj', '<b>Reloj de arena:</b> congela 3 turnos todo lo que cuenta.'],
  vine: ['reloj', 'hreloj', '<b>Reloj de arena:</b> congela 3 turnos todo lo que cuenta.'],
};
const MECH_FIELD = { tug: 'tug', lasso: 'lasso', wand: 'wand', lock: 'lock', pack: 'pack', ice: 'ice', double: 'alt', arrow: 'arrow', curtain: 'curtain', bomb: 'bomb', live: 'live', ticket: 'half', comet: 'comet', turbo: 'turbo', ghost: 'ghost', ship: 'ship', coin: 'coin', cham: 'cham', bolt: 'bolt', cst: 'cst', vine: 'vine', magnet: 'magnet', rainbow: 'rainbow', sleep: 'sleep', domino: 'dom', triple: 'tri', slock: 'sl', paint: 'paint', scope: 'scope', twin: 'twin', mirror: 'mirror', echo: 'echo', bubble: 'bubble', clone: 'clone' };
// Constelación (10 nov 2026, pedido del usuario): al juntarla, CST_HELP de las veces una ayuda y si no monedas, de 50 a
// 200 (casi siempre de las bajas: el promedio queda en ~100, unas 2 veces lo que paga un nivel ahí).
const CST_HELP = 0.15;
const cstCoins = () => Math.round(((50 + 150 * Math.random() ** 2) * 1.15) / 5) * 5;
// La ayuda que puede tocar (el láser solo donde hay asteroides).
const pickHelp = (level) => { const ks = ['reloj', 'ver2', 'ver3', ...(level.rocks ? ['laser', 'laser'] : []), ...(level.ship ? ['escudo'] : [])]; return ks[Math.floor(Math.random() * ks.length)]; };

// Asentarse al aterrizar: un aplastón leve, el protagonismo es el vuelo.
function squash(el) {
  if (!el || reduced()) return;
  el.animate([{ transform: 'scale(1.06, 0.94)' }, { transform: 'scale(0.98, 1.02)', offset: 0.5 }, { transform: 'none' }], {
    duration: 240,
    easing: 'ease-out',
  });
}

// Lanzamiento: la carta se levanta, gira en el aire y cae en su destino.
// spin = grados de giro (360 = una vuelta; 0 = solo un ladeo leve).
// Las coordenadas son desplazamientos (px) respecto a donde está el elemento.
function toss(el, { x0 = 0, y0 = 0, s0 = 1, r0 = 0 }, { x1 = 0, y1 = 0, s1 = 1, r1 = 0 }, spin = 0) {
  const dir = x1 - x0 >= 0 ? 1 : -1;
  const lift = Math.min(50, 18 + Math.hypot(x1 - x0, y1 - y0) * 0.1);
  // Propiedades separadas (translate, rotate, scale): así el desplazamiento no gira con la carta
  // y el giro es sobre su propio centro. Con transform: translate() + rotate el camino salía en espiral.
  const k = (x, y, sc, r, offset) => ({ translate: `${x}px ${y}px`, scale: `${sc}`, rotate: `${r}deg`, ...(offset != null && { offset }) });
  const mid = spin ? spin / 2 : 14;
  const frames = [
    k(x0, y0, s0, r0),
    k(x0, y0 - 6, s0 * 1.06, r0 - 4 * dir, 0.12),
    k((x0 + x1) / 2, (y0 + y1) / 2 - lift, Math.max(s0, s1) * 1.1, (r0 + r1) / 2 + mid * dir, 0.55),
    k(x1, y1, s1, r1 + spin * dir),
  ];
  return el.animate(frames, { duration: reduced() ? 1 : spin ? FLY_MS + 80 : FLY_MS, easing: FLY_EASE, fill: 'forwards' }).finished;
}

const center = (r) => [r.left + r.width / 2, r.top + r.height / 2];

// rank: número a mostrar (la carta viva cambia); si no se da, el de la carta.
// Cara: número en la esquina, palo arriba a la derecha y el número grande al centro.
export function faceHTML(c, rank = c.rank) {
  if (c.wild) return `<div class="face front wild">${icon('wild')}</div>`;
  if (rank == null) return '';
  const s = suitSVG(SUITS[c.suit]);
  // Cada palo con su clase (cs s0…s3): las caras de colección cambian el palo por su figura (sets.js).
  const cs = `cs s${c.suit}`;
  const red = c.suit === 1 || c.suit === 2 ? ' red' : '';
  const arrow = c.arrow ? `<span class="arrow-badge">${arrowIcon(c.arrow > 0)}</span>` : '';
  // Boleto partido: dos mitades con su número, separadas por una línea picada con muescas a los lados.
  if (c.half != null) return `<div class="face front ticket${red}">${[c.rank, c.half].map((x, i) => `<span class="tk ${i ? 'b' : 'a'}"><span class="${cs}">${s}</span><b${UL(RANKS[x])}>${RANKS[x]}</b></span>`).join('')}<i class="perf"></i></div>`;
  // Dominó (13 nov 2026): sus dos números, uno arriba y otro abajo, con la rayita y el clavito del dominó. Cuál va
  // arriba cambia por carta (dmFlip): así no siempre se entra por el de arriba.
  if (c.dom != null) return `<div class="face front domino${red}">${(dmFlip(c) ? [c.dom, c.rank] : [c.rank, c.dom]).map((x, i) => `<span class="dm ${i ? 'b' : 'a'}"><b${UL(RANKS[x])}>${RANKS[x]}</b><span class="${cs}">${s}</span></span>`).join('')}<i class="dm-line"></i></div>`;
  // Boleto triple: tres talones con su número, separados por líneas picadas con muescas.
  if (c.tri) return `<div class="face front triple${red}">${[c.rank, ...c.tri].map((x, i) => `<span class="ts t${i}"><span class="${cs}">${s}</span><b${UL(RANKS[x])}>${RANKS[x]}</b></span>`).join('')}<i class="perf p1"></i><i class="perf p2"></i></div>`;
  // Carta doble: los dos números ("5/8").
  if (c.alt != null) return `<div class="face front double${red}"><span class="${cs}">${s}</span><span class="dbl"><b${UL(RANKS[c.rank])}>${RANKS[c.rank]}</b><i></i><b${UL(RANKS[c.alt])}>${RANKS[c.alt]}</b></span></div>`;
  const r = RANKS[rank];
  // Carta viva: en la esquina va la flecha de hacia dónde cambia (el número está al centro).
  // Cohete turbo: en la esquina va el cohete (es el que despega al jugarla); por lo demás, carta normal.
  const corner = c.live ? `<span class="rk dir${c.live < 0 ? ' down' : ''}">${LIVE_DIR[c.live > 0 ? 'up' : 'down']}</span>` : c.turbo ? `<span class="rk tb-rk">${icon('rocket')}</span>` : `<span class="rk${SIXNINE(r)}">${r}</span>`;
  const kind = c.clone ? ' clone' : c.mirror ? ' mirror' : c.live ? ' live' : c.cham ? ' cham' : c.arrow ? ' arrowed' : c.lock != null ? ' locked' : c.key != null ? ' keyed' : '';
  // Candado y llave: carta del color de su pareja, con su dibujo dentro en el lugar del palo
  // (el palo sale cuando se abre el candado).
  const pair = c.lock ?? c.key;
  const tint = pair != null ? ` style="--kh:${LOCK_HUES[pair]}"` : '';
  const badge = c.lock != null ? `<span class="lk-badge">${lockIcon(LOCK_HUES[c.lock])}</span>` : c.key != null ? `<span class="lk-badge">${keyIcon(LOCK_HUES[c.key])}</span>` : '';
  // 11 nov 2026 (pedido del usuario: igual que el cohete turbo): rayo, fantasma y llave de puerta llevan su dibujo
  // arriba a la derecha, en el lugar del palo; la constelación, su estrellita abajo a la derecha, dentro de la carta.
  const mk = c.bolt ? 'rayo' : c.fire ? 'flame' : c.magnet ? 'iman' : c.scope ? 'telescopio' : c.lasso ? 'lazoVaquero' : c.wand ? 'varitaEstrella' : c.rainbow ? 'arcoiris' : c.mirror ? 'espejo' : c.echo ? 'eco' : c.bubble ? 'burbujaRacha' : c.ghost ? 'ghost' : c.doorKey ? 'llavePuerta' : null;
  const suit = c.key != null ? '' : c.coin ? `<span class="cs coin-cs">${icon('monedas')}</span>` : mk ? `<span class="cs mk-cs">${icon(mk)}</span>` : `<span class="${cs}">${s}</span>`;
  return `<div class="face front${red}${kind}"${tint}>${corner}${suit}${badge}<span class="big${r === '10' ? ' ten' : ''}${SIXNINE(r)}">${r}</span>${arrow}${c.cst ? `<span class="cst-mk">${icon('star')}</span>` : ''}${c.paint ? `<span class="paint-mk">${PAINT_ICO}</span>` : ''}${c.cham ? `${CHAM_FACE('cham-eyes')}<span class="cham-ov">${CHAM_FACE('cham-face')}</span>` : ''}${c.twin != null ? twinEye(c) : ''}</div>`;
}
// Gemelas (14 nov 2026; el usuario: «una perforación abajo al centro y ahí su nodo con la otra, más delgada»): un ojal
// abajo al centro con su nudo, del color de la pareja (hay hasta 3), de frente y boca abajo.
export const TWIN_COLORS = ['#ff6fb0', '#36c2ff', '#ffb020'];
// Cartas con cable: siempre gris (19 nov 2026, el usuario: «son cables»), sin importar cuántas parejas haya.
export const CABLE_COLOR = '#a9b2c8';
const twinColor = (c) => (c.tug ? CABLE_COLOR : TWIN_COLORS[(c.twinC || 0) % TWIN_COLORS.length]);
// Cartas con cable: el ojal es un aro de metal (las gemelas, de color).
const twinEye = (c) => `<i class="twin-eye${c.tug ? ' tug' : ''}" style="--tc:${twinColor(c)}"><b></b></i>`;
// Ayuda en una ventana de presentación (11 nov 2026): su carta y, al lado, para qué sirve, en su propio renglón.
// small: nota chiquita abajo (11 nov 2026, el usuario: «agrupar las ayudas en pequeño, o una nota»).
const helpTip = (back, text, small = false) => `<div class="help-tip${small ? ' small' : ''}"><span class="help-tip-card" style="background-image:${cardBackURL(back)}"></span><p>${text}</p></div>`;
// Ventanas de presentación de las mesas y del escudo (la primera vez que salen).
// Mesas (11 nov 2026, homologadas a pedido del usuario): a = qué es, b = cómo funciona. La ventana pone cada una en su
// renglón y Tu camino las dos juntas (MESA_TEXT). Todas azules, como las de las cartas.
export const TABLE_TEXT = {
  mesa: ['Esta mesa llega <b>enrollada</b>.', 'Limpia las primeras cartas y la mesa avanza: salen más del rollo.'],
  gravedad: ['Las cartas van en <b>columnas</b>.', 'Solo juegas la de <b>abajo</b>; al quitarla, la columna cae.'],
  nebulosa: ['Solo ves <b>3 grupos</b> de cartas.', 'Vacía <b>cualquiera</b> y de la nebulosa sale otro.'],
  marea: ['Aquí sube la <b>marea</b>.', 'Cada <b>3 robos</b> sube y tapa las cartas de abajo; cada <b>3 jugadas</b> baja. Bajo el agua no se juegan.'],
  puertas: ['Detrás de cada <b>puerta</b> hay cartas.', 'Juega una <b>carta llave</b> y escoge qué puerta abrir: sus cartas salen al tablero.'],
  banda: ['Estas cartas dan vueltas en una <b>banda</b>.', 'Solo ves <b>4</b> a la vez y avanza con cada jugada o robo. ¡Atrápalas cuando pasen!'],
  hoyo: ['Un <b>agujero negro</b> atrapó las cartas del tablero.', 'Cada <b>4 jugadas o robos</b> se las traga y las escupe con los números revueltos. Cuando está por tragárselas, gira más rápido.'],
  // La nave (11 nov 2026, pedido del usuario): no es carta, es mecánica: va como mesa.
  nave: ['Por aquí pasa una <b>nave ladrona</b>.', 'Cada pocos robos se lleva una carta de tu <b>mazo</b>. Con racha de 4 te regresa la última.'],
  rocas: ['Por aquí pasa un <b>cinturón de asteroides</b>.', 'Cada <b>4 robos</b> caen piedras que tapan cartas <b>3 turnos</b>.'],
  // 13 nov 2026 (pedido del usuario): sin cuenta a la vista; un temblor avisa justo antes de la vuelta.
  hangar: ['Las columnas salen de un <b>hangar</b>.', 'Solo juegas la de <b>abajo</b>. Cuando vacías una columna, las demás se recorren y del hangar sale otra.'],
  bitacora: ['Hojas de <b>bitácora</b> encimadas.', 'Por las <b>escotillas</b> se ven cartas de la hoja de abajo: esas se juegan cuando quieras. Vacía la hoja de encima y se arranca.'],
  portal: ['Unas <b>grúas de feria</b> jalan las columnas hacia arriba.', 'Solo juegas la carta de hasta arriba: al tocarla, la <b>garra</b> baja, la agarra y se la lleva. Luego sube la columna.'],
  // Astronauta (14 nov 2026, pedido del usuario: «no carta, un ayudante»): como la nave, va como mesa.
  astro: ['Aquí te acompaña <b>Peter</b>, un astronauta.', 'Tócalo y luego toca una carta libre: vuela por ella y te la <b>guarda</b>. Cuando conecte, tócalo otra vez y la <b>lleva al descarte</b>. Después se va.'],
  // 19 nov 2026 (tubos neumáticos); 20 nov 2026 sin tubos: las cartas llegan volando.
  tubos: ['Cada <b>hueco</b> tiene una pila de cartas escondida.', 'Solo ves la carta de cada hueco. Cuando la juegas, la que sigue <b>llega volando</b> de arriba, de abajo o de un lado. Ganas al vaciar todos los huecos.'],
  // 16 nov 2026 (pedido del usuario): el tapete, pero cohete.
  cohete: ['Las cartas van en un <b>cohete</b> muy largo.', 'Limpia las primeras cartas y el cohete <b>avanza</b>: salen más. Cada tramo que vacías te regala <b>monedas</b>.'],
  // 17 nov 2026 (pedido del usuario; escogidas en dev/ideas-dinamicas-2.html): cartas que se mueven.
  zero: ['Aquí no hay <b>gravedad</b>: las cartas flotan.', 'Cada vez que juegas una, otra carta <b>flota</b> y cae encima de otra: destapa lo que tenía abajo y tapa a la nueva.'],
  orbit: ['Unos <b>planetas</b> dan vueltas sobre la mesa.', 'La carta que tiene un planeta encima <b>no se juega</b>. Con cada jugada o robo avanzan: destapan unas y tapan otras.'],
  pong: ['Por aquí pasan <b>meteoros</b>.', 'Cada <b>4 jugadas o robos</b> cruza un meteoro y voltea el orden de las cartas que toca: la de abajo pasa <b>enfrente</b> y la de enfrente se va atrás.'],
  voltea: ['Las cartas van en <b>columnas</b> dentro de una cápsula.', 'Solo juegas la de <b>abajo</b>. Cada <b>5 jugadas o robos</b> la cápsula da <b>media vuelta</b>. Cuando tiembla, ¡cuidado!'],
};
// Meteoro fugaz (19 nov 2026): piedra con cráteres y su cola de fuego hacia atrás (va apuntando a la derecha; se gira).
const METEOR_SVG = `<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M40 6C26 8 10 12 0 20c10 8 26 12 40 14z" fill="#ff8a3d" stroke="#2a1f5c" stroke-width="2.4" stroke-linejoin="round"/><path d="M40 12c-9 1-19 4-26 8 7 4 17 7 26 8z" fill="#ffd54a"/><circle cx="46" cy="20" r="14" fill="#a07a5c" stroke="#2a1f5c" stroke-width="2.6"/><circle cx="50" cy="15" r="3.6" fill="#7d5a40"/><circle cx="43" cy="25" r="2.6" fill="#7d5a40"/><path d="M39 13q4-4 9-4" stroke="#d8b08c" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
// Fuego del cohete, ya acostado: la base (con el centro amarillo) a la derecha, pegada a la cola; la punta a la izquierda.
const ROCKET_FIRE = `<svg class="rk-fire" viewBox="0 0 48 40" aria-hidden="true"><path d="M48 20C34 6 16 8 0 20c16 12 34 14 48 0z" fill="#ff8a3d" stroke="#2a1f5c" stroke-width="2.4"/><path d="M40 20c-7-6-16-5-25 0 9 5 18 6 25 0z" fill="#ffd54a"/></svg>`;
const TABLE_NAME = { tubos: 'Cartas al vuelo', zero: 'Gravedad cero', orbit: 'Planetas en órbita', pong: 'Meteoro fugaz', cohete: 'Cohete', nave: 'Nave ladrona', mesa: 'Mesa enrollada', gravedad: 'Gravedad', nebulosa: 'Nebulosa', marea: 'Marea', puertas: 'Puertas', banda: 'Banda transportadora', hoyo: 'Agujero negro', rocas: 'Asteroides', voltea: 'Mesa que se voltea', hangar: 'Hangar', bitacora: 'Bitácora', portal: 'Grúa de feria', astro: 'Astronauta' };
const TABLE_HELP = { rocas: helpTip('hlaser', '<b>Láser:</b> rompe todas las piedras.', true), nave: helpTip('hescudo', '<b>Escudo:</b> la nave ya no te roba en todo el nivel.', true), astro: helpTip('hastro', '<b>Astronauta:</b> después también lo compras en tus ayudas.', true) };
// ---------- Jefes de constelación (15 nov 2026, pedido del usuario) ----------
// Dibujos de las criaturas (toon, contorno de tinta). El Kraken no se ve: solo su tinta (y su brazo en el manotazo).
const INKF = '#2a1f5c';
export const FOE_ART = {
  fenix: `<svg viewBox="0 0 96 80"><path d="M58 40C46 22 30 14 8 16c14 6 22 14 26 24-10-4-20-4-30 2 14 2 24 8 30 16 10 4 20 2 24-4z" fill="#ff8a3d" stroke="${INKF}" stroke-width="2.6" stroke-linejoin="round"/><path d="M50 40C42 30 32 24 20 22c8 6 12 12 14 18" fill="#ffd54a" stroke="${INKF}" stroke-width="1.8" stroke-linejoin="round"/><path d="M56 44c4 14 0 26-8 34 4-10 2-18-4-24" fill="#ff5f3d" stroke="${INKF}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="66" cy="34" r="14" fill="#ffb347" stroke="${INKF}" stroke-width="2.6"/><path d="M62 21c0-8 4-14 10-18-2 6 0 10 4 12 2-4 6-6 10-6-4 4-6 8-6 14" fill="#ff5f3d" stroke="${INKF}" stroke-width="2.2" stroke-linejoin="round"/><path d="M68 24l1.4 3.6 3.8.4-2.9 2.5.9 3.7L68 32.2l-3.2 2 .9-3.7-2.9-2.5 3.8-.4z" fill="#fff6c8" stroke="${INKF}" stroke-width="1.2"/><path d="M78 34l12 3-12 4z" fill="#ffd54a" stroke="${INKF}" stroke-width="2" stroke-linejoin="round"/><circle cx="71" cy="33" r="2.6" fill="${INKF}"/><circle cx="72" cy="32" r=".9" fill="#fff"/></svg>`,
  ilus: `<svg viewBox="0 0 70 80"><path d="M14 38q21-8 42 0l8 40H6z" fill="#3a1f7a" stroke="${INKF}" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 40q15-5 30 0l4 36H16z" fill="#c2186b" stroke="${INKF}" stroke-width="2" stroke-linejoin="round"/><ellipse cx="35" cy="36" rx="14" ry="12" fill="#b8f0d0" stroke="${INKF}" stroke-width="2.6"/><path d="M22 33q13-8 26 0l-2 6q-11-5-22 0z" fill="#14101f" stroke="${INKF}" stroke-width="1.8"/><ellipse cx="29.5" cy="35" rx="2.6" ry="2" fill="#ffd54a"/><ellipse cx="40.5" cy="35" rx="2.6" ry="2" fill="#ffd54a"/><path d="M29 44q6 4 12 0" stroke="${INKF}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M16 26h38" stroke="${INKF}" stroke-width="7" stroke-linecap="round"/><path d="M16 26h38" stroke="#14101f" stroke-width="4" stroke-linecap="round"/><path d="M22 26V4h26v22z" fill="#14101f" stroke="${INKF}" stroke-width="2.6" stroke-linejoin="round"/><path d="M22 18h26" stroke="#a37bff" stroke-width="5"/><path d="M28 10l1 2.4 2.6.3-2 1.7.6 2.6-2.2-1.4-2.2 1.4.6-2.6-2-1.7 2.6-.3zM40 8l.7 1.6 1.7.2-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.2z" fill="#ffd54a"/><circle cx="8" cy="56" r="5" fill="#fff" stroke="${INKF}" stroke-width="2"/><circle cx="62" cy="56" r="5" fill="#fff" stroke="${INKF}" stroke-width="2"/></svg>`,
  whale: `<svg viewBox="0 0 96 96"><path d="M96 10C60 6 26 22 22 48c-4 26 30 42 74 38z" fill="#5a7bff" stroke="${INKF}" stroke-width="3" stroke-linejoin="round"/><path d="M28 40q14 6 4 18q-12-8-4-18z" fill="#1b1440" stroke="${INKF}" stroke-width="2.6"/><path d="M30 42l4 3M29 48l5 0M30 54l4-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="52" cy="30" r="5" fill="#fff" stroke="${INKF}" stroke-width="2.2"/><circle cx="51" cy="30" r="2.4" fill="${INKF}"/><path d="M40 70q20 10 50 4" fill="none" stroke="#cfe3ff" stroke-width="3"/><path d="M60 14q4-8 0-12M66 14q6-6 8-12" stroke="#8ff0ff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
};
// Fénix (15 nov 2026, pedido del usuario): nunca se ve; solo su fuego. Su icono (barra de vida, Tu camino, ventanas)
// es una llama.
const FIRE_SVG = `<svg viewBox="0 0 40 48"><path d="M20 2c2 8 10 10 13 18 2-6 1-10 0-12 5 5 7 14 5 23-2 10-9 15-18 15S4 41 2 32C0 24 3 17 7 13c0 5 2 8 4 9-1-8 3-15 9-20z" fill="#ff6a3d" stroke="${INKF}" stroke-width="2.4" stroke-linejoin="round" class="f1"/><path class="f2" d="M20 13c2 6 8 9 9 17 1 8-4 13-9 13s-10-4-9-11c1-5 4-8 5-11 1 3 2 4 3 5-1-5 0-9 1-13z" fill="#ff9a3d"/><path class="f3" d="M20 25c2 4 5 6 5 11 0 4-2 6-5 6s-5-2-5-5c0-3 3-6 5-12z" fill="#ffc83d"/><path class="f4" d="M20 33c1 2 2.5 3 2.5 5a2.5 2.5 0 0 1-5 0c0-2 1.5-3 2.5-5z" fill="#fff1a0"/></svg>`;
const FIRE_ICO = () => FIRE_SVG;
// Ilusionista (15 nov 2026): tampoco se ve; su icono son los brillitos que lanza (estrellas de cuatro picos).
const star4 = (x, y, r, fill, w = 2.2) => `<path d="M${x} ${y - r}C${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}C${x + r * 0.16} ${y + r * 0.16} ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}C${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}C${x - r * 0.16} ${y - r * 0.16} ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}z" fill="${fill}" stroke="${INKF}" stroke-width="${w}" stroke-linejoin="round"/>`;
export const SPARK_SVG = `<svg viewBox="0 0 40 40">${star4(17, 22, 14, '#ffd54a')}${star4(31, 9, 7, '#7fa4ff', 1.8)}${star4(32, 30, 5, '#ff8fd8', 1.6)}<path d="M13 17l2 2" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
// Icono del Kraken (barra de vida, Tu camino, ventanas, cofre): una mancha de tinta con chorros (15 nov 2026, pedido
// del usuario: antes era la punta de un tentáculo).
const KRAKEN_ICO = (w = 32) => `<svg viewBox="0 0 40 40" width="${w}" height="${w}"><path d="M20 3.5c7.5 0 13.5 4.6 13.2 11.6-.2 5-3 8.2-6.2 9.6v6.3a2.6 2.6 0 0 1-5.2 0v-4.8c-.6.1-1.2.1-1.8.1v8.2a3 3 0 0 1-6 0v-9.6C10 23.2 6.6 19.6 6.8 14 7 7.6 12.6 3.5 20 3.5z" fill="#1f1438" stroke="${INKF}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="35.4" cy="7.6" r="2" fill="#1f1438"/><circle cx="4.6" cy="25.4" r="1.7" fill="#1f1438"/><circle cx="35.6" cy="22.6" r="1.3" fill="#1f1438"/><ellipse cx="15.6" cy="11.4" rx="5.4" ry="3.8" fill="#4a2f80"/><path d="M11.4 12.2q1.6-4.4 6.6-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
// Icono de la Ballena (15 nov 2026, pedido del usuario: «como aire»): una nube verde de soplido con sus rayitas.
const WHALE_ICO = () => { const C = [[22, 22, 9], [14, 25, 7], [30, 26, 6.5], [21, 30, 6]]; return `<svg viewBox="0 0 40 40">${C.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="${INKF}"/>`).join('')}${C.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8ee07a"/>`).join('')}<circle cx="19" cy="19" r="3.4" fill="#c8f5b8"/><path d="M3 12q4-2 7 0M2 19q3-1.6 5 0M33 8q3 1 4 4" stroke="${INKF}" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="26" cy="27" r="1.6" fill="#4caf50"/><circle cx="15" cy="27" r="1.2" fill="#4caf50"/></svg>`; };
// Icono de la Medusa de plasma (16 nov 2026; el usuario: «no le pongas medusa, pon un rayo»): rayo cian con chispitas.
const MEDUSA_ICO = () => `<svg viewBox="0 0 40 40"><path d="M24 2 8 22h10l-4 16 18-22H21l5-14z" fill="#5ff0ff" stroke="${INKF}" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 6 13 18" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/><path d="M5 9l3 2M33 28l3 1M6 30l3-2" stroke="#fff36b" stroke-width="2.4" stroke-linecap="round"/><circle cx="35" cy="9" r="1.8" fill="#fff36b"/></svg>`;
// Icono del Reloj del vacío (16 nov 2026): reloj lila con sus manecillas y flechita de rebobinar.
const CLOCK_ICO = () => `<svg viewBox="0 0 40 40"><circle cx="20" cy="21" r="15" fill="#e9dcff" stroke="${INKF}" stroke-width="2.4"/><path d="M20 21V12M20 21l6 4" stroke="${INKF}" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="21" r="1.8" fill="${INKF}"/><path d="M6 9l3 6 5-4" fill="#b98cff" stroke="${INKF}" stroke-width="2" stroke-linejoin="round"/><path d="M14 4h12" stroke="${INKF}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
// Icono del Viento solar (17 nov 2026): remolino blanco con chispas doradas (el usuario escogió el remolino y las
// chispas del viento solar, sin el sol de la esquina).
const WIND_ICO = () => `<svg viewBox="0 0 40 40"><g fill="none" stroke-linecap="round"><path d="M20 21m-14 0a14 14 0 1 1 7.4 12.4" stroke="${INKF}" stroke-width="6.4"/><path d="M20 21m-14 0a14 14 0 1 1 7.4 12.4" stroke="#fff" stroke-width="3.4"/><path d="M20 21m-8 0a8 8 0 1 1 4.2 7" stroke="${INKF}" stroke-width="6"/><path d="M20 21m-8 0a8 8 0 1 1 4.2 7" stroke="#ffe08a" stroke-width="3"/><path d="M20 21m-2.6 0a2.6 2.6 0 1 1 1.4 2.3" stroke="${INKF}" stroke-width="3"/></g>${star4(34, 7, 4.6, '#ffd54a', 1.6)}${star4(5, 33, 3.6, '#ffb347', 1.4)}<circle cx="35" cy="31" r="2" fill="#ffd54a" stroke="${INKF}" stroke-width="1.2"/><circle cx="6" cy="9" r="1.6" fill="#ffd54a"/></svg>`;
// Brazo de la Mano alien (lo que sale por el mazo): la palma con sus 3 dedos a la izquierda y el brazo largo a la
// derecha (se gira para salir de abajo o del lado).
const ALIEN_ARM = `<svg class="ah-arm" viewBox="0 0 240 44" aria-hidden="true"><rect x="20" y="13" width="232" height="18" rx="9" fill="#57d36b" stroke="${INKF}" stroke-width="3"/><circle cx="90" cy="22" r="3" fill="#2fa84a"/><circle cx="150" cy="18" r="2.4" fill="#2fa84a"/><circle cx="196" cy="25" r="2.8" fill="#2fa84a"/><g class="ah-fing"><path d="M18 18 4 6M14 22H1M18 26 4 38" stroke="${INKF}" stroke-width="9" stroke-linecap="round"/><path d="M18 18 4 6M14 22H1M18 26 4 38" stroke="#6be07c" stroke-width="4.5" stroke-linecap="round"/><circle cx="4" cy="6" r="4.5" fill="#9cf0a8" stroke="${INKF}" stroke-width="2.2"/><circle cx="2" cy="22" r="4.5" fill="#9cf0a8" stroke="${INKF}" stroke-width="2.2"/><circle cx="4" cy="38" r="4.5" fill="#9cf0a8" stroke="${INKF}" stroke-width="2.2"/></g><circle cx="22" cy="22" r="12" fill="#6be07c" stroke="${INKF}" stroke-width="3"/><path d="M15 17q4-4 9-3" stroke="#c4f7c0" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
// Icono de la Mano alien (19 nov 2026): mano verde de tres dedos con puntas redondas, como la que sale por el mazo.
export const HAND_SVG = `<svg viewBox="0 0 40 40"><path d="M15 37V27M20 23l-1-16M24 23l6-13M14 25 6 12" stroke="${INKF}" stroke-width="8.6" stroke-linecap="round"/><path d="M20 23l-1-16M24 23l6-13M14 25 6 12" stroke="#7ee08a" stroke-width="4.4" stroke-linecap="round"/><path d="M15 38V28" stroke="#57d36b" stroke-width="5" stroke-linecap="round"/><circle cx="19" cy="25" r="8.6" fill="#7ee08a" stroke="${INKF}" stroke-width="2.6"/><circle cx="19" cy="6.5" r="3.6" fill="#c4f7c0" stroke="${INKF}" stroke-width="2"/><circle cx="30.4" cy="9.4" r="3.6" fill="#c4f7c0" stroke="${INKF}" stroke-width="2"/><circle cx="5.6" cy="11.4" r="3.6" fill="#c4f7c0" stroke="${INKF}" stroke-width="2"/><circle cx="21" cy="25" r="2.2" fill="#3fb256"/><path d="M14 21q2-3 5-3" stroke="#d8fbd2" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const HAND_ICO = () => HAND_SVG;
export const FOE_ICON = { fenix: FIRE_ICO, ilus: () => SPARK_SVG, medusa: MEDUSA_ICO, kraken: () => KRAKEN_ICO(), whale: WHALE_ICO, clock: CLOCK_ICO, wind: WIND_ICO, hand: HAND_ICO };
export const FOE_NAME = { fenix: 'Fénix estelar', ilus: 'el Ilusionista', medusa: 'la Medusa de plasma', kraken: 'el Kraken', whale: 'la Ballena glotona', clock: 'el Reloj del vacío', wind: 'el Viento solar', hand: 'la Mano alien' };
export const FOE_TITLE = { fenix: 'Fénix estelar', ilus: 'El Ilusionista', medusa: 'Medusa de plasma', kraken: 'Kraken', whale: 'Ballena glotona', clock: 'Reloj del vacío', wind: 'Viento solar', hand: 'Mano alien' };
export const FOE_TEXT = {
  fenix: ['Nunca lo ves: solo su fuego.', 'Cuando <b>tus cartas tiemblan</b>, cae <b>fuego</b> sobre las libres, pero <b>las puedes seguir jugando</b>. El fuego se mueve y deja ver su número <b>por partes</b>. Con <b>racha de 5</b> el fuego baja un turno y ves el número.'],
  ilus: ['Nunca lo ves: solo su magia.', 'Cuando <b>todas tus cartas boca arriba tiemblan</b>, en tu siguiente turno <b>cambian de número</b>, como por magia. Juega antes las que te sirven.'],
  medusa: ['Nunca la ves: solo sus chispas.', 'Cuando <b>tus cartas tiemblan</b>, pone <b>chispas</b> en algunas. Una carta con chispas solo entra encima de una de su <b>mismo color</b>: roja con roja, negra con negra. Jugarla la <b>descarga</b>. Con <b>4 cartas seguidas</b> se apaga una. Si robas 3 veces, la corriente <b>brinca</b> a otra carta.'],
  clock: ['Nunca lo ves: solo su tiempo.', 'Cuando <b>tu descarte tiembla</b>, <b>rebobina</b>: tus últimas cartas regresan a su lugar <b>congeladas</b> 3 turnos. Si lo último fue robar, la carta robada <b>sube encima de una carta</b> de la mesa, congelada. Con <b>4 cartas seguidas</b> (5 cuando vuelve más fuerte; el comodín cuenta) tu descarte queda <b>sellado</b>: si ataca, se le traba la cinta y pierde vida. Mientras esté, <b>no puedes deshacer</b>.'],
  kraken: ['Nunca lo ves: solo su tinta.', 'Cuando <b>tus cartas tiemblan</b>, salpica <b>tinta</b> en varias cartas y las <b>bloquea</b>: no se juegan hasta que estén <b>limpias</b>. Con <b>3 cartas seguidas</b> se lava una mancha. Si robas 3 veces con tinta en la mesa, da un <b>manotazo</b>: revuelve las cartas y limpia la mitad de la tinta.'],
  wind: ['Nunca lo ves: solo su soplo.', 'Cuando <b>tu descarte tiembla</b> y tienes jugada, sopla y se lleva cartas de tu <b>descarte</b>. Si se lleva <b>una</b>, se va al <b>fondo del mazo</b>. Si se lleva <b>más</b>, la de arriba <b>se pierde en el espacio</b> y las demás van al fondo. Con <b>3 cartas seguidas</b> (el comodín cuenta) tu descarte <b>pesa</b>: sopla, no se lleva nada y pierde vida.'],
  hand: ['Solo ves su mano cuando sale.', 'Cuando <b>tu mazo tiembla</b>, sale una <b>mano</b> y se lleva cartas de <b>arriba de tu mazo</b>. Con <b>5 cartas seguidas</b> sin robar (el comodín cuenta) te las <b>regresa</b> y pierde vida. Pero si <b>robas 2 veces</b> mientras las tiene, las <b>avienta al espacio</b>.'],
  whale: ['Nunca la ves: solo su aire.', 'Cuando <b>tus cartas tiemblan</b>, <b>jala</b> cartas volteadas a su panza y <b>3 turnos</b> después las <b>escupe encima</b> de otras: las de abajo quedan tapadas hasta que juegues las escupidas. Para ganar no se puede quedar con ninguna.'],
};
export const FOE_BTN = { fenix: 'orange', ilus: 'blue', medusa: 'cyan', kraken: 'purple', whale: 'green', clock: 'lilac', wind: 'amber', hand: 'lime' };
// Jefes que no se ven en el tablero (solo lo que hacen): no ocupan la orilla.
const FOE_HIDDEN = ['fenix', 'ilus', 'medusa', 'kraken', 'whale', 'clock', 'wind', 'hand'];
export const FOE_ALL = '<span class="fa-bar" aria-hidden="true"><b></b></span><span>Cada carta que juegas en <b>racha</b> le baja vida. Si se la acabas, se va y te deja un <b>premio más grande</b>.</span>';
// Lo que el jefe le hace al tablero no se deshace (lo de antes tampoco).
// La ayuda que sirve contra cada uno, en su ventana: el reloj de arena los detiene.
const FOE_LOCK = 'Lo que hizo el jefe no se puede deshacer';
// Medusa: rayo en zigzag de (x1, y1) a (x2, y2); se mueve más en medio que en las puntas.
const zigPath = (x1, y1, x2, y2, n = 8, j = 10) => {
  const nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1;
  let d = `M${x1.toFixed(1)} ${y1.toFixed(1)}`;
  for (let i = 1; i < n; i++) {
    const k = i / n, o = (Math.random() - 0.5) * 2 * j * Math.sin(k * Math.PI);
    d += `L${(x1 + (x2 - x1) * k + (nx / L) * o).toFixed(1)} ${(y1 + (y2 - y1) * k + (ny / L) * o).toFixed(1)}`;
  }
  return `${d}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
};
// Un punto de la orilla de la carta (viewBox de 100 × 140; t de 0 a 1 le da la vuelta).
const zapEdge = (t) => {
  let d = (((t % 1) + 1) % 1) * 480;
  if (d < 100) return [d, 0];
  if ((d -= 100) < 140) return [100, d];
  if ((d -= 140) < 100) return [100 - d, 140];
  return [0, 140 - (d - 100)];
};
const foeLock = (ev) => !!(ev?.boss && (ev.boss.ash || ev.boss.ilus || ev.boss.ink || ev.boss.slam || ev.boss.eat || ev.boss.spit || ev.boss.zap || ev.boss.hop || ev.boss.rewind || ev.boss.crash || ev.boss.raise != null || ev.boss.gust || ev.boss.hold || ev.boss.grab || ev.boss.back || ev.boss.drop));

// Tinta del Kraken (15 nov 2026, el usuario escogió la «mancha B» de dev/kraken-tinta.html): una mancha que tapa la
// carta (y su número) con chorros que nacen dentro de ella, se angostan y terminan en gota; gotas que caen sin parar y
// salpicaduras alrededor. La forma cambia con la carta.
const INK = '#1f1438';
const f1 = (v) => v.toFixed(1);
const inkRnd = (id) => (k) => { const v = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const inkDrip = (x, y0, len, w) => `M${f1(x - w * 1.7)} ${f1(y0)}C${f1(x - w * 1.7)} ${f1(y0 + len * 0.35)} ${f1(x - w)} ${f1(y0 + len * 0.5)} ${f1(x - w)} ${f1(y0 + len)}a${f1(w)} ${f1(w)} 0 0 0 ${f1(2 * w)} 0C${f1(x + w)} ${f1(y0 + len * 0.5)} ${f1(x + w * 1.7)} ${f1(y0 + len * 0.35)} ${f1(x + w * 1.7)} ${f1(y0)}Z`;
function inkSVG(id) {
  const rnd = inkRnd(id), n = 14, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 38 + rnd(i) * 9 + (i % 2 ? 4.5 : 0);
    pts.push([50 + Math.cos(a) * r * 1.15, 62 + Math.sin(a) * r * 1.4]);
  }
  const mid = (p, q) => `${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`;
  let blob = `M${mid(pts[n - 1], pts[0])}`;
  pts.forEach((p, i) => (blob += `Q${f1(p[0])} ${f1(p[1])} ${mid(p, pts[(i + 1) % n])}`));
  let drips = '', dots = '';
  for (let j = 0; j < 5; j++) {
    const x = 14 + j * 18 + rnd(20 + j) * 6, w = 3 + rnd(40 + j) * 3.5, len = 30 + rnd(30 + j) * 45;
    drips += `<path class="drip" style="--d:${f1(-rnd(5 + j) * 2)}s" d="${inkDrip(x, 80, len, w)}" fill="${INK}"/><circle class="drop" style="animation-delay:${f1(-rnd(50 + j) * 2.2)}s" cx="${f1(x)}" cy="${f1(80 + len + w * 2.4)}" r="${f1(w * 0.85)}" fill="${INK}"/>`;
  }
  for (let j = 0; j < 6; j++) {
    const a = rnd(60 + j) * Math.PI * 2, r = 50 + rnd(70 + j) * 10;
    dots += `<circle cx="${f1(50 + Math.cos(a) * r)}" cy="${f1(64 + Math.sin(a) * r * 1.3)}" r="${f1(2 + rnd(80 + j) * 3)}" fill="${INK}"/>`;
  }
  return `<svg viewBox="0 0 100 140" preserveAspectRatio="none">${dots}${drips}<path d="${blob}Z" fill="${INK}"/><ellipse cx="38" cy="44" rx="20" ry="15" fill="#3b2468" opacity=".75"/><path d="M26 40q8-14 24-15" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/><circle cx="24" cy="52" r="2.6" fill="#fff" opacity=".5"/></svg>`;
}
const INK_BALL = `<svg viewBox="0 0 40 40"><path d="M20 3c9 0 17 7 17 17s-8 17-17 17S3 30 3 20 11 3 20 3z" fill="${INK}" stroke="#120a24" stroke-width="2"/><ellipse cx="14" cy="13" rx="6" ry="4" fill="#6a4aa6"/></svg>`;
const SPONGE = `<svg viewBox="0 0 40 28"><rect x="2" y="2" width="36" height="24" rx="7" fill="#ffd54a" stroke="${INKF}" stroke-width="2.5"/><circle cx="12" cy="11" r="2.5" fill="#e8a91a"/><circle cx="25" cy="17" r="3" fill="#e8a91a"/><circle cx="30" cy="9" r="2" fill="#e8a91a"/></svg>`;
const SQUEEGEE = `<svg viewBox="0 0 80 30"><rect x="34" y="0" width="12" height="16" rx="3" fill="#ff8a3d" stroke="${INKF}" stroke-width="2.5"/><rect x="2" y="14" width="76" height="8" rx="3" fill="#9aa3c7" stroke="${INKF}" stroke-width="2.5"/><rect x="4" y="21" width="72" height="6" rx="2" fill="#2f2a4a"/></svg>`;
// Tentáculo del manotazo (15 nov 2026, el usuario: «el dibujo del tentáculo está perfecto»): su línea es una curva
// (bezier de 4 puntos) que cambia de pose; grueso en la base y fino en la punta, panza rosa y chupones. sw = grueso.
const bez = (P, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
function tentPath(P, sw, wob, ph) {
  const n = 60, C = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = bez(P, Math.max(0, t - 0.01)), b = bez(P, Math.min(1, t + 0.01)), [x, y] = bez(P, t), tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1, nx = -ty / m, ny = tx / m;
    const hw = (sw / 2) * (1 - 0.82 * t ** 1.2), o = wob * sw * 0.5 * Math.sin(t * 9 - ph) * t;
    C.push([x + nx * o, y + ny * o, nx, ny, hw]);
  }
  const side = (k) => C.map(([x, y, nx, ny, hw]) => `${f1(x + nx * hw * k)} ${f1(y + ny * hw * k)}`);
  const [tx, ty, tnx, tny, thw] = C[n], end = `Q${f1(tx + tny * thw * 2.4)} ${f1(ty - tnx * thw * 2.4)} `;
  let rim = '', hole = '';
  const ring = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0`;
  for (let i = 4; i < n - 2; i += 4) {
    const [x, y, nx, ny, hw] = C[i], sx = x - nx * hw * 0.5, sy = y - ny * hw * 0.5;
    rim += ring(sx, sy, hw * 0.42);
    hole += ring(sx, sy, hw * 0.18);
  }
  return `<path d="M${side(1).join('L')}${end}${side(-1).reverse().join('L')}Z" fill="#b65ccc" stroke="${INKF}" stroke-width="3" stroke-linejoin="round"/><path d="M${side(-0.05).join('L')}${end}${side(-0.9).reverse().join('L')}Z" fill="#f79cc8"/><path d="M${side(0.5).slice(0, -4).join('L')}" stroke="#e3a2f2" stroke-width="${f1(sw * 0.1)}" fill="none" stroke-linecap="round"/><path d="${rim}" fill="#ffd0e4" stroke="#a2367f" stroke-width="1.4"/><path d="${hole}" fill="#e27aae"/>`;
}
// Poses del manotazo en una mesa de 334 de ancho con las cartas de enfrente a la altura 159 (se escalan a la de verdad):
// escondido arriba a la derecha, levantado, golpe y rebote.
const SLAM_POSE = {
  hide: [[360, -150], [330, -110], [300, -90], [280, -120]],
  up: [[360, -40], [250, 40], [170, -10], [215, 45]],
  hit: [[360, -40], [300, 80], [180, 170], [60, 150]],
  rest: [[360, -40], [300, 70], [190, 150], [80, 140]],
};

// Ventana con el formato de las cartas (11 nov 2026): dibujo a la izquierda y, al lado, su nombre y su texto.
const tipCard = (pic, name, text, cls = '') => `<div class="tip-card"><span class="tip-pic${cls}">${pic}</span><p><b>${name}</b>${text}</p></div>`;
const helpPic = (back) => `<span class="help-tip-card" style="background-image:${cardBackURL(back)}"></span>`;
// Ventanas de presentación de las mesas, del escudo y de ver cartas (la primera vez que salen).
export const TABLE_INTRO = {
  // Mismo formato que las cartas: su icono (el de Tu camino; la nave, su nave), su nombre y su texto; la ayuda abajo.
  // body es un getter: el icono viene de dev.js (ART).
  ...Object.fromEntries(Object.entries(TABLE_TEXT).map(([k, [a, b]]) => [k, { title: `Nuevo: ${TABLE_NAME[k].toLowerCase()}`, color: 'blue', get body() { return tipCard(k === 'nave' ? icon('nave') : k === 'astro' ? icon('astronauta') : ART.tableIcon(k), TABLE_NAME[k], `${a} ${b}`, ' tip-ico') + (TABLE_HELP[k] || ''); } }])),
  // Mini guía de ayudas (11 nov 2026, pedido del usuario): una vez, en el nivel 2. Qué son, cuáles hay y dónde están.
  ayudas: { title: 'Nuevo: ayudas', color: 'blue', get body() { return `${tipCard(icon('ayudas'), 'Ayudas', 'Cartas que te sacan de apuros. Están en el <b>botón dorado</b> de abajo: toca una para usarla y abajo de cada una compras <b>+1</b>.', ' tip-ico')}<div class="help-list">${[['comodin', '<b>Comodín:</b> vale cualquier número.'], ['hreloj', '<b>Reloj de arena:</b> congela 3 turnos todo lo que cuenta.'], ['hver', '<b>Ver cartas:</b> voltea las cartas tapadas unos segundos.'], ['hllave', '<b>Llave maestra:</b> abre todos los candados y cortinas.']].map(([b, t]) => helpTip(b, t, true)).join('')}</div><p class="note">Solo salen las que sirven en cada nivel.</p>`; } },
  // Ver cartas: una vez, en un tablero grande.
  ver: { title: 'Ayuda: ver cartas', color: 'blue', body: tipCard(helpPic('hver'), 'Ver cartas', 'Voltea todas las cartas del tablero unos segundos. En tableros grandes como este te ayuda a planear.', ' tip-help') },
  escudo: { title: 'Nuevo: escudo', color: 'blue', body: tipCard(helpPic('hescudo'), 'Escudo', 'La <b>nave ladrona</b> ya no te roba en <b>todo el nivel</b>. Lo compras en tus ayudas, como las demás.', ' tip-help') },
};
// La ayuda de una carta en su ventana (TIP_HELP), una sola vez por ayuda.
function tipHelp(m) {
  const h = TIP_HELP[m], key = h && `ayuda-${h[0]}`;
  if (!h || save.seen[key]) return '';
  save.seen[key] = true;
  persist();
  return helpTip(h[1], h[2], true);
}
// Camaleón: carita de dos puntitos y una sonrisa chiquita (sutil de carta normal; sobre el comodín, cuando se convierte).
const CHAM_FACE = (cls) => `<span class="${cls}"><i></i><i></i><b></b></span>`;
// Giro equivalente entre -90° y 90° (una carta girada 180° se ve igual, pero derecha).
const upright = (r) => {
  let x = ((r % 360) + 360) % 360;
  if (x > 180) x -= 360;
  return x > 90 ? x - 180 : x < -90 ? x + 180 : x;
};
// El 6 y el 9 llevan rayita abajo: con las cartas giradas se confundían.
const SIXNINE = (r) => (r === '6' || r === '9' ? ' uline' : '');
const UL = (r) => (SIXNINE(r) ? ' class="uline"' : '');
// Boleto partido: recorte en zigzag por la línea picada. keep = mitad que se ve (1 = la de abajo, 2 = la de arriba;
// igual que s.cut: 1 = ya se jugó la de arriba). open de 0 (solo esa mitad) a 1 (la carta entera), para animarlo.
function tearClip(keep, open = 0) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const y = 50 + (i % 2 ? 3 : -3);
    pts.push(`${(-8 + i * 11.6).toFixed(1)}% ${keep === 1 ? y - open * 60 : y + open * 60}%`);
  }
  // Un poco más ancho que la carta: así no se recorta su sombra.
  return `polygon(${keep === 1 ? `${pts.join(',')}, 108% 115%, -8% 115%` : `-8% -8%, 108% -8%, ${pts.reverse().join(',')}`})`;
}
// Dominó: con el número de la cadena abajo en la mitad de las cartas.
const dmFlip = (c) => c.id % 2 === 1;
// Boleto triple: franja de la carta que se ve (de y0 a y1, en %), con zigzag arriba y/o abajo. Siempre 22 puntos, para
// poder animar de un talón a la carta entera.
function band(y0, y1, zt, zb) {
  const pts = [];
  for (let i = 0; i <= 10; i++) pts.push(`${(-8 + i * 11.6).toFixed(1)}% ${(y0 + (zt ? (i % 2 ? 2.5 : -2.5) : 0)).toFixed(1)}%`);
  for (let i = 10; i >= 0; i--) pts.push(`${(-8 + i * 11.6).toFixed(1)}% ${(y1 + (zb ? (i % 2 ? 2.5 : -2.5) : 0)).toFixed(1)}%`);
  return `polygon(${pts.join(',')})`;
}
const T3 = 100 / 3;
const FULL_BAND = band(-8, 108, false, false);
// Un talón solo (0 arriba, 1 en medio, 2 abajo).
const stubClip = (k) => band(k ? k * T3 : -8, k < 2 ? (k + 1) * T3 : 108, k > 0, k < 2);
// Lo que queda del boleto con los talones m ya jugados (bits: 1 arriba, 2 en medio, 4 abajo).
function triClip(m) {
  const left = [0, 1, 2].filter((k) => !(m & (1 << k)));
  if (!m || !left.length) return '';
  const lo = left[0], hi = left[left.length - 1];
  return band(lo ? lo * T3 : -8, hi < 2 ? (hi + 1) * T3 : 108, lo > 0, hi < 2);
}
const LIVE_DIR = {
  up: '<svg viewBox="0 0 24 24"><path d="M12 20V5M5 11.5 12 4.5l7 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 4v15M5 12.5l7 7 7-7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
// Reverso. La cortina es un telón de verdad (dos cortinas y su galería) que se recoge al abrirse.
// Cohete turbo: boca abajo (en el tablero o en el mazo) lleva el cohete al centro y la orilla naranja.
// Boleto partido: el reverso de siempre con la línea picada y las muescas del boleto.
// Candado: la orilla del color de su pareja y el candado al centro. La llave igual, con la llave al centro (16 nov
// 2026, el usuario: «que tenga el icono como las otras»; boca arriba sigue con su llave en la esquina).
const pairColor = (h) => `hsl(${h},75%,60%)`;
// 11 nov 2026: igual que el turbo, el rayo (morado), la constelación (dorada), el fantasma (lila) y la carta llave de
// las puertas (madera): la orilla de su color y su dibujo al centro. Así se reconocen boca abajo.
const BACK_MARK = (c) =>
  c.turbo ? ['#ff8a3d', 'tb-ico', icon('rocket')]
  : c.lock != null ? [pairColor(LOCK_HUES[c.lock]), 'lk-ico', lockIcon(LOCK_HUES[c.lock])]
  : c.key != null ? [pairColor(LOCK_HUES[c.key]), 'lk-ico', keyIcon(LOCK_HUES[c.key])]
  : c.bolt ? ['#7a6ae8', 'tb-ico mk-bolt', icon('rayo')]
  : c.fire ? ['#ff6a3d', 'tb-ico mk-fire', icon('flame')]
  : c.magnet ? ['#ff5f7e', 'tb-ico mk-magnet', icon('iman')]
  : c.scope ? ['#8a7cf0', 'tb-ico mk-scope', icon('telescopio')]
  : c.lasso ? ['#c98a4b', 'tb-ico mk-lasso', icon('lazoVaquero')]
  : c.wand ? ['#a37bff', 'tb-ico mk-wand', icon('varitaEstrella')]
  : c.rainbow ? ['#5ab0ff', 'tb-ico mk-rainbow', icon('arcoiris')]
  : c.cst ? ['#ffc83d', 'tb-ico mk-cst', icon('star')]
  : c.ghost ? ['#b9aef0', 'tb-ico mk-ghost', icon('ghost')]
  : c.doorKey ? ['#c9893a', 'tb-ico mk-door', icon('llavePuerta')]
  // Espejo, eco, burbuja de racha y clon (21 nov 2026).
  : c.mirror ? ['#8fc6f0', 'tb-ico mk-mirror', icon('espejo')]
  : c.echo ? ['#5fd47a', 'tb-ico mk-echo', icon('eco')]
  : c.bubble ? ['#4fc3e8', 'tb-ico mk-bubble', icon('burbujaRacha')]
  : c.clone ? ['#5ff0ff', 'tb-ico mk-clone', icon('clon')]
  // Pintura (17 nov 2026): orilla rosa con la brocha al centro.
  : c.paint ? ['#ff5f7e', 'tb-ico mk-paint', PAINT_ICO]
  : null;
export const backHTML = (c) => {
  const m = BACK_MARK(c);
  return `<div class="face back${c.rainbow ? ' rb-back' : ''}"${m ? ` style="--back:${cardBackURL(undefined, m[0])}${c.lock != null || c.key != null ? `;--kh:${LOCK_HUES[c.lock ?? c.key]}` : ''}"` : ''}>${c.curtain != null ? '<i class="drape l"></i><i class="drape r"></i><i class="valance"></i>' : ''}${m ? `<span class="${m[1]}">${m[2]}</span>` : ''}${c.half != null ? '<i class="perf"></i>' : ''}${c.twin != null ? twinEye(c) : ''}</div>`;
};
const inner = (c) => `<div class="inner">${faceHTML(c)}${backHTML(c)}</div>`;
// Marcas que se ven aunque la carta esté boca abajo, para poder planear.
// Grúa de feria (13 nov 2026, el usuario escogió la grúa en lugar del portal): la garra de cada columna.
// Lo que tarda la garra en bajar, agarrar y subir (g-claw-grab en el CSS).
const CLAW_MS = 700;
const CLAW_FRONT = `<i class="g-claw"><svg viewBox="0 0 60 64"><path d="M30 -60V14" stroke="#2a1f5c" stroke-width="3"/><rect x="17" y="10" width="26" height="14" rx="4" fill="#ffc83d" stroke="#2a1f5c" stroke-width="2.6"/><circle cx="30" cy="17" r="3" fill="#ff5f7e" stroke="#2a1f5c" stroke-width="1.6"/><g class="cl-l"><path d="M24 24Q12 34 15 50Q17 56 22 55" fill="none" stroke="#2a1f5c" stroke-width="7" stroke-linecap="round"/><path d="M24 24Q12 34 15 50Q17 56 22 55" fill="none" stroke="#c9d0ea" stroke-width="3.6" stroke-linecap="round"/></g></svg></i>`;
// 14 nov 2026 (el usuario: más realismo): la pinza derecha va aparte, detrás de la carta que agarra (z-index en el CSS).
// Es la izquierda en espejo (la de antes, girada con CSS, quedaba encimada en la izquierda y no se veía).
const CLAW = `<i class="g-claw rear"><svg viewBox="0 0 60 64"><g transform="translate(60 0) scale(-1 1)"><g class="cl-l"><path d="M24 24Q12 34 15 50Q17 56 22 55" fill="none" stroke="#2a1f5c" stroke-width="7" stroke-linecap="round"/><path d="M24 24Q12 34 15 50Q17 56 22 55" fill="none" stroke="#c9d0ea" stroke-width="3.6" stroke-linecap="round"/></g></g></svg></i>${CLAW_FRONT}`;
// Pintura (17 nov 2026; el usuario pidió un bote en vez de la brocha): el bote de pintura (en la esquina boca arriba y al
// centro boca abajo). La brocha que pinta la carta extra va aparte (PAINT_BRUSH).
const PAINT_ICO = '<svg class="ico" viewBox="0 0 32 32"><path d="M7 12h18l-2.4 15a3 3 0 0 1-3 2.6h-7.2a3 3 0 0 1-3-2.6z" fill="#e9e3ff" stroke="#2a1f5c" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 9a7 3 0 0 0 14 0" fill="none" stroke="#2a1f5c" stroke-width="2"/><ellipse cx="16" cy="12" rx="9" ry="3.2" fill="#ff5f7e" stroke="#2a1f5c" stroke-width="2.2"/><path d="M11 14q1 5-1 8M20 14q1.5 3 0 5" stroke="#ff5f7e" stroke-width="2.6" stroke-linecap="round"/><path d="M9 11c0-6 14-6 14 0" fill="none" stroke="#2a1f5c" stroke-width="1.8"/></svg>';
// Planetas en órbita (17 nov 2026; rehechos el mismo día: el anillo se veía chueco). El anillo va en dos mitades: la de
// atrás antes del planeta y la de enfrente después, las dos en el mismo grupo girado.
const RING = (front, col) => `<g transform="rotate(-16 30 30)">${[[6.2, '#2a1f5c'], [2.8, col]].map(([w, c]) => `<path d="${front ? 'M2 30a28 8 0 0 0 56 0' : 'M2 30a28 8 0 0 1 56 0'}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('')}</g>`;
const PLANET_SVG = [
  `<svg viewBox="0 0 60 60" overflow="visible">${RING(0, '#ffd54a')}<circle cx="30" cy="30" r="18" fill="#ff8aa6" stroke="#2a1f5c" stroke-width="2.6"/><path d="M15 25q15 5 30-2" fill="none" stroke="#ffc0cf" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="22" r="3.6" fill="#fff" opacity=".55"/>${RING(1, '#ffd54a')}</svg>`,
  '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="22" fill="#7fd8ff" stroke="#2a1f5c" stroke-width="2.8"/><path d="M13 23c6 2 9-2 15 0s7 5 14 3M11 36c8-2 11 4 19 2s9-6 17-2" fill="none" stroke="#c9f0ff" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="39" r="4" fill="#4aa8de"/><circle cx="22" cy="20" r="4.5" fill="#fff" opacity=".55"/></svg>',
  '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="22" fill="#9be08a" stroke="#2a1f5c" stroke-width="2.8"/><path d="M14 30c4-6 10-4 13-8s9-3 12 1M20 42c4-3 9-1 13-4" fill="none" stroke="#5fb85a" stroke-width="3.4" stroke-linecap="round"/><circle cx="40" cy="36" r="3.5" fill="#5fb85a"/><circle cx="22" cy="20" r="4.5" fill="#fff" opacity=".55"/></svg>',
];
// Franjas de pintura en el descarte (la carta pintura pinta 1 y cada una de su color, otra).
const PAINT_BANDS = 4;
const PAINT_BRUSH = '<svg viewBox="0 0 40 64"><rect x="15" y="0" width="10" height="30" rx="4" fill="#c98a4a" stroke="#2a1f5c" stroke-width="2.4"/><rect x="11" y="28" width="18" height="8" rx="2" fill="#c9d0ea" stroke="#2a1f5c" stroke-width="2.2"/><path d="M10 36h20l2 18c-2 6-22 6-24 0z" fill="var(--pc,#ff5f7e)" stroke="#2a1f5c" stroke-width="2.4" stroke-linejoin="round"/></svg>';
// Candado de palo (17 nov 2026, pedido del usuario): un candado con la forma del palo y abajo SL_NEED palitos que se
// prenden con cada carta de ese palo que juegas (se ve boca arriba o boca abajo, para planear).
const SL_COL = ['#3d3470', '#ff4f74', '#ff4f74', '#3d3470'];
export const slSVG = (k) => `<svg viewBox="0 0 40 46"><path d="M12 19v-7a8 8 0 0 1 16 0v7" fill="none" stroke="#2a1f5c" stroke-width="6"/><path d="M12 19v-7a8 8 0 0 1 16 0v7" fill="none" stroke="#ffd54a" stroke-width="2.6"/><g transform="translate(3 13) scale(1.42)"><path d="${SUIT_PATH[SUITS[k]]}" fill="${SL_COL[k]}" stroke="#2a1f5c" stroke-width="1.5" stroke-linejoin="round"/></g><circle cx="20" cy="28" r="2.6" fill="${k === 1 || k === 2 ? '#2a1f5c' : '#ffd54a'}"/><path d="M20 29v5" stroke="${k === 1 || k === 2 ? '#2a1f5c' : '#ffd54a'}" stroke-width="2.6" stroke-linecap="round"/></svg>`;
// 17 nov 2026 (el usuario): ya no lleva palitos; la carta va boca abajo y encadenada (3 cadenas en X y en medio), con el
// candadito de su palo donde se cruzan. Cada carta de ese palo que juegas rompe una; sin cadenas, el candado se va y la
// carta se voltea. Cuántas pide (SL_NEED) solo lo dice su ventana.
const chainLinks = (x1, y1, x2, y2, n) => {
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  let out = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, h = i % 2 ? 4.4 : 9.6;
    const link = (w, col) => `<rect x="-8.5" y="${-h / 2}" width="17" height="${h}" rx="${h / 2}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
    out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})">${link(4.8, '#2a1f5c')}${link(2.2, i % 2 ? '#9aa3c7' : '#dfe4f3')}</g>`;
  }
  return out;
};
const SL_CHAINS = [[-6, 14, 106, 126], [106, 14, -6, 126], [-8, 70, 108, 70]];
const SL_CHAIN_SVG = SL_CHAINS.map(([a, b, c, d], i) => `<g class="ch c${i}">${chainLinks(a, b, c, d, i === 2 ? 9 : 12)}</g>`);
export const slMark = (k, broken = 0) => `<span class="sl-ov s${k}"><svg class="sl-chains" viewBox="0 0 100 140" aria-hidden="true">${SL_CHAIN_SVG.map((g, i) => (i < broken ? g.replace('class="ch ', 'class="ch gone ') : g)).join('')}</svg><i class="sl-lock">${slSVG(k)}</i></span>`;
const marks = (c) =>
  (c.ice ? `<span class="ice-ov"><b></b></span>` : '') +
  (c.sl != null ? slMark(c.sl) : '') +
  (c.curtainKey != null ? `<span class="curtain-mark">${curtainIcon()}</span>` : '') +
  (c.wet ? '<span class="tide-ov"><i></i></span>' : '') +
  // Enredadera: la capa de hojas (se ve cuando la tapa) y el brote que se asoma cuando está por crecer aquí.
  // Carta dormida: gorro, zetas y cuántas cartas seguidas le faltan (se ve boca arriba o boca abajo).
  (c.sleep ? `<span class="sleep-ov"><i class="sl-cap">${icon('dormida')}</i><span class="zz"><i>z</i><i>z</i><i>z</i></span><b>${c.sleep}</b></span>` : '') +
  (c.vine != null ? `<span class="vine-ov">${vineSVG()}</span><span class="sprout">${sproutSVG()}</span>` : '') +
  // (11 nov 2026: la carta llave, el rayo y la constelación ya no llevan marca encima, que tapaba las de atrás: van en
  // su cara y en su reverso, como el turbo.)
  '';

// opts: onExit, onAbandon(gaveUp), onReplay, rachaRisk() → { n, pend } | null, raceRisk() → { step, total } | null, onWin(stars) → { coins, tickets, prev, gold, wild, chest }, onDone(res), onSave(state)?,
//       resume (estado guardado), saved (la partida se guarda al salir), tutorial, dev
//       meteor: la lluvia que caía al empezar (SHOWERS de meteor.js: la ficha de monedas lleva su ×N y su reloj)
//       event: { ico, table } = nivel del evento del mes (table = la mesa de su temática) (sin estrellas; perder gasta su boleto y no se reintenta)
export class Game {
  constructor(root, level, opts) {
    // Mesa enrollada: copia propia, porque sus tapas cambian si en la pantalla cabe más tira (scrollView).
    this.level = level.scroll === 'mesa' ? { ...level, cards: level.cards.map((c) => ({ ...c })) } : level;
    // Banda: copia propia de su lado (acostada o parada) y de los grupos, porque se escoge al acomodar (layout).
    if (level.belt) this.level = { ...this.level, belt: { ...level.belt }, groups: level.groups.slice() };
    level = this.level;
    this.opts = opts;
    this.info = worldInfo(level.world);
    // Ninguna carta de cabeza: girada media vuelta tiene la misma silueta (tapa lo mismo) y el número queda derecho.
    this.cards = level.cards.map((c) => ({ ...c, rot: upright(c.rot || 0), removed: false, el: null }));
    this.st = E.initState(level); // estado de reglas (js/engine.js): la única fuente de verdad
    this.history = []; // { t, before: estado anterior, ev: lo que pasó (para animar el deshacer), best, bonus }
    this.best = 0;
    this.bonus = 0;
    this.extras = 0;
    this.done = false;
    this.busy = true; // mientras hay una animación que bloquea (barajeo, carta regalo) no se puede tocar
    this.dealing = true; // durante el barajeo las cartas no se voltean
    this.modalOpen = false;
    if (opts.resume?.st) this.restore(opts.resume); // partidas guardadas con el formato viejo se empiezan de nuevo
    // Al seguir una partida guardada (15 nov 2026, el usuario) la ventana del jefe no vuelve a salir (las bombas y
    // cometas sí se vuelven a presentar).
    this.foeShown = !!opts.resume?.st;
    this.sync();

    this.el = this.build();
    // Arena de jefes (20 nov 2026): sin tienda ni +5 cartas; solo las ayudas que escogiste (opts.arena.onEnd).
    if (opts.arena) this.el.classList.add('arena-game');
    root.append(this.el);
    // Se vigila el propio tablero y no la ventana: en iOS, al girar, el aviso de la ventana llega con el tamaño viejo.
    this.wrapSize = '';
    this.resizer = new ResizeObserver(([e]) => {
      const size = `${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`;
      if (size === this.wrapSize) return;
      // Mesa enrollada: al girar, el teléfono pasa por tamaños intermedios; se acomoda con el tamaño final.
      if (this.level.scroll !== 'mesa' || !this.view) return this.layout();
      clearTimeout(this.layoutT);
      this.layoutT = setTimeout(() => this.layout(), 220);
    });
    this.resizer.observe(this.wrapEl);
    this.onKey = (e) => this.key(e);
    window.addEventListener('keydown', this.onKey);
    this.layout();
    this.cards.forEach((c) => !c.removed && this.makeCardEl(c));
    this.makeHole();
    this.makeFoe();
    this.makeRocks();
    this.makeMovers();
    this.makeDoors();
    this.makeBelt();
    this.renderPiles();
    this.updateCounts();
    this.showCombo();
    this.intro()
      .then(() => {
        if (this.done) return;
        this.dealing = false;
        this.refresh();
        return this.presentBombs();
      })
      .then(() => {
        if (this.done) return;
        this.busy = false;

        if (opts.tutorial) this.coach = new Coach(this);
        else this.tips();
      });
  }

  // Atajos de lectura del estado.
  get stock() {
    return this.st.stock;
  }
  get streak() {
    return this.st.streak;
  }
  get top() {
    return this.st.top;
  }
  sync() {
    this.cards.forEach((c, i) => (c.removed = this.st.rem[i]));
  }

  // La primera vez que aparece una mecánica se explica (solo en modo jugador; en dev se ve en la galería).
  tips() {
    // Arena de jefes (20 nov 2026, el usuario): entras directo a pelear, sin la ventana del jefe ni de cartas o mesas nuevas.
    if (this.opts.arena) return this.astroHello();
    // Jefe de constelación: su ventana sale siempre, al empezar el nivel (15 nov 2026, pedido del usuario; sin letrero
    // de entrada: nada lo tiene), pero no al seguir una partida guardada (foeShown). save.seen solo marca que ya lo conoces.
    const F = this.level.foe;
    if (F && !this.foeShown) {
      this.foeShown = true;
      save.seen[`jefe-${F.kind}`] = true;
      persist();
      this.modalOpen = true;
      return openModal({
        title: `Jefe: ${FOE_TITLE[F.kind]}`,
        // Cabecera del color del jefe (los que aún no tienen, rosa).
        color: HEADS[`foe-${F.kind}`] ? `foe-${F.kind}` : 'pink',
        body: tipCard(`<span class="foe-pic">${FOE_ICON[F.kind]()}</span>`, FOE_TITLE[F.kind], `${FOE_TEXT[F.kind][0]} ${FOE_TEXT[F.kind][1]}`, ' tip-ico') + `<div class="foe-all">${FOE_ALL}</div>`,
        wide: true,
        cls: `foe-tip foe-${F.kind}`,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        // El botón va del color del jefe (15 nov 2026, pedido del usuario; los demás jefes, por definir: verde).
        buttons: [{ label: '¡A pelear!', cls: FOE_BTN[F.kind] || 'green' }],
      });
    }
    if (this.level.scroll === 'mesa' && !this.level.rocket && !save.seen.mesa) {
      save.seen.mesa = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.mesa,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.rollEl?.animate([{ scale: 1 }, { scale: 1.15 }, { scale: 1 }], { duration: 500, iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    // Mesas de columnas nuevas y la bitácora (13 nov 2026): su ventana la primera vez.
    const tk = this.level.flip ? 'voltea' : this.level.portal ? 'portal' : this.level.hangar ? 'hangar' : this.level.tubes ? 'tubos' : this.level.sheets ? 'bitacora' : null;
    if (tk && !save.seen[tk]) {
      save.seen[tk] = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO[tk],
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          // La cápsula tiembla una vez, como cuando está por voltearse.
          if (!reduced() && tk === 'voltea') this.boardEl.animate([{ translate: '0 0' }, { translate: '-4px 1px' }, { translate: '4px -1px' }, { translate: '-3px 0' }, { translate: '0 0' }], { duration: 450, iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.scroll === 'gravedad' && !tk && !save.seen.gravedad) {
      save.seen.gravedad = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.gravedad,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) for (const c of this.cards) if (c.el && c.gPos?.k === 0) c.el.animate([{ translate: '0 0' }, { translate: `0 ${-this.u * 0.25}px` }, { translate: '0 0' }], { duration: 420, easing: 'ease-in-out', iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.tide && !save.seen.marea) {
      save.seen.marea = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.marea,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.belt && !save.seen.banda) {
      save.seen.banda = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.banda,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.beltEl?.animate([{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], { duration: 450, iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.doors && !save.seen.puertas) {
      save.seen.puertas = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.puertas,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.doorEls?.forEach((d) => d?.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 450, iterations: 2 }));
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.hole && !save.seen.hoyo) {
      save.seen.hoyo = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.hoyo,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.holeEl?.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], { duration: 500, iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    // Gravedad cero, planetas y ping-pong (17 nov 2026): su ventana la primera vez.
    const mv = this.level.zero ? 'zero' : this.level.orbit ? 'orbit' : this.level.pong ? 'pong' : null;
    if (mv && !save.seen[mv]) {
      save.seen[mv] = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO[mv],
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.rocks && !save.seen.rocas) {
      save.seen.rocas = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.rocas,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.rocket && !save.seen.cohete) {
      save.seen.cohete = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.cohete,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.rugEl?.animate([{ translate: '0 0' }, { translate: '-3px 0' }, { translate: '3px 0' }, { translate: '0 0' }], { duration: 300, iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (this.level.scroll === 'nebulosa' && !save.seen.nebulosa) {
      save.seen.nebulosa = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.nebulosa,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.nebEl?.animate([{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], { duration: 500, iterations: 2 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    // Ayudas: una vez, desde el nivel 2 (no en eventos). Al cerrar brilla su botón.
    if (!save.seen.ayudas && (this.level.g ?? 0) >= 1 && !this.level.event && !this.opts.event && !this.opts.tutorial) {
      save.seen.ayudas = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.ayudas,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          const btn = this.el.querySelector('.wild-card');
          if (btn && !reduced()) btn.animate([{ scale: 1 }, { scale: 1.25, rotate: '-8deg' }, { scale: 1 }], { duration: 500, iterations: 3 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    // Nave ladrona (11 nov 2026): se presenta como mesa, con la ayuda Escudo abajo.
    if (this.level.ship && !save.seen.ship) {
      save.seen.ship = save.seen.escudo = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.nave,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    // Astronauta (14 nov 2026): se presenta como mesa, la primera vez que llega.
    if (this.level.astro && !save.seen.astro) {
      save.seen.astro = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.astro,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          if (!reduced()) this.astroEl?.animate([{ scale: 1 }, { scale: 1.25, rotate: '-8deg' }, { scale: 1 }], { duration: 500, iterations: 3 });
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    const next = (this.level.meta.mechs || []).find((m) => TIPS[m] && !save.seen[m]);
    // Escudo (11 nov 2026: ayuda, ya no carta): se presenta una vez, en un nivel con nave que no sea el primero (ahí
    // ya sale la nave).
    this.shipKnown ??= !!save.seen.ship;
    if (!next && this.level.ship && this.shipKnown && !save.seen.escudo) {
      save.seen.escudo = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.escudo,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    if (!next && !save.seen['ayuda-ver'] && this.cards.length >= 32 && (this.level.g || 0) >= 60) {
      save.seen['ayuda-ver'] = true;
      persist();
      this.modalOpen = true;
      return openModal({
        ...TABLE_INTRO.ver,
        closable: false,
        onClose: () => {
          this.modalOpen = false;
          setTimeout(() => this.tips(), 300);
        },
        buttons: [{ label: '¡Entendido!', cls: 'green' }],
      });
    }
    // Nave ladrona: cada vez que empieza el nivel se avisa (sin decir cuándo llega).
    if (!next && this.level.ship && !this.shipTold) {
      this.shipTold = true;
      this.shipBanner();
    }
    if (!next) return this.astroHello();
    save.seen[next] = true;
    persist();
    const c = this.cards.find((x) => !x.removed && x.el && x[MECH_FIELD[next]] != null && !(next === 'twin' && x.tug));
    this.modalOpen = true;
    openModal({
      title: `Nuevo: ${MECH_NAMES[next].toLowerCase()}`,
      color: 'blue',
      closable: false,
      // 11 nov 2026 (pedido del usuario): como en Cómo jugar, su carta y al lado su nombre y su texto; la ayuda, abajo
      // en chiquito.
      body: `<div class="tip-card"><span class="tip-pic">${ART.mechCard(next)}</span><p><b>${MECH_NAMES[next]}</b>${TIPS[next]}</p></div>${tipHelp(next)}`,
      onClose: () => {
        this.modalOpen = false;
        if (c?.el) {
          c.el.classList.remove('hint');
          void c.el.offsetWidth;
          c.el.classList.add('hint');
          setTimeout(() => c.el?.classList.remove('hint'), 1600);
        }
        setTimeout(() => this.tips(), 300);
      },
      buttons: [{ label: '¡Entendido!', cls: 'green' }],
    });
  }

  destroy() {
    this.resizer.disconnect();
    clearTimeout(this.layoutT);
    window.removeEventListener('keydown', this.onKey);
    this.coach?.end();
    this.done = true;
  }

  // ---------- Guardar y retomar ----------
  snapshot() {
    return { st: this.st, history: this.history, best: this.best, bonus: this.bonus, extras: this.extras, stockMax: this.stockMax };
  }

  restore(s) {
    Object.assign(this, { st: s.st, history: s.history, best: s.best, bonus: s.bonus, extras: s.extras, stockMax: s.stockMax });
  }

  // Se llama tras cada acción. Solo guarda si el nivel es nuevo (ver main.js).
  save() {
    if (!this.done) this.opts.onSave?.(this.snapshot());
  }

  // Teclado (PC): espacio roba, Z deshace, Esc sale. El comodín se usa desde el grupo de ayudas (11 nov 2026: sin la C).
  key(e) {
    if (this.done || this.busy || e.repeat || e.metaKey || e.ctrlKey || document.querySelector('.modal-back')) return;
    const k = e.key.toLowerCase();
    const act = { ' ': () => this.draw(), enter: () => this.draw(), z: () => this.undo(), backspace: () => this.undo(), escape: () => this.exit() }[k];
    if (!act) return;
    e.preventDefault();
    act();
  }

  // Número del nivel (12 nov 2026, el usuario: para identificarlos): dentro de la barra de racha, a su izquierda y
  // separado con una rayita (así es una sola pieza centrada). El del camino es el mismo que se escribe en «Ir al
  // tablero»; los del evento no llevan.
  levelTag() {
    const L = this.level;
    if (L.event) return '';
    // Arena de jefes: no es un nivel del camino; va la corona.
    if (L.arena) return `<span class="lvl-tag arena-tag" aria-label="Arena de jefes">${icon('crown')}</span>`;
    const [t, n] = L.secret ? ['Secreto', L.world + 1] : ['Nivel', L.g + 1];
    return `<span class="lvl-tag" aria-label="${t} ${n}"><small>${t}</small><b>${n.toLocaleString('es-MX')}</b></span>`;
  }

  build() {
    const { level, info } = this;
    const el = document.createElement('div');
    el.className = 'screen game';
    el.style.setProperty('--hue', info.hue);
    this.back = cardBackURL();
    el.style.setProperty('--back', this.back);
    el.innerHTML = `${tableHTML(level.world, this.opts.event?.table)}
      <header class="hud">
        <button class="tb hbtn" data-a="exit" aria-label="Pausa" title="Pausa">${icon('pause')}</button>
        <div class="hud-mid"><div class="combo info"></div>${level.foe ? `<div class="foe-bar foe-${level.foe.kind}" aria-label="Vida del jefe"><span class="fb-ico">${FOE_ICON[level.foe.kind]()}</span><span class="fb-hp"><b></b></span></div>` : ''}</div>
        <div class="hud-r">${level.doors ? `<div class="pill info key-pill" aria-label="Llaves" title="Llaves: abre la puerta que quieras">${icon('door')}<b>0</b></div>` : ''}${this.opts.bet > 1 ? `<div class="pill info bet-pill b${this.opts.bet}" aria-label="Apuesta ×${this.opts.bet}" title="Apuesta: premios y ayudas ×${this.opts.bet}">×${this.opts.bet}</div>` : ''}${this.opts.racha ? `<div class="pill info racha-pill ${this.opts.racha.hot ? 'hot' : ''}" aria-label="Racha">${this.opts.racha.hot ? `<span class="fire">${icon('flame')}</span>` : ''}${icon(this.opts.racha.ico)}<span>${this.opts.racha.n}</span></div>` : ''}<div class="pill info${this.opts.meteor ? ` met-pill sh-${this.opts.meteor.kind}` : ''}">${coin()}<span data-coins>${money(shownCoins())}</span>${this.opts.meteor ? `<i class="x2">${this.opts.meteor.x > 1 ? `×${this.opts.meteor.x}` : icon(this.opts.meteor.ico)}</i><small class="met-clock"></small>` : ''}</div>${avatarHTML(save, 'hud-av')}</div>
      </header>
      <div class="board-wrap"><div class="board"></div><div class="streak"></div></div>
      <footer class="tray">
        <button class="end-btn tb" data-a="end" aria-label="Finalizar nivel">${icon('door')}<span>Finalizar nivel</span></button>
        <button class="tool tb undo-btn" data-a="undo" aria-label="Deshacer" title="Deshacer">${icon('undo')}<b class="badge" data-n="undo"></b></button>
        <div class="stock" data-a="draw" role="button" aria-label="Mazo"></div>
        <div class="pile waste"></div>
        <button class="tool tb wild-card" data-a="wild" aria-label="Ayudas" title="Ayudas">${icon('ayudas')}<b class="badge" data-n="wild"></b></button>
      </footer>
      <i class="astro-base" hidden>${icon('planet')}</i>
      <button class="astro" data-a="astro" aria-label="Peter, el astronauta" title="Peter, el astronauta" hidden><span class="astro-me"><svg viewBox="0 0 64 72" aria-hidden="true">${ASTRO_ART}</svg><span class="astro-hold"></span></span></button>`;
    this.boardEl = el.querySelector('.board');
    this.wrapEl = el.querySelector('.board-wrap');
    // Mesa enrollada: encima de la mesa del planeta va una alfombra de su color (--rug) que se desenrolla.
    if (level.scroll === 'mesa') {
      el.classList.add('scroll-mesa');
      const tbl = el.querySelector('.table');
      // Cohete (16 nov 2026, pedido del usuario): la misma mesa enrollada, pero la alfombra es un cohete toon de una
      // pieza (rocketSVG) con fuego en la cola, el rollo es bruma de estrellas y el fondo, el espacio.
      if (level.rocket) {
        el.classList.add('scroll-rocket');
        tbl.insertAdjacentHTML('beforeend', '<div class="rk-sky"><i></i><i></i></div>');
        this.skyEl = tbl.querySelector('.rk-sky');
        // El cohete va dentro de una capa fija (rk-clip) que lo recorta en la orilla derecha: el recorte no se mueve
        // con él al avanzar. El corte lo tapa una columna de nubes toon (rk-cloud, 16 nov 2026, el usuario escogió la
        // nube): el cohete sale de entre las nubes.
        this.boardEl.insertAdjacentHTML('afterbegin', `<div class="rk-clip"><div class="rk-body"><span class="rk-flame">${ROCKET_FIRE}</span></div></div><div class="strip"></div><div class="rk-cloud"></div>`);
        this.rugEl = this.boardEl.querySelector('.rk-body');
        this.rollEl = this.boardEl.querySelector('.rk-cloud');
      } else this.boardEl.insertAdjacentHTML('afterbegin', `<div class="rug" style="${tbl.getAttribute('style')}"></div><div class="strip"></div><div class="roll" style="${tbl.getAttribute('style')}"><i></i></div>`);
      this.rugEl ??= this.boardEl.querySelector('.rug');
      this.rollEl ??= this.boardEl.querySelector('.roll');
      // Las cartas de la tira van en su propia capa, cortada en la orilla del rollo (un solo corte fijo: al avanzar
      // las cartas solo se deslizan y el rollo se las traga o las suelta).
      this.stripEl = this.boardEl.querySelector('.strip');
    }
    // Nebulosa: nube que gira donde esperan los tramos que faltan.
    if (level.scroll === 'nebulosa') {
      el.classList.add('scroll-neb');
      this.boardEl.insertAdjacentHTML('afterbegin', `<div class="nebula"><div class="neb-in"><i></i><i></i><i></i></div></div>`);
      this.nebEl = this.boardEl.querySelector('.nebula');
    }
    // Gravedad: cada columna en su riel, sobre la mesa del planeta.
    if (level.scroll === 'gravedad') {
      el.classList.add('scroll-grav');
      // Mesa que se voltea: las columnas van dentro de una cápsula. Portales: cada riel con su portal arriba. Hangar:
      // solo level.hangar rieles y la compuerta a la derecha.
      if (level.flip) el.classList.add('flip-pod');
      if (level.portal) el.classList.add('portal-mesa');
      // Cartas al vuelo: sin rieles a la vista, solo los huecos en fila.
      if (level.tubes) el.classList.add('tubes-mesa');
      this.boardEl.insertAdjacentHTML('afterbegin', Array.from({ length: level.hangar || level.cols.length }, () => `<div class="g-rail">${level.portal ? CLAW : ''}<b class="g-n"></b></div>`).join(''));
      if (level.hangar) {
        this.boardEl.insertAdjacentHTML('beforeend', '<div class="hangar"><i class="hg-door"></i><i class="hg-lamp"></i></div>');
        this.hangarEl = this.boardEl.querySelector('.hangar');
      }
      this.railEls = [...this.boardEl.querySelectorAll('.g-rail')];
    }
    this.stockEl = el.querySelector('.stock');
    this.wasteEl = el.querySelector('.waste');
    this.astroEl = el.querySelector('.astro');
    this.astroBase = el.querySelector('.astro-base');
    this.streakEl = el.querySelector('.streak');
    this.comboEl = el.querySelector('.combo');
    // Cartas y mazo responden al apoyar el dedo, no al soltarlo.
    el.addEventListener('pointerdown', (e) => {
      if (this.done || this.busy || e.button > 0) return;
      const cardEl = e.target.closest('.board .card');
      if (cardEl) return this.tapCard(+cardEl.dataset.id, e);
      if (e.target.closest('.stock')) this.draw();
    });
    el.addEventListener('click', (e) => {
      if (this.done) return;
      const a = e.target.closest('button[data-a]')?.dataset.a;
      if (a === 'exit') return this.exit();
      if (this.busy) return;
      const actions = {
        undo: () => this.undo(),
        wild: () => this.openHelps(),
        astro: () => this.tapAstro(),
        end: () => this.endLevel(),
      };
      actions[a]?.();
    });
    return el;
  }

  // ---------- Entrada: barajar y repartir ----------
  // Todas las cartas empiezan juntas en el centro como un mazo, se barajan dos veces
  // (se parten en dos y se vuelven a juntar) y salen volando a su lugar una tras otra.
  intro() {
    // Las bombas y los cometas no se reparten: se presentan aparte al final (presentBombs).
    for (const c of this.cards) if ((c.bomb || c.comet) && c.el && !reduced()) c.el.style.opacity = 0;
    const live = this.cards.filter((c) => c.el && !c.bomb && !c.comet && !c.nebPos?.hid && !this.inDoor(c));
    if (reduced() || !live.length) return Promise.resolve();
    if (this.level.scroll === 'mesa') return this.unroll(live);
    if (this.nebEl) this.nebEl.animate([{ scale: 0, opacity: 0, rotate: '-180deg' }, { scale: 1, opacity: 1, rotate: '0deg' }], { duration: 900, delay: 500, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' });
    const cx = (parseFloat(this.boardEl.style.width) - this.u) / 2;
    const cy = (parseFloat(this.boardEl.style.height) - this.u * 1.4) / 2;
    const order = live.slice().sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
    const SHUF = 720;
    const FLY = 420;
    const step = Math.min(30, 900 / order.length);
    const cw = this.u;
    let last;
    order.forEach((c, i) => {
      const el = c.el;
      const dx = cx - parseFloat(el.style.left);
      const dy = cy - parseFloat(el.style.top);
      const side = i % 2 ? 1 : -1;
      const wait = SHUF + i * step;
      const total = wait + FLY;
      const at = (ms) => ms / total;
      const stackY = -i * 0.6; // el mazo se ve con algo de grosor
      const k = (x, y, r, offset, easing = 'ease-in-out') => ({ translate: `${x}px ${y}px`, rotate: `${r}deg`, offset, easing });
      const frames = [
        k(dx, dy + stackY, 0, 0),
        k(dx + side * cw * 0.62, dy + stackY - 4, side * 7, at(SHUF * 0.2)),
        k(dx, dy + stackY, 0, at(SHUF * 0.42)),
        k(dx + side * cw * 0.62, dy + stackY - 4, side * 7, at(SHUF * 0.62)),
        k(dx, dy + stackY, 0, at(SHUF * 0.84)),
        k(dx, dy + stackY, 0, at(wait), 'cubic-bezier(0.25, 0.8, 0.3, 1.12)'),
        { translate: '0px 0px', rotate: `${c.rot}deg`, offset: 1 },
      ];
      last = el.animate(frames, { duration: total, fill: 'backwards' });
    });
    return last.finished.catch(() => {});
  }

  // Al armarse el tablero, cada bomba (y cada cometa) aparece grande al frente con su cuenta y luego vuela a su
  // lugar, una tras otra: así se ve dónde cae cada una y cuántas jugadas tiene.
  presentBombs() {
    const bombs = this.cards.filter((c) => (c.bomb || c.comet) && c.el && !c.removed);
    if (!bombs.length || reduced()) return Promise.resolve();
    const w = parseFloat(this.boardEl.style.width);
    const h = parseFloat(this.boardEl.style.height);
    // Grandes, pero que quepan todas en el ancho de la pantalla.
    const avail = this.wrapEl.getBoundingClientRect().width * 0.9;
    const big = Math.min(2.2, avail / (bombs.length * this.u * 1.15));
    const gap = this.u * big * 1.15;
    const runs = bombs.map((c, i) => {
      const el = c.el;
      const x = parseFloat(el.style.left);
      const y = parseFloat(el.style.top);
      const cx = w / 2 - this.u / 2 + (i - (bombs.length - 1) / 2) * gap;
      const cy = h / 2 - (this.u * 1.4) / 2;
      el.style.zIndex = 9800 + i;
      el.style.opacity = '';
      const k = (tx, ty, sc, rot, offset, easing) => ({ translate: `${tx}px ${ty}px`, scale: sc, rotate: `${rot}deg`, offset, easing });
      const a = el.animate(
        [
          { ...k(cx - x, cy - y, 0.2, -20, 0, 'cubic-bezier(0.34, 1.45, 0.64, 1)'), opacity: 0 },
          { ...k(cx - x, cy - y, big * 0.9, -4, 0.15, 'cubic-bezier(0.34, 1.45, 0.64, 1)'), opacity: 1 },
          k(cx - x, cy - y, big, 0, 0.25, 'linear'),
          k(cx - x, cy - y, big, 0, 0.55 + i * 0.05, 'cubic-bezier(0.5, 0, 0.3, 1)'),
          k(0, 0, 1, c.rot, 1),
        ],
        { duration: 1500 + i * 350, fill: 'backwards' },
      );
      return a.finished.then(() => {
        el.style.zIndex = c.z * 100 + c.id;
        squash(el);
      });
    });
    return Promise.all(runs);
  }

  // ---------- Render ----------
  makeCardEl(c) {
    const d = document.createElement('div');
    d.className = c.pack ? 'card pack-card' : c.bomb ? 'card bomb-card' : c.comet ? 'card comet-card' : 'card';
    d.dataset.id = c.id;
    // La carta regalo se ve igual tapada o destapada: violeta con su "+n".
    // Las cartas especiales (regalo y bomba) se ven igual tapadas o destapadas.
    d.innerHTML = c.pack
      ? `<div class="inner"><div class="face front"></div><div class="face back"></div></div><span class="pack-num">+${c.pack.length}</span>`
      : c.bomb
        ? `<div class="inner"><div class="face front"></div><div class="face back"></div></div><span class="bomb-face">${icon('bomb')}<b></b></span>`
        : c.comet
          ? `<div class="inner"><div class="face front"></div><div class="face back"></div></div><span class="comet-face">${icon('comet')}<b></b><em></em></span>`
          : `<div class="inner">${faceHTML(this.look(c), E.rankOf(c, this.st))}${backHTML(this.look(c))}</div>` + marks(c);
    if (c.curtain != null) d.classList.add('curtain');
    if (c.alt != null) d.classList.add('dbl-card');
    if (this.inDoor(c)) d.classList.add('in-door');
    const cut = E.cutOf(c, this.st);
    if (cut) d.style.clipPath = tearClip(cut);
    if (c.tri && E.triOf(c, this.st)) d.style.clipPath = triClip(E.triOf(c, this.st));
    d.style.zIndex = c.z * 100 + c.id;
    (this.stripEl || this.boardEl).append(d);
    c.el = d;
    this.place(c);
  }

  place(c) {
    if (this.level.scroll === 'mesa') return this.placeScroll(c);
    if (this.level.scroll === 'gravedad') return this.placeGrav(c);
    if (this.level.scroll) return this.placeNeb(c);
    if (c.belt && this.level.belt) return this.placeBelt(c);
    const o = this.offsets[c.group];
    c.el.style.left = `${(o.x + c.x) * this.u}px`;
    c.el.style.top = `${(o.y + c.y) * this.u}px`;
    c.el.style.rotate = `${c.rot}deg`;
  }

  layout() {
    const r = this.wrapEl.getBoundingClientRect();
    if (!r.width) return;
    // Peter se acomoda otra vez cuando cambia el tamaño (después de que se acomoda el tablero).
    if (this.astroEl && !this.astroEl.hidden) requestAnimationFrame(() => this.astroPlace());
    requestAnimationFrame(() => this.paintTwins());
    this.wrapSize = `${Math.round(r.width)}x${Math.round(r.height)}`;
    if (this.level.scroll === 'mesa') return this.layoutScroll(r);
    if (this.level.scroll === 'gravedad') return this.layoutGrav(r);
    if (this.level.scroll) return this.layoutNeb(r);
    // La carta doble se ve 10% más grande: se deja un poco de aire para que no se salga del tablero.
    const room = this.cards.some((c) => c.alt != null) || this.level.sheets ? 0.93 : 1;
    if (this.level.belt) this.beltSide((r.width - 10) * room, (r.height - 10) * room);
    const { u, bw, bh, offsets } = this.railItems().length ? this.packRail((r.width - 10) * room, (r.height - 10) * room) : packGroups(this.level.groups, (r.width - 10) * room, (r.height - 10) * room);
    this.u = Math.max(18, u);
    this.offsets = offsets;
    this.boardEl.style.width = `${bw * this.u}px`;
    this.boardEl.style.height = `${bh * this.u}px`;
    this.boardEl.style.setProperty('--cw', `${this.u}px`);
    this.cards.forEach((c) => c.el && this.place(c));
    this.paintSheets();
    this.placeHole();
    this.placeFoe();
    this.placeDoors();
    this.placeBeltBox();
    this.placeMovers(false);
    this.renderStock();
    this.coach?.update();
  }

  // ---------- Banda transportadora (8 nov 2026) ----------
  // La ventana de la banda (BELT_W lugares) entre dos cajas de la máquina. Las cartas que no están en la ventana van
  // adentro de la máquina (escondidas): las que acaban de salir, del lado de salida; las que vienen, del de entrada.
  makeBelt() {
    const B = this.level.belt;
    if (!B) return;
    const b = document.createElement('div');
    b.className = `belt belt-${B.dir}`;
    b.innerHTML = '<i class="belt-track"></i><i class="belt-box in"></i><i class="belt-box out"></i>';
    this.boardEl.append(b);
    this.beltEl = b;
    this.placeBeltBox();
  }
  // 12 nov 2026: el lugar de la banda incluye las cajas de las puntas (BELT_M de cada lado): antes no se contaban y se
  // salían del tablero.
  // 11 nov 2026 (el usuario: «¿no es mejor parada, por espacio?»): la banda va acostada o parada según donde las
  // cartas salgan más grandes en esta pantalla (antes se sorteaba al armar el nivel). Empate: como venía.
  // 12 nov 2026 (el usuario): con el teléfono acostado va siempre parada (acostada apretaba al resto del tablero).
  beltSide(W0, H0) {
    const B = this.level.belt, G = this.level.groups;
    const dims = { h: { w: B.W * BELT_STEP.h - (BELT_STEP.h - 1) + 2 * BELT_M, h: 1.4 }, v: { w: 1, h: B.W * BELT_STEP.v - (BELT_STEP.v - 1.4) + 2 * BELT_M } };
    const uOf = (d) => packGroups(G.map((x, i) => (i === B.g ? dims[d] : x)), W0, H0).u;
    const other = B.dir === 'h' ? 'v' : 'h';
    if (innerWidth > innerHeight) B.dir = 'v';
    else if (uOf(other) > uOf(B.dir) * 1.03) B.dir = other;
    G[B.g] = dims[B.dir];
    if (this.beltEl && !this.beltEl.classList.contains(`belt-${B.dir}`)) this.beltEl.className = `belt belt-${B.dir}`;
  }
  placeBeltBox() {
    const B = this.level.belt, o = B && this.offsets?.[B.g];
    if (!this.beltEl || !o) return;
    const g = this.level.groups[B.g], h = B.dir === 'h' ? BELT_M : 0, v = B.dir === 'v' ? BELT_M : 0;
    Object.assign(this.beltEl.style, { left: `${(o.x + h) * this.u}px`, top: `${(o.y + v) * this.u}px`, width: `${(g.w - 2 * h) * this.u}px`, height: `${(g.h - 2 * v) * this.u}px` });
  }
  placeBelt(c) {
    const B = this.level.belt, o = this.offsets[B.g], el = c.el;
    const p = E.beltPos(this.level, c, this.st), shown = p < B.W;
    // Escondida: del lado de salida si acaba de irse (mitad final de la vuelta), si no del de entrada.
    const at = shown ? p : p >= (B.K + B.W) / 2 ? -1 : B.W;
    const step = BELT_STEP[B.dir];
    const wasShown = el.dataset.belt === '1';
    // De escondida a escondida (por dentro de la máquina) no se anima: brincaría por encima de la ventana.
    el.style.transition = !shown && !wasShown ? 'none' : '';
    el.dataset.belt = shown ? '1' : '0';
    el.classList.toggle('belt-out', !shown);
    el.style.left = `${(o.x + (B.dir === 'h' ? BELT_M + at * step : 0)) * this.u}px`;
    el.style.top = `${(o.y + (B.dir === 'v' ? BELT_M + at * step : 0)) * this.u}px`;
    el.style.rotate = '0deg';
  }

  // ---------- Riel de la orilla (9 nov 2026) ----------
  // El agujero negro y las puertas van en una franja a la orilla del tablero (abajo o a un lado, donde las cartas
  // salgan más grandes): nunca tapan cartas. railItems: lo que va en la franja, en unidades de carta.
  railItems() {
    // Puertas (9 nov 2026, pedido del usuario): en fila, todas del alto de la pila más alta (alineadas arriba aunque
    // traigan distintas cartas). En columna van juntas (del alto de una carta, hc) y la que se abre crece hasta su pila
    // y recorre a las de abajo; ext = lo que crece una pila al abrirse (para apartar lugar).
    if (this.level.doors) {
      const h = Math.max(...this.level.doors.map((x) => x.h));
      return this.level.doors.map((x, d) => ({ w: W, h, g: x.g, hc: E.doorOpen(this.level, d, this.st) ? x.h : H, ext: x.h - H }));
    }
    if (this.level.hole) return [{ w: 1.9, h: 1.45 }];
    // Jefe de constelación: la criatura va en la orilla (los que no se ven, no).
    // El Fénix tampoco (no se ve: solo cae su fuego).
    if (this.level.foe && this.level.foe.kind !== 'kraken' && !FOE_HIDDEN.includes(this.level.foe.kind)) return [{ w: 1.7, h: 1.7 }];
    return [];
  }
  // Acomoda los grupos del tablero y la franja. Devuelve lo mismo que packGroups (con los grupos de las puertas en su
  // lugar de la franja) y this.railBox = dónde quedó cada cosa de la franja.
  packRail(W0, H0) {
    const items = this.railItems(), G = this.level.groups;
    const inRail = new Set(items.map((x) => x.g).filter((g) => g != null));
    const main = G.map((_, i) => i).filter((i) => !inRail.has(i));
    const pk = packGroups(main.map((i) => G[i]), W0, H0);
    const gap = 0.7, sp = 0.45;
    const rowW = items.reduce((a, x) => a + x.w, 0) + sp * (items.length - 1), rowH = Math.max(...items.map((x) => x.h));
    // En columna se aparta lugar para las pilas que se pueden abrir (tantas como llaves hay), así las cartas no
    // cambian de tamaño al abrir una.
    const keys = this.level.cards.filter((c) => c.doorKey).length;
    const ext = items.map((x) => x.ext || 0).sort((a, b) => b - a).slice(0, keys).reduce((a, b) => a + b, 0);
    const colW = Math.max(...items.map((x) => x.w)), colH = items.reduce((a, x) => a + (x.ext != null ? H : x.h), 0) + sp * (items.length - 1) + ext;
    const uB = Math.min(W0 / Math.max(pk.bw, rowW), H0 / (pk.bh + gap + rowH), 120);
    const uS = Math.min(W0 / (pk.bw + gap + colW), H0 / Math.max(pk.bh, colH), 120);
    const side = uS > uB;
    const bw = side ? pk.bw + gap + colW : Math.max(pk.bw, rowW), bh = side ? Math.max(pk.bh, colH) : pk.bh + gap + rowH;
    const offsets = [];
    const mx = side ? 0 : (bw - pk.bw) / 2, my = side ? (bh - pk.bh) / 2 : 0;
    main.forEach((i, k) => (offsets[i] = { x: pk.offsets[k].x + mx, y: pk.offsets[k].y + my }));
    // La franja, centrada: en renglón debajo del tablero o en columna a su derecha.
    let at = side ? (bh - colH) / 2 : (bw - rowW) / 2;
    this.railBox = items.map((x) => {
      const hh = side ? x.hc ?? x.h : x.h;
      const box = side ? { x: pk.bw + gap + (colW - x.w) / 2, y: at, w: x.w, h: hh } : { x: at, y: pk.bh + gap + (rowH - x.h) / 2, w: x.w, h: x.h };
      at += (side ? hh : x.w) + sp;
      if (x.g != null) offsets[x.g] = { x: box.x, y: box.y };
      return box;
    });
    this.railSide = side;
    return { u: side ? uS : uB, bw, bh, offsets };
  }

  // ---------- Puertas (9 nov 2026) ----------
  // Puertitas del tamaño de una carta en la franja de la orilla, cada una con su premio pintado (moneda, cometa o
  // cohete); no se ve cuántas cartas trae (9 nov 2026: el grosor de la pila se salía de la puerta). Las cartas llave dan llaves (la ficha de llaves del marcador); con una llave
  // en la mano las puertas brillan y tocar una la abre: la llave vuela a la cerradura, las hojas se abren, se activa su
  // premio y las cartas salen volando a su pila. Abrir una puerta no se deshace (ni lo que se jugó antes).
  makeDoors() {
    const D = this.level.doors;
    if (!D) return;
    this.doorEls = D.map((x, d) => {
      const el = document.createElement('div');
      el.className = 'door';
      el.dataset.door = d;
      el.style.setProperty('--n', x.n);
      el.innerHTML = `<i class="door-frame"></i><i class="leaf l"></i><i class="leaf r"></i><span class="door-prize">${x.prize === 'coin' ? coin() : icon(x.prize === 'comet' ? 'comet' : 'rocket')}</span><span class="door-hole"></span>`;
      el.addEventListener('pointerdown', (e) => (e.stopPropagation(), this.tapDoor(d)));
      this.boardEl.append(el);
      return el;
    });
    this.placeDoors();
    this.doorUpdate(true);
  }
  placeDoors() {
    if (!this.doorEls || !this.offsets) return;
    this.doorEls.forEach((el, d) => {
      const o = this.offsets[this.level.doors[d].g];
      if (o) Object.assign(el.style, { left: `${o.x * this.u}px`, top: `${o.y * this.u}px` });
    });
  }
  inDoor(c) {
    return c.door != null && !E.doorOpen(this.level, c.door, this.st);
  }
  tapDoor(d) {
    if (this.done || this.busy || this.modalOpen) return;
    const el = this.doorEls[d];
    if (E.doorOpen(this.level, d, this.st)) return;
    if (!E.canOpen(this.level, this.st, d)) {
      buzz();
      this.tell('door', 'Juega una carta llave para abrir una puerta');
      return this.shake(el);
    }
    const before = this.st;
    const { s, ev } = E.openDoor(this.level, before, d);
    this.history.push({ t: 'door', before, ev, best: this.best, bonus: this.bonus });
    this.st = s;
    this.sync();
    this.best = Math.max(this.best, s.streak);
    buzz(18);
    // La llave vuela de su ficha a la cerradura; luego se abre.
    const pill = this.el.querySelector('.key-pill');
    const go = () => {
      const x = this.level.doors[d];
      if (x.prize === 'coin') {
        save.coins += x.coins;
        persist();
        const [cx, cy] = center(el.getBoundingClientRect());
        flyToWallet('coins', { x: cx, y: cy }, x.coins, shownCoins() - x.coins);
        this.showStreak(`+${x.coins} monedas`);
      } else if (x.prize === 'turbo') {
        this.showCombo();
        this.showStreak('¡Turbo ×2!');
      } else {
        this.renderStock();
        const slots = this.rewardSlots(ev.wishes);
        ev.wishes.forEach((w, i) => (w.kind === 'bank' ? (save.wild++, persist(), squash(this.el.querySelector('.wild-card'))) : w.kind === 'broom' ? this.sweep(w.ids) : this.flyReward(w.kind, slots[i])));
        this.showCombo();
        this.showStreak(`¡Cometa +${s.streak - before.streak}!`);
      }
      this.renderStock();
      this.refresh();
      this.updateCounts();
      this.save();
      this.checkEnd();
    };
    if (reduced() || !pill) return go();
    const k = document.createElement('div');
    k.className = 'key-fly';
    k.innerHTML = icon('door');
    const [ax, ay] = center(pill.getBoundingClientRect()), [bx, by] = center(el.getBoundingClientRect());
    k.style.cssText = `left:${ax}px;top:${ay}px`;
    this.el.append(k);
    this.paintKeys();
    this.busy = true;
    k.animate([{ translate: '-50% -50%', scale: 0.6 }, { translate: `calc(-50% + ${(bx - ax) / 2}px) calc(-50% + ${(by - ay) / 2 - 40}px)`, scale: 1.4, offset: 0.5 }, { translate: `calc(-50% + ${bx - ax}px) calc(-50% + ${by - ay}px)`, scale: 0.7 }], { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' })
      .finished.catch(() => {})
      .then(() => {
        k.remove();
        this.busy = false;
        go();
      });
  }
  // Abre o cierra (al deshacer) cada puerta según el estado. Al abrirse, sus cartas salen de la puerta a su pila una
  // tras otra; al cerrarse, regresan adentro. first: al armar el tablero (sin animar).
  doorUpdate(first = false) {
    if (!this.doorEls) return;
    const keys = this.st.keys || 0;
    // En columna, abrir (o cerrar) una puerta recorre a las de abajo: se vuelve a acomodar y lo que se movió se desliza.
    const moved = !first && this.railSide && this.doorEls.some((el, d) => E.doorOpen(this.level, d, this.st) !== el.classList.contains('open'));
    if (moved) {
      const els = [...this.doorEls, ...this.cards.filter((c) => c.door != null && c.el && !c.removed).map((c) => c.el)];
      const before = els.map((e) => [parseFloat(e.style.left) || 0, parseFloat(e.style.top) || 0]);
      this.layout();
      if (!reduced()) els.forEach((e, i) => {
        const dx = before[i][0] - (parseFloat(e.style.left) || 0), dy = before[i][1] - (parseFloat(e.style.top) || 0);
        if (Math.abs(dx) + Math.abs(dy) > 1 && !e.classList.contains('in-door')) e.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(0.34, 1.2, 0.64, 1)' });
      });
    }
    this.doorEls.forEach((el, d) => {
      const open = E.doorOpen(this.level, d, this.st), was = el.classList.contains('open');
      el.classList.toggle('open', open);
      el.classList.toggle('can', !open && keys > 0);
      if (open === was && !first) return;
      const cards = this.cards.filter((c) => c.door === d && c.el && !c.removed);
      const [dx, dy] = [parseFloat(el.style.left) || 0, parseFloat(el.style.top) || 0];
      cards.forEach((c, j) => {
        c.el.classList.toggle('in-door', !open);
        if (first || reduced() || this.dealing) return;
        const tx = dx - parseFloat(c.el.style.left), ty = dy - parseFloat(c.el.style.top);
        const k = [{ translate: `${tx}px ${ty}px`, scale: 0.3, opacity: 0 }, { translate: `${tx}px ${ty - this.u * 0.6}px`, scale: 1.15, opacity: 1, offset: 0.45 }, { translate: '0 0', scale: 1, opacity: 1 }];
        c.el.animate(open ? k : k.slice().reverse(), { duration: 520, delay: open ? 260 + j * 110 : 0, easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)', fill: 'backwards' });
      });
      if (!first && open && !reduced()) {
        const [x, y] = center(el.getBoundingClientRect());
        sparkle({ x, y }, 18);
      }
    });
    this.paintKeys();
  }
  // Ficha de llaves del marcador: cuántas tienes (se apaga sin llaves).
  paintKeys() {
    const p = this.el.querySelector('.key-pill');
    if (!p) return;
    const n = this.st.keys || 0, b = p.querySelector('b');
    if (b.textContent !== String(n)) {
      b.textContent = n;
      if (!reduced()) p.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], { duration: 380, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)' });
    }
    p.classList.toggle('on', n > 0);
  }
  // Carta llave jugada: una llave sale del descarte y vuela a su ficha.
  gainKey() {
    const p = this.el.querySelector('.key-pill');
    if (!p || reduced()) return this.paintKeys();
    const k = document.createElement('div');
    k.className = 'key-fly';
    k.innerHTML = icon('door');
    const [ax, ay] = center(this.wasteEl.getBoundingClientRect()), [bx, by] = center(p.getBoundingClientRect());
    k.style.cssText = `left:${ax}px;top:${ay}px`;
    this.el.append(k);
    k.animate([{ translate: '-50% -50%', scale: 0.4 }, { translate: `calc(-50% + ${(bx - ax) / 2}px) calc(-50% + ${(by - ay) / 2 - 50}px)`, scale: 1.6, offset: 0.45 }, { translate: `calc(-50% + ${bx - ax}px) calc(-50% + ${by - ay}px)`, scale: 0.6 }], { duration: 700, delay: FLY_MS, easing: 'cubic-bezier(0.5, 0, 0.3, 1)', fill: 'backwards' })
      .finished.catch(() => {})
      .then(() => {
        k.remove();
        this.paintKeys();
        sparkle({ x: bx, y: by }, 10);
        // Las puertas brillan: ya puedes escoger una.
        if (!reduced()) this.doorEls?.forEach((d) => d.classList.contains('can') && d.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }));
      });
  }

  // ---------- Agujero negro (8 nov 2026; 9 nov: en la orilla y como la foto que mandó el usuario) ----------
  // Un ojo de luz: el disco de fuego rosa y naranja girando de lado, el anillo de luz alrededor y adentro la sombra azul
  // oscuro con su orilla blanca. Sin número (11 nov 2026): cuando faltan 2 jugadas o robos para que se trague sus cartas
  // gira más rápido, y con 1 todavía más (no se marca cuáles: se ven volar al remolino). Va en la franja de la orilla.
  makeHole() {
    if (!this.level.hole) return;
    const h = document.createElement('div');
    h.className = 'hole';
    // 9 nov 2026: dibujo con contorno de tinta como el resto del juego (el de capas de CSS se veía feo): brillo, disco de
    // atrás, halo de fuego, la sombra azul con su orilla blanca y la mitad de enfrente del disco; sus rayas giran.
    const disk = (cls) => `<g class="${cls}"><ellipse cx="60" cy="42" rx="55" ry="12" fill="url(#hdk)" stroke="#2a1f5c" stroke-width="3"/><ellipse class="hd-streak" cx="60" cy="42" rx="44" ry="8" fill="none" stroke="#fff6e0" stroke-width="2.2" stroke-dasharray="10 14" stroke-linecap="round"/><ellipse class="hd-streak b" cx="60" cy="42" rx="32" ry="5.5" fill="none" stroke="#ffe08a" stroke-width="1.8" stroke-dasharray="6 10" stroke-linecap="round"/></g>`;
    h.innerHTML = `<svg viewBox="0 0 120 84" aria-hidden="true"><defs>
      <radialGradient id="hgl"><stop offset="0" stop-color="#ff8fb0" stop-opacity=".9"/><stop offset=".6" stop-color="#ff7a59" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a59" stop-opacity="0"/></radialGradient>
      <linearGradient id="hdk" x1="0" x2="1"><stop offset="0" stop-color="#ff5f7e"/><stop offset=".3" stop-color="#ffb06a"/><stop offset=".5" stop-color="#fff1d6"/><stop offset=".7" stop-color="#ffb06a"/><stop offset="1" stop-color="#ff5f7e"/></linearGradient>
      <radialGradient id="hcr" cx=".45" cy=".4"><stop offset="0" stop-color="#050b26"/><stop offset=".6" stop-color="#0e2f78"/><stop offset=".92" stop-color="#3f8fe6"/><stop offset="1" stop-color="#bfe6ff"/></radialGradient>
      <clipPath id="hfr"><rect x="0" y="42" width="120" height="42"/></clipPath></defs>
      <ellipse class="hd-glow" cx="60" cy="42" rx="60" ry="40" fill="url(#hgl)"/>
      ${disk('hd-back')}
      <circle cx="60" cy="40" r="27" fill="none" stroke="#2a1f5c" stroke-width="10"/><circle class="hd-halo" cx="60" cy="40" r="27" fill="none" stroke="#ff9a6a" stroke-width="5"/>
      <circle cx="60" cy="40" r="21" fill="url(#hcr)" stroke="#2a1f5c" stroke-width="3"/><circle cx="60" cy="40" r="18.5" fill="none" stroke="#ffffff" stroke-width="2" opacity=".9"/>
      <g clip-path="url(#hfr)">${disk('hd-front')}</g></svg>`;
    this.boardEl.append(h);
    this.holeEl = h;
    this.holeTurn = E.holeTurn(this.st);
    this.placeHole();
  }
  placeHole() {
    const b = this.railBox?.[0];
    if (!this.holeEl || !b) return;
    Object.assign(this.holeEl.style, { left: `${b.x * this.u}px`, top: `${b.y * this.u}px`, width: `${b.w * this.u}px`, height: `${b.h * this.u}px` });
  }
  // ---------- Jefes de constelación (15 nov 2026, pedido del usuario) ----------
  // La criatura va en la orilla (Fénix, Ilusionista y Kraken no se ven); la barra de vida, en la cabecera.
  // Nada de texto ni cuentas en el tablero: antes de atacar tiembla o se agita (bossSoon), y la ventana de la primera
  // vez explica todo. Lo que hace no se deshace (FOE_LOCK).
  makeFoe() {
    const F = this.level.foe;
    if (!F) return;
    if (!FOE_HIDDEN.includes(F.kind)) {
      const el = document.createElement('div');
      el.className = `foe foe-${F.kind}`;
      el.innerHTML = FOE_ART[F.kind];
      this.boardEl.append(el);
      this.foeEl = el;
    }
    this.placeFoe();
    this.foePaint();
  }
  placeFoe() {
    if (!this.level.foe) return;
    const b = this.railBox?.[0];
    if (this.foeEl && b) Object.assign(this.foeEl.style, { left: `${b.x * this.u}px`, top: `${b.y * this.u}px`, width: `${b.w * this.u}px`, height: `${b.h * this.u}px` });
    // Ballena: lo que escupió va encima de su carta.
    for (const c of this.cards) if (c.el && this.st.ontop?.[c.id] != null && !this.st.rem[c.id]) this.placeSpat(c);
  }
  placeSpat(c) {
    // Reloj: la carta que regresa en lugar de una especial va donde estaba esa.
    const sp = this.st.spot?.[c.id];
    if (sp != null) {
      const X = this.cards[sp];
      this.place({ ...X, el: c.el });
      c.el.style.zIndex = X.z * 100 + X.id;
      return;
    }
    const t = this.cards[this.st.ontop[c.id]];
    if (!t?.el || !c.el) return;
    // Reloj (17 nov 2026, el usuario: «me la puso atrás»; luego «¿encima de quién está?»): la que sube va al frente de
    // toda la mesa, alineada con su carta (mismo giro, apenas más arriba para que se asome la de abajo) para que no
    // parezca que tapa a las de al lado.
    if (this.level.foe?.kind === 'clock') {
      Object.assign(c.el.style, { left: t.el.style.left, top: `${parseFloat(t.el.style.top) - this.u * 0.08}px`, rotate: t.el.style.rotate || '0deg', zIndex: 5000 + c.id });
      return;
    }
    Object.assign(c.el.style, { left: t.el.style.left, top: `${parseFloat(t.el.style.top) - this.u * 0.12}px`, rotate: `${((c.id * 37) % 13) - 6}deg`, zIndex: +t.el.style.zIndex + 1 });
  }
  foePaint() {
    const F = this.level.foe, st = this.st;
    if (!F) return;
    const bar = this.el.querySelector('.foe-bar');
    if (bar) {
      bar.querySelector('.fb-hp b').style.width = `${(Math.max(0, st.hp) / F.hp) * 100}%`;
      bar.classList.toggle('gone', st.hp <= 0);
    }
    const soon = E.bossSoon(this.level, st) && !this.dealing;
    this.foeEl?.classList.toggle('warn', soon);
    // Ilusionista: las que va a cambiar tiemblan. Fénix y Ballena: las que están a la vista (le puede tocar a cualquiera).
    // Kraken (15 nov 2026, pedido del usuario: «que tiemblen las cartas»): las libres que puede manchar, solo si todavía
    // le cabe otra mancha.
    const grab = F.kind === 'kraken' && (st.ink?.length || 0) < 1 + Math.min(2, F.r);
    // Medusa: las libres a las que les puede poner chispas, solo si todavía le caben.
    const zapRoom = F.kind === 'medusa' && (st.zap?.length || 0) < E.medusaMax(F.r);
    // Reloj: tiembla tu descarte (también si quedó esperando tu siguiente jugada) y el sello de cristal.
    if (F.kind === 'clock') {
      this.wasteEl.classList.toggle('foe-warn', st.hp > 0 && (soon || !!st.cpend) && !this.dealing);
      this.wasteEl.classList.toggle('clk-seal', E.clockSealed(this.level, st));
    }
    // Viento: tiembla tu descarte (también si espera a que tengas jugada); con 3 seguidas, tus cartas pesan (doradas).
    if (F.kind === 'wind') {
      this.wasteEl.classList.toggle('foe-warn', st.hp > 0 && (soon || !!st.wpend) && !this.dealing);
      const heavy = E.windHeavy(this.level, st);
      if (heavy && !this.wasteEl.classList.contains('wnd-heavy')) setTimeout(() => this.windStamp(), FLY_MS);
      this.wasteEl.classList.toggle('wnd-heavy', heavy);
    }
    // Mano alien: tiembla tu mazo una acción antes de que salga (solo si tiene qué llevarse).
    if (F.kind === 'hand') this.stockEl.classList.toggle('foe-warn', st.hp > 0 && soon && st.stock.length > 1);
    // Ballena: solo las que se puede llevar (no las que ella escupió encima de otra).
    const ilus = !soon ? null : F.kind === 'whale' ? new Set(E.whaleEatable(this.level, st).map((c) => c.id)) : F.kind === 'medusa' ? (zapRoom ? new Set(E.medusaCan(this.level, st).map((c) => c.id)) : null) : F.kind === 'ilus' || F.kind === 'fenix' || grab ? new Set(this.cards.filter((c) => c.el && !c.removed && c.rank != null && !c.pack && !c.bomb && !c.comet && E.isOpen(this.level, c, st)).map((c) => c.id)) : null;
    for (const c of this.cards) {
      if (!c.el) continue;
      c.el.classList.toggle('foe-warn', !!ilus?.has(c.id));
      // Kraken: su tinta (la mancha más vieja se va aclarando con cada jugada seguida).
      if (F.kind === 'kraken') this.inkOn(c, E.inked(c, st), st.ink?.[0]?.ids.includes(c.id) ? st.tickle : 0);
      // Medusa: sus chispas (las que van llegando esperan a su rayo: zapWait).
      if (F.kind === 'medusa') this.zapOn(c, !!st.zap?.includes(c.id) && !st.rem[c.id] && !this.zapWait?.has(c.id));
      // Reloj: las congeladas (al descongelarse, un destello).
      if (F.kind === 'clock') {
        const on = !st.rem[c.id] && E.frozen(c, st);
        if (!on && c.el.classList.contains('clk-frz') && !reduced()) c.el.animate([{ filter: 'brightness(2.2) saturate(1.6)' }, { filter: 'none' }], { duration: 380, easing: 'ease-out' });
        c.el.classList.toggle('clk-frz', on);
        // Encima, la cinta en pausa: rayitas y una franja que pasa (17 nov 2026, el usuario: «aplícale el efecto
        // rebobinado cuando esté pausada»).
        const tape = c.el.querySelector(':scope > .clk-tape');
        if (on && !tape) c.el.insertAdjacentHTML('beforeend', '<i class="clk-tape"><i></i></i>');
        else if (!on && tape) tape.remove();
      }
      // Ballena: las que se tragó no se ven; las que escupió van encima de otra.
      c.el.classList.toggle('eaten', !!st.belly?.some((b) => b.id === c.id));
      if (st.ontop?.[c.id] != null && !st.rem[c.id]) this.placeSpat(c);
    }
  }
  // Tinta del Kraken encima de una carta: llega con su bola (inkIn); con cada jugada seguida se sacude y gotea (w) y a la
  // tercera la limpia la esponja o el jalador (se turnan: washTool).
  inkOn(c, on, w = 0) {
    let ov = c.el.querySelector(':scope > .ink-ov');
    // Las que limpia el manotazo siguen manchadas hasta el golpe (inkHold).
    if (!on && this.inkHold?.has(c.id)) return;
    c.el.classList.toggle('inked', on);
    if (on && !ov) {
      ov = document.createElement('i');
      ov.className = 'ink-ov';
      ov.style.setProperty('--id', `${-((c.id * 0.53) % 2.8).toFixed(2)}s`);
      ov.innerHTML = inkSVG(c.id);
      c.el.append(ov);
      const d = this.inkIn?.get(c.id);
      if (!reduced() && d != null) ov.animate([{ scale: 0.2, opacity: 0 }, { scale: 1.18, opacity: 1, offset: 0.45 }, { scale: 0.94, offset: 0.7 }, { scale: 1, opacity: 1 }], { duration: 460, delay: d, easing: 'ease-out', fill: 'backwards' });
    } else if (!on && ov && !ov.classList.contains('out')) {
      ov.classList.add('out');
      if (reduced()) return ov.remove();
      this.inkClean(c, ov);
      return;
    }
    if (!ov || !on) return;
    const prev = +(ov.dataset.w || 0);
    ov.dataset.w = w;
    // Cada jugada seguida: la mancha se sacude y gotea (todavía no se juega).
    if (w > prev && !reduced()) ov.animate([{ scale: 1 }, { scale: 0.9, translate: '0 5%' }, { scale: 1, translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }
  // Limpieza (15 nov 2026, el usuario escogió esponja y jalador de dev/kraken-tinta.html). Esponja: la mancha se parte en
  // 4 tiras y la esponja con espuma talla en zigzag (cada tira se borra por donde pasa). Jalador: barre de arriba abajo,
  // la tinta se junta en la orilla y cae. Al final la carta brilla.
  async inkClean(c, ov) {
    const el = c.el, w = el.offsetWidth, h = el.offsetHeight, html = ov.innerHTML, tool = document.createElement('i');
    const done = () => {
      tool.remove();
      ov.remove();
      if (!el.isConnected) return;
      el.animate([{ filter: 'brightness(1)', scale: 1 }, { filter: 'brightness(1.3) drop-shadow(0 0 10px #fff)', scale: 1.08, offset: 0.4 }, { filter: 'brightness(1)', scale: 1 }], { duration: 500 });
      sparkle({ x: center(el.getBoundingClientRect())[0], y: center(el.getBoundingClientRect())[1] }, 8);
    };
    tool.className = 'ink-tool';
    el.append(tool);
    if (this.washTool === 'squeegee') {
      tool.innerHTML = SQUEEGEE;
      Object.assign(tool.style, { width: `${w * 1.3}px`, left: `${-w * 0.15}px` });
      const dur = 750, y0 = -h * 0.12, y1 = h * 1.3;
      const drop = document.createElement('i');
      drop.className = 'ink-pool';
      el.append(drop);
      tool.animate([{ top: `${y0}px` }, { top: `${y1}px` }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      drop.animate([{ top: `${y0 + w * 0.35}px`, height: '0px' }, { top: `${y1 + w * 0.36}px`, height: `${w * 0.16}px` }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      ov.animate([{ clipPath: 'inset(-30% -30% -80% -30%)' }, { clipPath: 'inset(130% -30% -80% -30%)' }], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      await wait(dur);
      drop.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 60px', opacity: 0 }], { duration: 400, easing: 'ease-in', fill: 'forwards' }).finished.then(() => drop.remove());
      await tool.animate([{ opacity: 1 }, { opacity: 0, translate: '0 20px' }], { duration: 250, fill: 'forwards' }).finished;
      return done();
    }
    tool.innerHTML = SPONGE;
    tool.style.width = `${w * 0.75}px`;
    const n = 4, top = (i) => (i ? `${(i * 100) / n}%` : '-30%'), bot = (i) => (i < n - 1 ? `${100 - ((i + 1) * 100) / n}%` : '-80%');
    ov.innerHTML = '';
    const bands = Array.from({ length: n }, (_, i) => {
      const b = document.createElement('i');
      b.className = 'ink-band';
      b.innerHTML = html;
      b.style.clipPath = `inset(${top(i)} -30% ${bot(i)} -30%)`;
      ov.append(b);
      return b;
    });
    for (let i = 0; i < n; i++) {
      const y = ((i + 0.5) * h * 1.25) / n - w * 0.26, ltr = i % 2 === 0, xa = -w * 0.3, xb = w * 0.6;
      const a = tool.animate([{ left: `${ltr ? xa : xb}px`, top: `${y}px`, rotate: '-8deg' }, { left: `${ltr ? xb : xa}px`, top: `${y}px`, rotate: '8deg' }], { duration: 240, easing: 'ease-in-out', fill: 'forwards' });
      bands[i].animate([{ clipPath: bands[i].style.clipPath }, { clipPath: ltr ? `inset(${top(i)} -30% ${bot(i)} 130%)` : `inset(${top(i)} 130% ${bot(i)} -30%)` }], { duration: 240, easing: 'ease-in-out', fill: 'forwards' });
      for (let k = 0; k < 3; k++) setTimeout(() => this.foam(el, Math.random() * w, y + w * 0.2), k * 70);
      await a.finished;
    }
    await tool.animate([{ opacity: 1 }, { opacity: 0, translate: '20px -20px' }], { duration: 220, fill: 'forwards' }).finished;
    done();
  }
  // Espuma de la esponja: una burbuja que sube y truena.
  foam(el, x, y) {
    if (!el.isConnected) return;
    const b = document.createElement('i'), s = 8 + Math.random() * 9;
    b.className = 'ink-foam';
    Object.assign(b.style, { left: `${x - s / 2}px`, top: `${y - s / 2}px`, width: `${s}px`, height: `${s}px` });
    el.append(b);
    b.animate([{ scale: 0, opacity: 1 }, { scale: 1, opacity: 1, offset: 0.4 }, { scale: 1.1, translate: '0 -20px', opacity: 0 }], { duration: 700 }).finished.then(() => b.remove());
  }
  // Tinta (15 nov 2026, el usuario escogió «desde la pantalla»): cada bola viene de enfrente, grande como si te la
  // aventaran, y se encoge hasta pegar en su carta; ahí revienta (la mancha aparece en inkOn con el retraso de su bola).
  inkSplash(ids) {
    buzz(30);
    this.inkIn = new Map();
    clearTimeout(this.inkClr);
    this.inkClr = setTimeout(() => (this.inkIn = null), 2500);
    if (reduced()) return;
    const box = this.el.getBoundingClientRect();
    ids.forEach((id, k) => {
      const t = this.cards[id]?.el;
      if (!t) return;
      const r = t.getBoundingClientRect(), d = k * 160, fly = 480, s = r.width * 0.75;
      this.inkIn.set(id, d + fly);
      const x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height * 0.45;
      const p = document.createElement('i');
      p.className = 'ink-drop';
      p.innerHTML = INK_BALL;
      Object.assign(p.style, { left: `${x - s / 2}px`, top: `${y - s / 2}px`, width: `${s}px`, height: `${s}px` });
      this.el.append(p);
      p.animate([{ translate: `${k % 2 ? 70 : -70}px 90px`, scale: 8, opacity: 0, rotate: '0deg' }, { opacity: 0.95, offset: 0.2 }, { translate: '0 0', scale: 1, opacity: 1, rotate: '200deg' }], { duration: fly, delay: d, easing: 'cubic-bezier(.55,0,.85,.4)', fill: 'backwards' }).finished.then(() => p.remove());
      setTimeout(() => {
        if (!t.isConnected) return;
        buzz(12);
        t.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '0 6px', rotate: `${k % 2 ? 4 : -4}deg` }, { translate: '0 0', rotate: '0deg' }], { duration: 300, easing: 'ease-out' });
        this.inkSpray(x, y, r.width * 0.7);
      }, d + fly);
    });
  }
  // Salpicadura: gotitas que salen disparadas (col = su color).
  inkSpray(x, y, dist, n = 10, col = INK) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random(), dd = dist * (0.6 + Math.random() * 0.7), w = 4 + Math.random() * 6;
      s.className = 'ink-spat';
      Object.assign(s.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, background: col });
      this.el.append(s);
      s.animate([{ translate: '0 0', scale: 1, opacity: 1 }, { translate: `${Math.cos(a) * dd}px ${Math.sin(a) * dd + 12}px`, scale: 0.5, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.4,1)' }).finished.then(() => s.remove());
    }
  }
  // Lo que hizo el jefe en esta jugada o robo, con su animación.
  foeFx(b) {
    const F = this.level.foe;
    if (!F || !b) return;
    const bar = this.el.querySelector('.foe-bar');
    if ((b.hit || b.hold) && bar && !reduced()) {
      bar.animate([{ translate: '0 0' }, { translate: '-4px 0' }, { translate: '4px 0' }, { translate: '0 0' }], { duration: 260 });
      this.foeEl?.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 300 });
    }
    // Kraken: salpica tinta o da el manotazo (la tinta lavada se escurre sola en foePaint).
    if (b.ink) this.inkSplash(b.ink);
    // Se lavó una mancha: la limpia la esponja o el jalador, uno y otro (foePaint la quita con inkClean).
    if (b.wash) this.washTool = (this.washK = (this.washK || 0) + 1) % 2 ? 'sponge' : 'squeegee';
    if (b.slam) this.krakenSlam(b.slam, b.unink || []);
    // Reloj: rebobina como video o se le traba la cinta contra el sello.
    if (b.rewind?.length) this.clockRewind(b.rewind, !!b.untop);
    if (b.raise != null) this.clockRaise(b.raise);
    if (b.crash) this.clockCrash();
    // Viento: sopla y se lleva cartas del descarte, o tus cartas pesan y no puede.
    if (b.gust) this.windGust(b.gust);
    if (b.hold && F.kind === 'wind') this.windHold();
    // Mano alien: sale y se lleva cartas del mazo, o te las regresa.
    if (b.grab) this.handGrab(b.grab);
    if (b.back) this.handBack(b.back);
    if (b.drop) this.handDrop(b.drop);
    // Medusa: la corriente entra por la orilla y brinca de carta en carta; al robar 3 veces, un arco la pasa a otra.
    if (b.zap) this.zapChain(b.zap);
    if (b.hop) this.zapHop(b.hop);
    if (b.unzap) b.unzap.forEach((id) => this.zapFlash(this.cards[id]?.el));
    // Con 4 cartas seguidas (MEDUSA_CALM) se apaga la más vieja, con su destello.
    if (b.calm != null) this.zapFlash(this.cards[b.calm]?.el);
    // Fénix: cae fuego desde arriba sobre las cartas.
    if (b.ash) this.fireFall(b.ash);
    // Y si cayó en una con enredadera, se quema (el hielo se derrite solo en refresh).
    if (b.melt) this.burnFx(b.melt.filter((id) => this.level.cards[id].vine != null), true);
    // Ilusionista: su magia.
    if (b.ilus) this.magicFx(b.ilus);
    // Ballena: se traga unas cartas (vuelan a su boca) y escupe otras encima.
    if (b.eat) this.whaleEat(b.eat);
    if (b.spit) this.whaleSpit(b.spit);
    if (b.gone) this.foeBeaten();
    this.foePaint();
  }
  // ---------- Mano alien (19 nov 2026, pedido del usuario; escogida en dev/ideas-19-nov-3.html) ----------
  // La mano sale de la orilla más cercana al mazo (parado, de abajo; acostado, de la derecha), con el brazo largo
  // detrás. Al llevarse cartas, la palma llega al mazo, las agarra (se ven en su mano) y se va; al regresarlas llega
  // con ellas, las suelta en el mazo y se va.
  // opp: de la orilla contraria (la mano que avienta tus cartas; así se entiende que ya no regresan).
  handEl(opp = false) {
    const top = this.stockTop()?.getBoundingClientRect() || this.stockEl.getBoundingClientRect(), box = this.el.getBoundingClientRect();
    const k = Math.max(1, top.width / 26), far = Math.max(innerWidth, innerHeight) + 300;
    const [cx, cy] = center(top);
    // De la orilla más cercana al mazo (19 nov 2026, el usuario: «¿no iba a salir del lado más cerca de las cartas?»):
    // abajo, a la izquierda o a la derecha.
    const edges = [[90, innerHeight - cy], [180, cx], [0, innerWidth - cx]];
    let [ang, dist] = edges.reduce((a, b) => (b[1] < a[1] ? b : a));
    if (opp) [ang, dist] = ang === 90 ? [270, cy] : ang === 180 ? [0, innerWidth - cx] : [180, cx];
    const h = document.createElement('div');
    h.className = 'alien-hand';
    // El brazo sigue (.ah-ext) hasta salirse de la pantalla: en PC el dibujo no alcanzaba la orilla y se veía cortado.
    h.innerHTML = `<i class="ah-ext"></i><span class="ah-grab" hidden>${'<i></i>'.repeat(3)}</span>${ALIEN_ARM}`;
    // La palma (22, 22 de su dibujo) en el centro de la carta de arriba del mazo; el brazo hacia la orilla.
    Object.assign(h.style, { left: `${cx - box.left - 22 * k}px`, top: `${cy - box.top - 22 * k}px`, width: `${240 * k}px`, height: `${44 * k}px`, transformOrigin: `${22 * k}px ${22 * k}px` });
    h.style.setProperty('--k', k);
    h.style.setProperty('--back', this.back);
    h.style.setProperty('--ang', `${ang}deg`);
    const at = (d) => `rotate(${ang}deg) translateX(${d}px)`;
    h.style.transform = at(far);
    this.el.append(h);
    const go = (d, ms, ease) => h.animate([{ transform: getComputedStyle(h).transform }, { transform: at(d) }], { duration: ms, easing: ease, fill: 'forwards' }).finished.then(() => (h.style.transform = at(d)));
    // 19 nov 2026 (el usuario: «se ve cortada, no se ve natural que agarre, de hecho se pasa»): llega sin pasarse, con
    // la palma junto a la carta (las puntas de los dedos sobre ella), sin salirse de la pantalla; cierra los dedos y las
    // cartas se ven derechas entre sus dedos. peek: solo se asoma en la orilla (para aventar).
    const stop = Math.max(0, Math.min(18 * k, dist - 16 * k)), peek = Math.max(stop, dist - 30 * k);
    return { h, grab: (n) => { const g = h.querySelector('.ah-grab'); g.hidden = !n; g.querySelectorAll('i').forEach((x, i) => (x.hidden = i >= n)); }, close: (on) => h.classList.toggle('closed', on), come: (d = stop) => go(d, 560, 'cubic-bezier(.22,.8,.3,1)'), leave: () => go(far, 640, 'cubic-bezier(.5,0,.75,.4)'), peek, ang };
  }
  async handGrab(n) {
    if (reduced()) return this.renderStock();
    this.stockShow = this.stock.length + n;
    this.renderStock();
    const m = this.handEl();
    await m.come();
    // Cierra los dedos y las cartas pasan del mazo a su mano.
    m.close(true);
    buzz(25);
    this.stockShow = null;
    this.renderStock();
    m.grab(Math.min(3, n));
    await wait(260);
    await m.leave();
    m.h.remove();
  }
  // Robaste muchas veces (19 nov 2026, el usuario: «¿y si la mano sale del lado contrario de la que agarra y las avienta?
  // con eso se entiende que ya no regresan»): la mano se asoma por la orilla contraria con tus cartas y las avienta
  // hacia afuera por ese lado; salen en arco, crecen y se van de la pantalla sin desvanecerse.
  async handDrop(n) {
    if (reduced()) return;
    const m = this.handEl(true);
    m.grab(Math.min(3, n));
    m.close(true);
    await m.come(m.peek);
    const g = m.h.querySelector('.ah-grab').getBoundingClientRect();
    m.grab(0);
    m.close(false);
    m.h.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
    buzz(30);
    // Hacia adelante: lejos de la mano, cruzando la pantalla hasta salirse por el otro lado (ux, uy; 19 nov 2026, el
    // usuario: «la aventada está al revés»), abiertas a los lados (px, py).
    const a = (m.ang * Math.PI) / 180, ux = -Math.cos(a), uy = -Math.sin(a), px = -uy, py = ux, w = g.width || this.u;
    const out = Math.max(innerWidth, innerHeight) * 1.25;
    for (let i = 0; i < Math.min(3, n); i++) {
      const f = this.flyer({}, { left: g.left, top: g.top, width: w }, false);
      const sideK = (i - 1) * out * 0.35, dx = ux * out + px * sideK, dy = uy * out + py * sideK - out * 0.15;
      const sp = (i % 2 ? -1 : 1) * (320 + i * 70);
      f.animate([
        { translate: '0 0', rotate: '0deg', scale: 1 },
        { translate: `${dx * 0.4}px ${dy * 0.4 - out * 0.12}px`, rotate: `${sp * 0.5}deg`, scale: 1.5, offset: 0.5 },
        { translate: `${dx}px ${dy}px`, rotate: `${sp}deg`, scale: 2 },
      ], { duration: 1150 + i * 120, delay: i * 120, easing: 'cubic-bezier(.3,.55,.45,1)', fill: 'both' }).finished.then(() => f.remove());
    }
    await wait(380);
    await m.leave();
    m.h.remove();
  }
  async handBack(n) {
    if (reduced()) return this.renderStock();
    this.stockShow = this.stock.length - n;
    this.renderStock();
    const m = this.handEl();
    m.grab(Math.min(3, n));
    await m.come();
    m.grab(0);
    this.stockShow = null;
    this.renderStock();
    squash(this.stockTop());
    buzz(15);
    await wait(150);
    await m.leave();
    m.h.remove();
  }
  // ---------- Viento solar (17 nov 2026; el usuario escogió en dev/viento.html) ----------
  // Remolino «B» sobre el descarte con chispas doradas (las del viento solar, sin su sol). 17 nov 2026 (el usuario:
  // «el remolino podríamos hacerlo más vistoso»): tres brazos en espiral con contorno de tinta, uno adentro que gira al
  // revés, un brillo dorado al centro, rayas de viento que entran a la mesa y chispas que dan vueltas y se cierran.
  windSwirl() {
    const r = this.wasteEl.getBoundingClientRect(), box = this.el.getBoundingClientRect(), s = r.width * 2.5;
    const cx = r.left - box.left + r.width / 2, cy = r.top - box.top + r.height / 2;
    const w = document.createElement('i');
    w.className = 'wnd-swirl';
    Object.assign(w.style, { left: `${cx - s / 2}px`, top: `${cy - s / 2}px`, width: `${s}px`, height: `${s}px` });
    // Un brazo en espiral (de afuera hacia el centro), girado a.
    const arm = (a, r0, r1, turns) => {
      let d = '';
      for (let k = 0; k <= 24; k++) {
        const t = k / 24, rr = r1 - (r1 - r0) * t, q = a + t * turns * Math.PI * 2;
        d += `${k ? 'L' : 'M'}${(50 + Math.cos(q) * rr).toFixed(1)} ${(50 + Math.sin(q) * rr).toFixed(1)}`;
      }
      return d;
    };
    const arms = (r0, r1, turns, col, wd) => [0, 1, 2].map((k) => { const d = arm((k * Math.PI * 2) / 3, r0, r1, turns); return `<path d="${d}" stroke="${INKF}" stroke-width="${wd + 3}"/><path d="${d}" stroke="${col}" stroke-width="${wd}"/>`; }).join('');
    w.innerHTML = `<i class="ws-glow"></i><svg class="ws-out" viewBox="0 0 100 100"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${arms(10, 46, 0.55, '#fff', 4.2)}</g></svg><svg class="ws-in" viewBox="0 0 100 100"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${arms(4, 28, 0.6, '#ffe08a', 3.4)}</g><circle cx="50" cy="50" r="6" fill="#fff6c8" stroke="${INKF}" stroke-width="2.4"/></svg>`;
    // Chispas doradas en espiral: cada una da vueltas alrededor del remolino y se va cerrando.
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('b');
      p.style.setProperty('--a', `${(i / 22) * 360}deg`);
      p.style.setProperty('--d', `${-(i % 7) * 0.13}s`);
      p.style.setProperty('--r', `${(s / 2) * (0.55 + (i % 5) * 0.1)}px`);
      if (i % 3 === 0) p.className = 'big';
      w.append(p);
    }
    this.el.append(w);
    w.animate([{ scale: 0, rotate: '90deg', opacity: 0 }, { scale: 1.12, rotate: '-10deg', opacity: 1, offset: 0.7 }, { scale: 1, rotate: '0deg', opacity: 1 }], { duration: 380, easing: 'ease-out', fill: 'forwards' });
    // Rayas de viento que entran desde las orillas hacia el remolino.
    let on = true;
    (async () => {
      while (on && this.el.isConnected) {
        const l = document.createElement('i'), a = Math.random() * Math.PI * 2, d0 = Math.max(box.width, box.height) * 0.55, len = 40 + Math.random() * 60;
        l.className = 'wnd-streak';
        Object.assign(l.style, { left: `${cx}px`, top: `${cy}px`, width: `${len}px`, rotate: `${a}rad` });
        this.el.append(l);
        l.animate([{ translate: `${Math.cos(a) * d0}px ${Math.sin(a) * d0}px`, opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { translate: `${Math.cos(a) * s * 0.3}px ${Math.sin(a) * s * 0.3}px`, opacity: 0 }], { duration: 420, easing: 'ease-in' }).finished.then(() => l.remove());
        await wait(55);
      }
    })();
    return async () => {
      on = false;
      await w.animate([{ scale: 1, opacity: 1, rotate: '0deg' }, { scale: 1.7, opacity: 0, rotate: '-60deg' }], { duration: 360, easing: 'ease-in', fill: 'forwards' }).finished;
      w.remove();
    };
  }
  // Se lleva cartas del descarte (take, de arriba hacia abajo): si son varias, la de arriba sale girando al espacio y las
  // demás vuelan al fondo del mazo.
  windGust({ take, lost }) {
    buzz([20, 30, 20]);
    // Mientras cae tu carta, el descarte la enseña; luego el viento se la lleva.
    this.wasteShow = take[0];
    setTimeout(async () => {
      if (reduced()) {
        this.wasteShow = null;
        this.renderWaste();
        this.renderStock();
        return;
      }
      await this.wasteEl.firstElementChild?.animate([{ rotate: '0deg' }, { rotate: '-7deg', translate: '-3px -2px' }, { rotate: '5deg' }, { rotate: '0deg' }], { duration: 360 }).finished;
      const stop = this.windSwirl();
      await wait(260);
      const from = this.wasteEl.getBoundingClientRect();
      const runs = take.map((c, k) => wait(k * 240).then(() => {
        // Debajo se asoma la siguiente (o la que te queda).
        this.wasteShow = take[k + 1] || null;
        this.renderWaste();
        const f = this.flyer(c, from, true);
        return lost && !k ? this.windSpace(f, from) : this.windBottom(f, from);
      }));
      await Promise.all(runs);
      this.renderStock();
      await stop();
    }, reduced() ? 0 : FLY_MS + 120);
  }
  // Primero el remolino la jala: da una vuelta en espiral alrededor del descarte, ladeándose (fotogramas desde el centro).
  windSpin(R, turns = 1, a0 = 0) {
    const fr = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10, a = a0 - t * turns * Math.PI * 2, rr = R * Math.sin(t * Math.PI * 0.5);
      fr.push({ translate: `${(Math.cos(a) * rr).toFixed(1)}px ${(Math.sin(a) * rr * 0.55).toFixed(1)}px`, rotate: `${-t * 300}deg`, scale: `${1 - t * 0.15}`, offset: t * 0.5 });
    }
    return fr;
  }
  // Estela dorada: chispas que se quedan atrás mientras vuela (dur ms).
  windTrail(f, dur, gold = true) {
    const box = this.el.getBoundingClientRect(), t0 = performance.now();
    const go = () => {
      if (!f.isConnected || performance.now() - t0 > dur) return;
      const q = f.getBoundingClientRect(), p = document.createElement('i'), sz = 5 + Math.random() * 7;
      p.className = `wnd-dot${gold ? '' : ' w'}`;
      Object.assign(p.style, { left: `${q.left - box.left + q.width / 2 - sz / 2 + (Math.random() - 0.5) * q.width * 0.4}px`, top: `${q.top - box.top + q.height / 2 - sz / 2 + (Math.random() - 0.5) * q.height * 0.4}px`, width: `${sz}px`, height: `${sz}px` });
      this.el.append(p);
      p.animate([{ scale: 1, opacity: 1 }, { scale: 0, opacity: 0, translate: `${(Math.random() - 0.5) * 20}px ${8 + Math.random() * 14}px` }], { duration: 520, easing: 'ease-out' }).finished.then(() => p.remove());
      setTimeout(go, 32);
    };
    go();
  }
  // Al espacio (17 nov 2026, el usuario: «la que se va, más vistosa»): el remolino la jala en espiral, sale disparada
  // hacia arriba con estela dorada, se hace chiquita y al final brilla como estrella y desaparece.
  async windSpace(f, from) {
    const R = from.width * 0.75, top = from.top + from.height / 2;
    const dx = Math.min(innerWidth - from.right, from.width * 3) + from.width * 0.5, dy = -top - from.height;
    const dur = 1250;
    f.style.zIndex = 9999;
    this.windTrail(f, dur);
    await f.animate([...this.windSpin(R, 1.1), { translate: `${dx * 0.35}px ${dy * 0.45}px`, rotate: '-560deg', scale: '0.6', offset: 0.75 }, { translate: `${dx}px ${dy}px`, rotate: '-760deg', scale: '0.12', offset: 1 }], { duration: dur, easing: 'cubic-bezier(.45,0,.75,.6)', fill: 'forwards' }).finished;
    // Destello de estrella donde se pierde (si quedó a la vista).
    const q = f.getBoundingClientRect(), box = this.el.getBoundingClientRect();
    f.remove();
    const x = Math.min(Math.max(q.left + q.width / 2, 20), innerWidth - 20), y = Math.max(q.top + q.height / 2, 24);
    const st = document.createElement('i');
    st.className = 'wnd-ping';
    st.innerHTML = `<svg viewBox="0 0 40 40">${star4(20, 20, 18, '#ffd54a', 2.4)}</svg>`;
    Object.assign(st.style, { left: `${x - box.left - 18}px`, top: `${y - box.top - 18}px` });
    this.el.append(st);
    st.animate([{ scale: 0, rotate: '0deg', opacity: 1 }, { scale: 1.3, rotate: '90deg', opacity: 1, offset: 0.45 }, { scale: 0, rotate: '180deg', opacity: 0 }], { duration: 560, easing: 'ease-out' }).finished.then(() => st.remove());
    sparkle({ x, y }, 8);
  }
  // Al fondo del mazo: el remolino la da media vuelta, vuela girando con su estela, llega boca abajo y se mete abajo.
  async windBottom(f, from) {
    const t = (this.stockEls?.[0] || this.stockEl).getBoundingClientRect(), [ax, ay] = center(from), [bx, by] = center(t);
    f.style.zIndex = 9998;
    const dur = 950;
    this.windTrail(f, dur * 0.8, false);
    const spin = this.windSpin(from.width * 0.6, 0.7, Math.PI);
    await f.animate([...spin, { translate: `${(bx - ax) * 0.5}px ${(by - ay) * 0.5 - from.height * 0.7}px`, rotate: '-430deg', scale: '1', offset: 0.75 }, { translate: `${bx - ax}px ${by - ay}px`, rotate: '-540deg', scale: `${t.width / from.width}`, offset: 1 }], { duration: dur, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'forwards' }).finished;
    f.classList.remove('up');
    await f.animate([{ opacity: 1, translate: `${bx - ax}px ${by - ay}px` }, { opacity: 0, translate: `${bx - ax}px ${by - ay + 6}px` }], { duration: 180, fill: 'forwards' }).finished;
    f.remove();
    this.stockEl.animate([{ translate: '0 0' }, { translate: '0 3px' }, { translate: '0 0' }], { duration: 200 });
  }
  // Tus cartas pesan: el remolino las agita tres veces, no se mueven y el Viento pierde vida.
  windHold() {
    buzz([30, 30, 60]);
    if (reduced()) return;
    setTimeout(async () => {
      const stop = this.windSwirl(), top = this.wasteEl.firstElementChild;
      for (let k = 0; k < 3; k++) await top?.animate([{ rotate: '0deg', translate: '0 0' }, { rotate: '-6deg', translate: '-4px -3px' }, { rotate: '0deg', translate: '0 0' }], { duration: 300 }).finished;
      this.windStamp();
      await stop();
    }, FLY_MS + 120);
  }
  // Pesan (17 nov 2026, el usuario: «la parte de cubrirla que se vea más bonita»): la carta se asienta con un golpe
  // dorado (aro y chispas); luego queda bañada en oro con un brillo que pasa y estrellitas (CSS .wnd-heavy).
  windStamp() {
    if (reduced()) return;
    const el = this.wasteEl, r = el.getBoundingClientRect(), box = this.el.getBoundingClientRect();
    el.firstElementChild?.animate([{ translate: '0 -14px', scale: '1.08' }, { translate: '0 0', scale: '1.1 .88', offset: 0.45 }, { scale: '.97 1.03', offset: 0.7 }, { translate: '0 0', scale: '1' }], { duration: 460, easing: 'ease-out' });
    const ring = document.createElement('i');
    ring.className = 'wnd-ring';
    Object.assign(ring.style, { left: `${r.left - box.left + r.width / 2 - r.width}px`, top: `${r.bottom - box.top - r.width * 0.3}px`, width: `${r.width * 2}px`, height: `${r.width * 0.6}px` });
    this.el.append(ring);
    ring.animate([{ scale: 0.3, opacity: 1 }, { scale: 1.3, opacity: 0 }], { duration: 520, delay: 180, easing: 'ease-out', fill: 'backwards' }).finished.then(() => ring.remove());
    setTimeout(() => sparkle({ x: r.left + r.width / 2, y: r.bottom - 4 }, 10), 200);
  }
  // ---------- Reloj del vacío (16 nov 2026; el usuario escogió en dev/reloj.html) ----------
  // Rebobinado «C»: la mesa se destiñe con rayas como video rebobinando y las cartas regresan a su lugar (congeladas «B»).
  // En toda la pantalla (17 nov 2026, el usuario).
  clockVhs(on) {
    const v = this.el.querySelector(':scope > .clk-vhs');
    this.el.classList.toggle('clk-rw', on);
    if (!on) return v?.remove();
    if (!v) this.el.insertAdjacentHTML('beforeend', '<i class="clk-vhs"><i></i></i>');
  }
  // untop: la que regresa estaba arriba del descarte (si robaste después, el descarte no cambia).
  clockRewind(ids, untop) {
    buzz([20, 40, 20]);
    // Si estaba arriba, mientras llega al descarte se sigue viendo ahí; luego todas regresan.
    const last = this.level.cards[ids[0]];
    if (untop) this.wasteShow = { rank: E.rankOf(last, this.st), suit: this.st.suit?.[ids[0]] ?? last.suit };
    const go = () => {
      this.clockVhs(!reduced());
      const from = this.wasteEl.getBoundingClientRect();
      this.wasteShow = null;
      this.renderWaste();
      this.sync();
      ids.forEach((id, k) => setTimeout(() => {
        const c = this.cards[id];
        if (c.el || c.removed) return;
        if (this.st.spot?.[id] == null) this.returnToBoard(c, from);
        else this.clockFly(c, from);
        this.foePaint();
      }, reduced() ? 0 : 120 + k * 220));
      setTimeout(() => this.clockVhs(false), reduced() ? 0 : 520 + ids.length * 220);
    };
    setTimeout(go, reduced() ? 0 : FLY_MS + 120);
  }
  // La que robaste sube del descarte y queda encima de una carta de la mesa (como lo que escupe la Ballena), congelada.
  clockRaise(id) {
    buzz([20, 40, 20]);
    const c = this.cards[id];
    this.wasteShow = { rank: E.rankOf(c, this.st), suit: this.st.suit?.[id] ?? c.suit };
    setTimeout(() => {
      this.clockVhs(!reduced());
      const from = this.wasteEl.getBoundingClientRect();
      this.wasteShow = null;
      this.renderWaste();
      // Después de un robo todavía no se marcaba que la carta volvió a la mesa.
      this.sync();
      if (!c.el && !c.removed) {
        // Como lo que escupe la Ballena: va encima de su carta (placeSpat) y vuela del descarte hasta ahí.
        this.clockFly(c, from);
        this.foePaint();
      }
      setTimeout(() => this.clockVhs(false), reduced() ? 0 : 740);
    }, reduced() ? 0 : FLY_MS + 120);
  }
  // Una carta que el Reloj pone en otro lugar (encima de otra o donde estaba una especial): con su número y palo nuevos,
  // vuela del descarte hasta ahí.
  clockFly(c, from) {
    this.makeCardEl(c);
    c.el.classList.add('up');
    const box = c.el.querySelector('.inner');
    if (box) box.outerHTML = `<div class="inner">${faceHTML({ ...c, suit: this.st.suit?.[c.id] ?? c.suit }, E.rankOf(c, this.st))}${backHTML(c)}</div>`;
    this.placeSpat(c);
    const el = c.el, [ax, ay] = center(from), [bx, by] = center(el.getBoundingClientRect());
    toss(el, { x0: ax - bx, y0: ay - by, s0: from.width / this.u }, {}, 360).then(() => {
      el.getAnimations().forEach((x) => x.cancel());
      squash(el);
    });
  }
  // Contra el sello: la carta jala hacia atrás tres veces, la mesa brinca a saltos y se corta de golpe.
  clockCrash() {
    buzz([30, 30, 60]);
    if (reduced()) return;
    setTimeout(async () => {
      this.clockVhs(true);
      const top = this.wasteEl.firstElementChild;
      for (let k = 0; k < 3; k++) {
        await top?.animate([{ translate: '0 0' }, { translate: '0 -8px' }, { translate: '0 0' }], { duration: 240, easing: 'steps(4)' }).finished;
        this.wasteEl.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 180 });
      }
      await this.el.animate([{ translate: '0 0' }, { translate: '0 -6px' }, { translate: '0 5px' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 360, easing: 'steps(5)' }).finished;
      this.clockVhs(false);
      const fl = document.createElement('i');
      fl.className = 'clk-flash';
      this.el.append(fl);
      fl.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 300 }).finished.then(() => fl.remove());
    }, FLY_MS + 120);
  }
  // ---------- Medusa de plasma (16 nov 2026; el usuario escogió en dev/medusa.html) ----------
  // Chispas «B»: arcos que chisporrotean por la orilla de la carta. Un solo reloj los vuelve a dibujar todos (zapTick).
  zapOn(c, on) {
    const ov = c.el.querySelector(':scope > .zap-ov');
    c.el.classList.toggle('zapped', on);
    if (!on) return ov?.remove();
    if (ov) return;
    c.el.insertAdjacentHTML('beforeend', '<i class="zap-ov"><svg viewBox="-14 -14 128 168" preserveAspectRatio="none"></svg></i>');
    this.zapTick();
  }
  zapTick() {
    if (this.zapIv) return;
    const draw = () => {
      const ovs = this.el.isConnected ? this.el.querySelectorAll('.zap-ov svg') : [];
      if (!ovs.length) return clearInterval(this.zapIv), (this.zapIv = null);
      ovs.forEach((s) => {
        let h = '';
        for (let k = 0; k < 3; k++) {
          const t0 = Math.random(), [x1, y1] = zapEdge(t0), [x2, y2] = zapEdge(t0 + 0.06 + Math.random() * 0.12);
          h += `<path d="${zigPath(x1, y1, x2, y2, 6, 11)}"/>`;
        }
        s.innerHTML = h;
      });
    };
    draw();
    this.zapIv = setInterval(draw, reduced() ? 700 : 110);
  }
  // Un rayo (coordenadas de la pantalla) que parpadea y se apaga.
  zapBolt(x1, y1, x2, y2, { w = 5, dur = 340, n = 9, j = 14 } = {}) {
    const box = this.el.getBoundingClientRect(), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'zap-bolt');
    const [a, b, c, d] = [x1 - box.left, y1 - box.top, x2 - box.left, y2 - box.top];
    const paint = () => (s.innerHTML = `<path class="zb1" stroke-width="${w}" d="${zigPath(a, b, c, d, n, j)}"/><path class="zb2" d="${zigPath(a, b, c, d, n, j * 0.7)}"/>`);
    paint();
    this.el.append(s);
    const iv = setInterval(paint, 60);
    s.animate([{ opacity: 1 }, { opacity: 0.4, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: dur }).finished.then(() => (clearInterval(iv), s.remove()));
  }
  zapSparks(x, y, n = 10, dist = 34) {
    const box = this.el.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = dist * (0.6 + Math.random() * 0.8);
      p.className = `zap-spk${i % 3 ? '' : ' c'}`;
      Object.assign(p.style, { left: `${x - box.left}px`, top: `${y - box.top}px`, rotate: `${(a * 180) / Math.PI + 90}deg` });
      this.el.append(p);
      p.animate([{ translate: '0 0', scale: 1, opacity: 1 }, { translate: `${Math.cos(a) * d}px ${Math.sin(a) * d}px`, scale: 0.3, opacity: 0 }], { duration: 420 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.4,1)' }).finished.then(() => p.remove());
    }
  }
  zapJolt(el) {
    el?.animate([{ translate: '0 0' }, { translate: '-3px 2px' }, { translate: '3px -2px' }, { translate: '-2px 1px' }, { translate: '0 0' }], { duration: 260, composite: 'add' });
  }
  // Llegada «2»: entra por la orilla derecha y brinca de una carta a otra; cada una prende al llegarle el rayo.
  zapChain(ids) {
    buzz([10, 30, 10]);
    this.zapWait = new Set([...(this.zapWait || []), ...ids]);
    if (reduced()) return (this.zapWait = null);
    const box = this.el.getBoundingClientRect();
    let from = [box.right + 10, box.top + box.height * 0.12];
    ids.forEach((id, k) => {
      const el = this.cards[id]?.el;
      if (!el) return this.zapWait.delete(id);
      const to = center(el.getBoundingClientRect()), p = from;
      from = to;
      setTimeout(() => {
        this.zapBolt(p[0], p[1], to[0], to[1], { dur: 300 });
        setTimeout(() => {
          this.zapWait?.delete(id);
          if (!el.isConnected) return;
          buzz(8);
          this.zapJolt(el);
          this.zapSparks(to[0], to[1], 9);
          this.foePaint();
        }, 110);
      }, k * 300);
    });
  }
  // Al robar 3 veces: un arco «1» pasa la corriente de una carta a otra.
  zapHop([a, b]) {
    const ea = this.cards[a]?.el, eb = this.cards[b]?.el;
    if (!ea || !eb || reduced()) return;
    (this.zapWait ||= new Set()).add(b);
    const [x1, y1] = center(ea.getBoundingClientRect()), [x2, y2] = center(eb.getBoundingClientRect());
    this.zapJolt(ea);
    this.zapBolt(x1, y1, x2, y2, { w: 5, dur: 420, j: 18 });
    setTimeout(() => {
      this.zapWait?.delete(b);
      buzz(10);
      this.zapJolt(eb);
      this.zapSparks(x2, y2, 10);
      this.foePaint();
    }, 160);
  }
  // Descarga «1»: un anillo de luz y chispas donde estaba la carta (xy de la pantalla o su elemento).
  zapFlash(at) {
    if (!at || reduced()) return;
    const [x, y] = Array.isArray(at) ? at : center(at.getBoundingClientRect()), box = this.el.getBoundingClientRect();
    buzz(12);
    const r = document.createElement('i');
    r.className = 'zap-ring';
    Object.assign(r.style, { left: `${x - box.left}px`, top: `${y - box.top}px`, width: `${this.u * 1.6}px` });
    this.el.append(r);
    r.animate([{ scale: 0.25, opacity: 1 }, { scale: 1.4, opacity: 0 }], { duration: 480, easing: 'ease-out' }).finished.then(() => r.remove());
    this.zapSparks(x, y, 14, this.u * 0.7);
  }
  // Niega «3»: tocaste una con chispas que no es del color del descarte. Toque eléctrico y los dos palos (el de la
  // carta y el del descarte) brincan para que se vea que no son del mismo color. No cuesta nada.
  zapDeny(c) {
    buzz([20, 30, 20]);
    this.shake(c.el);
    if (reduced()) return;
    const [x, y] = center(c.el.getBoundingClientRect());
    c.el.animate([{ filter: 'none' }, { filter: 'brightness(2.2) saturate(0)' }, { filter: 'none' }], { duration: 300 });
    this.zapSparks(x, y, 8, this.u * 0.5);
    const top = [...this.wasteEl.querySelectorAll('.cs')].pop();
    setTimeout(() => [c.el.querySelector('.cs'), top].forEach((s) => s?.animate([{ scale: 1 }, { scale: 1.7 }, { scale: 1 }, { scale: 1.7 }, { scale: 1 }, { scale: 1.7 }, { scale: 1 }], { duration: 900, easing: 'ease-in-out' })), 200);
  }
  // Ilusionista (15 nov 2026, pedido del usuario: «mucho más llamativo»): una estrella brillante cae desde arriba
  // sobre cada carta; al llegar, la carta destella, sale un anillo de luz, revientan estrellitas y gira con su número
  // nuevo (que no se ve hasta que llega la estrella: magic-wait).
  magicFx(ids) {
    buzz([15, 40, 15]);
    if (reduced()) return;
    const box = this.el.getBoundingClientRect();
    ids.forEach((id, k) => {
      const el = this.cards[id]?.el;
      if (!el) return;
      el.classList.add('magic-wait');
      const r = el.getBoundingClientRect(), d = k * 70, fall = 420;
      const x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height / 2, x0 = x + (k % 2 ? 50 : -50);
      const p = document.createElement('i');
      p.className = 'magic-drop';
      p.innerHTML = SPARK_SVG;
      this.el.append(p);
      p.animate([{ translate: `${x0}px -60px`, scale: 0.5, rotate: '0deg', opacity: 0 }, { opacity: 1, offset: 0.15 }, { translate: `${x}px ${y}px`, scale: 1.2, rotate: '200deg', opacity: 1, offset: 0.9 }, { translate: `${x}px ${y}px`, scale: 2, rotate: '240deg', opacity: 0 }], { duration: fall + 60, delay: d, easing: 'cubic-bezier(.45,0,.85,.55)', fill: 'both' }).finished.then(() => p.remove());
      setTimeout(() => {
        el.classList.remove('magic-wait');
        if (!el.isConnected) return;
        buzz(8);
        el.querySelector('.inner')?.animate([{ rotate: 'y 0deg' }, { rotate: 'y 90deg', offset: 0.5 }, { rotate: 'y 0deg' }], { duration: 420 });
        el.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.8) drop-shadow(0 0 14px #7fa4ff)', offset: 0.25 }, { filter: 'brightness(1)' }], { duration: 700 });
        const ring = document.createElement('i');
        ring.className = 'magic-ring';
        Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, width: `${r.width * 1.3}px` });
        this.el.append(ring);
        ring.animate([{ scale: 0.3, opacity: 1 }, { scale: 1.6, opacity: 0 }], { duration: 560, easing: 'ease-out' }).finished.then(() => ring.remove());
        const cols = ['#ffd54a', '#7fa4ff', '#ff8fd8', '#fff', '#b98cff'];
        for (let i = 0; i < 12; i++) {
          const s = document.createElement('i'), a = (i / 12) * Math.PI * 2 + k, dist = r.width * (0.8 + (i % 3) * 0.3);
          s.className = 'magic-star';
          Object.assign(s.style, { left: `${x}px`, top: `${y}px`, background: cols[i % cols.length], width: `${8 + (i % 3) * 5}px` });
          this.el.append(s);
          s.animate([{ translate: '0 0', scale: 0.4, rotate: '0deg', opacity: 1 }, { translate: `${Math.cos(a) * dist}px ${Math.sin(a) * dist}px`, scale: 1, rotate: '180deg', opacity: 1, offset: 0.6 }, { translate: `${Math.cos(a) * dist * 1.2}px ${Math.sin(a) * dist * 1.2 + 12}px`, scale: 0.2, rotate: '260deg', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.then(() => s.remove());
        }
      }, d + fall);
    });
  }
  // Fénix: bolas de fuego caen desde arriba de la pantalla, una tras otra, y al tocar la carta la prenden (su fuego
  // aparece en refresh, con el retraso de su bola: fireIn).
  fireFall(ids) {
    buzz(25);
    this.fireIn = new Map();
    if (reduced()) return;
    const box = this.el.getBoundingClientRect();
    ids.forEach((id, k) => {
      const t = this.cards[id]?.el;
      if (!t) return;
      const r = t.getBoundingClientRect(), p = document.createElement('i'), d = k * 110, fall = 520;
      this.fireIn.set(id, d + fall - 60);
      p.className = 'fire-drop';
      p.innerHTML = '<i></i>';
      this.el.append(p);
      const x = r.left - box.left + r.width / 2, y = r.top - box.top + r.height * 0.45, x0 = x + (k % 2 ? 40 : -40);
      p.animate([{ translate: `${x0}px -60px`, scale: 0.7, opacity: 0 }, { translate: `${x0 + (x - x0) * 0.2}px ${y * 0.15}px`, opacity: 1, offset: 0.15 }, { translate: `${x}px ${y}px`, scale: 1.1, opacity: 1, offset: 0.92 }, { translate: `${x}px ${y}px`, scale: 1.8, opacity: 0 }], { duration: fall + 80, delay: d, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'both' }).finished.then(() => p.remove());
      setTimeout(() => {
        if (!t.isConnected) return;
        buzz(12);
        t.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 0' }], { duration: 220, easing: 'ease-out' });
        const [cx, cy] = center(t.getBoundingClientRect());
        sparkle({ x: cx, y: cy }, 6);
      }, d + fall - 40);
    });
  }
  // Manotazo (15 nov 2026, el usuario escogió el de dev/kraken-tinta.html): el tentáculo baja de arriba a la derecha,
  // se levanta y golpea de arriba abajo como la palanca del tragamonedas; la mesa tiembla, todas las cartas brincan y
  // sale «¡PUM!» grande enfrente; las revueltas cambian de número y palo justo con el golpe y a la mitad de las manchadas
  // se le cae la tinta, que sale volando (unink).
  async krakenSlam(ids, unink = []) {
    // Hasta el golpe se quedan con su cara de antes (refresh no las repinta) y con su tinta.
    this.slamHold = new Set(ids);
    this.inkHold = new Set(unink);
    const shake = () => {
      this.inkHold = null;
      for (const id of unink) {
        const c = this.cards[id], ov = c?.el?.querySelector(':scope > .ink-ov');
        if (!ov) continue;
        c.el.classList.remove('inked');
        ov.classList.add('out');
        if (reduced()) {
          ov.remove();
          continue;
        }
        const r = c.el.getBoundingClientRect(), box = this.el.getBoundingClientRect(), dx = (id % 2 ? 1 : -1) * (30 + (id % 4) * 12);
        ov.animate([{ translate: '0 0', scale: 1, rotate: '0deg', opacity: 1 }, { translate: `${dx}px -50px`, scale: 1.25, rotate: `${dx / 2}deg`, opacity: 1, offset: 0.4 }, { translate: `${dx * 1.6}px 40px`, scale: 0.6, rotate: `${dx}deg`, opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.3,.6,.6,1)', fill: 'forwards' }).finished.then(() => ov.remove());
        this.inkSpray(r.left - box.left + r.width / 2, r.top - box.top + r.height / 2, r.width * 0.9, 12);
      }
    };
    const swap = () => {
      this.slamHold = null;
      for (const id of ids) {
        const c = this.cards[id];
        if (!c?.el) continue;
        const box = c.el.querySelector('.inner');
        if (box) box.outerHTML = `<div class="inner">${faceHTML({ ...c, suit: this.st.suit?.[id] ?? c.suit }, E.rankOf(c, this.st))}${backHTML(c)}</div>`;
        c.el.dataset.sh = E.rankOf(c, this.st);
      }
    };
    if (reduced()) return (swap(), shake(), this.showStreak('¡PUM!'));
    this.busy = true;
    // Las poses están hechas para una mesa de 334 de ancho: se escalan al ancho de la mesa y se bajan a las cartas de
    // enfrente (las libres más abajo).
    const W = this.wrapEl.offsetWidth, k = W / 334, live = this.cards.filter((c) => c.el && !c.removed && !this.st.rem[c.id]);
    const front = live.length ? Math.max(...live.map((c) => parseFloat(c.el.style.top))) + this.boardEl.offsetTop + this.u * 0.7 : this.wrapEl.offsetHeight / 2;
    const map = (P) => P.map(([x, y]) => [x * k, front + (y - 159) * k]);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'kraken-arm');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    svg.append(g);
    this.wrapEl.append(svg);
    const pose = (from, to, ms, ease, wob) => {
      const A = map(from), B = map(to), t0 = performance.now();
      return new Promise((ok) => {
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms), e = ease(t);
          g.innerHTML = tentPath(A.map((p, i) => [p[0] + (B[i][0] - p[0]) * e, p[1] + (B[i][1] - p[1]) * e]), 44 * k, wob * Math.sin(Math.PI * t), now / 80);
          if (t < 1) requestAnimationFrame(step);
          else ok();
        };
        requestAnimationFrame(step);
      });
    };
    const io = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), inn = (t) => t * t * t, out = (t) => 1 - (1 - t) ** 3;
    const lift = SLAM_POSE.up.map(([x, y]) => [x + 6, y - 14]);
    buzz(20);
    await pose(SLAM_POSE.hide, SLAM_POSE.up, 600, out, 1);
    await pose(SLAM_POSE.up, lift, 300, io, 1.4);
    await pose(lift, SLAM_POSE.hit, 200, inn, 0.3);
    // ¡Golpe!
    buzz([60, 30, 60, 30, 40]);
    this.wrapEl.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '0 16px' }, { translate: '-12px -7px', rotate: '-1.5deg' }, { translate: '11px 6px', rotate: '1.2deg' }, { translate: '-7px -3px', rotate: '-.6deg' }, { translate: '4px 2px' }, { translate: '0 0', rotate: '0deg' }], { duration: 760, easing: 'ease-out' });
    const pum = document.createElement('i');
    pum.className = 'kraken-pum';
    pum.textContent = '¡PUM!';
    this.wrapEl.append(pum);
    pum.animate([{ scale: 0.2, rotate: '-12deg', opacity: 0 }, { scale: 1.35, rotate: '6deg', opacity: 1, offset: 0.35 }, { scale: 1, rotate: '-3deg', opacity: 1, offset: 0.6 }, { scale: 1.05, opacity: 1, offset: 0.85 }, { scale: 1.3, opacity: 0 }], { duration: 1100, fill: 'forwards' }).finished.then(() => pum.remove());
    live.forEach((c, i) => c.el.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${((c.id % 5) - 2) * 6}px -${40 + (c.id % 3) * 10}px`, rotate: `${(c.id % 2 ? 1 : -1) * (10 + (c.id % 5) * 4)}deg`, offset: 0.45 }, { translate: '0 0', rotate: '0deg' }], { duration: 700, delay: (i % 6) * 25, easing: 'cubic-bezier(.3,1.3,.5,1)' }));
    const box = this.el.getBoundingClientRect(), wr = this.wrapEl.getBoundingClientRect();
    this.inkSpray(wr.left - box.left + 120 * k, wr.top - box.top + front, 60 * k, 14, '#3a2a14');
    // Cambian justo con el golpe, detrás del ¡PUM!, y la tinta suelta sale volando.
    swap();
    shake();
    setTimeout(() => (this.busy = false), 280);
    await pose(SLAM_POSE.hit, SLAM_POSE.rest, 200, out, 0.6);
    await wait(650);
    await pose(SLAM_POSE.rest, SLAM_POSE.hide, 650, inn, 1.2);
    svg.remove();
  }
  // Ballena (15 nov 2026, pedido del usuario: no se ve): un aire sube por la mesa y jala las cartas hacia arriba (lejos
  // del mazo): tiemblan, se estiran y salen volando girando. Al escupirlas caen desde arriba con un soplido.
  whaleEat(ids) {
    buzz([30, 20, 40, 20, 60]);
    if (reduced()) return;
    this.whaleWind(true);
    // La mesa se jala hacia arriba con el aire.
    this.wrapEl.animate([{ translate: '0 0' }, { translate: '0 -8px', offset: 0.35 }, { translate: '2px -5px', offset: 0.55 }, { translate: '-2px -7px', offset: 0.7 }, { translate: '0 0' }], { duration: 1000, easing: 'ease-in-out' });
    const box = this.el.getBoundingClientRect();
    ids.forEach((id, k) => {
      const el = this.cards[id]?.el;
      if (!el) return;
      const r = el.getBoundingClientRect(), up = r.bottom - box.top + 120, dx = (box.width / 2 - (r.left - box.left + r.width / 2)) * 0.4;
      // La animación va antes de esconderla (foePaint le pone .eaten; .gulping la deja ver mientras vuela).
      el.classList.add('gulping');
      el.animate([
        { translate: '0 0', scale: '1 1', rotate: '0deg' },
        { translate: '-3px -2px', rotate: '-4deg', offset: 0.1 },
        { translate: '3px -4px', rotate: '4deg', offset: 0.2 },
        { translate: '-2px -8px', scale: '0.95 1.12', rotate: '-3deg', offset: 0.32 },
        { translate: `${dx * 0.3}px -40px`, scale: '0.85 1.2', rotate: '40deg', offset: 0.55 },
        { translate: `${dx}px ${-up}px`, scale: '0.3 0.4', rotate: '420deg' },
      ], { duration: 900, delay: k * 110, easing: 'cubic-bezier(.5,0,.9,.6)' }).finished.then(() => el.classList.remove('gulping'));
    });
  }
  // Aire (15 nov 2026, el usuario: «más fuerte, no me di cuenta»): una ráfaga verdosa cruza la pantalla, muchas rayas
  // gruesas pasan rápido (hacia arriba al jalar, hacia abajo al escupir) y polvito que vuela con ellas.
  whaleWind(up) {
    const box = this.el.getBoundingClientRect(), H = box.height, dir = up ? -1 : 1;
    const gust = document.createElement('i');
    gust.className = `whale-gust${up ? '' : ' down'}`;
    this.el.append(gust);
    gust.animate([{ translate: `0 ${-dir * 60}%`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { translate: `0 ${dir * 60}%`, opacity: 0 }], { duration: up ? 1100 : 700, easing: 'ease-in-out' }).finished.then(() => gust.remove());
    const n = up ? 40 : 24;
    for (let i = 0; i < n; i++) {
      const w = document.createElement('i'), x = Math.random() * box.width, h = 80 + Math.random() * 140, y0 = up ? H * (0.35 + Math.random() * 0.6) : -h - Math.random() * H * 0.3;
      w.className = 'whale-wind';
      Object.assign(w.style, { left: `${x}px`, top: `${y0}px`, height: `${h}px`, width: `${5 + Math.random() * 8}px` });
      this.el.append(w);
      const dx = up ? (box.width / 2 - x) * 0.3 : (Math.random() - 0.5) * 40, dy = up ? -y0 - h : H * (0.5 + Math.random() * 0.4);
      w.animate([{ translate: '0 0', opacity: 0, rotate: `${dx / 10}deg` }, { opacity: 0.95, offset: 0.2 }, { translate: `${dx}px ${dy}px`, opacity: 0, rotate: `${dx / 10}deg` }], { duration: (up ? 600 : 420) + Math.random() * 300, delay: Math.random() * (up ? 600 : 250), easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'backwards' }).finished.then(() => w.remove());
    }
    if (!up) return;
    for (let i = 0; i < 18; i++) {
      const d = document.createElement('i'), x = Math.random() * box.width, y0 = H * (0.5 + Math.random() * 0.45), sz = 4 + Math.random() * 6;
      d.className = 'whale-dust';
      Object.assign(d.style, { left: `${x}px`, top: `${y0}px`, width: `${sz}px`, height: `${sz}px` });
      this.el.append(d);
      const dx = (box.width / 2 - x) * 0.4 + (Math.random() - 0.5) * 60;
      d.animate([{ translate: '0 0', opacity: 0 }, { opacity: 1, offset: 0.2 }, { translate: `${dx * 0.4}px ${-y0 * 0.4}px`, offset: 0.5 }, { translate: `${dx}px ${-y0 - 20}px`, opacity: 0, rotate: '360deg' }], { duration: 900 + Math.random() * 300, delay: Math.random() * 400, easing: 'ease-in', fill: 'backwards' }).finished.then(() => d.remove());
    }
  }
  whaleSpit(list) {
    buzz([40, 30, 40]);
    if (!reduced()) this.whaleWind(false);
    const box = this.el.getBoundingClientRect();
    list.forEach(([id], k) => {
      const c = this.cards[id];
      if (!c?.el) return;
      c.el.classList.remove('eaten');
      if (this.st.ontop?.[id] != null) this.placeSpat(c);
      else this.place(c);
      if (reduced()) return;
      const r = c.el.getBoundingClientRect(), d = k * 120;
      c.el.animate([{ translate: `${(k % 2 ? 1 : -1) * 40}px ${-(r.bottom - box.top) - 60}px`, scale: 0.4, rotate: '-220deg' }, { translate: '0 -14px', scale: '1.05 0.95', rotate: '0deg', offset: 0.8 }, { translate: '0 0', scale: 1 }], { duration: 620, delay: d, easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'backwards' });
      // Soplido al caer: una onda verde, nubes que se abren y la mesa rebota.
      setTimeout(() => {
        if (!c.el.isConnected) return;
        buzz(25);
        const [x, y] = center(c.el.getBoundingClientRect());
        this.wrapEl.animate([{ translate: '0 0' }, { translate: '0 6px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 320 });
        const ring = document.createElement('i');
        ring.className = 'whale-ring';
        Object.assign(ring.style, { left: `${x - box.left}px`, top: `${y - box.top}px`, width: `${r.width * 1.6}px` });
        this.el.append(ring);
        ring.animate([{ scale: 0.2, opacity: 1 }, { scale: 1.8, opacity: 0 }], { duration: 560, easing: 'ease-out' }).finished.then(() => ring.remove());
        for (let i = 0; i < 12; i++) {
          const p = document.createElement('i'), a = (i / 12) * Math.PI * 2, s = 20 + (i % 3) * 10;
          p.className = 'whale-puff';
          Object.assign(p.style, { left: `${x - box.left - s / 2}px`, top: `${y - box.top - s / 2}px`, width: `${s}px`, height: `${s}px` });
          this.el.append(p);
          p.animate([{ translate: '0 0', scale: 0.3, opacity: 1 }, { translate: `${Math.cos(a) * r.width * 1.1}px ${Math.sin(a) * r.width * 0.8}px`, scale: 1.5, opacity: 0 }], { duration: 650, easing: 'ease-out' }).finished.then(() => p.remove());
        }
      }, d + 500);
    });
  }
  // Lo venciste: se va volando, la barra se apaga y lo que tenía regresa (la ballena suelta lo de su panza).
  foeBeaten() {
    this.foeBeat = true;
    buzz([30, 40, 30]);
    for (const c of this.cards) if (c.el?.classList.contains('eaten')) (c.el.classList.remove('eaten'), this.place(c));
    if (this.foeEl && !reduced()) this.foeEl.animate([{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: '30px -60vh', rotate: '25deg', opacity: 0 }], { duration: 1100, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' });
    else if (this.foeEl) this.foeEl.style.opacity = 0;
    if (!reduced()) confetti(50);
    this.showStreak(`¡Venciste a ${FOE_NAME[this.level.foe.kind]}!`);
  }
  // Fénix: tocaste una con fuego que no conecta. Tiembla y cuenta como robo (no se deshace).
  blindMiss(c) {
    const before = this.st, { s, ev } = E.blind(this.level, before, c.id);
    this.history.push({ t: 'blind', before, ev, best: this.best, bonus: this.bonus, lock: 'Tocar a ciegas no se puede deshacer' });
    this.st = s;
    this.sync();
    buzz(30);
    this.shake(c.el);
    this.showCombo();
    if (ev.boss) this.foeFx(ev.boss);
    this.refresh();
    this.save();
    this.checkEnd();
  }

  // ---------- Cinturón de asteroides (10 nov 2026) ----------
  // En la orilla, una franja de piedras que flotan; encima, cuántos robos faltan para que caigan (ROCK_EVERY). Las
  // piedras que tapan cartas van en cada carta (.rock-ov, con las jugadas que les quedan; ver refresh).
  // 11 nov 2026 (pedido del usuario: estorbaba y no servía, ya saben que es cada 4 robos, como la nave o la marea): sin
  // franja ni cuenta en la orilla; las piedras caen desde arriba del tablero.
  makeRocks() {}

  // ---------- Gravedad cero, planetas en órbita y ping-pong (17 nov 2026, pedido del usuario) ----------
  // Sin textos ni cuentas en la mesa: las cartas flotan, los planetas pasan y las raquetas tiemblan antes del peloteo.
  makeMovers() {
    const L = this.level;
    this.boardEl.classList.toggle('zero-board', !!L.zero);
    if (L.orbit) {
      this.planets = L.orbit.map((p, i) => {
        const el = document.createElement('div');
        el.className = `orbit-planet p${i}`;
        el.innerHTML = PLANET_SVG[i % PLANET_SVG.length];
        this.boardEl.append(el);
        return { p, el, ang: null, rad: 0, at: null };
      });
    }
    this.placeMovers(false);
  }
  // Centro de una carta en el tablero (px), con su lugar de siempre.
  homeXY(id) {
    const c = this.cards[id], o = this.offsets?.[c.group];
    return o ? [(o.x + c.x + 0.5) * this.u, (o.y + c.y + 0.7) * this.u] : [0, 0];
  }
  placeMovers(anim = true) {
    const L = this.level, st = this.st;
    if (L.zero) this.zeroPaint(anim);
    if (this.planets) {
      for (const P of this.planets) {
        const all = P.p.stops.flat().map((id) => this.homeXY(id));
        const cx = all.reduce((a, q) => a + q[0], 0) / all.length, cy = all.reduce((a, q) => a + q[1], 0) / all.length;
        const pts = E.orbitAt(P.p, st).map((id) => this.homeXY(id));
        const tx = pts.reduce((a, q) => a + q[0], 0) / pts.length, ty = pts.reduce((a, q) => a + q[1], 0) / pts.length;
        const ang = Math.atan2(ty - cy, tx - cx), rad = Math.hypot(tx - cx, ty - cy);
        // Del tamaño justo para tapar sus cartas (las dos, si es el grande).
        const spread = pts.length > 1 ? Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) : 0;
        const D = Math.max(this.u * 1.35, spread + this.u * 1.25);
        Object.assign(P.el.style, { width: `${D}px`, height: `${D}px` });
        const set = (a, r) => Object.assign(P.el.style, { left: `${cx + Math.cos(a) * r - D / 2}px`, top: `${cy + Math.sin(a) * r - D / 2}px` });
        const key = st.actions;
        if (!anim || P.ang == null || reduced() || P.at === key) set(ang, rad);
        else {
          // Avanza por su vuelta (siempre hacia el mismo lado), como un planeta.
          const a0 = P.ang, r0 = P.rad, da = (((ang - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 0, t0 = performance.now(), T = 650;
          const go = (t) => {
            const q = Math.min(1, (t - t0) / T), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
            set(a0 + da * e, r0 + (rad - r0) * e);
            if (q < 1 && P.el.isConnected) requestAnimationFrame(go);
          };
          requestAnimationFrame(go);
        }
        P.ang = ang, P.rad = rad, P.at = key;
      }
      for (const c of this.cards) c.el?.classList.toggle('orbit-hid', E.orbitOn(L, c, st) && !st.rem[c.id]);
    }
  }
  // Gravedad cero: la que flotó va encima de su carta (despacito); si se deshace, regresa a su lugar.
  zeroPaint(anim) {
    const st = this.st;
    for (const c of this.cards) {
      if (!c.el || st.rem[c.id]) continue;
      const on = st.ontop?.[c.id] != null;
      if (on || c.zMoved) c.el.classList.toggle('zfly', !!anim && !reduced());
      if (on) this.placeSpat(c), (c.zMoved = true);
      else if (c.zMoved) this.place(c), (c.el.style.zIndex = c.z * 100 + c.id), (c.zMoved = false);
    }
  }
  // Meteoro fugaz (antes ping-pong; 19 nov 2026, el usuario: «ya no quiero ninguna de las dos barras… que salga un
  // meteoro con estela moviéndose por el tablero, que salga y se salga, así bonito, no hay más»): entra de fuera de la
  // pantalla por un lado (se turnan), pasa por cada pareja (al pegarle, la carta da la vuelta y enseña la de abajo) y
  // se va por el otro lado.
  pongFx(pairs) {
    const ids = pairs.flat();
    this.pongHold = new Set(ids);
    const done = () => {
      if (!this.pongHold) return;
      this.pongHold = null;
      for (const id of ids) this.repaintFace(this.cards[id]);
      this.sync();
    };
    if (reduced()) return done();
    const b = this.boardEl.getBoundingClientRect(), w = this.wrapEl.getBoundingClientRect(), u = this.u;
    const md = Math.max(26, u * 0.85);
    const side = Math.floor(this.st.actions / E.PONG_EVERY) % 2;
    const out = [w.left - b.left - md * 2, w.right - b.left + md * 2];
    // Las parejas en el orden en que las cruza.
    const order = pairs.map((p) => ({ p, xy: this.homeXY(p[0]) })).sort((a, c) => (side ? c.xy[0] - a.xy[0] : a.xy[0] - c.xy[0]));
    const y0 = order[0].xy[1] - u * (0.8 + Math.random() * 0.8), y1 = order.at(-1).xy[1] + u * (0.6 + Math.random() * 0.8);
    const pts = [[out[side], y0], ...order.map((o) => o.xy), [out[1 - side], y1]];
    const met = document.createElement('i');
    met.className = 'meteor-fly';
    met.innerHTML = METEOR_SVG;
    // El centro de la piedra (46 de 64 a lo ancho) va justo en el camino; la cola sale hacia atrás.
    Object.assign(met.style, { width: `${md * 1.6}px`, height: `${md}px`, margin: `${-md / 2}px 0 0 ${-md * 1.6 * 0.72}px` });
    this.boardEl.append(met);
    buzz(15);
    // Estela de chispas de fuego que se apagan.
    let at = pts[0];
    const trail = () => {
      if (!met.isConnected) return;
      const r = met.getBoundingClientRect(), x = r.left + r.width / 2 - b.left, y = r.top + r.height / 2 - b.top, d = md * (0.35 + Math.random() * 0.4);
      const t = document.createElement('i');
      t.className = 'pong-spark';
      Object.assign(t.style, { left: `${x - d / 2}px`, top: `${y - d / 2}px`, width: `${d}px`, height: `${d}px` });
      this.boardEl.append(t);
      t.animate([{ opacity: 0.95, scale: 1 }, { opacity: 0, scale: 0.15, translate: `${(Math.random() - 0.5) * 8}px ${(Math.random() - 0.5) * 8}px` }], { duration: 520, easing: 'ease-out' }).finished.then(() => t.remove());
      setTimeout(trail, 24);
    };
    const flipCard = (a, c) => {
      this.pongHold?.delete(a), this.pongHold?.delete(c);
      this.repaintFace(this.cards[c]);
      const el = this.cards[a].el;
      if (!el) return this.repaintFace(this.cards[a]);
      // Da la vuelta: se cierra de lado, cambia de cara y se abre ya con la de abajo.
      el.animate([{ scale: '1 1' }, { scale: '0 1.06' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
        this.repaintFace(this.cards[a]);
        return el.animate([{ scale: '0 1.06' }, { scale: '1.08 1' }, { scale: '1 1' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished;
      }).then(() => el.getAnimations().forEach((x) => x.cancel()));
    };
    let i = 0;
    const hop = () => {
      if (!met.isConnected) return done();
      if (i >= pts.length - 1) {
        met.remove();
        return done();
      }
      const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], ang = (Math.atan2(yb - ya, xb - xa) * 180) / Math.PI;
      met.style.rotate = `${ang}deg`;
      const ms = Math.max(140, Math.hypot(xb - xa, yb - ya) / 1.1);
      met.animate([{ left: `${xa}px`, top: `${ya}px` }, { left: `${xb}px`, top: `${yb}px` }], { duration: ms, easing: 'linear', fill: 'forwards' }).finished.then(() => {
        i++;
        if (i <= order.length) {
          const [a, c] = order[i - 1].p;
          flipCard(a, c);
          buzz(8);
          sparkle({ x: b.left + xb, y: b.top + yb }, 6);
        }
        hop();
      });
    };
    Object.assign(met.style, { left: `${at[0]}px`, top: `${at[1]}px` });
    trail();
    hop();
  }
  // Cara de una carta con su número y palo de ahora (meteoro fugaz, gemelas).
  repaintFace(c) {
    if (!c?.el) return;
    const box = c.el.querySelector('.inner');
    const x = this.look(c);
    if (box) box.outerHTML = `<div class="inner">${faceHTML(x, E.rankOf(c, this.st))}${backHTML(x)}</div>`;
    c.el.dataset.sh = E.rankOf(c, this.st);
  }
  // Cómo se ve ahorita: con su palo de ahora; la gemela que ya jaló a su pareja ya no lleva ojal.
  look(c) {
    const st = this.st;
    return { ...c, suit: st.suit?.[c.id] ?? (c.clone ? E.cloneSuit(c, st) : c.suit), ...(c.twin != null && st.rem[c.twin] && { twin: null }) };
  }
  // Piedras en las cartas: caen girando desde arriba (las nuevas) y se rompen en pedacitos al llegar a 0.
  paintRocks() {
    // 11 nov 2026 (pedido del usuario): caen de arriba con su fuego, de grandes a chicas; el láser las rompe con un rayo
    // y las que ya cumplieron sus jugadas se van volando hacia arriba.
    const st = this.st, laser = this.laserHit;
    this.laserHit = false;
    let k = 0;
    for (const c of this.cards) {
      if (!c.el || c.removed) continue;
      const n = st.rock?.[c.id], ov = c.el.querySelector('.rock-ov');
      c.el.classList.toggle('rocked', !!n);
      if (n && !ov) {
        const o = document.createElement('span');
        o.className = 'rock-ov';
        o.innerHTML = `<i class="rock-fire"></i>${icon('asteroide')}<b class="outl">${n}</b>`;
        c.el.append(o);
        if (!this.dealing && !reduced()) {
          const [, y] = center(c.el.getBoundingClientRect()), dy = -(y + 120), dx = -dy * 0.18, t = { duration: 700, delay: k++ * 120, easing: 'cubic-bezier(0.45, 0, 0.9, 0.55)', fill: 'backwards' };
          o.animate([{ translate: `${dx}px ${dy}px`, rotate: '-120deg', scale: 2.4 }, { translate: '0 0', rotate: '0deg', scale: 1.1, offset: 0.85 }, { translate: '0 0', scale: 1 }], t);
          o.querySelector('.rock-fire').animate([{ opacity: 1, scale: '1 1.3' }, { opacity: 1, scale: '1 1', offset: 0.8 }, { opacity: 0, scale: '1 0.4' }], { ...t, fill: 'both' });
          setTimeout(() => this.shake(c.el), t.delay + 600);
        }
      } else if (n) {
        const t = ov.querySelector('b');
        if (t.textContent !== String(n)) {
          t.textContent = n;
          if (!reduced()) ov.animate([{ scale: 1 }, { scale: 0.85, rotate: '-8deg' }, { scale: 1 }], { duration: 260 });
        }
      } else if (ov && !ov.classList.contains('crumble')) {
        ov.classList.add('crumble');
        if (reduced()) ov.remove();
        else if (laser) this.laserBreak(ov, k++);
        else ov.animate([{ translate: '0 0', scale: 1, rotate: '0deg', opacity: 1 }, { translate: `${this.u * 0.3}px ${-this.u * 0.5}px`, scale: 1.1, rotate: '40deg', opacity: 1, offset: 0.3 }, { translate: `${this.u * 1.2}px ${-innerHeight}px`, scale: 0.4, rotate: '200deg', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)' }).finished.then(() => ov.remove());
      }
    }
  }
  // Láser: un rayo rosa baja de arriba hasta la piedra y la rompe en chispas.
  laserBreak(ov, k) {
    const [x, y] = center(ov.getBoundingClientRect());
    const beam = document.createElement('i');
    beam.className = 'laser-beam';
    Object.assign(beam.style, { left: `${x}px`, height: `${y}px` });
    document.body.append(beam);
    const d = k * 110;
    beam.animate([{ scale: '1 0', opacity: 1 }, { scale: '1 1', opacity: 1, offset: 0.4 }, { scale: '1 1', opacity: 0 }], { duration: 420, delay: d, easing: 'ease-out', fill: 'backwards' }).finished.then(() => beam.remove());
    setTimeout(() => sparkle({ x, y }, 12), d + 170);
    ov.animate([{ scale: 1, opacity: 1, filter: 'brightness(1)' }, { scale: 1.15, opacity: 1, filter: 'brightness(2.2)', offset: 0.45 }, { scale: 1.6, opacity: 0, rotate: '30deg', filter: 'brightness(2.2) blur(3px)' }], { duration: 480, delay: d, easing: 'ease-out', fill: 'backwards' }).finished.then(() => ov.remove());
  }
  // Rayo (11 nov 2026, pedido del usuario: la carta liberada tapaba a las de atrás): a cada carta enterrada le cae un
  // relámpago y vuela boca abajo al final de tu mazo (las de la izquierda).
  boltFx(ids) {
    toast(`${icon('rayo')} ¡Rayo! ${ids.length === 1 ? 'Una carta de abajo se va' : `${ids.length} cartas de abajo se van`} a tu mazo`);
    buzz(25);
    const slots = this.stockEls.slice(0, ids.length);
    ids.forEach((id, k) => {
      const c = this.cards[id], el = c.el, slot = slots[ids.length - 1 - k];
      c.el = null;
      if (!el) return;
      if (reduced() || !slot) return el.remove();
      slot.style.opacity = 0;
      el.style.zIndex = 9000;
      const f0 = document.createElement('span');
      f0.className = 'bolt-fx';
      f0.innerHTML = icon('rayo');
      el.append(f0);
      el.animate([{ scale: 1 }, { scale: 1.15, offset: 0.5 }, { scale: 1 }], { duration: 360, delay: k * 150, easing: 'ease-out' });
      setTimeout(() => {
        const a = el.getBoundingClientRect(), to = slot.getBoundingClientRect();
        el.remove();
        const left = a.left + a.width / 2 - to.width / 2, top = a.top + a.height / 2 - (to.width * 1.4) / 2;
        const f = this.flyer({}, { left, top, width: to.width }, false);
        this.intoSlot(f, slot, to.left - left, to.top - top, 360).then(() => squash(slot));
      }, 380 + k * 150);
    });
  }
  // Fuego (13 nov 2026): a cada carta con enredadera le sube una llama, las hojas se queman (se oscurecen), se
  // deshacen en ceniza que cae y la carta queda libre. Va sobre una copia de las hojas: la de verdad ya se escondió.
  // quiet: la quema el fuego del Fénix (sin aviso ni llama propia: ya cae la suya).
  burnFx(ids, quiet = false) {
    if (!ids.length) return;
    if (!quiet) toast(`${icon('flame')} ¡Fuego! Se queman las enredaderas`);
    buzz(25);
    if (reduced()) return;
    ids.forEach((id, k) => {
      const el = this.cards[id]?.el, ov = el?.querySelector('.vine-ov');
      if (!ov) return;
      // Con el Fénix se quema cuando llega su bola de fuego.
      const d = quiet ? (this.fireIn?.get(id) ?? 0) : 120 + k * 110;
      const ash = ov.cloneNode(true);
      ash.classList.add('vine-burn');
      el.append(ash);
      ash.animate([
        { filter: 'none', opacity: 1, translate: '0 0', scale: 1 },
        { filter: 'brightness(1.6) sepia(1) saturate(4) hue-rotate(-20deg)', opacity: 1, offset: 0.25 },
        { filter: 'brightness(0.25) grayscale(1)', opacity: 1, translate: '0 0', offset: 0.55 },
        { filter: 'brightness(0.2) grayscale(1) blur(1px)', opacity: 0, translate: '0 18%', scale: 0.92 },
      ], { duration: 900, delay: d, easing: 'ease-in', fill: 'both' }).finished.then(() => ash.remove());
      if (quiet) return;
      const f = document.createElement('span');
      f.className = 'fire-fx';
      f.innerHTML = icon('flame') + icon('flame') + icon('flame');
      el.append(f);
      f.animate([{ opacity: 0, scale: '0.3 0.2' }, { opacity: 1, scale: '1 1.15', offset: 0.35 }, { opacity: 1, scale: '0.9 1', offset: 0.6 }, { opacity: 0, scale: '0.6 1.4', translate: '0 -30%' }], { duration: 760, delay: d, easing: 'ease-out', fill: 'both' }).finished.then(() => f.remove());
      setTimeout(() => {
        const r = el.getBoundingClientRect();
        sparkle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 10);
      }, d + 450);
    });
  }
  // Imán (13 nov 2026): el imán del mazo crece, jala con unas rayitas y se va; la carta que robas es la que te sirve.
  // Si ninguna sirve, se queda pegado al mazo para el siguiente robo. La carta del tablero que conviene jugar (aim)
  // brinca y tiembla al llegar la jalada, y sigue temblando hasta que juegas o robas.
  magnetFx(pulled, aim, a) {
    if (pulled == null) return toast(`${icon('iman')} Ahorita ninguna te sirve: el imán espera tu siguiente robo`);
    toast(`${icon('iman')} ¡El imán jaló la carta que te sirve!`);
    buzz(15);
    const c = aim != null && this.cards[aim];
    if (c?.el) this.aimT = setTimeout(() => !c.removed && c.el?.classList.add('mag-aim'), 420);
    if (reduced()) return;
    const f = document.createElement('span');
    f.className = 'mag-fx';
    f.innerHTML = icon('iman') + '<i></i><i></i><i></i>';
    Object.assign(f.style, { left: `${a.left + a.width / 2}px`, top: `${a.top}px` });
    this.el.append(f);
    f.animate([{ scale: 0.6, opacity: 1, translate: '-50% -50%' }, { scale: 1.5, opacity: 1, translate: '-50% -90%', rotate: '-12deg', offset: 0.4 }, { scale: 1.2, opacity: 1, translate: '-50% -90%', rotate: '10deg', offset: 0.7 }, { scale: 0.3, opacity: 0, translate: '-50% -160%' }], { duration: 900, easing: 'ease-out', fill: 'forwards' }).finished.then(() => f.remove());
  }
  magnetAimOff() {
    clearTimeout(this.aimT);
    this.boardEl.querySelector('.mag-aim')?.classList.remove('mag-aim');
  }
  // Escudo: una burbuja cubre el mazo; la nave ya no se lleva nada.
  shieldFx() {
    toast(`${icon('escudito')} ¡Escudo! La nave ya no te puede robar`);
    buzz(20);
    if (reduced()) return;
    this.stockEl.querySelector('.shield-on')?.animate([{ scale: 0.2, opacity: 0 }, { scale: 1.25, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 520, easing: 'ease-out' });
  }
  // Constelación: cuenta cuántas lleva; al juntarlas, sus lugares se unen con líneas de luz y cae el premio. Si se
  // apaga, las estrellitas que quedan se ponen grises.
  cstFx(ev, at) {
    const L = this.level.cst;
    if (ev.cst === 'on') {
      (this.cstPts ||= []).push(at);
      this.showStreak(`${icon('star')} Constelación ${this.st.cst}/${L}`);
      return;
    }
    if (ev.cst === 'lost') {
      this.cstPts = [];
      return toast(`${icon('star')} Se apagó la constelación`);
    }
    (this.cstPts ||= []).push(at);
    const pts = this.cstPts.slice();
    this.cstPts = [];
    const p = Math.random() < CST_HELP ? { help: pickHelp(this.level) } : { coins: cstCoins() };
    if (p.coins) save.coins += p.coins;
    else save.helps[p.help] = (save.helps[p.help] || 0) + 1;
    persist();
    const h = this.history[this.history.length - 1];
    if (h) h.cstPrize = p;
    buzz([20, 40, 20]);
    const [x, y] = center(this.wasteEl.getBoundingClientRect());
    if (!reduced() && pts.length > 1) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'cst-lines');
      svg.innerHTML = `<polyline points="${pts.map(([a, b]) => `${a},${b}`).join(' ')}"/>${pts.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="7"/>`).join('')}`;
      document.body.append(svg);
      setTimeout(() => svg.remove(), 1700);
      pts.forEach((q, i) => setTimeout(() => sparkle({ x: q[0], y: q[1] }, 8), 150 * i));
    }
    setTimeout(() => {
      if (p.coins) {
        flyToWallet('coins', { x, y }, p.coins, shownCoins() - p.coins);
        this.showStreak(`¡Constelación! +${p.coins} monedas`);
      } else {
        popPrize(icon(HELPS[p.help].ico), '+1', { x, y });
        this.showStreak(`¡Constelación! ${HELPS[p.help].name}`);
        this.updateCounts();
      }
    }, reduced() ? 0 : 600);
  }

  // Se las traga: cada carta que se tragó en esta vuelta (cambia de número) vuela al remolino girando y regresa.
  // Al deshacer (vuelta para atrás) vuelan las de la vuelta que se deshizo.
  holeSpin(turn) {
    const t = Math.max(turn, this.holeTurn);
    const h = this.holeEl;
    if (!h) return;
    buzz(14);
    if (reduced()) return;
    h.animate([{ scale: 1 }, { scale: 1.3, rotate: '-12deg' }, { scale: 1, rotate: '0deg' }], { duration: 760, easing: 'ease-in-out' });
    const hr = h.getBoundingClientRect(), [hx, hy] = center(hr);
    let k = 0;
    for (const c of this.cards) {
      if (!E.holeTook(c, t) || c.removed || !c.el) continue;
      const [x, y] = center(c.el.getBoundingClientRect());
      c.el.animate(
        [
          { translate: '0 0', scale: 1, rotate: `${c.rot}deg` },
          { translate: `${(hx - x) * 0.9}px ${(hy - y) * 0.9}px`, scale: 0.15, rotate: `${c.rot + 260}deg`, offset: 0.45 },
          { translate: `${(hx - x) * 0.9}px ${(hy - y) * 0.9}px`, scale: 0.15, rotate: `${c.rot + 300}deg`, offset: 0.55 },
          { translate: '0 0', scale: 1, rotate: `${c.rot + 360}deg` },
        ],
        { duration: 760 + (k++ % 5) * 40, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
      );
    }
  }

  // ---------- Mesa enrollada ----------
  // La tira (scrollStrip en levels.js) corre siempre hacia la izquierda con el rollo a la derecha, también con el
  // teléfono parado (ahí sale más chica). Se ve una ventana de this.view (lo que cabe; ver layoutScroll); las cartas
  // salen del rollo de una en una, cortadas en la orilla del rollo aunque estén giradas. Fuera del rollo valen las
  // tapas de siempre: una carta que asoma pero tiene otra encima sigue boca abajo.
  scrollO() {
    const { S } = this.scrollBase();
    let o = Infinity;
    for (const c of this.cards) if (!c.removed) o = Math.min(o, scrollSpan(c, S.at)[0]);
    return o === Infinity ? (this.scrollAt ?? 0) : o;
  }

  // Medidas fijas de la tira, en unidades de carta.
  scrollBase() {
    if (this.sBase) return this.sBase;
    const gs = this.level.groups;
    // Cohete: la tira más pegada (stripGap), aire a la izquierda para que se vea la cola con su fuego entero (16 nov
    // 2026, el usuario: «el fuego ponlo en la parte de atrás») y sin rollo.
    const rk = this.level.rocket;
    return (this.sBase = { S: scrollStrip(gs, stripGap(this.level)), pad: rk ? 1.65 : 0.25, rollT: rk ? 0.3 : 0.8, cross: Math.max(...gs.map((g) => g.h)) + (rk ? 1.3 : 0.5) });
  }

  // Lo que depende de la ventana (this.view: cuánta tira se ve) y de cuánto avanzó (o).
  scrollGeo(o = this.scrollAt, view = this.view) {
    const B = this.scrollBase();
    const rollAt = B.pad + view; // donde empieza el rollo; las cartas se cortan a la mitad del rollo
    const cutAt = rollAt + B.rollT / 2;
    // Cuánto de la carta sigue dentro del rollo (0 = afuera completa, 1 = escondida).
    const cut = (c) => {
      const [l, r] = scrollSpan(c, B.S.at);
      return Math.max(0, Math.min(1, (B.pad + r - o - cutAt) / (r - l)));
    };
    return { ...B, o, rollAt, cutAt, along: rollAt + B.rollT + 0.1, cut, left: Math.max(0, B.S.end - o - view) };
  }

  // El tamaño de carta es el que deja la tira con la ventana mínima (SCROLL_VIEW); si con ese tamaño cabe más tira
  // (teléfono acostado, pantalla grande), se ven más cartas. Al girar se vuelve a calcular con la pantalla nueva,
  // pero la ventana nunca queda tan corta que vuelva a enrollar una carta que ya salió (keepView). Con otra ventana
  // cambian las tapas (scrollCover; con view ≥ SCROLL_VIEW el nivel sigue teniendo solución) y se repinta.
  layoutScroll(r) {
    this.scrollAt ??= this.scrollO();
    const B = this.scrollBase(), along = r.width - 10, extra = B.pad + B.rollT + 0.1;
    const keep = this.view == null ? SCROLL_VIEW : Math.max(SCROLL_VIEW, this.keepView());
    let u = Math.min((r.height - 10) / B.cross, along / (extra + keep), 120);
    const view = Math.max(keep, along / u - extra);
    if (Math.abs(view - (this.view || 0)) > 1e-6) {
      const grew = this.view != null;
      this.view = view;
      const cov = scrollCover(this.level, view);
      this.level.cards.forEach((c, i) => (c.coveredBy = this.cards[i].coveredBy = cov[i]));
      if (grew) queueMicrotask(() => this.refresh());
    }
    this.u = u = Math.max(18, u);
    const G = this.scrollGeo();
    this.boardEl.style.width = `${G.along * u}px`;
    this.boardEl.style.height = `${G.cross * u}px`;
    this.boardEl.style.setProperty('--cw', `${u}px`);
    this.cards.forEach((c) => c.el && this.place(c));
    this.paintRoll();
    this.renderStock();
    this.coach?.update();
  }

  // Ventana más corta con la que todas las cartas que ya salieron del rollo siguen afuera: una carta sale cuando la
  // tira empieza (o) en su orilla izquierda + SCROLL_SHOW − ventana o más adelante.
  keepView() {
    const { S } = this.scrollBase(), o = this.scrollO();
    let need = 0;
    for (const c of this.cards) {
      if (c.removed) continue;
      const l = scrollSpan(c, S.at)[0];
      if (l + SCROLL_SHOW - this.view <= o + 1e-6) need = Math.max(need, l + SCROLL_SHOW - o);
    }
    return need;
  }

  placeScroll(c) {
    const B = this.scrollBase();
    c.el.style.left = `${(B.pad + B.S.at[c.group] + c.x - this.scrollAt) * this.u}px`;
    c.el.style.top = `${((B.cross - this.level.groups[c.group].h) / 2 + c.y) * this.u}px`;
    c.el.style.rotate = `${c.rot}deg`;
  }

  // La alfombra empieza un poco antes de la primera carta y llega hasta el rollo: al avanzar, su inicio se corre
  // con las cartas y se sale de la pantalla (que la recorta). El rollo se adelgaza mientras menos le queda adentro.
  rugBox(o = this.scrollAt) {
    const G = this.scrollGeo(o), u = this.u, left = (G.pad - 0.2 - o) * u;
    return { left: `${left}px`, width: `${G.cutAt * u - left}px` };
  }

  paintRoll() {
    if (!this.rollEl) return;
    if (this.level.rocket) return this.paintRocket();
    const G = this.scrollGeo(), u = this.u;
    const t = G.rollT * u * (G.left > 0 ? 0.55 + 0.45 * Math.min(1, G.left / 8) : 0.35);
    const mid = G.cutAt * u;
    Object.assign(this.rugEl.style, { ...this.rugBox(), top: 0, height: '100%' });
    this.stripEl.style.clipPath = `inset(-100vh ${(G.along - G.cutAt) * u}px -100vh -100vw)`;
    Object.assign(this.rollEl.style, { left: `${mid - t / 2}px`, top: `${-u * 0.12}px`, width: `${t}px`, height: `calc(100% + ${u * 0.24}px)` });
    this.rollEl.classList.toggle('empty', G.left <= 0);
  }

  // Al empezar: el rollo sale gordo desde el inicio de la alfombra y rueda hasta su lugar desenrollándola; luego se
  // ponen las cartas encima, de izquierda a derecha, ya como van (sin voltearse).
  async unroll(live) {
    if (this.level.rocket) return this.rocketIn(live);
    const u = this.u, rug = this.rugEl, roll = this.rollEl;
    const from = parseFloat(rug.style.left) - parseFloat(roll.style.left); // del inicio de la alfombra a su lugar
    const D = 1000, ease = 'cubic-bezier(.3,.1,.25,1)';
    const G = this.scrollGeo(), shown = live.filter((c) => G.cut(c) < 1);
    for (const c of live) c.el.style.opacity = 0;
    rug.animate([{ clipPath: 'inset(-40px 100% -60px -40px)' }, { clipPath: 'inset(-40px 0px -60px -40px)' }], { duration: D, easing: ease });
    roll.animate([{ translate: `${from}px 0`, scale: '1.5 1' }, { translate: '0 0', scale: 1 }], { duration: D, easing: ease });
    roll.querySelector('i').animate([{ backgroundPosition: `${-from}px 0` }, { backgroundPosition: '0 0' }], { duration: D, easing: ease });
    buzz(12);
    await wait(D - 150);
    for (const c of live) {
      c.el.style.opacity = '';
      c.el.classList.add('noflip');
      c.el.classList.toggle('up', this.shownUp(c));
    }
    shown.sort((a, b) => parseFloat(a.el.style.left) - parseFloat(b.el.style.left) || a.z - b.z);
    const step = Math.min(35, 1100 / shown.length);
    const anims = shown.map((c, i) =>
      c.el.animate([{ translate: `0 ${-u * 0.6}px`, scale: 1.25, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 300, delay: i * step, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' }),
    );
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
    for (const c of live) c.el.classList.remove('noflip');
  }

  // ---------- Cohete (16 nov 2026, pedido del usuario) ----------
  // Es la mesa enrollada: la tira de cartas va sobre un cohete larguísimo (cola a la izquierda, punta al final, donde
  // ya no hay cartas). Al avanzar, el cohete se corre con las cartas, la cola echa fuego y las estrellas pasan. Cada
  // tramo que vacías regala su parte de las monedas del nivel (rocketGift: 150-222 en total; deshacer las quita). Al
  // vaciarlo todo, despega.
  rocketBox(o = this.scrollAt) {
    const G = this.scrollGeo(o), u = this.u, TAIL = 1.15, NOSE = 3.6;
    return { left: (G.pad - TAIL - o) * u, width: (TAIL + G.S.end + 0.45 + NOSE) * u, TAIL, NOSE };
  }
  paintRocket() {
    const G = this.scrollGeo(), u = this.u, b = this.rocketBox(), H = G.cross * u;
    Object.assign(this.rugEl.style, { left: `${b.left}px`, width: `${b.width}px`, top: 0, height: `${H}px` });
    // 16 nov 2026 (el usuario: «la parte derecha no se debe ver cortada»): en la orilla derecha el cohete y las cartas
    // se meten en la nube (rk-cloud), que tapa el corte.
    const key = `${Math.round(b.width)}x${Math.round(H)}`;
    if (this.rugEl.dataset.k !== key) {
      this.rugEl.dataset.k = key;
      this.rugEl.querySelector('svg.rk-svg')?.remove();
      this.rugEl.insertAdjacentHTML('afterbegin', this.rocketSVG(b, H));
    }
    // 16 nov 2026 (el usuario: «quita el difuminado… que quede como está la mesa enrollable, sin su enrollable»): sin
    // sombra; el cohete y las cartas se cortan en la misma línea, donde la mesa enrollada tiene su rollo.
    if (!this.rugEl.classList.contains('launch')) this.rugEl.parentNode.style.clipPath = `inset(-50% ${(G.along - G.cutAt) * u}px -50% -100vw)`;
    this.stripEl.style.clipPath = `inset(-100vh ${(G.along - G.cutAt) * u}px -100vh -100vw)`;
    // La nube: sobre el corte (casi toda hacia la tira, para no tapar el mazo acostado), del alto del cohete; se vuelve a
    // dibujar si cambia el tamaño.
    Object.assign(this.rollEl.style, { left: `${(G.cutAt - 0.75) * u}px`, top: 0, width: `${u}px`, height: `${H}px` });
    const ck = `${Math.round(u)}x${Math.round(H)}`;
    if (this.rollEl.dataset.k !== ck) (this.rollEl.dataset.k = ck), (this.rollEl.innerHTML = this.cloudSVG(u, H, u));
  }
  // Columna de nubes toon: dos capas de bolitas (lila atrás, blanca adelante), cada una con su contorno de tinta por
  // fuera (primero todas las orillas, luego todos los rellenos). Cada bolita respira a su ritmo (CSS rk-puff).
  cloudSVG(W, H, u) {
    const ink = INKF, R = u * 0.3, n = Math.max(4, Math.round((H - 2 * R) / (u * 0.4))), step = (H - 2 * R) / n;
    const layer = (dx, fill, k0) => {
      const ps = Array.from({ length: n + 1 }, (_, i) => {
        const h = ((i + k0) * 2654435761) >>> 0;
        return { x: W / 2 + dx + ((h % 100) / 100 - 0.5) * u * 0.16, y: R + i * step, r: R * (0.9 + ((h >>> 8) % 100) / 100 * 0.3), i: i + k0 };
      });
      const c = (p, extra) => `<circle class="pf" style="--i:${p.i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.r + extra).toFixed(1)}"`;
      return ps.map((p) => `${c(p, 1.8)} fill="${ink}"/>`).join('') + ps.map((p) => `${c(p, 0)} fill="${fill}"/>`).join('') + ps.map((p) => `<circle class="pf" style="--i:${p.i}" cx="${(p.x - p.r * 0.3).toFixed(1)}" cy="${(p.y - p.r * 0.35).toFixed(1)}" r="${(p.r * 0.28).toFixed(1)}" fill="#fff" opacity="${fill === '#fff' ? 0 : 0.5}"/>`).join('');
    };
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${layer(u * 0.14, '#d9cff7', 7)}${layer(-u * 0.04, '#fff', 0)}</svg>`;
  }
  // Cohete toon de una sola pieza: aletas, cuerpo con brillo y sombra (sin divisiones), franja y la punta roja,
  // afilada, con su ventana.
  rocketSVG(b, H) {
    const u = this.u, W = b.width, G = this.scrollGeo(), t = u * 0.42, top = t, bot = H - t, bh = bot - top, mid = H / 2;
    const x0 = u * 0.1, xn = W - b.NOSE * u, r = bh * 0.32, ink = INKF, id = `rk${Math.random().toString(36).slice(2, 7)}`;
    // Punta afilada (ojiva): sale recta del cuerpo y se cierra en un pico redondito.
    const N = b.NOSE * u;
    const body = `M${x0 + r} ${top}H${xn}C${xn + N * 0.5} ${top} ${W - N * 0.22} ${mid - bh * 0.16} ${W - 3} ${mid - bh * 0.02}Q${W} ${mid} ${W - 3} ${mid + bh * 0.02}C${W - N * 0.22} ${mid + bh * 0.16} ${xn + N * 0.5} ${bot} ${xn} ${bot}H${x0 + r}Q${x0} ${bot} ${x0} ${bot - r}V${top + r}Q${x0} ${top} ${x0 + r} ${top}Z`;
    const fin = (s) => `M${x0 + u * 1.9} ${mid - s * bh / 2}L${x0 + u * 0.55} ${mid - s * (H / 2 - 3)}Q${x0 - u * 0.05} ${mid - s * (H / 2 - 3)} ${x0 + u * 0.05} ${mid - s * (bh / 2 - u * 0.1)}Z`;
    const wx = xn + N * 0.3, wr = bh * 0.2;
    const win = `<circle cx="${wx}" cy="${mid}" r="${wr}" fill="#5ac8ff" stroke="${ink}" stroke-width="3"/><circle cx="${wx}" cy="${mid}" r="${wr * 0.7}" fill="#bff3ff"/><path d="M${wx - wr * 0.45} ${mid - wr * 0.3}a${wr * 0.5} ${wr * 0.5} 0 0 1 ${wr * 0.45}-${wr * 0.38}" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    return `<svg class="rk-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
      <path d="${fin(1)}" fill="#e0496b" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="${fin(-1)}" fill="#e0496b" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
      <path d="${body}" fill="#eef3fa"/>
      <g clip-path="url(#${id})"><rect x="0" y="${top}" width="${W}" height="${bh * 0.2}" fill="#fff"/><rect x="0" y="${bot - bh * 0.24}" width="${W}" height="${bh * 0.24}" fill="#cfd9ea"/><rect x="0" y="${bot - bh * 0.17}" width="${xn}" height="${bh * 0.07}" fill="#e0496b"/><path d="M${xn} 0V${H}H${W}V0Z" fill="#e0496b"/><path d="M${xn + N * 0.12} ${top + bh * 0.14}Q${xn + N * 0.55} ${top + bh * 0.12} ${W - N * 0.2} ${mid - bh * 0.1}" stroke="#ff8aa6" stroke-width="${u * 0.1}" fill="none" stroke-linecap="round"/><path d="M${xn} ${top}V${bot}" stroke="${ink}" stroke-width="3"/></g>
      ${win}<path d="${body}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
  }
  // Entrada (16 nov 2026, el usuario: «que entre al revés, porque sale cortado»): llega de reversa desde la derecha,
  // frenando, con el fuego prendido; luego salen las cartas.
  async rocketIn(live) {
    const u = this.u, body = this.rugEl, from = this.boardEl.getBoundingClientRect().width + u * 2;
    for (const c of live) c.el.style.opacity = 0;
    body.classList.add('boost');
    await body.animate([{ translate: `${from}px 0` }, { translate: `${-u * 0.25}px 0`, offset: 0.8 }, { translate: '0 0' }], { duration: 1100, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.catch(() => {});
    body.classList.remove('boost');
    buzz(12);
    const G = this.scrollGeo(), shown = live.filter((c) => G.cut(c) < 1);
    for (const c of live) (c.el.style.opacity = ''), c.el.classList.add('noflip'), c.el.classList.toggle('up', this.shownUp(c));
    shown.sort((a, c) => parseFloat(a.el.style.left) - parseFloat(c.el.style.left) || a.z - c.z);
    const step = Math.min(35, 1100 / shown.length);
    await Promise.all(shown.map((c, i) => c.el.animate([{ translate: `0 ${-u * 0.6}px`, scale: 1.25, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 300, delay: i * step, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' }).finished.catch(() => {})));
    for (const c of live) c.el.classList.remove('noflip');
  }
  // Avance (o regreso, al deshacer): el cuerpo se corre igual que las cartas; hacia adelante prende el fuego, pasan
  // rayas de estrellas y el fondo se corre más lento (como si viajara).
  rocketMove(before, D, ease) {
    const d = (this.scrollAt - before) * this.u, b0 = this.rocketBox(before);
    this.paintRocket();
    if (!D || !d) return;
    this.rugEl.animate([{ translate: `${b0.left - this.rocketBox().left}px 0` }, { translate: '0 0' }], { duration: D, easing: ease });
    if (d < 0) return;
    this.rugEl.classList.remove('boost');
    void this.rugEl.offsetWidth;
    this.rugEl.classList.add('boost');
    clearTimeout(this.boostT);
    this.boostT = setTimeout(() => this.rugEl.classList.remove('boost'), D);
    // La nube echa una bocanada: se infla de lado y regresa.
    this.rollEl.animate([{ scale: 1 }, { scale: '1.25 1.06', offset: 0.35 }, { scale: 1 }], { duration: Math.max(450, D), easing: 'ease-out' });
    // Viento (16 nov 2026, el usuario: «que se vea más el efecto del viento… puede temblar un poco el cohete»): rayas
    // por arriba, por abajo y encima del cohete, y la mesa entera tiembla mientras avanza.
    const r = this.boardEl.getBoundingClientRect(), vh = window.innerHeight;
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i');
      s.className = 'rk-streak' + (i % 3 ? '' : ' fat');
      const y = i % 2 ? r.top + Math.random() * r.height : Math.max(0, r.top - vh * 0.15) + Math.random() * (r.height + vh * 0.3);
      Object.assign(s.style, { top: `${y}px`, left: `${window.innerWidth + 10}px`, width: `${50 + Math.random() * 110}px` });
      document.body.append(s);
      s.animate([{ translate: '0 0', opacity: 0.95 }, { translate: `${-window.innerWidth - 200}px 0`, opacity: 0 }], { duration: 380 + Math.random() * 260, delay: i * 30, easing: 'ease-in', fill: 'both' }).finished.then(() => s.remove());
    }
    this.boardEl.animate([{ translate: '0 0' }, { translate: '-1.5px 1px' }, { translate: '1.5px -1px' }, { translate: '-1px -1px' }, { translate: '1px 1px' }, { translate: '0 0' }], { duration: D, easing: 'linear', iterations: 1 });
    buzz(10);
  }
  // Monedas (16 nov 2026, el usuario: «reparte un máximo de 222 monedas a lo largo de todo el tramo»): de 150 a 222
  // por nivel, repartidas entre los tramos según sus cartas (el último se lleva lo que sobra). Deshacer quita las del
  // tramo que vuelve a tener cartas. Al vaciarlo todo, el cohete despega.
  rocketGift(gi) {
    if (!this.rkGifts) {
      const gs = this.level.groups, k = gs.map((_, gi) => this.cards.filter((c) => c.group === gi).length), n = this.cards.length;
      const T = 150 + (((this.level.g * 2654435761 + 977) >>> 0) % 73);
      this.rkGifts = k.map((m) => Math.floor((T * m) / n));
      this.rkGifts[gs.length - 1] += T - this.rkGifts.reduce((a, b) => a + b, 0);
    }
    return this.rkGifts[gi];
  }
  rocketPay() {
    const gs = this.level.groups, done = new Set(gs.map((_, gi) => gi).filter((gi) => this.cards.every((c) => c.group !== gi || c.removed)));
    if (!this.rkPaid) return void (this.rkPaid = done);
    let gain = 0, loss = 0;
    for (const gi of done) if (!this.rkPaid.has(gi)) (gain += this.rocketGift(gi)), this.rkPaid.add(gi);
    for (const gi of [...this.rkPaid]) if (!done.has(gi)) (loss += this.rocketGift(gi)), this.rkPaid.delete(gi);
    if (loss) {
      save.coins = Math.max(0, save.coins - loss);
      updateCoins();
      persist();
    }
    if (!gain) return;
    save.coins += gain;
    persist();
    const r = this.boardEl.getBoundingClientRect(), at = { x: r.left + r.width * 0.3, y: r.top + r.height / 2 };
    flyToWallet('coins', at, gain, shownCoins() - gain);
    const p = document.createElement('div');
    p.className = 'rk-plus outl';
    p.textContent = `+${gain}`;
    Object.assign(p.style, { left: `${at.x}px`, top: `${at.y}px` });
    document.body.append(p);
    p.animate([{ translate: '-50% -50%', scale: 0.4, opacity: 0 }, { translate: '-50% -110%', scale: 1.15, opacity: 1, offset: 0.3 }, { translate: '-50% -180%', scale: 1, opacity: 0 }], { duration: 1400, easing: 'ease-out', fill: 'both' }).finished.then(() => p.remove());
    buzz([10, 30, 10]);
    if (done.size === gs.length) this.rocketLaunch();
  }
  // Despegue: la cola echa mucho fuego, tiembla y el cohete entero se va hacia la derecha (pasa hasta la cola).
  rocketLaunch() {
    if (this.rkLaunching || reduced()) return;
    const body = this.rugEl;
    body.parentNode.style.clipPath = 'none'; // al despegar se ve entero (la punta va por delante)
    this.rollEl.classList.add('empty');
    body.classList.add('boost', 'launch');
    // Hasta que la cola (con su fuego) sale por la derecha de la pantalla.
    const tail = this.boardEl.getBoundingClientRect().left + this.rocketBox().left - this.u * 2;
    const a = body.animate([{ translate: '0 0' }, { translate: '-2px 1px', offset: 0.08 }, { translate: '2px -1px', offset: 0.16 }, { translate: '0 0', offset: 0.24 }, { translate: `${window.innerWidth - tail + 60}px 0` }], { duration: 2000, delay: 300, easing: 'cubic-bezier(.55,0,.8,.4)', fill: 'forwards' });
    this.rkLaunching = a.finished.catch(() => {}).then(() => wait(150));
    buzz([20, 60, 40]);
  }

  // ---------- Gravedad ----------
  // Columnas en rieles: abajo la carta que se juega, encima la que sigue (boca arriba, para planear) y arriba de
  // todo la pila con las demás boca abajo (se ven hasta 5 de canto; el número dice cuántas quedan).
  // Mesas de columnas (13 nov 2026): la que se voltea va dentro de una cápsula (con orilla: m), los portales al revés
  // (la que se juega arriba, junto a su portal) y el hangar con solo level.hangar columnas a la vista y la compuerta a
  // la derecha (hw).
  layoutGrav(r) {
    if (this.level.tubes) return this.layoutTubes(r);
    const L = this.level, n = L.hangar || L.cols.length, gap = 0.42, pad = 0.2;
    const G = { gap, pad, pile: 0.45, row1: 0.45 + 1.4 + 0.3, m: L.flip ? 0.34 : L.portal ? 0.1 : 0, hw: L.hangar ? 1.05 : 0 };
    G.row0 = G.row1 + 1.4 + 0.16;
    G.ih = G.row0 + 1.4 + 0.32 + (L.portal ? 0.6 : 0); // alto de adentro (sin la orilla; la grúa, aire arriba para su garra)
    G.bw = n + (n - 1) * gap + pad * 2 + G.m * 2 + G.hw;
    G.bh = G.ih + G.m * 2;
    this.u = Math.max(18, Math.min((r.width - 10) / G.bw, (r.height - 10) / G.bh, 120));
    this.gravG = G;
    const u = this.u;
    this.boardEl.style.width = `${G.bw * u}px`;
    this.boardEl.style.height = `${G.bh * u}px`;
    this.boardEl.style.setProperty('--cw', `${u}px`);
    this.railEls.forEach((el, i) => Object.assign(el.style, { left: `${(G.m + pad + i * (1 + gap) - 0.12) * u}px`, width: `${1.24 * u}px`, top: `${G.m * u}px`, height: `${G.ih * u}px` }));
    if (this.hangarEl) Object.assign(this.hangarEl.style, { left: `${(G.bw - G.hw) * u}px`, width: `${G.hw * u}px`, top: 0, height: `${G.bh * u}px` });
    this.cards.forEach((c) => c.el && this.place(c));
    this.paintGrav();
    this.renderStock();
    this.coach?.update();
  }

  // Hangar: las columnas a la vista (las que ya salieron y no se han vaciado), en orden.
  gravShown() {
    const L = this.level, st = this.st;
    if (!L.hangar) return L.cols.map((_, i) => i);
    const out = E.nebOut(L, st);
    return L.cols.map((_, i) => i).filter((i) => Math.max(0, i - L.hangar + 1) <= out && L.cols[i].some((id) => !st.rem[id])).slice(0, L.hangar);
  }

  // Lugar de la carta en su columna: 0 = abajo (la que se juega), 1 = la que sigue, 2+ = en la pila.
  // Mesa que se voltea: volteada, la de abajo es la última de la columna.
  gravIndex(c) {
    const col = E.flipped(this.level, this.st) ? this.level.cols[c.group].slice().reverse() : this.level.cols[c.group];
    let k = 0;
    for (const id of col) {
      if (id === c.id) return k;
      if (!this.st.rem[id]) k++;
    }
    return k;
  }

  placeGrav(c) {
    const G = this.gravG;
    if (!G) return;
    if (G.tubes) return this.placeTube(c);
    const k = this.gravIndex(c), j = k - 2, u = this.u;
    let y = k === 0 ? G.row0 : k === 1 ? G.row1 : G.pile - Math.min(j, 4) * 0.09;
    // Portales: al revés (la que se juega arriba, la pila abajo).
    if (this.level.portal) y = G.ih - 1.4 - y;
    // Hangar: la columna va en su lugar a la vista; si todavía no sale, espera escondida en la compuerta.
    const slot = this.level.hangar ? this.gravShown().indexOf(c.group) : this.gravSlot(c.group);
    const x = slot < 0 ? G.bw - G.hw - G.m - 0.2 : G.m + G.pad + slot * (1 + G.gap);
    c.el.style.left = `${x * u}px`;
    c.el.style.top = `${(y + G.m) * u}px`;
    c.el.style.rotate = '0deg';
    c.el.style.zIndex = k === 0 ? 900 : k === 1 ? 800 : 700 - j;
    c.el.style.opacity = slot < 0 ? '0' : '';
    c.el.style.pointerEvents = slot < 0 ? 'none' : '';
    c.el.classList.toggle('g-next', k === 1);
    c.el.classList.toggle('g-deep', j > 4);
    c.gPos = { x, y, k, hid: slot < 0 };
  }

  // Mesa que se voltea: la cápsula gira media vuelta con todo y cartas; al terminar, cada carta queda derecha en su
  // nuevo lugar (lo que estaba arriba ahora está abajo y las columnas al revés, como giró) y cae con un rebote.
  // (13 nov 2026: se probó voltear cada columna como tabla y al usuario le gustó más el giro de toda la mesa.)
  flipFx() {
    this.flipping = true;
    buzz(30);
    const done = () => {
      this.flipping = false;
      for (const c of this.cards) if (c.el && !c.removed) this.placeGrav(c);
      this.paintGrav();
    };
    if (reduced()) return done();
    this.boardEl.animate([{ rotate: '0deg' }, { rotate: '-10deg', offset: 0.15 }, { rotate: '190deg', offset: 0.85 }, { rotate: '180deg' }], { duration: 1000, easing: 'ease-in-out' }).finished.then(() => {
      done();
      for (const c of this.cards) if (c.el && !c.removed) c.el.animate([{ translate: `0 ${-this.u * 0.45}px`, opacity: 0.3 }, { translate: '0 0', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    }, done);
  }

  // Columna que se ve en el riel j (volteada la mesa, las columnas quedan al revés).
  gravSlot(i) {
    return E.flipped(this.level, this.st) ? this.level.cols.length - 1 - i : i;
  }

  // ---------- Cartas al vuelo (antes tubos neumáticos; 20 nov 2026, el usuario: «quitar los tubos y que las cartas
  // vengan de arriba, abajo, de los lados») ----------
  // Es la gravedad: cada columna es un hueco en fila (de 4 a 8) y solo se ve su carta de abajo; las demás no se ven.
  // Al vaciar un hueco, la que sigue llega volando de arriba, de abajo o de un lado, girando, y cae con un rebote.
  layoutTubes(r) {
    const n = this.level.cols.length, gap = n > 6 ? 0.28 : 0.42, pad = 0.25;
    const G = { tubes: true, gap, pad, row0: 0.3 };
    G.bw = n + (n - 1) * gap + pad * 2;
    G.bh = G.row0 * 2 + 1.4;
    this.u = Math.max(18, Math.min((r.width - 10) / G.bw, (r.height - 10) / G.bh, 120));
    this.gravG = G;
    const u = this.u;
    this.boardEl.style.width = `${G.bw * u}px`;
    this.boardEl.style.height = `${G.bh * u}px`;
    this.boardEl.style.setProperty('--cw', `${u}px`);
    this.cards.forEach((c) => c.el && this.place(c));
    this.renderStock();
    this.coach?.update();
  }
  placeTube(c) {
    const G = this.gravG, u = this.u, k = this.gravIndex(c), hid = k > 0;
    const x = G.pad + this.gravSlot(c.group) * (1 + G.gap), y = G.row0;
    Object.assign(c.el.style, { left: `${x * u}px`, top: `${y * u}px`, rotate: '0deg', zIndex: hid ? 600 : 900, opacity: hid ? '0' : '', pointerEvents: hid ? 'none' : '' });
    c.el.classList.remove('g-next', 'g-deep');
    c.gPos = { x, y, k, hid };
  }
  // ¡Fiuu! Llega de afuera de la pantalla (arriba, abajo o un lado; cada carta el suyo), girando, y aterriza en su
  // hueco aplastándose un poco, con destellos.
  tubeShoot(c, hold) {
    const u = this.u, rc = c.el.getBoundingClientRect(), side = (c.id * 7 + c.group * 3) % 4;
    const far = [-(rc.bottom + u), window.innerHeight - rc.top + u, -(rc.right + u), window.innerWidth - rc.left + u][side];
    const [dx, dy] = side < 2 ? [((c.id % 3) - 1) * u * 0.8, far] : [far, -u * 0.6];
    const spin = (c.id % 2 ? 1 : -1) * (side < 2 ? 200 : 300);
    c.el.animate([
      { translate: `${dx}px ${dy}px`, scale: 0.8, rotate: `${spin}deg` },
      { translate: `${dx * 0.08}px ${dy * 0.08 - (side < 2 ? 0 : u * 0.25)}px`, scale: 1.08, rotate: `${spin * 0.04}deg`, offset: 0.7 },
      { translate: '0 0', scale: '1.08 .9', rotate: '0deg', offset: 0.86 },
      { translate: '0 0', scale: 1, rotate: '0deg' },
    ], { duration: 620, delay: hold + 160, easing: 'cubic-bezier(.2,.75,.35,1)', fill: 'backwards' }).finished.then(() => {
      if (!c.el) return;
      buzz(8);
      const [x, y] = center(c.el.getBoundingClientRect());
      sparkle({ x, y }, 5);
    }, () => {});
  }
  // Cuántas quedan en la pila de cada columna (en el hangar, de las que se ven).
  paintGrav() {
    if (this.level.tubes) return;
    const shown = this.gravShown();
    this.railEls?.forEach((el, j) => {
      const i = this.level.hangar ? shown[j] : this.gravSlot(j);
      const left = i == null ? 0 : this.level.cols[i].filter((id) => !this.st.rem[id]).length - 2;
      const b = el.querySelector('.g-n');
      b.textContent = left > 0 ? left : '';
      b.classList.toggle('on', left > 0);
    });
    if (this.hangarEl) {
      // Ya no guarda nada: la compuerta se queda cerrada y apagada.
      this.hangarEl.classList.toggle('empty', !this.level.cols.some((col, i) => !shown.includes(i) && col.some((id) => !this.st.rem[id])));
    }
  }

  // Al quitar la de abajo, la columna cae un lugar y rebota al llegar; al deshacer, sube de regreso.
  gravUpdate() {
    const u = this.u;
    // Grúa: la columna espera a que la garra suba la carta jugada.
    const hold = Math.max(0, (this.clawHold || 0) - performance.now());
    let fell = 0;
    // Hangar (13 nov 2026, el usuario: salían las cartas antes de abrirse): primero se abre la compuerta y luego sale la
    // columna nueva (las de a la vista se recorren al momento).
    if (this.hangarEl) {
      // Solo si guardaba alguna columna (13 nov 2026, el usuario: vacío ya no debe abrirse).
      const out = E.nebOut(this.level, this.st), shown = this.gravShown();
      if (this.hgOut != null && out > this.hgOut && this.hgWait && !reduced()) {
        this.hangarEl.classList.add('open');
        setTimeout(() => this.hangarEl?.classList.remove('open'), 1100);
      }
      this.hgOut = out;
      this.hgWait = this.level.cols.some((col, i) => !shown.includes(i) && col.some((id) => !this.st.rem[id]));
    }
    for (const c of this.cards) {
      if (!c.el || !c.gPos) continue;
      const p = c.gPos;
      this.placeGrav(c);
      const dy = (p.y - c.gPos.y) * u, dx = ((p.x ?? c.gPos.x) - c.gPos.x) * u;
      // Cartas al vuelo: la que sigue llega volando a su hueco (al deshacer, se esconde sin verse).
      if (this.gravG.tubes) {
        if (p.hid && !c.gPos.hid && !reduced()) this.tubeShoot(c, hold);
        continue;
      }
      if (reduced() || (Math.abs(dy) < 0.5 && Math.abs(dx) < 0.5)) continue;
      // Hangar: las columnas se recorren de lado (y la nueva sale de la compuerta).
      if (Math.abs(dx) >= 0.5) {
        const out = p.hid && !c.gPos.hid; // sale del hangar: espera a que se abra la compuerta
        c.el.animate(out ? [{ translate: `${dx}px ${dy}px`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { translate: '0 0', opacity: 1 }] : [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: out ? 620 : 520, delay: (out ? 420 : 0) + Math.min(c.gPos.k, 3) * 40, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'backwards' });
        continue;
      }
      if (dy < 0) {
        fell++;
        c.el.animate(
          [
            { translate: `0 ${dy}px`, scale: 1, easing: 'cubic-bezier(.5,0,.9,.6)' },
            { translate: '0 0', scale: '1.05 .93', offset: 0.62, easing: 'cubic-bezier(.2,.8,.3,1)' },
            { translate: `0 ${-u * 0.07}px`, scale: '.98 1.03', offset: 0.82 },
            { translate: '0 0', scale: 1 },
          ],
          { duration: 470 + c.gPos.k * 30, delay: Math.min(c.gPos.k, 3) * 25 },
        );
      } else c.el.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 420, delay: hold, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'backwards' });
    }
    if (fell) setTimeout(() => buzz(8), 300);
    this.paintGrav();
  }

  // ---------- Nebulosa ----------
  // Se ven NEB_SLOTS tramos en fila (o en columna con el teléfono parado, si así salen más grandes las cartas) y la
  // nebulosa al final o al lado. En qué lugar va cada tramo sale del estado: los que ya salieron y siguen con cartas,
  // en orden; así deshacer los regresa solos.
  // 12 nov 2026 (el usuario: «exageradamente pequeño» acostado): los tramos van pegados, cada uno con su ancho (antes
  // cada lugar medía lo del tramo más grande), centrados; se aparta lo que miden los NEB_SLOTS más grandes juntos. La
  // nebulosa va al final de la fila o debajo (en columna: debajo o a un lado), donde las cartas salgan más grandes.
  layoutNeb(r) {
    const gs = this.level.groups, gap = 0.5, ND = 1.9, n = NEB_SLOTS;
    const SW = Math.max(...gs.map((g) => g.w)), SH = Math.max(...gs.map((g) => g.h));
    const most = (k) => gs.map((g) => g[k]).sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b, 0) + gap * (n - 1);
    const RW = most('w'), RH = most('h');
    const W = r.width - 10, H = r.height - 10;
    // len: largo de la fila de tramos · cross: su grueso · nx, ny: centro de la nebulosa.
    const opts = [
      { across: true, bw: RW + gap + ND, bh: Math.max(SH, ND), len: RW, nx: RW + gap + ND / 2 }, // nebulosa al final
      { across: true, bw: Math.max(RW, ND), bh: SH + gap + ND, cross: SH, ny: SH + gap + ND / 2 }, // debajo
      { across: false, bw: Math.max(SW, ND), bh: RH + gap + ND, len: RH, ny: RH + gap + ND / 2 }, // al final
      { across: false, bw: SW + gap + ND, bh: Math.max(RH, ND), cross: SW, nx: SW + gap + ND / 2 }, // a un lado
    ];
    // 12 nov 2026 (el usuario: sobraba alto acostado y ancho parado): en cuadrícula de 2×2, dos tramos arriba y abajo
    // un tramo y la nebulosa. Cada casilla mide lo del tramo más grande.
    const CW = Math.max(SW, ND), CH = Math.max(SH, ND);
    if (n === 3) opts.push({ grid: true, CW, CH, bw: 2 * CW + gap, bh: 2 * CH + gap, nx: CW * 1.5 + gap, ny: CH * 1.5 + gap });
    const fit = (o) => Math.min(W / o.bw, H / o.bh, 120);
    const o = opts.reduce((a, b) => (fit(b) > fit(a) * 1.01 ? b : a));
    const { across } = o;
    this.u = Math.max(18, fit(o));
    const box = { len: o.len ?? (across ? o.bw : o.bh), cross: o.cross ?? (across ? o.bh : o.bw) };
    const nx = o.nx ?? o.bw / 2, ny = o.ny ?? o.bh / 2;
    this.nebG = { across, grid: o.grid, CW, CH, SW, SH, gap, ND, bw: o.bw, bh: o.bh, box, nx, ny };
    this.boardEl.style.width = `${o.bw * this.u}px`;
    this.boardEl.style.height = `${o.bh * this.u}px`;
    this.boardEl.style.setProperty('--cw', `${this.u}px`);
    this.paintNeb();
    this.cards.forEach((c) => c.el && this.place(c));
    this.renderStock();
    this.coach?.update();
  }

  // Lugar de cada tramo (-1 = sigue en la nebulosa) y cuántos faltan por salir.
  nebSlots() {
    const out = E.nebOut(this.level, this.st), slot = [];
    let k = 0;
    this.level.neb.forEach((t, gi) => (slot[gi] = gi >= NEB_SLOTS + out ? -1 : t.every((j) => this.st.rem[j]) ? null : k++));
    return { slot, left: Math.max(0, this.level.neb.length - NEB_SLOTS - out) };
  }

  placeNeb(c) {
    if (!this.nebG) return; // el tablero aún no tiene tamaño: lo acomoda layoutNeb
    const G = this.nebG, u = this.u, gs = this.level.groups, g = gs[c.group];
    const { slot } = this.nebSlots(), k = slot[c.group];
    let x, y;
    if (k < 0) [x, y] = [G.nx - 0.5, G.ny - 0.7];
    else if (G.grid) {
      const col = k % 2, row = k >> 1;
      [x, y] = [col * (G.CW + G.gap) + (G.CW - g.w) / 2 + c.x, row * (G.CH + G.gap) + (G.CH - g.h) / 2 + c.y];
    } else {
      // Los tramos que se ven, pegados y centrados en su caja.
      const len = (gi) => (G.across ? gs[gi].w : gs[gi].h);
      const shown = slot.map((s, gi) => (s >= 0 && s != null ? gi : -1)).filter((gi) => gi >= 0).sort((a, b) => slot[a] - slot[b]);
      const all = shown.reduce((a, gi) => a + len(gi), 0) + G.gap * Math.max(0, shown.length - 1);
      let at = (G.box.len - all) / 2;
      for (const gi of shown) {
        if (slot[gi] >= k) break;
        at += len(gi) + G.gap;
      }
      if (G.across) [x, y] = [at + c.x, (G.box.cross - g.h) / 2 + c.y];
      else [x, y] = [(G.box.cross - g.w) / 2 + c.x, at + c.y];
    }
    c.el.style.left = `${x * u}px`;
    c.el.style.top = `${y * u}px`;
    c.el.style.rotate = `${k < 0 ? c.rot + ((c.id * 47) % 90) - 45 : c.rot}deg`;
    c.el.classList.toggle('neb-hid', k < 0);
    c.nebPos = { x, y, hid: k < 0 };
  }

  // La nebulosa se achica mientras menos tramos le quedan y se apaga al soltar el último.
  paintNeb() {
    if (!this.nebEl || !this.nebG) return;
    const G = this.nebG, u = this.u, { left } = this.nebSlots();
    Object.assign(this.nebEl.style, { left: `${(G.nx - G.ND / 2) * u}px`, top: `${(G.ny - G.ND / 2) * u}px`, width: `${G.ND * u}px`, height: `${G.ND * u}px` });
    this.nebEl.style.setProperty('--k', left ? 0.6 + 0.4 * Math.min(1, left / 4) : 0.25);
    this.nebEl.classList.toggle('empty', !left);
  }

  // Tras cada jugada (o deshacer): los tramos se recorren a su nuevo lugar, el que sale gira desde la nebulosa y,
  // al deshacer, el último que salió regresa a ella.
  nebUpdate() {
    const D = reduced() ? 0 : 520, ease = 'cubic-bezier(.45,0,.2,1)', u = this.u;
    let born = 0;
    for (const c of this.cards) {
      if (!c.el || !c.nebPos) continue;
      const p = c.nebPos;
      this.placeNeb(c);
      const q = c.nebPos;
      if (!D || (p.x === q.x && p.y === q.y && p.hid === q.hid)) continue;
      const tr = `${(p.x - q.x) * u}px ${(p.y - q.y) * u}px`;
      if (p.hid && !q.hid) {
        c.el.animate([{ translate: tr, scale: 0.15, opacity: 0, rotate: `${c.rot - 200}deg` }, { translate: '0 0', scale: 1, opacity: 1, rotate: `${c.rot}deg` }],
          { duration: 650, delay: 180 + born++ * 45, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'backwards' });
      } else if (!p.hid && q.hid) {
        c.el.animate([{ translate: tr, scale: 1, opacity: 1, rotate: `${c.rot}deg` }, { translate: '0 0', scale: 0.15, opacity: 0, rotate: `${c.rot + 200}deg` }], { duration: 480, easing: 'ease-in' });
      } else c.el.animate([{ translate: tr }, { translate: '0 0' }], { duration: D, easing: ease });
    }
    if (born && this.nebEl) {
      this.nebEl.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 600, easing: 'ease-out' });
      buzz(12);
    }
    setTimeout(() => this.paintNeb(), born ? 300 : 0);
  }

  // Avanza (o regresa, al deshacer) la mesa: todo se corre hacia el inicio y las cartas salen del rollo.
  scrollUpdate() {
    const o = this.scrollO();
    if (this.scrollAt == null || Math.abs(o - this.scrollAt) < 1e-6) return;
    const before = this.scrollAt;
    const B = this.scrollGeo(before), from = new Map(this.cards.filter((c) => c.el).map((c) => [c, [parseFloat(c.el.style.left), B.cut(c)]]));
    this.scrollAt = o;
    const G = this.scrollGeo();
    const D = reduced() ? 0 : Math.min(900, 380 + Math.abs(o - before) * 160);
    const ease = 'cubic-bezier(.45,0,.2,1)';
    for (const c of this.cards) {
      if (!c.el) continue;
      const [x0, f0] = from.get(c);
      this.place(c);
      if (D && (f0 < 1 || G.cut(c) < 1)) c.el.animate([{ translate: `${x0 - parseFloat(c.el.style.left)}px 0` }, { translate: '0 0' }], { duration: D, easing: ease });
    }
    // Cohete: el cuerpo se corre con las cartas, la cola echa fuego y las estrellas pasan.
    if (this.level.rocket) return this.rocketMove(before, D, ease);
    // La alfombra entera (con su orilla) se corre con las cartas y el rollo gira.
    const d = (o - before) * this.u;
    if (D && d) {
      const tr = `${-d}px 0`;
      const rug0 = this.rugBox(before);
      Object.assign(this.rugEl.style, this.rugBox());
      this.rugEl.animate([rug0, this.rugBox()], { duration: D, easing: ease });
      this.rollEl.querySelector('i').animate([{ backgroundPosition: '0 0' }, { backgroundPosition: tr }], { duration: D, easing: ease });
      this.rollEl.animate([{ scale: 1 }, { scale: '1.1 1' }, { scale: 1 }], { duration: D, easing: 'ease-in-out' });
    }
    setTimeout(() => this.paintRoll(), D * 0.6);
    if (d > 0) buzz(12);
  }

  // ¿Se ve boca arriba? En la mesa enrollada el rollo no voltea cartas: salen como van (solo cuentan las tapas de
  // otras cartas); una que asoma poco ya se ve, pero hasta que asoma media carta no se puede jugar.
  shownUp(c) {
    if (this.level.scroll === 'gravedad') return E.faceUp(this.level, this.gravIndex(c) < GRAV_SHOWN ? { ...c, coveredBy: [], flipBy: [] } : c, this.st);
    return E.faceUp(this.level, this.level.scroll === 'mesa' ? { ...c, coveredBy: c.under } : c, this.st);
  }

  // Pinta lo que depende del estado: boca arriba, candados, cortinas, hielo, bomba y carta viva.
  // Fuego del Fénix sobre una carta: una llama encima del número que se mueve (lo deja ver por partes); el número de la
  // esquina se esconde (on-fire).
  // Llega con su bola (fireIn) y se apaga con humo (al jugarla o al vencer al Fénix).
  fireOn(c, on) {
    const ov = c.el.querySelector(':scope > .fire-ov');
    c.el.classList.toggle('on-fire', on);
    if (on && !ov) {
      const f = document.createElement('i');
      f.className = 'fire-ov';
      // Cada carta con su propio paso (para que no se muevan todas igual).
      f.style.setProperty('--fd', `${-((c.id * 0.37) % 3).toFixed(2)}s`);
      f.innerHTML = `<span class="fl">${FIRE_SVG}</span>`;
      c.el.append(f);
      const d = this.fireIn?.get(c.id);
      if (!reduced()) f.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1.08, offset: 0.6 }, { opacity: 1, scale: 1 }], { duration: 380, delay: d ?? 0, easing: 'ease-out', fill: 'backwards' });
    } else if (!on && ov && !ov.classList.contains('out')) {
      ov.classList.add('out');
      if (reduced()) return ov.remove();
      ov.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.7, translate: '0 -30%' }], { duration: 420, easing: 'ease-in', fill: 'forwards' }).finished.then(() => ov.remove());
    }
  }
  refresh() {
    const { level, st } = this;
    // Mesa que se voltea: a 1 jugada o robo de la vuelta, la cápsula tiembla (no con el reloj de arena); al voltearse, gira.
    if (level.flip) {
      const f = E.flipped(level, st), turned = this.flipNow != null && f !== this.flipNow;
      this.flipNow = f;
      this.boardEl.classList.toggle('flip-warn', E.flipLeft(st) === 1 && !(st.freeze > 0));
      if (turned) this.flipFx();
    }
    if (level.scroll === 'mesa') (this.scrollUpdate(), level.rocket && this.rocketPay());
    else if (level.scroll === 'gravedad') !this.flipping && this.gravUpdate();
    else if (level.scroll) this.nebUpdate();
    if (level.sl) for (const c of this.cards) if (c.sl != null && c.el && !c.removed) this.paintSl(c);
    if (level.zero || level.orbit || level.pong) this.placeMovers(true);
    this.paintWaste();
    this.paintSheets();
    this.foePaint();
    this.updateStuck(true);
    this.doorUpdate();
    // Banda: cada acción la mueve un lugar (y su cinta avanza).
    if (this.beltEl) {
      for (const c of this.cards) if (c.belt && c.el && !c.removed) this.placeBelt(c);
      const t = this.st.actions;
      if (t !== this.beltT && this.beltT != null && !reduced()) this.beltEl.querySelector('.belt-track').animate([{ backgroundPosition: '0 0' }, { backgroundPosition: this.level.belt.dir === 'h' ? '-24px 0' : '0 -24px' }], { duration: 350, easing: 'ease-out' });
      this.beltT = t;
      this.beltEl.classList.toggle('frozen', this.st.freeze > 0);
    }
    if (this.holeEl) {
      const turn = E.holeTurn(st);
      if (turn !== this.holeTurn && this.holeTurn != null) this.holeSpin(turn);
      this.holeTurn = turn;
      // 11 nov 2026 (pedido del usuario): sin número; a 2 de tragarse las cartas gira más rápido y a 1, todavía más.
      this.holeEl.classList.toggle('warm', E.holeLeft(st) === 2);
      this.holeEl.classList.toggle('hot', E.holeLeft(st) === 1);
      // A 1 de tragárselas, las cartas del tablero tiemblan como si las jalara (no con el reloj de arena).
      this.boardEl.classList.toggle('hole-pull', E.holeLeft(st) === 1 && !(st.freeze > 0));
      this.holeEl.classList.toggle('frozen', st.freeze > 0);
    }
    if (level.rocks) {
      this.paintRocks();
      // 11 nov 2026 (pedido del usuario): a 1 robo de que caigan piedras, las cartas tiemblan (como con el agujero negro).
      this.boardEl.classList.toggle('hole-pull', E.rockLeft(st) === 1 && !(st.freeze > 0));
    }
    this.paintAstro();
    this.paintTwins();
    // Imán esperando tu robo: el imán pegado al mazo.
    {
      const b = this.stockEl.querySelector('.mag-on');
      if (st.magnet && !b) this.stockEl.insertAdjacentHTML('beforeend', `<span class="mag-on">${icon('iman')}</span>`);
      else if (!st.magnet && b) b.remove();
    }
    // Escudo puesto: una burbuja con el escudo sobre el mazo.
    if (level.ship) {
      const on = !!st.shield, b = this.stockEl.querySelector('.shield-on');
      if (on && !b) this.stockEl.insertAdjacentHTML('beforeend', `<span class="shield-on">${icon('escudito')}</span>`);
      else if (!on && b) b.remove();
    }
    // Constelación apagada (11 nov 2026, pedido del usuario): sus cartas vuelven a ser normales, de frente y boca abajo
    // (sin estrellita ni orilla dorada). Al deshacer, regresan.
    if (level.cst && (st.cst === -1) !== !!this.cstOff) {
      this.cstOff = st.cst === -1;
      for (const c of this.cards) {
        const box = c.cst && c.el?.querySelector('.inner');
        const x = { ...c, cst: this.cstOff ? 0 : 1 };
        if (box) box.innerHTML = faceHTML(x, E.rankOf(c, st)) + backHTML(x);
      }
    }
    this.el.classList.toggle('fire-low', E.fireLow(st));
    // Arcoíris encendido: las cartas que puedes jugar ahorita se pintan de colores (cambian con cada descarte).
    const rbCan = st.top?.rb > 0 && !this.dealing ? new Set(E.legal(level, st).map((c) => c.id)) : null;
    // Eco: las que entran por ser del mismo número vibran.
    const echoCan = st.top?.echo && !this.dealing ? new Set(E.legal(level, st).filter((c) => E.playRank(level, c, st) === st.top.rank).map((c) => c.id)) : null;
    for (const c of this.cards) {
      // Fénix: la que se jugó se lleva su fuego, que se apaga en el camino.
      if (c.removed && c.el) this.fireOn(c, false);
      if (c.removed || !c.el) continue;
      const el = c.el;
      // Telescopio: las tapadas se ven (con orilla de telescopio) mientras dure; solo es para ver.
      const see = st.scope > 0 && !this.dealing && !this.shownUp(c);
      // Fénix (15 nov 2026): el fuego va encima de la carta boca arriba y se mueve: deja ver su número por partes.
      // Con racha de 5, 10… se hace chico un turno (se ve el número); Ver cartas lo apaga esos segundos (fire-off, peekAll).
      this.fireOn(c, !!st.ash?.includes(c.id) && !st.rem[c.id]);
      if (!this.dealing) el.classList.toggle('up', this.shownUp(c) || see);
      el.classList.toggle('scope-see', see);
      el.classList.toggle('rb-can', !!rbCan?.has(c.id));
      el.classList.toggle('echo-can', !!echoCan?.has(c.id));
      // Clon (21 nov 2026): cuando su vecina se va, se transforma en la siguiente (se aguada y rebota, como el camaleón).
      if (c.clone) {
        const r = E.rankOf(c, st), key = `${r}:${E.cloneSuit(c, st)}`, was = el.dataset.cl;
        if (was !== key) {
          el.dataset.cl = key;
          const box = el.querySelector('.inner'), swap = () => { const f = box?.querySelector('.front'); if (f) f.outerHTML = faceHTML(this.look(c), r); };
          if (was == null || reduced() || this.dealing || !box) swap();
          else {
            box.animate([{ scale: '1 1', filter: 'none' }, { scale: '0.55 1.05', filter: 'blur(2px) hue-rotate(80deg)', offset: 0.4 }, { scale: '1.1 0.95', filter: 'none', offset: 0.75 }, { scale: '1 1' }], { duration: 560, easing: 'ease-out' });
            setTimeout(swap, 220);
          }
        }
      }
      // Rayo: la carta liberada va por encima de las que la tapaban.
      const lifted = !!st.lift?.includes(c.id);
      if (lifted !== el.classList.contains('lifted')) {
        el.classList.toggle('lifted', lifted);
        el.style.zIndex = lifted ? 9000 + c.id : c.z * 100 + c.id;
      }
      if (c.lock != null) el.classList.toggle('unlocked', E.lockOpen(level, c, st));
      if (c.curtain != null) el.classList.toggle('curtain-open', E.curtainOpen(level, c, st));
      if (c.ice) {
        const left = E.iceLeft(c, st);
        el.querySelector('.ice-ov b').textContent = left || '';
        el.classList.toggle('melted', !left);
      }
      // Marea: bajo el agua la carta se cubre de ola (sube y baja animada).
      if (c.wet) el.classList.toggle('wet', E.underWater(c, st));
      // Fantasma: escondido se desvanece y solo queda su silueta punteada, sin decir qué carta es (sigue tapando).
      // Se va y vuelve con un desvanecido (sin ícono: se entiende al verlo aparecer y desaparecer).
      // 8 nov 2026: el desvanecido va en la cara de enfrente, no en .inner. La opacidad (o el desenfoque) en .inner
      // aplana el 3D y en iPhone dejaba ver el número a través del reverso al aparecer o esconderse.
      if (c.ghost) {
        const out = !E.ghostShown(c, st), was = el.classList.contains('ghost-out');
        el.classList.toggle('ghost-out', out);
        if (was !== out && !reduced() && el.classList.contains('up')) el.querySelector('.front')?.animate([{ opacity: out ? 1 : 0, filter: 'blur(3px)' }, { opacity: out ? 0 : 1, filter: 'blur(0)' }], { duration: 380, easing: 'ease-out' });
      }
      // Camaleón: cuando es comodín se cubre de dorado con su carita; al convertirse la carta se aguada y rebota
      // (como masa que cambia de forma) y la carita parpadea. De normal la carita es sutil.
      if (c.cham) {
        const w = E.chamWild(c, st), was = el.classList.contains('cham-wild');
        el.classList.toggle('cham-wild', w);
        if (was !== w && !reduced() && el.classList.contains('up')) {
          el.querySelector('.cham-ov')?.animate(w ? [{ opacity: 0, clipPath: 'circle(0% at 50% 60%)' }, { opacity: 1, clipPath: 'circle(80% at 50% 60%)' }] : [{ opacity: 1, clipPath: 'circle(80% at 50% 60%)' }, { opacity: 1, clipPath: 'circle(0% at 50% 60%)' }], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
          el.querySelector('.inner')?.animate([{ scale: '1 1' }, { scale: '1.1 0.86', offset: 0.3 }, { scale: '0.93 1.08', offset: 0.6 }, { scale: '1.03 0.98', offset: 0.8 }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' });
        }
      }
      // Agujero negro: el número cambia a la mitad del viaje al remolino (o de una vez si no hay animación).
      if (c.ring) {
        const r = E.rankOf(c, st), was = el.dataset.rank;
        if (was !== String(r)) {
          el.dataset.rank = r;
          const set = () => {
            for (const sel of ['.front .big', '.front .rk']) {
              const t = el.querySelector(sel);
              if (!t) continue;
              t.textContent = RANKS[r];
              t.classList.toggle('uline', RANKS[r] === '6' || RANKS[r] === '9');
              if (sel === '.front .big') t.classList.toggle('ten', RANKS[r] === '10');
            }
          };
          if (was == null || reduced() || !this.holeEl) set();
          else setTimeout(set, 340);
        }
      }
      // Lazo y varita (15 nov 2026): las que puedes escoger brillan; la varita cambia el número de la carta.
      el.classList.toggle('lasso-can', !!st.lasso && E.canLasso(level, c, st));
      el.classList.toggle('wand-can', !!st.wand && E.canWand(level, c, st) && this.wandOn?.id !== c.id);
      if (st.shift?.[c.id] != null || el.dataset.sh) {
        const r = E.rankOf(c, st);
        // (Las que revuelve el manotazo esperan al golpe: slamHold.)
        if (el.dataset.sh !== String(r) && this.wandOn?.id !== c.id && !this.slamHold?.has(c.id) && !this.pongHold?.has(c.id) && !this.twinHold?.has(c.id)) {
          el.dataset.sh = r;
          this.paintRank(el, r);
        }
      }
      // Carta dormida: su número es lo que le falta de racha; al despertar se estira y se le va el gorro.
      if (c.sleep) {
        const zz = E.asleep(c, st), was = el.classList.contains('asleep');
        el.classList.toggle('asleep', zz);
        const b = el.querySelector('.sleep-ov b');
        if (b) b.textContent = zz ? E.sleepLeft(c, st) : '';
        if (was && !zz && !reduced() && !this.dealing) el.querySelector('.inner')?.animate([{ scale: '1 1' }, { scale: '1.08 0.88', offset: 0.3 }, { scale: '0.94 1.1', offset: 0.6 }, { scale: '1 1' }], { duration: 650, easing: 'ease-out' });
      }
      // Enredadera: tapada mientras la tenga; en la carta a la que va a crecer, a 1 acción, se asoma el brote.
      if (c.vine != null) {
        el.classList.toggle('vined', E.vineOn(level, c, st));
        // A 1 jugada o robo de crecer, las hojas que ya están se inquietan (13 nov 2026, pedido del usuario).
        el.classList.toggle('vine-warn', E.vineOn(level, c, st) && E.vineLeft(level, st) === 1 && !(st.freeze > 0));
        el.classList.toggle('sprouting', c.vine === E.vineCount(level, st) && E.vineLeft(level, st) === 1 && !(st.freeze > 0));
        el.classList.toggle('frozen', st.freeze > 0 && E.vineLeft(level, st) != null);
      }
      // Reloj de arena: las cartas con cuenta se ven congeladas mientras dure.
      if (c.bomb || c.comet || c.live || c.ghost || c.cham || c.ring) el.classList.toggle('frozen', st.freeze > 0);
      if (c.bomb) {
        const left = E.bombLeft(c, st);
        el.querySelector('.bomb-face b').textContent = left == null ? '' : left;
        el.classList.toggle('bomb-hot', left != null && left <= 2);
      }
      // Cometa: su cuenta arriba y abajo lo que sumaría si lo destapas con la siguiente jugada.
      if (c.comet) {
        const left = E.cometLeft(c, st);
        el.querySelector('.comet-face b').textContent = left == null ? '' : left;
        el.querySelector('.comet-face em').textContent = `+${E.cometWish(level, { streak: st.streak + (st.turbo > 0 ? 2 : 1) })}`;
        el.classList.toggle('comet-hot', left != null && left <= 2);

      }
      if (c.live) {
        const r = E.rankOf(c, st);
        if (el.dataset.rank !== String(r)) {
          const old = el.dataset.rank;
          el.dataset.rank = r;
          // Solo cambia el número grande (la carta no se mueve): el viejo sale y el nuevo entra hacia donde apunta.
          const big = el.querySelector('.front .big');
          big.textContent = RANKS[r];
          big.classList.toggle('ten', RANKS[r] === '10');
          big.classList.toggle('uline', RANKS[r] === '6' || RANKS[r] === '9');
          if (old != null && !reduced()) {
            const up = c.live > 0 ? 1 : -1;
            big.animate(
              [{ translate: `0 ${up * 45}%`, scale: 0.6, opacity: 0 }, { translate: `0 ${-up * 6}%`, scale: 1.15, opacity: 1, offset: 0.6 }, { translate: '0 0', scale: 1, opacity: 1 }],
              { duration: 340, easing: 'ease-out' },
            );
            el.querySelector('.front .dir')?.animate([{ translate: '0 0' }, { translate: `0 ${-up * 25}%` }, { translate: '0 0' }], { duration: 340, easing: 'ease-out' });
          }
        }
      }
    }
  }

  renderPiles() {
    this.renderStock();
    this.renderWaste();
  }

  // Mazo en abanico alineado a la derecha: la carta de la derecha es la siguiente que sale.
  // El ancho es fijo (según el mazo más grande que ha tenido), así robar no empuja la bandeja;
  // lo que se recorre es el manojo.
  renderStock() {
    // Mano alien: mientras llega, el mazo sigue enseñando lo de antes (stockShow).
    const n = this.stockShow ?? this.stock.length;
    const cw = this.stockEl.offsetHeight / 1.4 || 56;
    // Contando de una vez lo que traen las cartas regalo: así el mazo no se ensancha (ni mueve la bandeja) al llegar.
    this.stockMax = Math.max(this.stockMax || 0, n, 1, this.level.stock.length + this.cards.reduce((t, c) => t + (c.pack?.length || 0), 0));
    const m = this.stockMax;
    const step = m > 1 ? Math.min(cw * 0.16, (cw * 1.6) / (m - 1)) : 0;
    const right = step * (m - 1);
    this.stockEl.style.width = `${cw + right}px`;
    const els = (this.stockEls ||= []);
    while (els.length > n) els.pop().remove();
    while (els.length < n) {
      const d = document.createElement('div');
      d.className = 'card';
      d.style.left = `${right}px`;
      d.innerHTML = inner({});
      this.stockEl.append(d);
      els.push(d);
    }
    // els[i] es stock[n - 1 - i]. Premios de racha: carta con reverso violeta, comodín dorado.
    els.forEach((d, i) => {
      const c = this.stock[n - 1 - i];
      d.style.left = `${right - (n - 1 - i) * step}px`;
      d.classList.toggle('gift-card', !!c?.reward && !c.wild);
      d.classList.toggle('gift-wild', !!c?.reward && !!c.wild);
      // Cohete turbo en el mazo: se ve en el reverso, para verlo venir.
      if (!!c?.turbo !== d.classList.contains('turbo')) {
        d.classList.toggle('turbo', !!c?.turbo);
        d.innerHTML = inner(c?.turbo ? { turbo: true } : {});
      }
    });
    this.stockEl.querySelector('.count, .empty-slot')?.remove();
    // Mazo vacío: queda un hueco punteado con "+5"; al tocarlo sale la ventana de compra.
    this.stockEl.querySelector('.buy5')?.remove();
    if (n) this.stockEl.insertAdjacentHTML('beforeend', `<span class="badge count">${n}</span>`);
    else {
      this.stockEl.insertAdjacentHTML('beforeend', `<div class="buy5"><b>+5</b></div>`);
    }
  }
  extraCost() {
    return this.opts.dev?.infinite ? 0 : this.priceOf('extra');
  }

  stockTop() {
    return this.stockEls?.[this.stockEls.length - 1] || this.stockEl;
  }

  // Carta suelta que vuela por encima del tablero (del mazo, del comodín, de regreso al mazo).
  flyer(c, rect, up) {
    const f = document.createElement('div');
    f.className = `card flyer${up ? ' up' : ''}`;
    f.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;--cw:${rect.width}px;z-index:9999;pointer-events:none`;
    f.style.setProperty('--back', this.back);
    f.innerHTML = inner(c);
    // Dentro de la pantalla del juego (capa aislada): así nunca pasa por encima de una ventana.
    this.el.append(f);
    return f;
  }

  renderWaste() {
    const top = this.wasteShow || this.st.top;
    // El cohete turbo ya despegó de la esquina: en el descarte se ve con su número.
    // Arcoíris (13 nov 2026, pedido del usuario: sin el ±2 ni las bolitas): el descarte lleva una orilla de colores, un
    // color por cada jugada ±2 que queda; cada jugada le quita uno.
    this.wasteEl.innerHTML = top ? `<div class="card up${top.rb ? ' rb-top' : ''}${top.echo ? ' echo-top' : ''}${top.mirror && !this.wasteShow ? ' mirror-top' : ''}"${top.rb ? ` data-rb="${top.rb}"` : ''}>${inner({ ...top, arrow: top.arrow, turbo: false })}</div>` : '';
    this.wasteEl.classList.toggle('arrowed', !!top?.arrow);
  }

  // Espejo (21 nov 2026): la carta del descarte se voltea como en un espejo, pasa un brillo y queda con su opuesto.
  mirrorFx() {
    const old = this.wasteEl.firstElementChild;
    if (!this.wasteShow || !old || reduced()) return (this.wasteShow = null), this.renderWaste();
    old.animate([{ scale: '1 1' }, { scale: '0 1' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
      this.wasteShow = null;
      this.renderWaste();
      const card = this.wasteEl.firstElementChild;
      if (!card) return;
      card.animate([{ scale: '0 1' }, { scale: '1.12 1' }, { scale: '1 1' }], { duration: 300, easing: 'ease-out' });
      const sh = document.createElement('i');
      sh.className = 'mirror-shine';
      (card.querySelector('.front') || card).append(sh);
      sh.animate([{ translate: '-130% 0' }, { translate: '130% 0' }], { duration: 650, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => sh.remove());
      buzz(12);
    });
  }
  // Eco (21 nov 2026): dos ondas verdes salen del descarte; las del mismo número vibran (echo-can, en refresh).
  echoFx() {
    const card = this.wasteEl.firstElementChild;
    if (!card || reduced()) return;
    for (let i = 0; i < 2; i++) {
      const r = document.createElement('i');
      r.className = 'echo-ring';
      card.append(r);
      r.animate([{ scale: 1, opacity: 0.9 }, { scale: 1.9, opacity: 0 }], { duration: 700, delay: i * 220, easing: 'ease-out', fill: 'both' }).finished.then(() => r.remove());
    }
    buzz(8);
  }

  landWaste() {
    this.renderWaste();
    squash(this.wasteEl.firstElementChild);
  }

  updateCounts() {
    this.el.querySelector('[data-n="undo"]').textContent = save.undo;
    // El mazo de ayudas cuenta todo lo que traes: comodines y las demás ayudas.
    this.el.querySelector('[data-n="wild"]').textContent = save.wild + Object.values(save.helps || {}).reduce((t, n) => t + (n || 0), 0);
    updateCoins();
  }

  // Indicador de racha por puntos: del premio anterior al siguiente (1-6, 7-13, 14-18, 19-23, 24-30, 31 y luego tramos de 3).
  // Al final de los puntos se dibuja el premio del tramo (carta violeta, comodín dorado o estrella al inventario).
  // En el evento del mes los premios van al doble de distancia (level.rewardStep = 2).
  showCombo() {
    const step = this.level.rewardStep ?? 1;
    // Mientras vuela un cometa, los puntos se quedan en la racha de antes (comboAt) y suben cuando llega.
    const streak = this.comboAt ?? this.streak;
    const { at, kind } = E.nextReward(streak, step);
    const from = E.prevReward(at, step);
    let dots = '';
    // Faltan 1 o 2: el siguiente punto late, el premio se mueve y abajo sale "¡Falta n!".
    const left = at - streak, near = streak > 0 && left <= 2;
    for (let i = from + 1; i < at; i++) dots += `<i class="${i <= streak ? 'on' : near && i === streak + 1 ? 'next' : ''}"></i>`;
    const prize = kind === 'bank' ? `<span class="prize bank">${icon('wild')}</span>` : E.BROOM[kind] ? `<span class="prize bank broom">${icon('escoba')}</span>` : `<span class="prize mini ${kind === 'wild' ? 'gift-wild' : 'gift-card'}"></span>`;
    // Turbo prendido: cohete con "×2" y cuántas jugadas dobles le quedan (aparece cuando el cohete llega).
    const tb = this.st.turbo > 0 && !this.turboHold;
    const cur = tb ? this.st.turbo : 0, prev = this.turboShown || 0;
    const oldChip = this.comboEl.querySelector('.turbo-chip'), oldRect = oldChip?.getBoundingClientRect();
    this.turboShown = cur;
    const pips = '<span class="tp"></span>'.repeat(cur);
    this.comboEl.classList.toggle('turbo', tb);
    // Jefe (15 nov 2026, pedido del usuario): su barra de vida va dentro de la racha, a la derecha (se conserva el
    // mismo elemento para que no se reinicie su ancho).
    const fb = this.el.querySelector('.foe-bar');
    // Burbuja de racha (21 nov 2026, el usuario: «no sé si funcione envolver todo el de racha»): no envuelve la barra;
    // una burbuja chiquita va pegada a los puntos, se mece mientras te cuida y revienta al robar (bubbleFx).
    const bub = !!this.st.bub, bubWas = !!this.bubShown, oldBub = this.comboEl.querySelector('.bub-chip')?.getBoundingClientRect();
    this.bubShown = bub;
    this.comboEl.classList.toggle('bubbled', bub);
    this.comboEl.innerHTML = `${this.levelTag()}${bub ? `<span class="bub-chip">${icon('burbujaRacha')}</span>` : ''}${tb ? `<span class="turbo-chip">${icon('rocket')}<b>×2</b><span class="tps">${pips}</span></span>` : ''}<span class="dots">${from ? `<b>×${from}</b>` : ''}${dots}${prize}</span>${near ? `<em class="need outl">¡Falta ${left}!</em>` : ''}`;
    if (fb) this.comboEl.append(fb);
    if (cur !== prev) this.turboFx(cur, prev, oldChip, oldRect);
    if (bub !== bubWas) this.bubbleFx(bub, oldBub);
    this.comboEl.classList.toggle('near', near);
    this.comboEl.classList.toggle('hot', near && left === 1);
  }

  // Burbuja: llega inflándose; al robar revienta en gotitas (la racha se queda) o se va sola al deshacer.
  bubbleFx(on, rect) {
    if (reduced()) return;
    const chip = this.comboEl.querySelector('.bub-chip');
    if (on && chip) return chip.animate([{ scale: 0, opacity: 0 }, { scale: 1.4, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 520, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)' });
    if (on || !rect?.width) return;
    const [x, y] = center(rect);
    for (let i = 0; i < 9; i++) {
      const d = document.createElement('i');
      d.className = 'bub-drop';
      Object.assign(d.style, { left: `${x}px`, top: `${y}px` });
      document.body.append(d);
      const a = (i / 9) * Math.PI * 2, r = 22 + Math.random() * 14;
      d.animate([{ translate: '-50% -50%', scale: 1, opacity: 1 }, { translate: `calc(-50% + ${Math.cos(a) * r}px) calc(-50% + ${Math.sin(a) * r}px)`, scale: 0.3, opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished.then(() => d.remove());
    }
    const ring = document.createElement('i');
    ring.className = 'bub-drop ring';
    Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    document.body.append(ring);
    ring.animate([{ translate: '-50% -50%', scale: 1, opacity: 1 }, { translate: '-50% -50%', scale: 1.8, opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).finished.then(() => ring.remove());
    buzz([10, 30, 10]);
  }

  // Animaciones del chip del turbo. Llega: entra de golpe. Se usa una jugada: el "×2" brinca y el puntito usado
  // revienta. Se acaban las 3: el chip da un brinco, suelta chispas y se encoge (la racha vuelve a la normal).
  // Robas (se pierde): el chip se apaga, se ladea y se cae.
  turboFx(cur, prev, oldChip, oldRect) {
    if (reduced()) return;
    const chip = this.comboEl.querySelector('.turbo-chip');
    const spring = 'cubic-bezier(0.34, 1.45, 0.64, 1)';
    if (chip && !prev) return chip.animate([{ scale: 0, rotate: '-30deg' }, { scale: 1.35, rotate: '8deg', offset: 0.6 }, { scale: 1, rotate: '0deg' }], { duration: 480, easing: spring });
    if (chip && cur < prev) {
      chip.querySelector('b').animate([{ scale: 1 }, { scale: 1.9, rotate: '-10deg', offset: 0.4 }, { scale: 1, rotate: '0deg' }], { duration: 460, easing: spring });
      const g = document.createElement('span');
      g.className = 'tp';
      chip.querySelector('.tps').append(g);
      g.animate([{ scale: 1, opacity: 1 }, { scale: 2.2, opacity: 0 }], { duration: 380, easing: 'ease-out', fill: 'forwards' }).finished.then(() => g.remove());
      return;
    }
    if (chip || !oldChip || !oldRect?.width) return;
    // Se fue el chip: un fantasma en su lugar hace la salida.
    const ghost = oldChip.cloneNode(true);
    ghost.querySelectorAll('.tp').forEach((p) => p.remove());
    ghost.style.cssText = `position:fixed;left:${oldRect.left}px;top:${oldRect.top}px;margin:0;z-index:10000;pointer-events:none;animation:none`;
    this.el.append(ghost);
    const lost = this.st.streak === 0;
    const run = lost
      ? ghost.animate(
          [
            { translate: '0 0', rotate: '0deg', opacity: 1, filter: 'grayscale(0)' },
            { translate: '0 -6px', rotate: '-12deg', opacity: 1, filter: 'grayscale(1)', offset: 0.3 },
            { translate: '6px 60px', rotate: '40deg', opacity: 0, filter: 'grayscale(1)' },
          ],
          { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)', fill: 'forwards' },
        )
      : ghost.animate(
          [
            { scale: 1, opacity: 1 },
            { scale: 1.45, opacity: 1, offset: 0.35 },
            { scale: 0, opacity: 0 },
          ],
          { duration: 560, easing: 'ease-in', fill: 'forwards' },
        );
    if (!lost) setTimeout(() => sparkle({ x: oldRect.left + oldRect.width / 2, y: oldRect.top + oldRect.height / 2 }, 12), 200);
    run.finished.then(() => ghost.remove());
  }

  showStreak(text) {
    this.showCombo();
    if (!text && this.streak < 2) return;
    // Con HTML (los textos son del juego): la constelación lleva su estrellita.
    this.streakEl.innerHTML = text || `Racha ×${this.streak}`;
    this.streakEl.classList.toggle('reward', !!text);
    this.streakEl.classList.remove('pop');
    void this.streakEl.offsetWidth;
    this.streakEl.classList.add('pop');
  }

  shake(el) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
  }

  // ---------- Acciones ----------
  tapCard(id, e) {
    const c = this.cards[id];
    if (!c || c.removed || !c.el) return;
    const { level, st } = this;
    if (this.astroPick) return this.pickHold(c);
    // Lazo y varita esperando: la carta que tocas es la que escoges.
    if (this.wandOn) return this.wandClose(c);
    if (st.lasso && E.canLasso(level, c, st) && !this.coach) return this.lassoPull(c);
    if (st.wand && E.canWand(level, c, st) && !this.coach) return this.wandOpen(c);
    if (c.pack || c.bomb || c.comet) {
      buzz();
      if (c.pack) this.tell('pack', 'Destápala por completo y te regala cartas');
      else if (c.comet) this.tell('comet', 'Destápalo antes de que llegue a 0 y suma a tu racha');
      else this.tell('bomb', 'Destápala antes de que llegue a 0 para desactivarla');
      return this.shake(c.el);
    }
    if (this.coach && !this.coach.allows(c)) return;
    // Fénix: tocaste de memoria una con ceniza que no conecta: cuenta como robo.
    // Con el fuego bajo (un turno, al llegar la racha a 5, 10…) el número se ve: ahí equivocarse no cuesta.
    if (st.ash?.includes(c.id) && !E.fireLow(st) && E.isOpen(level, c, st) && E.playRank(level, c, st) == null) return this.blindMiss(c);
    // Medusa: con chispas y de otro color que el descarte (sin las chispas sí entraría).
    if (E.zapBad(c, st) && E.playRank(level, c, { ...st, zap: [] }) != null) return this.zapDeny(c);
    if (E.playRank(level, c, st) == null) {
      buzz();
      if (E.slLeft(c, st) && E.isFree(c, st, level)) this.tell('slock', 'Rompe sus cadenas: juega cartas de su palo');
      else if (E.faceUp(level, c, st)) {
        if (!E.lockOpen(level, c, st)) this.tell('lock', 'Juega la carta con la llave del mismo color');
        else if (E.iceLeft(c, st)) this.tell('ice', `Juega ${E.iceLeft(c, st)} carta(s) más para derretir el hielo`);
        else if (st.top?.arrow) this.tell('arrow', `La flecha pide un ${RANKS[E.mod13(st.top.rank + st.top.arrow)]}`);
      }
      return this.shake(c.el);
    }
    this.play(c, !!e && this.lowHalf(c, e));
  }

  // Candado de palo: se prende un palito por cada carta de su palo que juegas; con SL_NEED se abre (se levanta y se va).
  // Deshacer lo regresa (solo cambia la clase).
  paintSl(c) {
    const ov = c.el.querySelector('.sl-ov');
    if (!ov) return;
    const left = E.slLeft(c, this.st), broke = E.SL_NEED - left;
    ov.querySelectorAll('.sl-chains .ch').forEach((ch, k) => {
      const gone = k < broke;
      if (gone && !ch.classList.contains('gone') && !this.dealing && !reduced()) {
        // Se truena: chispas donde se rompe y un temblorcito de la carta.
        const r = c.el.getBoundingClientRect();
        sparkle({ x: r.left + r.width * (k === 1 ? 0.7 : 0.3), y: r.top + r.height * (k === 2 ? 0.5 : 0.35) }, 6);
        c.el.animate([{ translate: '0 0' }, { translate: '-3px 0' }, { translate: '3px 0' }, { translate: '0 0' }], 260);
        buzz(20);
      }
      ch.classList.toggle('gone', gone);
    });
    const open = !left;
    if (open && !ov.classList.contains('open') && !this.dealing && !reduced()) {
      const [x, y] = center(c.el.getBoundingClientRect());
      sparkle({ x, y }, 10);
    }
    ov.classList.toggle('open', open);
  }

  // Pintura (17 nov 2026, rehecha dos veces a pedido del usuario: «que sí se vea… como la esponja, pero pintando»): encima
  // de la carta de arriba del descarte va una capa de 4 franjas (de abajo hacia arriba). Al jugar la carta pintura la
  // brocha pinta la de abajo y cada carta de su color, la siguiente; con la última la brocha pinta la carta extra y esa
  // vuela al mazo. Si se lava (otro color o robar), sale la esponja y limpia todo. Todo espera a que la carta jugada
  // llegue al descarte («todavía no llega y ya está pintando»).
  paintLand() {
    return Math.max(0, (this.playedAt || 0) + FLY_MS + 80 - performance.now());
  }
  paintBox() {
    const top = this.wasteEl?.querySelector(':scope > .card:last-child') || this.wasteEl;
    if (!top) return null;
    const r = top.getBoundingClientRect(), sc = this.el.getBoundingClientRect();
    return { x: r.left - sc.left, y: r.top - sc.top, w: r.width, h: r.height, r };
  }
  paintOv() {
    if (!this.paintEl) {
      this.paintEl = document.createElement('i');
      this.paintEl.className = 'paint-ov';
      this.paintEl.innerHTML = `<i class="pbs">${Array.from({ length: PAINT_BANDS }, (_, k) => `<i class="pb" style="bottom:${(k * 100) / PAINT_BANDS}%;clip-path:inset(0 100% 0 0)"></i>`).join('')}</i>`;
      this.el.append(this.paintEl);
    }
    const b = this.paintBox();
    if (b) Object.assign(this.paintEl.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` });
    this.paintEl.style.setProperty('--pc', this.paintCol || '#ff5f7e');
    return this.paintEl;
  }
  paintBands(n) {
    this.paintOv().querySelectorAll('.pb').forEach((b, k) => (b.style.clipPath = k < n ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)'));
    this.paintShown = n;
  }
  paintGone() {
    this.paintEl?.remove();
    this.paintEl = null;
    this.paintShown = 0;
  }
  paintWaste() {
    clearTimeout(this.paintT);
    const wait = this.paintLand();
    if (wait) return (this.paintT = setTimeout(() => this.paintWaste(), wait));
    if (this.paintBusy) return;
    const p = this.st.paint, want = p ? Math.min(PAINT_BANDS - 1, p.n + 1) : 0, had = this.paintShown || 0;
    if (p) this.paintCol = p.red ? '#ff5f7e' : '#7b5cff';
    const full = this.paintDone;
    this.paintDone = null;
    if (!want && !had && !full) return this.paintGone();
    if (reduced() || this.dealing) return want ? this.paintBands(want) : this.paintGone();
    if (full) return this.paintFull(full.pos);
    if (want > had) return this.brushBands(had, want);
    if (!want) return this.spongeBands();
    this.paintBands(want);
  }
  // La brocha pinta las franjas de from a to (cada una de lado a lado, en zigzag).
  async brushBands(from, to, then) {
    this.paintBusy = true;
    const ov = this.paintOv(), b = this.paintBox(), bands = ov.querySelectorAll('.pb');
    const tool = document.createElement('i'), tw = b.w * 0.42;
    tool.className = 'paint-tool';
    tool.innerHTML = PAINT_BRUSH;
    tool.style.width = `${tw}px`;
    tool.style.setProperty('--pc', this.paintCol);
    ov.append(tool);
    for (let k = from; k < to; k++) {
      const y = b.h * (1 - (k + 0.5) / PAINT_BANDS) - tw * 1.45, ltr = k % 2 === 0, xa = -tw * 0.5, xb = b.w - tw * 0.5;
      const t = tool.animate([{ left: `${ltr ? xa : xb}px`, top: `${y}px`, rotate: ltr ? '-14deg' : '14deg' }, { left: `${ltr ? xb : xa}px`, top: `${y}px`, rotate: ltr ? '10deg' : '-10deg' }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
      bands[k].animate([{ clipPath: ltr ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => (bands[k].style.clipPath = 'inset(0 0 0 0)'));
      // Gotitas de pintura que salpican.
      for (let q = 0; q < 2; q++) setTimeout(() => this.paintDrop(ov, Math.random() * b.w, b.h * (1 - (k + 0.3) / PAINT_BANDS)), 80 + q * 110);
      await t.finished;
    }
    this.paintShown = to;
    if (then) await then(tool, b);
    await tool.animate([{ opacity: 1 }, { opacity: 0, translate: '14px -24px' }], { duration: 220, fill: 'forwards' }).finished;
    tool.remove();
    this.paintBusy = false;
    this.paintWaste();
  }
  paintDrop(ov, x, y) {
    if (!ov.isConnected) return;
    const d = document.createElement('i'), s = 4 + Math.random() * 5;
    d.className = 'paint-drop';
    Object.assign(d.style, { left: `${x - s / 2}px`, top: `${y - s / 2}px`, width: `${s}px`, height: `${s}px` });
    ov.append(d);
    d.animate([{ scale: 0, translate: '0 0' }, { scale: 1, translate: `${(Math.random() - 0.5) * 14}px -10px`, offset: 0.4 }, { scale: 0.6, translate: `${(Math.random() - 0.5) * 18}px 12px`, opacity: 0 }], { duration: 600, easing: 'ease-out' }).finished.then(() => d.remove());
  }
  // Se llenó: la brocha pinta lo que falta, da un brochazo de lado a lado y de ahí sale la carta extra pintada.
  paintFull(pos) {
    const slot = this.stockEls[this.stockEls.length - 1 - pos];
    if (slot) slot.style.opacity = 0;
    this.brushBands(this.paintShown || 0, PAINT_BANDS, async (tool, b) => {
      await tool.animate([{ left: `${b.w * 0.6}px`, top: `${b.h * 0.1}px`, rotate: '25deg' }, { left: `${-b.w * 0.2}px`, top: `${b.h * 0.45}px`, rotate: '-25deg' }], { duration: 320, easing: 'ease-in-out', fill: 'forwards' }).finished;
      const r = this.paintEl.getBoundingClientRect();
      this.paintGone();
      sparkle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 10);
      if (!slot) return;
      const to = slot.getBoundingClientRect();
      const f = this.flyer({}, { left: r.left, top: r.top, width: to.width }, false);
      f.classList.add('gift-card', 'painted-card');
      f.style.setProperty('--pc', this.paintCol);
      f.animate([{ scale: 1 }, { scale: 1.12, rotate: '6deg' }, { scale: 1, rotate: '0deg' }], { duration: 320, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)', fill: 'forwards' })
        .finished.then(() => {
          const t = slot.getBoundingClientRect();
          return this.intoSlot(f, slot, t.left - parseFloat(f.style.left), t.top - parseFloat(f.style.top), 0);
        })
        .then(() => squash(slot));
    });
  }
  // Se lavó: la esponja talla en zigzag de arriba abajo y cada franja se borra por donde pasa (como la del Kraken).
  async spongeBands() {
    this.paintBusy = true;
    const ov = this.paintOv(), b = this.paintBox(), bands = ov.querySelectorAll('.pb'), n = this.paintShown || 0;
    const tool = document.createElement('i'), tw = b.w * 0.75;
    tool.className = 'paint-tool';
    tool.innerHTML = SPONGE;
    tool.style.width = `${tw}px`;
    ov.append(tool);
    for (let k = n - 1, i = 0; k >= 0; k--, i++) {
      const y = b.h * (1 - (k + 0.5) / PAINT_BANDS) - tw * 0.35, ltr = i % 2 === 0, xa = -tw * 0.4, xb = b.w - tw * 0.6;
      const t = tool.animate([{ left: `${ltr ? xa : xb}px`, top: `${y}px`, rotate: '-8deg' }, { left: `${ltr ? xb : xa}px`, top: `${y}px`, rotate: '8deg' }], { duration: 240, easing: 'ease-in-out', fill: 'forwards' });
      bands[k].animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: ltr ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }], { duration: 240, easing: 'ease-in-out', fill: 'forwards' });
      for (let q = 0; q < 3; q++) setTimeout(() => this.foam(ov, Math.random() * b.w, y + tw * 0.3), q * 70);
      await t.finished;
    }
    await tool.animate([{ opacity: 1 }, { opacity: 0, translate: '20px -20px' }], { duration: 220, fill: 'forwards' }).finished;
    this.paintGone();
    this.paintBusy = false;
    this.paintWaste();
  }
  paintFx(p) {
    if (p.done) this.paintDone = { pos: p.pos };
  }

  // Bitácora (13 nov 2026): de 2 a 7 hojas. Cada página va entre su hoja de cartas y la siguiente, con escotillas
  // donde se asoman las cartas de la de abajo; la última página, detrás de todo. Al vaciarse una hoja su página se
  // arranca y se va volando. El guiño (pedido del usuario): la primera es el día del nivel en que vas (su número) y
  // las de abajo suman décimas (311.1, 311.2…).
  paintSheets() {
    const L = this.level;
    if (!L.sheets || !this.offsets) return;
    const n = L.sheets.length, u = this.u, o = this.offsets[0], p = 0.2, W = (L.groups[0].w + 2 * p) * u, H = (L.groups[0].h + 2 * p) * u;
    const day0 = L.event ? 1 : L.secret ? L.world + 1 : L.g + 1;
    // 13 nov 2026 (el usuario): las hojas de abajo suman décimas: 311, 311.1, 311.2…
    const dayTxt = (k) => `${k ? '' : 'BITÁCORA · '}DÍA ${day0}${k ? `.${k}` : ''}`;
    if (!this.sheetEls) {
      // Páginas 0 … n−2 encima de sus cartas y la última detrás de todo.
      this.sheetEls = Array.from({ length: n }, (_, k) => {
        const el = document.createElement('div');
        el.className = `bita-page${k === n - 1 ? ' last' : ' top'}`;
        el.innerHTML = `<span class="bita-hdr">${dayTxt(k)}</span>`;
        el.style.zIndex = k === n - 1 ? 0 : (n - 1 - k) * 1000 - 50;
        if (k === n - 1) this.boardEl.prepend(el);
        else this.boardEl.append(el);
        return el;
      });
    }
    for (const el of this.sheetEls) Object.assign(el.style, { left: `${(o.x - p) * u}px`, top: `${(o.y - p) * u}px`, width: `${W}px`, height: `${H}px` });
    const r = 0.24 * u, g = 0.5 * u;
    const box = (x, y, w, h) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    this.sheetEls.forEach((el, k) => {
      if (k === n - 1) return;
      if (el.dataset.w !== `${W}x${H}`) {
        el.dataset.w = `${W}x${H}`;
        const holes = L.peek.filter((id) => L.sheets[k + 1].includes(id)).map((id) => { const c = L.cards[id]; return [(c.x + p - 0.12) * u, (c.y + p - 0.12) * u, 1.24 * u, 1.64 * u]; });
        const id = `bp${(this.sheetN = (this.sheetN || 0) + 1)}`;
        el.querySelector('svg')?.remove();
        el.insertAdjacentHTML('afterbegin', `<svg width="${W}" height="${H}"><defs><pattern id="${id}" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><rect width="${g}" height="${g}" fill="${k % 2 ? '#22326e' : '#1d2a62'}"/><path d="M${g} 0V${g}H0" stroke="#ffffff14" fill="none"/></pattern></defs><path class="bp" d="${box(0, 0, W, H)}${holes.map((h) => box(...h)).join('')}" fill="url(#${id})" fill-rule="evenodd"/>${holes.map(([x, y, w, h]) => `<rect class="bh" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`).join('')}</svg>`);
      }
      const left = L.sheets[k].some((i) => !this.st.rem[i]);
      if (left === el.classList.contains('gone')) {
        el.classList.toggle('gone', !left);
        if (!left && !this.dealing) buzz(15);
      }
    });
  }

  // Boleto partido entero: ¿tocó la mitad de abajo? (se mide en el giro de la carta). Solo cuenta si las dos conectan.
  // Dominó: el número de abajo (true = c.dom). Boleto triple: el talón que tocó (0, 1 o 2).
  lowHalf(c, e) {
    if ((c.half == null || E.cutOf(c, this.st)) && c.dom == null && !c.tri) return false;
    const r = c.el.getBoundingClientRect(), [cx, cy] = center(r);
    const a = (c.rot * Math.PI) / 180;
    const v = -(e.clientX - cx) * Math.sin(a) + (e.clientY - cy) * Math.cos(a);
    if (c.tri) {
      const t = v / (this.u * 1.4) + 0.5;
      return t < 1 / 3 ? 0 : t < 2 / 3 ? 1 : 2;
    }
    return c.dom != null ? v > 0 !== dmFlip(c) : v > 0;
  }

  // Avisos cortos, una vez por partida cada uno.
  tell(key, msg) {
    this.told ||= {};
    if (this.told[key]) return;
    this.told[key] = true;
    toast(msg);
  }

  play(c, low = false) {
    this.playedAt = performance.now();
    this.magnetAimOff();
    if (this.wandOn) this.wandClose(null, true);
    const before = this.st;
    const { s, ev } = E.play(this.level, before, c.id, low);
    const burnRects = this.burnRects(ev.boom);
    this.history.push({ t: 'play', before, ev, best: this.best, bonus: this.bonus, ...(foeLock(ev) && { lock: FOE_LOCK }) });
    // Cartas con cable: el lugar de la jugada se repinta con la pareja hasta que llega (yankTwin).
    if (ev.tug != null) this.twinHold = new Set([c.id]);
    this.st = s;
    this.sync();
    this.best = Math.max(this.best, s.streak);
    this.bonus += s.streak;

    // Dónde estaba (para dibujar la constelación).
    this.flewFrom = c.el ? center(c.el.getBoundingClientRect()) : null;
    // Vuela de centro a centro dando una vuelta y se asienta al caer.
    // Boleto partido: la primera vez solo se va la mitad jugada; la otra se queda.
    // Gemelas: primero cae la jugada (el descarte la enseña) y luego el lazo jala a la otra.
    // Cartas con cable: el cable jala a la otra hasta el lugar de la jugada y, en el rebote, la jugada cae al descarte.
    const aEl = c.el;
    if (ev.twin != null) this.wasteShow = { rank: ev.rank, suit: c.suit };
    // Espejo: llega con su número y, ya en el descarte, se refleja (mirrorFx).
    if (ev.mirror) this.wasteShow = { rank: ev.mirror.from, suit: before.suit?.[c.id] ?? c.suit };
    if (ev.tug != null) this.yankTwin(c, this.cards[ev.tug], ev, before);
    else if (ev.split) this.splitTicket(c, ev);
    else if (ev.tri?.left) this.tearStub(c, ev);
    else this.flyToWaste(c, ev, E.cutOf(c, before), ev.tri?.stub);
    if (ev.twin != null) this.pullTwin(aEl, this.cards[ev.twin]);
    this.afterPlay(before, ev, burnRects);
  }

  // Número de la carta en su cara (esquina y centro), con un brinco.
  paintRank(el, r, bump = true) {
    for (const sel of ['.front .big', '.front .rk']) {
      const t = el.querySelector(sel);
      if (!t) continue;
      t.textContent = RANKS[r];
      t.classList.toggle('uline', RANKS[r] === '6' || RANKS[r] === '9');
      if (sel === '.front .big') t.classList.toggle('ten', RANKS[r] === '10');
    }
    if (bump && !reduced() && !this.dealing) el.querySelector('.front .big')?.animate([{ scale: 1 }, { scale: 1.5, rotate: '-10deg', offset: 0.45 }, { scale: 1, rotate: '0deg' }], { duration: 420, easing: 'ease-out' });
  }

  // ---------- Varita (15 nov 2026, pedido del usuario) ----------
  // Después de jugarla, tocas una carta libre: le sale una pestaña al lado con +, − y la palomita. Cada toque cambia 1
  // (hasta WAND_MAX); la palomita lo deja así. Sin cambiar nada, la palomita solo cierra (y si conecta, la juega).
  wandOpen(c) {
    const el = c.el;
    if (!el) return;
    this.wandOn = { id: c.id, d: 0, base: E.rankOf(c, this.st) };
    const tab = document.createElement('div');
    tab.className = 'wand-tab';
    tab.innerHTML = `<button data-w="1" aria-label="Subir">+</button><button data-w="-1" aria-label="Bajar">−</button><button data-w="ok" class="ok" aria-label="Listo">${icon('check')}</button><i class="dots">${'<s></s>'.repeat(E.WAND_MAX)}</i>`;
    this.el.append(tab);
    this.wandOn.tab = tab;
    this.wandPlace();
    // 16 nov 2026 (el usuario): al llegar al tope (±WAND_MAX) su botón se apaga y no responde.
    const wandTop = () => tab.querySelectorAll('button[data-w="1"], button[data-w="-1"]').forEach((b) => (b.disabled = Math.abs(this.wandOn.d + +b.dataset.w) > E.WAND_MAX));
    tab.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const b = e.target.closest('button[data-w]');
      if (!b || this.busy) return;
      if (b.dataset.w === 'ok') return this.wandApply();
      const w = this.wandOn, d = w.d + +b.dataset.w;
      if (Math.abs(d) > E.WAND_MAX) return;
      w.d = d;
      buzz(8);
      this.paintRank(el, E.mod13(w.base + d));
      tab.querySelectorAll('.dots s').forEach((x, k) => x.classList.toggle('on', k < Math.abs(d)));
      wandTop();
      if (!reduced()) b.animate([{ scale: 1 }, { scale: 0.82 }, { scale: 1 }], { duration: 160 });
    });
    el.classList.add('wand-on');
    this.refresh();
    if (!reduced()) tab.animate([{ scale: 0, opacity: 0 }, { scale: 1.1, opacity: 1, offset: 0.7 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
  }
  // La pestaña va pegada al lado derecho de la carta (o al izquierdo si no cabe).
  wandPlace() {
    const w = this.wandOn, c = w && this.cards[w.id];
    if (!c?.el) return;
    const r = c.el.getBoundingClientRect(), box = this.el.getBoundingClientRect(), t = w.tab;
    t.style.setProperty('--u', `${r.width}px`);
    const right = r.right + t.offsetWidth < box.right - 4;
    t.classList.toggle('left', !right);
    t.style.left = `${(right ? r.right - 2 : r.left - t.offsetWidth + 2) - box.left}px`;
    t.style.top = `${r.top + r.height / 2 - t.offsetHeight / 2 - box.top}px`;
  }
  // Tocar una carta con la pestaña abierta: la misma la deja como estaba; otra, abre la suya.
  wandClose(c, keep = false) {
    const w = this.wandOn;
    if (!w) return;
    this.wandOn = null;
    w.tab.remove();
    const el = this.cards[w.id]?.el;
    el?.classList.remove('wand-on');
    if (el) this.paintRank(el, E.rankOf(this.cards[w.id], this.st), false);
    this.refresh();
    if (c && !keep && c.id !== w.id) this.tapCard(c.id);
  }
  wandApply() {
    const w = this.wandOn, c = this.cards[w.id];
    if (!w.d) {
      this.wandClose(null);
      if (E.playRank(this.level, c, this.st) != null) this.play(c);
      return;
    }
    const before = this.st, r = E.useWand(this.level, before, w.id, w.d);
    this.wandOn = null;
    w.tab.remove();
    c.el?.classList.remove('wand-on');
    if (!r) return this.refresh();
    this.history.push({ t: 'wand', before, ev: r.ev, best: this.best, bonus: this.bonus });
    this.st = r.s;
    this.sync();
    buzz(15);
    if (c.el) {
      c.el.dataset.sh = E.rankOf(c, r.s);
      const [x, y] = center(c.el.getBoundingClientRect());
      if (!reduced()) sparkle({ x, y }, 8);
    }
    this.refresh();
    this.save();
    this.checkEnd();
  }

  // ---------- Lazo (15 nov 2026, pedido del usuario) ----------
  // Después de jugarlo, la carta que toques (libre, tapada o especial) se laza: la cuerda sale del descarte, la amarra
  // y la jala. Una carta de número va al descarte (es una jugada); una especial hace lo suyo y no se deshace.
  // 16 nov 2026 (el usuario: «que se vea que agarra la carta»): la lazada vuela girando desde el descarte, cae sobre la
  // carta, se aprieta en su cintura (la mitad de atrás pasa por detrás) y no la suelta: la cuerda la jala hasta el
  // descarte (ropeTo la sigue mientras vuela).
  async lassoPull(c) {
    const before = this.st, r = E.pull(this.level, before, c.id);
    if (!r) return (buzz(), this.shake(c.el));
    this.busy = true;
    let rope = null;
    if (!reduced()) {
      const box = this.el.getBoundingClientRect(), x0 = box.left, y0 = box.top;
      const [ax, ay] = center(this.wasteEl.getBoundingClientRect()).map((v, i) => v - (i ? y0 : x0));
      const t0 = c.el.getBoundingClientRect(), cw = t0.width, ch = t0.height;
      rope = document.createElement('div');
      rope.className = 'lasso-rope';
      rope.innerHTML = `<svg width="${box.width}" height="${box.height}"><path class="lr-back"/><path class="lr-line"/><path class="lr-front"/></svg>`;
      this.el.append(rope);
      const [back, line, front] = rope.querySelectorAll('path');
      // Lazada: elipse partida en dos (atrás, más tenue; adelante, encima de la carta) con la cuerda saliendo del frente.
      rope.draw = (x, y, rx, ry, sag = 1, behind = false) => {
        // Ya alrededor de la carta, la mitad de atrás pasa por detrás: no se ve.
        back.style.opacity = behind ? 0 : '';
        back.setAttribute('d', `M${x - rx} ${y}A${rx} ${ry} 0 0 1 ${x + rx} ${y}`);
        front.setAttribute('d', `M${x - rx} ${y}A${rx} ${ry} 0 0 0 ${x + rx} ${y}`);
        const mx = (ax + x) / 2, my = Math.min(ay, y) - 40 * sag;
        line.setAttribute('d', `M${ax} ${ay}Q${mx} ${my} ${x} ${y + ry}`);
      };
      const run = (ms, f) => new Promise((ok) => {
        const s0 = performance.now();
        const step = (t) => { const k = Math.min(1, (t - s0) / ms); f(k); k < 1 ? requestAnimationFrame(step) : ok(); };
        requestAnimationFrame(step);
      });
      const ease = (k) => 1 - (1 - k) ** 3;
      const cx = () => { const b = c.el.getBoundingClientRect(); return [b.left + b.width / 2 - x0, b.top + b.height / 2 - y0]; };
      const [bx, by] = cx();
      const hx = bx, hy = by - ch * 0.95; // arriba de la carta, donde gira antes de caer
      // 1. Vuela girando (el aro se abre y se cierra como si diera vueltas).
      await run(380, (k) => {
        const e = ease(k), x = ax + (hx - ax) * e, y = ay + (hy - ay) * e - Math.sin(Math.PI * k) * 50;
        rope.draw(x, y, cw * 0.75, ch * (0.1 + 0.12 * Math.abs(Math.cos(k * Math.PI * 3))), 1 - k);
      });
      // 2. Cae sobre la carta: en cuanto pasa su orilla de arriba, la rodea (la mitad de atrás queda detrás).
      await run(190, (k) => { const y = hy + (by - hy) * k * k; rope.draw(hx, y, cw * (0.75 - 0.12 * k), ch * 0.18, 0, y > by - ch * 0.45); });
      // Amarrada sale por encima de las que la tapan, para que se vea cuál se lleva.
      c.el.style.zIndex = 9000;
      // 3. Se aprieta: la carta se encoge en la cintura (al 90%) y el aro se cierra justo en sus orillas.
      buzz(15);
      if (c.el.animate) c.el.animate([{ scale: '1 1' }, { scale: '0.86 1.05', offset: 0.6 }, { scale: '0.9 1.03' }], { duration: 220, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' });
      await run(220, (k) => rope.draw(bx, by, cw * (0.63 - 0.16 * ease(k)), ch * (0.18 - 0.08 * ease(k)), -0.3 * k, true));
      c.el.classList.add('lassoed');
      await new Promise((ok) => setTimeout(ok, 140));
      rope.follow = c.el;
      rope.ropeTo = () => { const el = rope.follow, b = el?.isConnected && el.getBoundingClientRect(); if (b) rope.draw(b.left + b.width / 2 - x0, b.top + b.height / 2 - y0, b.width * 0.5, b.height * 0.1, -0.3, true); };
    }
    // La cuerda sigue a la carta mientras la jala al descarte y luego se desvanece.
    const tow = () => {
      if (!rope) return;
      const s0 = performance.now();
      const step = (t) => { rope.ropeTo(); if (t - s0 < 420 && rope.follow?.isConnected) requestAnimationFrame(step); else (rope.classList.add('off'), setTimeout(() => rope.remove(), 300)); };
      requestAnimationFrame(step);
    };
    this.busy = false;
    if (r.ev.special) {
      if (rope) setTimeout(() => (rope.classList.add('off'), setTimeout(() => rope.remove(), 300)), 150);
      this.history.push({ t: 'pull', before, ev: r.ev, best: this.best, bonus: this.bonus, lock: 'Lo que el lazo saca de una carta especial no se puede deshacer' });
      this.st = r.s;
      this.sync();
      this.best = Math.max(this.best, r.s.streak);
      this.afterPlay(before, r.ev, []);
      return;
    }
    // Una carta de número: vuela al descarte como una jugada (boca arriba aunque estuviera tapada).
    const { s, ev } = r;
    const burnRects = this.burnRects(ev.boom);
    this.history.push({ t: 'play', before, ev, best: this.best, bonus: this.bonus });
    this.st = s;
    this.sync();
    this.best = Math.max(this.best, s.streak);
    this.bonus += s.streak;
    this.flewFrom = c.el ? center(c.el.getBoundingClientRect()) : null;
    c.el?.classList.remove('lassoed');
    this.flyToWaste(c, ev, 0);
    tow();
    this.afterPlay(before, ev, burnRects);
  }

  // ---------- Astronauta (14 nov 2026, pedido del usuario) ----------
  // Va en la bandeja desde que empieza el nivel (o desde que usas la ayuda). Tocarlo sin carta: escoges una carta libre
  // y te la guarda (sale del tablero y destapa lo de abajo). Tocarlo con carta: si conecta, la manda al descarte (es
  // una jugada) y se va volando; si no, tiembla.
  paintAstro() {
    const el = this.astroEl, { level, st } = this;
    if (!el || this.astroFlying) return;
    const on = E.astroHere(level, st) || st.hold != null;
    if (!on && this.astroLeaving) return; // se está yendo volando: se esconde al terminar
    if (el.hidden === on) {
      el.hidden = !on;
      this.astroBase.hidden = !on;
      if (on) this.astroPlace();
      if (on && !this.dealing && !reduced()) this.astroBase.animate([{ scale: 0, rotate: '-90deg' }, { scale: 1.15, offset: 0.7 }, { scale: 1, rotate: '0deg' }], { duration: 500, easing: 'ease-out' });
      if (on && !this.dealing && !reduced()) el.animate([{ translate: '0 -80px', scale: 0.4, opacity: 0 }, { translate: '0 4px', scale: 1.1, opacity: 1, offset: 0.7 }, { translate: '0 0', scale: 1 }], { duration: 700, easing: 'ease-out' });
    }
    if (on) this.astroPlace();
    const box = el.querySelector('.astro-hold'), id = st.hold;
    if (String(id ?? '') !== (box.dataset.id || '')) {
      box.dataset.id = id ?? '';
      box.innerHTML = id != null ? `<div class="card up">${inner({ ...this.level.cards[id], rank: st.holdRank })}</div>` : '';
    }
    el.classList.toggle('holding', id != null);
    el.classList.toggle('ready', id != null && E.canSend(st));
    if (!on) this.astroPickOff();
  }
  // Dónde espera Peter (14 nov 2026, el usuario: «a un lado del deshacer, con un planeta fijo y de ahí que se mueva»):
  // un planetita junto a deshacer (sin mover la bandeja: va encima, en el hueco libre) y Peter parado en él. A la izquierda
  // de deshacer si cabe (19 nov 2026, el usuario: acostado a la derecha quedaba muy pegado), si no a la derecha, si no
  // encima de deshacer.
  astroPlace() {
    const el = this.astroEl, base = this.astroBase, box = this.el.getBoundingClientRect();
    const R = (q) => this.el.querySelector(q)?.getBoundingClientRect();
    const un = R('.undo-btn');
    if (!un || !box.width) return;
    const side = window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
    const p = side ? 36 : 40, w = side ? 44 : 50, h = w * 1.12;
    const fits = ([x, y]) => x >= box.left + 2 && x + p <= box.right - 2 && y >= box.top && y + p <= box.bottom - 2;
    // Acostado, un poco más abajo que deshacer (14 nov 2026, el usuario: que Peter no toque el mazo).
    const low = side ? Math.min(box.bottom - p - 4, un.bottom - p * 0.4) : un.bottom - p;
    const right = [un.right + 8, low], left = [un.left - p - 8, low], top = [un.left + (un.width - p) / 2, un.top - p - 2];
    const busy = ['.stock', '.waste', '.wild-card'].map(R).filter(Boolean);
    const hit = (x, y, ww, hh) => busy.some((r) => x < r.right && x + ww > r.left && y < r.bottom && y + hh > r.top);
    // Libre el planeta y también Peter parado en él.
    const free = ([x, y]) => fits([x, y]) && !hit(x, y, p, p) && !hit(x + p / 2 - w / 2, y - h * 0.82, w, h * 0.82);
    const [bx, by] = [left, right, top].find(free) || top;
    base.style.cssText = `left:${bx - box.left}px;top:${by - box.top}px;width:${p}px`;
    el.style.width = `${w}px`;
    el.style.setProperty('--aw', `${w}px`);
    el.style.left = `${bx + p / 2 - w / 2 - box.left}px`;
    el.style.top = `${by - h * 0.82 - box.top}px`;
  }
  // Peter vuela de su lugar al centro de rect (con las manos a la altura de la carta).
  astroFly(to, ms = 450) {
    const a = this.astroEl.getBoundingClientRect(), [ax, ay] = center(a), [bx, by] = center(to);
    const dx = bx - ax, dy = by - ay - a.height * 0.15;
    this.astroAt = `${dx}px ${dy}px`;
    return this.astroEl.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `${dx * 0.5}px ${dy * 0.5 - 30}px`, rotate: `${dx > 0 ? 12 : -12}deg`, offset: 0.5 }, { translate: this.astroAt, rotate: '0deg' }], { duration: ms, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' }).finished;
  }
  // De regreso a su lugar.
  astroHome(ms = 450) {
    const from = this.astroAt || '0 0';
    this.astroAt = null;
    this.astroEl.getAnimations().forEach((x) => x.cancel());
    return this.astroEl.animate([{ translate: from }, { translate: '0 0' }], { duration: ms, easing: 'cubic-bezier(.4,0,.3,1)' }).finished;
  }
  // Al terminar las ventanas del nivel (14 nov 2026, pedido del usuario): Peter brilla y saluda para que lo veas.
  astroHello() {
    const el = this.astroEl;
    if (!el || el.hidden || this.astroGreeted) return;
    this.astroGreeted = true;
    el.classList.add('hello');
    setTimeout(() => el.classList.remove('hello'), 3200);
    if (!save.seen.astroHi) {
      save.seen.astroHi = true;
      persist();
      toast(`${icon('astronauta')} ¡Hola! Soy Peter: tócame y te traigo una carta`);
    }
  }
  tapAstro() {
    if (this.coach || this.dealing) return;
    const { level, st } = this;
    if (st.hold != null) {
      if (E.canSend(st)) return this.sendHeld();
      buzz();
      this.shake(this.astroEl);
      return toast(`${icon('astronauta')} Peter espera: su carta todavía no conecta con el descarte`);
    }
    if (this.astroPick) return this.astroPickOff();
    const can = this.cards.filter((c) => !c.removed && c.el && E.canHold(level, c, st));
    if (!can.length) return toast(`${icon('astronauta')} Ahorita no hay carta libre que Peter pueda traer`);
    this.astroPick = true;
    this.astroEl.classList.add('picking');
    can.forEach((c) => c.el.classList.add('astro-can'));
    toast(`${icon('astronauta')} Toca la carta que quieres que Peter vaya a traer`);
  }
  astroPickOff() {
    if (!this.astroPick) return;
    this.astroPick = false;
    this.astroEl?.classList.remove('picking');
    this.boardEl.querySelectorAll('.astro-can').forEach((e) => e.classList.remove('astro-can'));
  }
  // Peter vuela por la carta, la agarra (se encoge a sus manos) y regresa con ella.
  async pickHold(c) {
    const r = E.hold(this.level, this.st, c.id);
    this.astroPickOff();
    if (!r) {
      buzz();
      return this.shake(c.el);
    }
    const a = this.astroEl.getBoundingClientRect();
    this.history.push({ t: 'hold', before: this.st, ev: r.ev, best: this.best, bonus: this.bonus, astroRect: a });
    this.st = r.s;
    this.sync();
    const el = c.el;
    c.el = null;
    this.busy = true;
    this.astroFlying = true;
    if (el && !reduced()) {
      el.getAnimations().forEach((x) => x.cancel());
      el.classList.add('up');
      el.style.zIndex = 9990;
      const to = el.getBoundingClientRect();
      await this.astroFly(to);
      buzz(12);
      // La agarra: se encoge hacia sus manos.
      await el.animate([{ scale: 1 }, { scale: 0.42, translate: `0 ${-to.height * 0.12}px`, rotate: '-8deg' }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished;
    }
    el?.remove();
    this.astroFlying = false;
    this.paintAstro();
    this.refresh();
    if (!reduced()) await this.astroHome();
    this.busy = false;
    this.save();
  }
  // Peter lleva su carta al descarte (es una jugada), la suelta y se va volando.
  async sendHeld() {
    const before = this.st, r = E.astroSend(this.level, before);
    if (!r) return;
    const { s, ev } = r, c = this.cards[ev.id];
    const burnRects = this.burnRects(ev.boom);
    this.history.push({ t: 'send', before, ev, best: this.best, bonus: this.bonus });
    this.busy = true;
    this.astroFlying = true;
    const w = this.wasteEl.getBoundingClientRect();
    if (!reduced()) await this.astroFly(w, 420);
    const hold = this.astroEl.querySelector('.astro-hold');
    hold.innerHTML = '';
    hold.dataset.id = '';
    this.st = s;
    this.sync();
    this.best = Math.max(this.best, s.streak);
    this.bonus += s.streak;
    this.flewFrom = center(w);
    if (ev.twin != null) this.wasteShow = { rank: ev.rank, suit: c.suit };
    this.landWaste();
    buzz(12);
    if (ev.twin != null) this.pullTwin(null, this.cards[ev.twin]);
    toast(`${icon('astronauta')} ¡Ahí va! Peter se despide`);
    this.busy = false;
    // Se va volando hacia arriba (y se esconde al terminar).
    this.astroLeaving = true;
    this.astroFlying = false;
    const from = this.astroAt || '0 0';
    this.astroAt = null;
    this.astroEl.getAnimations().forEach((x) => x.cancel());
    const out = reduced() ? Promise.resolve() : this.astroEl.animate([{ translate: from, rotate: '0deg' }, { translate: '40px -110vh', rotate: '25deg' }], { duration: 900, delay: 150, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'both' }).finished;
    out.then(() => {
      this.astroLeaving = false;
      this.astroEl.getAnimations().forEach((x) => x.cancel());
      this.paintAstro();
    });
    this.afterPlay(before, ev, burnRects);
  }

  // Gemelas (14 nov 2026, pedido del usuario): el lazo sale de donde estaba la jugada hasta la otra, la jala (tiembla y
  // se suelta de su lugar) y la otra vuela al descarte, encima.
  // Gemelas al jugar una (14 nov 2026, el usuario: «baja al descarte y de ahí se ve cómo el lazo jala a la otra; el
  // lazo nunca se corta»): el mismo hilo que colgaba sigue atado a la jugada mientras cae (aEl; con el astronauta, ya
  // está en el descarte), luego se tensa desde el descarte, la otra tiembla, se suelta y vuela con el hilo siguiéndola.
  // Siempre por detrás de las cartas (va en la capa de los hilos).
  pullTwin(aEl, b) {
    const el = b.el;
    if (!el) return (this.wasteShow = null);
    b.el = null;
    el.getAnimations().forEach((a) => a.cancel());
    el.classList.add('up');
    el.style.zIndex = 9998;
    const pull = { color: twinColor(b), from: () => (aEl?.isConnected ? aEl : this.wasteEl.firstElementChild || this.wasteEl), to: () => el, tight: false };
    const land = () => {
      this.wasteShow = null;
      const w = this.wasteEl.getBoundingClientRect(), [wx, wy] = center(w), [bx, by] = center(el.getBoundingClientRect());
      el.style.rotate = '0deg';
      toss(el, { r0: b.rot }, { x1: wx - bx, y1: wy - by, s1: w.width / this.u }, 360).then(() => {
        this.twinPulls = (this.twinPulls || []).filter((p) => p !== pull);
        this.drawTwins();
        el.remove();
        this.landWaste();
        buzz(12);
      });
    };
    if (reduced()) return land();
    (this.twinPulls ||= []).push(pull);
    this.twinLoop();
    setTimeout(() => {
      pull.tight = true;
      el.animate([{ translate: '0 0' }, { translate: '-4px -3px' }, { translate: '4px -6px' }, { translate: '0 -10px' }], { duration: 300, easing: 'ease-in-out' });
      buzz(8);
    }, FLY_MS + 160);
    setTimeout(land, FLY_MS + 480);
  }
  // Cartas con cable (19 nov 2026, el usuario: «que la jale a su lugar… en el rebote le pega a la que debe ir al descarte y esa
  // es la que baja»): el hilo que las une se tensa, la pareja tiembla, se suelta de su lugar (aunque esté tapada) y
  // llega volando al lugar de la jugada; al rebotar le pega a la jugada, que sale volando al descarte. La pareja se
  // queda ahí, ya con su número y palo (el lugar de la jugada se repinta: twinHold).
  yankTwin(a, b, ev, before) {
    const aEl = a.el, bEl = b.el, old = before.top;
    const finish = () => {
      this.twinHold = null;
      this.twinPulls = (this.twinPulls || []).filter((p) => p !== pull);
      this.drawTwins();
      bEl?.remove();
      if (a.el === aEl && aEl) {
        aEl.style.visibility = '';
        this.repaintFace(a);
        squash(aEl);
      }
      this.sync();
    };
    // La jugada sale del lugar y cae al descarte (una copia; el lugar se queda para la pareja).
    const knock = () => {
      this.wasteShow = null;
      if (!aEl?.isConnected) return this.landWaste();
      const r = aEl.getBoundingClientRect(), u = this.u;
      const f = this.flyer({ ...a, rank: ev.rank, suit: before.suit?.[a.id] ?? a.suit, twin: null }, { left: r.left + r.width / 2 - u / 2, top: r.top + r.height / 2 - u * 0.7, width: u }, true);
      f.style.rotate = '0deg';
      aEl.style.visibility = 'hidden';
      // ¡Chicotazo! Destello y chispas donde le pega; la jugada sale disparada al descarte dando vueltas.
      const [fx, fy] = center(r);
      sparkle({ x: fx, y: fy }, 12);
      const ring = document.createElement('i');
      ring.className = 'cable-hit';
      Object.assign(ring.style, { left: `${fx}px`, top: `${fy}px`, width: `${u * 1.3}px`, height: `${u * 1.3}px` });
      this.el.append(ring);
      ring.animate([{ scale: 0.3, opacity: 1 }, { scale: 1.5, opacity: 0 }], { duration: 380, easing: 'ease-out' }).finished.then(() => ring.remove());
      buzz(25);
      const w = this.wasteEl.getBoundingClientRect(), [wx, wy] = center(w);
      toss(f, { r0: a.rot }, { x1: wx - fx, y1: wy - fy, s1: w.width / u }, 720).then(() => {
        f.remove();
        this.landWaste();
        buzz(12);
      });
    };
    const pull = { color: twinColor(b), from: () => aEl, to: () => bEl, tight: false, cable: true };
    b.el = null;
    if (!bEl || !aEl || reduced()) {
      knock();
      return finish();
    }
    // El descarte sigue enseñando lo de antes hasta que cae la jugada.
    this.wasteShow = old;
    this.renderWaste();
    bEl.getAnimations().forEach((x) => x.cancel());
    bEl.classList.add('up');
    bEl.style.zIndex = 9998;
    (this.twinPulls ||= []).push(pull);
    this.twinLoop();
    const [ax, ay] = center(aEl.getBoundingClientRect()), [bx, by] = center(bEl.getBoundingClientRect());
    const dx = ax - bx, dy = ay - by, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
    // Se tensa y la pareja tiembla hacia la jugada.
    setTimeout(() => {
      pull.tight = true;
      buzz(8);
      bEl.animate([{ translate: '0 0' }, { translate: `${nx * 5}px ${ny * 5}px` }, { translate: '0 0' }, { translate: `${nx * 7}px ${ny * 7}px` }, { translate: '0 0' }], { duration: 300, easing: 'ease-in-out' });
    }, 140);
    // El jalón: llega pasándose un poco (le pega a la jugada) y rebota a su lugar.
    setTimeout(() => {
      bEl.style.rotate = `${a.rot || 0}deg`;
      const fly = bEl.animate([
        { translate: '0 0', rotate: `${b.rot || 0}deg`, scale: 1 },
        { translate: `${dx + nx * this.u * 0.32}px ${dy + ny * this.u * 0.32}px`, rotate: `${(a.rot || 0) + 14}deg`, scale: 1.1, offset: 0.62 },
        { translate: `${dx - nx * this.u * 0.06}px ${dy - ny * this.u * 0.06}px`, rotate: `${(a.rot || 0) - 2}deg`, scale: 0.98, offset: 0.82 },
        { translate: `${dx}px ${dy}px`, rotate: `${a.rot || 0}deg`, scale: 1 },
      ], { duration: 520, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'forwards' });
      setTimeout(knock, 520 * 0.6);
      fly.finished.then(finish, finish);
    }, 470);
  }
  // Mientras haya hilos jalando, se redibujan en cada cuadro.
  twinLoop() {
    if (this.twinRaf) return;
    const step = () => {
      this.drawTwins();
      this.twinRaf = this.twinPulls?.length ? requestAnimationFrame(step) : 0;
    };
    this.twinRaf = requestAnimationFrame(step);
  }

  // Hilos de las gemelas (14 nov 2026, el usuario: «que se vean conectadas, por detrás»): de ojal a ojal, colgando, del
  // color de la pareja, en una capa debajo de las cartas (se ven por detrás y donde no hay carta). Se quitan cuando la
  // pareja se juega (el hilo de la jugada sigue en twinPulls).
  paintTwins() {
    if (!this.cards.some((c) => c.twin != null)) return;
    const u = this.u, out = [], cab = [];
    if (!this.dealing) for (const a of this.cards) {
      const b = this.cards[a.twin];
      if (a.twin == null || a.id > b.id || a.removed || b.removed || !a.el || !b.el) continue;
      // El ojal: abajo en las gemelas; arriba en las de cable. Las de cable, del ojal de verdad (la carta puede ir girada).
      const eye = (c) => (c.tug ? this.eyeAt(c.el) : [c.el.offsetLeft + u / 2, c.el.offsetTop + u * 1.4 * 0.88]);
      (a.tug ? cab : out).push(this.twinPath(eye(a), eye(b), twinColor(a), false, !!a.tug));
    }
    this.twinRest = out.join('');
    this.cableRest = cab.join('');
    this.drawTwins();
  }
  // cable: las cartas con cable llevan un cable grueso trenzado (las gemelas, un hilo delgado).
  twinPath([ax, ay], [bx, by], color, tight, cable = false) {
    // Cuelga un poco por debajo de las cartas (14 nov 2026, el usuario: «abajo, que cuelgue poquito»).
    const sag = Math.max(ay, by) + this.u * 0.75 + Math.hypot(bx - ax, by - ay) * 0.12;
    // El cable va tenso: casi derecho, apenas cuelga (el hilo de las gemelas cuelga más).
    if (cable && !tight) {
      const mx = (ax + bx) / 2, my = (ay + by) / 2 + Math.hypot(bx - ax, by - ay) * 0.05;
      const dc = `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
      return `<path class="tt-ink tt-cable" d="${dc}"/><path class="tt-cable" d="${dc}" style="stroke:${color}"/><path class="tt-braid" d="${dc}"/>`;
    }
    const d = tight ? `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}` : `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2).toFixed(1)} ${sag.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
    return cable ? `<path class="tt-ink tt-cable" d="${d}"/><path class="tt-cable" d="${d}" style="stroke:${color}"/><path class="tt-braid" d="${d}"/>` : `<path class="tt-ink" d="${d}"/><path d="${d}" style="stroke:${color}"/>`;
  }
  // Centro del ojal de una carta con cable, en el tablero (sirve aunque la carta vaya girada o volando).
  eyeAt(el) {
    const br = this.boardEl.getBoundingClientRect(), e = el.querySelector('.twin-eye.tug');
    const r = (e || el).getBoundingClientRect();
    return e ? [r.left + r.width / 2 - br.left, r.top + r.height / 2 - br.top] : [r.left + r.width / 2 - br.left, r.top + r.height * 0.12 - br.top];
  }
  // Cables (19 nov 2026, el usuario: «bien tensados, pásalos por atrás y un poco más delgados, en los hoyos»): tensos de
  // ojal a ojal, en su capa por detrás de las cartas (como los hilos de las gemelas).
  drawTwins() {
    const layer = (k, cls, front) => {
      let svg = this[k];
      if (!svg?.isConnected) {
        svg = this[k] = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.classList.add('twin-threads', ...(cls ? [cls] : []));
        front ? this.boardEl.append(svg) : this.boardEl.prepend(svg);
      }
      return svg;
    };
    const br = this.boardEl.getBoundingClientRect();
    const eye = (e, top) => { if (top) return this.eyeAt(e); const r = e.getBoundingClientRect(); return [r.left + r.width / 2 - br.left, r.top + r.height * 0.88 - br.top]; };
    const pulls = (cable) => (this.twinPulls || []).filter((p) => !!p.cable === cable).map((p) => this.twinPath(eye(p.from(), p.cable), eye(p.to(), p.cable), p.color, p.tight, p.cable)).join('');
    layer('twinSvg', '', false).innerHTML = (this.twinRest || '') + pulls(false);
    if (this.cableRest || this.twinPulls?.some((p) => p.cable)) layer('cableSvg', 'cable-threads', false).innerHTML = (this.cableRest || '') + pulls(true);
    else if (this.cableSvg) this.cableSvg.innerHTML = '';
  }

  // cut: del boleto partido, la mitad que ya se había jugado (la que queda se vuelve carta entera en el aire).
  // stub: del boleto triple, el último talón (también se vuelve carta entera). Dominó: en el aire se vuelve el número
  // que se queda en el descarte (ev.exit).
  flyToWaste(c, ev, cut, stub = null) {
    const el = c.el;
    // Medusa: se descarga antes de volar (el destello sale donde estaba, en afterPlay).
    if (ev.zapOff) this.zapOn(c, false);
    c.el = null;
    el.classList.remove('shake');
    el.getAnimations().forEach((a) => a.cancel());
    if (this.stripEl) this.boardEl.append(el); // sale de la tira: el corte del rollo no la tapa al volar
    const [ax, ay] = center(el.getBoundingClientRect());
    el.style.rotate = '0deg';
    const fly = (y0 = 0) => {
      const b = this.wasteEl.getBoundingClientRect();
      const [bx, by] = center(b);
      el.classList.add('up', 'flying');
      el.style.zIndex = 9999;
      // Última mitad de un boleto: en el aire se vuelve una carta entera con su número.
      if (cut) this.becomeCard(el, { rank: ev.rank, suit: c.suit }, cut);
      else if (stub != null) this.becomeStub(el, { rank: ev.rank, suit: c.suit }, stub);
      else if (ev.exit != null) this.becomeExit(el, { rank: ev.exit, suit: c.suit });
      toss(el, { r0: c.rot, y0 }, { x1: bx - ax, y1: by - ay, s1: b.width / this.u }, 360).then(() => {
        el.remove();
        this.landWaste();
      });
    };
    // Grúa de feria (14 nov 2026, el usuario): primero baja la garra, la agarra y la sube; luego vuela al descarte. La
    // columna sube después, sola (gravUpdate espera a clawHold). En reposo la garra está vacía y abierta.
    const claws = this.level.portal && !reduced() ? [...(this.railEls?.[c.group]?.querySelectorAll('.g-claw') || [])] : [];
    if (!claws.length) return fly();
    claws.forEach((cl) => (cl.classList.remove('grab'), void cl.offsetWidth, cl.classList.add('grab')));
    this.clawHold = performance.now() + CLAW_MS;
    el.style.zIndex = 949; // entre las dos pinzas (850 y 950) mientras la sube
    const up = -this.u * 0.55; // lo mismo que baja la garra (g-claw-grab)
    el.animate([{ translate: '0 0' }, { translate: '0 0', offset: 0.4 }, { translate: `0 ${up}px` }], { duration: CLAW_MS, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' }).finished.then(() => {
      el.getAnimations().forEach((a) => a.cancel());
      fly(up);
    });
  }

  // Boleto: la carta se sacude, la mitad jugada se arranca por la línea picada y vuela al descarte; en el aire se vuelve
  // una carta entera. La otra mitad se queda en su lugar, recortada en zigzag.
  splitTicket(c, ev) {
    const el = c.el;
    const keep = ev.split; // mitad que se queda (1 = la de abajo)
    const [cx, cy] = center(el.getBoundingClientRect());
    const u = this.u;
    const f = this.flyer(c, { left: cx - u / 2, top: cy - u * 0.7, width: u }, true);
    f.style.clipPath = tearClip(3 - keep);
    f.style.rotate = '0deg';
    el.style.clipPath = tearClip(keep);
    this.becomeCard(f, { rank: ev.rank, suit: c.suit }, 3 - keep, 120);
    buzz(10);
    if (!reduced()) {
      // Tirón: la mitad que se queda se jala hacia su lado y regresa.
      const pull = keep === 1 ? 7 : -7;
      el.animate([{ translate: '0 0' }, { translate: `0 ${pull}%`, offset: 0.35 }, { translate: '0 0' }], { duration: 280, easing: 'ease-out' });
      sparkle({ x: cx, y: cy }, 8);
    }
    const b = this.wasteEl.getBoundingClientRect();
    const [bx, by] = center(b);
    toss(f, { r0: c.rot, y0: keep === 1 ? -u * 0.08 : u * 0.08 }, { x1: bx - cx, y1: by - cy, s1: b.width / u }, 360).then(() => {
      f.remove();
      this.landWaste();
    });
  }

  // Boleto triple: se arranca un talón por su línea picada y vuela al descarte (en el aire se vuelve carta entera); lo
  // demás se queda en su lugar, recortado.
  tearStub(c, ev) {
    const el = c.el, k = ev.tri.stub;
    const [cx, cy] = center(el.getBoundingClientRect());
    const u = this.u;
    const f = this.flyer(c, { left: cx - u / 2, top: cy - u * 0.7, width: u }, true);
    f.style.clipPath = stubClip(k);
    f.style.rotate = '0deg';
    el.style.clipPath = triClip(E.triOf(c, this.st));
    this.becomeStub(f, { rank: ev.rank, suit: c.suit }, k, 120);
    buzz(10);
    if (!reduced()) {
      // Tirón: lo que se queda se jala hacia el otro lado y regresa.
      const pull = k === 0 ? 6 : k === 2 ? -6 : 0;
      el.animate([{ translate: '0 0' }, { translate: `0 ${pull}%`, offset: 0.35 }, { translate: '0 0' }], { duration: 280, easing: 'ease-out' });
      sparkle({ x: cx, y: cy + (k - 1) * u * 0.45 }, 8);
    }
    const b = this.wasteEl.getBoundingClientRect();
    const [bx, by] = center(b);
    toss(f, { r0: c.rot, y0: (k - 1) * u * 0.1 }, { x1: bx - cx, y1: by - cy, s1: b.width / u }, 360).then(() => {
      f.remove();
      this.landWaste();
    });
  }

  // Un talón del boleto triple se vuelve en el aire la carta entera: el recorte se abre y la cara se funde.
  becomeStub(el, card, k, delay = 0) {
    el.insertAdjacentHTML('beforeend', `<div class="inner become">${faceHTML(card)}</div>`);
    if (reduced()) return (el.style.clipPath = '');
    const t = { duration: FLY_MS, delay, easing: 'ease-in-out', fill: 'forwards' };
    el.animate([{ clipPath: stubClip(k) }, { clipPath: FULL_BAND }], t);
    el.querySelector('.become').animate([{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1 }], t);
  }

  // Dominó: en el aire la ficha se vuelve la carta con el número por el que no entraste.
  becomeExit(el, card) {
    el.insertAdjacentHTML('beforeend', `<div class="inner become">${faceHTML(card)}</div>`);
    if (reduced()) return;
    el.querySelector('.become').animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], { duration: FLY_MS, easing: 'ease-in-out', fill: 'forwards' });
  }

  // Deshacer un talón (si el boleto sigue en el tablero): la carta regresa del descarte y el talón vuelve a su lugar.
  untearStub(c, ev, from) {
    const el = c.el;
    if (!el) return;
    const [cx, cy] = center(el.getBoundingClientRect());
    const u = this.u;
    const f = this.flyer({ rank: ev.rank, suit: c.suit }, { left: cx - u / 2, top: cy - u * 0.7, width: u }, true);
    const [ax, ay] = center(from);
    toss(f, { x0: ax - cx, y0: ay - cy, s0: from.width / u }, { r1: c.rot }, 360).then(() => {
      f.remove();
      if (c.el !== el) return;
      el.style.clipPath = triClip(E.triOf(c, this.st));
      squash(el);
    });
  }

  // Lo que vuela de un boleto (una mitad) se vuelve en el aire la carta entera que cae al descarte: el recorte se abre
  // y la cara del boleto se funde con la de la carta. from = mitad que se ve al salir (como tearClip).
  becomeCard(el, card, from, delay = 0) {
    el.insertAdjacentHTML('beforeend', `<div class="inner become">${faceHTML(card)}</div>`);
    if (reduced()) return (el.style.clipPath = '');
    const t = { duration: FLY_MS, delay, easing: 'ease-in-out', fill: 'forwards' };
    el.animate([{ clipPath: tearClip(from) }, { clipPath: tearClip(from, 1) }], t);
    el.querySelector('.become').animate([{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1 }], t);
  }

  // Deshacer la primera mitad de un boleto: la carta regresa del descarte, se vuelve mitad y se pega a su boleto.
  unsplitTicket(c, ev, from) {
    const el = c.el;
    if (!el) return;
    const keep = ev.split;
    const [cx, cy] = center(el.getBoundingClientRect());
    const u = this.u;
    const f = this.flyer({ rank: ev.rank, suit: c.suit }, { left: cx - u / 2, top: cy - u * 0.7, width: u }, true);
    f.insertAdjacentHTML('beforeend', `<div class="inner become">${faceHTML(c)}</div>`);
    const [ax, ay] = center(from);
    const t = { duration: FLY_MS, easing: 'ease-in-out', fill: 'forwards' };
    if (!reduced()) {
      f.animate([{ clipPath: tearClip(3 - keep, 1) }, { clipPath: tearClip(3 - keep) }], t);
      f.querySelector('.become').animate([{ opacity: 0 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }], t);
    }
    toss(f, { x0: ax - cx, y0: ay - cy, s0: from.width / u }, { r1: c.rot }, 360).then(() => {
      f.remove();
      if (c.el !== el) return;
      el.style.clipPath = '';
      squash(el);
    });
  }

  afterPlay(before, ev, burnRects) {
    // Cartas regalo que quedaron destapadas, premio de racha y bombas.
    this.renderStock();
    for (const id of ev.packs) this.flyPack(this.cards[id]);
    for (const id of ev.defused) this.defuse(this.cards[id]);
    const slots = this.rewardSlots([ev.reward, ev.boost, ...(ev.wishes || [])]);
    const boosted = before.turbo > 0;
    this.giveReward(ev.reward, slots[0]);
    if (ev.boost) this.giveReward(ev.boost, slots[1]);
    else if (boosted && !ev.reward) this.showStreak(`¡Turbo! ×${before.streak + 2}`);
    // El cometa suma después de la jugada (y de su punto extra si había turbo).
    if (ev.wished?.length) this.flyComets(ev, before.streak + (boosted ? 2 : 1), slots.slice(2));
    this.caught = (this.caught || 0) + (ev.wished?.length || 0);
    if (ev.turbo) this.launchTurbo(ev);
    if (ev.key) this.gainKey();
    if (ev.shipBack) this.shipGives(ev.shipBack);
    if (ev.burnt) this.burnFx(ev.burnt);
    // Imán y arcoíris: un aviso al jugarlos (el imán se pega al mazo; el arcoíris, al descarte).
    const pc = this.level.cards[ev.id];
    if (pc?.magnet) toast(`${icon('iman')} ¡Imán! Tu siguiente robo te sirve`);
    if (pc?.rainbow) toast(`${icon('arcoiris')} ¡Arcoíris! 3 jugadas pueden saltar dos`);
    if (pc?.scope) toast(`${icon('telescopio')} ¡Telescopio! Ves todas las cartas ${E.SCOPE_TURNS} turnos`);
    if (pc?.lasso && this.st.lasso) toast(`${icon('lazoVaquero')} ¡Lazo! Toca la carta que quieras`);
    if (pc?.wand && this.st.wand) toast(`${icon('varitaEstrella')} ¡Varita! Toca una carta libre`);
    // Candado de palo: al abrirse, sus monedas saltan al monedero (deshacer las quita).
    if (ev.slOpen && this.level.slCoins) {
      const pay = ev.slOpen.length * this.level.slCoins;
      save.coins += pay;
      persist();
      const [x, y] = center(this.cards[ev.slOpen[0]].el.getBoundingClientRect());
      setTimeout(() => flyToWallet('coins', { x, y }, pay, shownCoins() - pay), 300);
      this.showStreak(`¡Candado abierto! +${pay} monedas`);
      this.history[this.history.length - 1].slPay = pay;
    }
    if (ev.paint) this.paintFx(ev.paint);
    // Espejo y eco (21 nov 2026): ya en el descarte, se refleja o suena el eco.
    if (ev.mirror) setTimeout(() => this.mirrorFx(), FLY_MS + 80);
    if (ev.echo) setTimeout(() => this.echoFx(), FLY_MS + 80);
    if (ev.pong) this.pongFx(ev.pong);
    if (ev.bolted) this.boltFx(ev.bolted);
    // Medusa: la jugaste sobre su color y se descarga.
    if (ev.zapOff) this.zapFlash(this.flewFrom);
    if (ev.boss) this.foeFx(ev.boss);
    if (ev.cst) this.cstFx(ev, this.flewFrom || [0, 0]);
    if (this.cards[ev.id].coin && !ev.split) this.coinCard(this.cards[ev.id]);
    this.burn(ev.boom, burnRects);
    this.cometsGone(ev.gone);

    this.refresh();
    this.save();
    this.checkEnd();
    this.coach?.after();
  }

  // Premio por racha (ver streakReward en engine.js). Deshacer la jugada lo quita.
  giveReward(r, slot) {
    if (!r) return this.showStreak();
    if (r.kind === 'bank') {
      save.wild++;
      persist();
      this.updateCounts();
      squash(this.el.querySelector('.wild-card'));
    } else if (r.kind === 'broom') {
      this.sweep(r.ids);
    } else {
      this.flyReward(r.kind, slot ?? this.stockEls[this.stockEls.length - 1 - r.pos]);
    }
    this.showStreak(`¡Racha ×${this.comboAt ?? this.streak}!`);
  }

  // Huecos del mazo donde cayeron varios premios de una jugada (el del cometa entra después y puede recorrer
  // a los anteriores). null = premio al inventario o ninguno.
  rewardSlots(list) {
    const pos = list.map((r) => (r && r.pos >= 0 ? r.pos : null));
    pos.forEach((p, i) => {
      if (p == null) return;
      for (let j = 0; j < i; j++) if (pos[j] != null && pos[j] >= p) pos[j]++;
    });
    const els = this.stockEls || [];
    return pos.map((p) => (p == null ? null : els[els.length - 1 - p]));
  }

  // Cometa destapado a tiempo: se levanta, crece y sale disparado en arco hasta los puntos de racha dejando
  // estela. Al llegar, la racha sube de golpe y caen los premios que alcanzó (los comodines al inventario ya
  // se sumaron: así deshacer siempre los quita).
  flyComets(ev, at, slots) {
    const gain = this.streak - at;
    for (const w of ev.wishes) if (w.kind === 'bank') save.wild++;
    persist();
    slots.forEach((e) => e && (e.style.opacity = 0));
    this.comboAt = at;
    this.showCombo();
    const [tx, ty] = center(this.comboEl.getBoundingClientRect());
    const runs = ev.wished.map((id, k) => {
      const c = this.cards[id];
      const el = c.el;
      c.el = null;
      if (!el || reduced()) return el?.remove();
      el.getAnimations().forEach((a) => a.cancel());
      const [ax, ay] = center(el.getBoundingClientRect());
      el.style.zIndex = 9999;
      el.style.rotate = '0deg';
      const dx = tx - ax, dy = ty - ay;
      const trail = setInterval(() => this.cometTrail(el), 35);
      return el
        .animate(
          [
            { translate: '0 0', scale: 1, rotate: `${c.rot}deg` },
            { translate: `${-dx * 0.08}px ${-this.u * 0.25}px`, scale: 1.4, rotate: '-10deg', offset: 0.32, easing: 'cubic-bezier(0.55, 0, 0.8, 0.3)' },
            { translate: `${dx}px ${dy}px`, scale: 0.3, rotate: '25deg', opacity: 0.85 },
          ],
          { duration: 860 + k * 160, fill: 'forwards' },
        )
        .finished.catch(() => {})
        .then(() => {
          clearInterval(trail);
          el.remove();
        });
    });
    Promise.all(runs).then(() => {
      if (this.done || !this.history.some((h) => h.ev === ev)) return;
      this.comboAt = null;
      sparkle({ x: tx, y: ty }, 18);
      buzz(20);
      ev.wishes.forEach((w, i) => (w.kind === 'bank' ? squash(this.el.querySelector('.wild-card')) : w.kind === 'broom' ? this.sweep(w.ids) : this.flyReward(w.kind, slots[i])));
      this.updateCounts();
      this.showStreak(`¡Cometa +${gain}!`);
      if (!reduced()) this.comboEl.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)' });
    });
  }

  // Cohete turbo: despega de la esquina de la carta del descarte echando fuego y vuela a los puntos de racha; al llegar
  // se prende el turbo (cohete con "×2" y sus 3 jugadas). Sale cuando la carta (jugada o robada) llega al descarte.
  launchTurbo(ev) {
    this.turboHold = true;
    this.showCombo();
    setTimeout(() => {
      if (this.done || !this.history.some((h) => h.ev === ev)) return;
      // Sale de la esquina de la carta, donde iba el cohetito.
      const w = this.wasteEl.getBoundingClientRect();
      const [ax, ay] = [w.left + w.width * 0.2, w.top + w.width * 0.2];
      const [tx, ty] = center(this.comboEl.getBoundingClientRect());
      const land = () => {
        if (this.done || !this.history.some((h) => h.ev === ev)) return;
        this.turboHold = false;
        this.showStreak('¡Turbo ×2!');
        buzz(20);
        sparkle({ x: tx, y: ty }, 14);
        if (!reduced()) this.comboEl.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)' });
      };
      if (reduced()) return land();
      const f = document.createElement('div');
      f.className = 'turbo-fly';
      f.innerHTML = icon('rocket');
      f.style.cssText = `left:${ax}px;top:${ay}px`;
      this.el.append(f);
      // Hacia dónde apunta: el dibujo del cohete ya va inclinado 35° (hacia arriba a la derecha).
      const ang = (Math.atan2(ty - ay, tx - ax) * 180) / Math.PI + 90 - 35;
      const trail = setInterval(() => this.cometTrail(f, 'fire'), 30);
      f.animate(
        [
          { translate: '0 0', scale: 0.45, rotate: '0deg', opacity: 1 },
          { translate: '0 -18px', scale: 1.5, rotate: `${ang}deg`, opacity: 1, offset: 0.3, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
          { translate: `${tx - ax}px ${ty - ay}px`, scale: 0.7, rotate: `${ang}deg`, opacity: 1 },
        ],
        { duration: 820, fill: 'forwards' },
      )
        .finished.catch(() => {})
        .then(() => {
          clearInterval(trail);
          f.remove();
          land();
        });
    }, FLY_MS);
  }

  // Chispa de la cola del cometa (o fuego del cohete turbo): sale de donde va y se apaga.
  cometTrail(el, kind = '') {
    if (!el.isConnected) return;
    const [x, y] = center(el.getBoundingClientRect());
    const t = document.createElement('i');
    t.className = `comet-trail ${kind}`;
    t.style.cssText = `left:${x}px;top:${y}px`;
    this.el.append(t);
    t.animate([{ scale: 2.4, opacity: 0.9 }, { scale: 0.3, opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished.then(() => t.remove());
  }

  // Cometas que no destapaste a tiempo: se apagan y se esfuman en su lugar, bajando un poco (no suben: eso es atraparlos).
  cometsGone(ids) {
    if (!ids?.length) return;
    for (const id of ids) {
      const c = this.cards[id];
      const el = c.el;
      c.el = null;
      if (!el) continue;
      if (reduced()) {
        el.remove();
        continue;
      }
      el.getAnimations().forEach((a) => a.cancel());
      el.animate(
        [
          { translate: '0 0', scale: 1, opacity: 1, filter: 'grayscale(0) blur(0px)' },
          { translate: '0 4px', scale: 0.96, opacity: 0.85, filter: 'grayscale(0.9) blur(0px)', offset: 0.35 },
          { translate: `0 ${this.u * 0.45}px`, scale: 0.7, opacity: 0, filter: 'grayscale(1) blur(6px)' },
        ],
        { duration: 900, easing: 'ease-in', fill: 'forwards' },
      )
        .finished.catch(() => {})
        .then(() => el.remove());
    }
    this.tell('comet-gone', '¡Se fue el cometa! Destápalo antes de que su cuenta llegue a 0');
  }

  // Dónde están ahora las cartas que una bomba va a quemar (las primeras del mazo, a la derecha).
  // skip: cartas de la derecha que ya no cuentan (al robar, la que se acaba de robar).
  burnRects(boom, skip = 0) {
    if (!boom?.length) return [];
    const n = boom.reduce((a, b) => a + b.burned.length, 0);
    const els = this.stockEls || [];
    return els.slice(Math.max(0, els.length - skip - n), els.length - skip).map((e) => e.getBoundingClientRect());
  }

  // Bomba destapada a tiempo: la mecha se apaga y la carta se encoge y desaparece.
  defuse(c) {
    const el = c.el;
    c.el = null;
    if (!el) return;
    el.classList.add('defused');
    toast('¡Bomba desactivada!');
    el.animate([{ scale: 1, opacity: 1 }, { scale: 1.15, opacity: 1, offset: 0.35 }, { scale: 0.3, opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' }).finished.then(() => el.remove());
  }

  // La bomba explota: baja volando hasta el mazo, estalla (destello y temblor) y las primeras cartas del mazo salen ardiendo.
  // `rects` son las posiciones de las cartas quemadas antes de quitarlas: se dejan "fantasmas" ahí hasta que estalla.
  burn(boom, rects) {
    if (!boom?.length) return;
    const ghosts = rects.map((a) => this.flyer({}, a, false));
    const target = this.stockEl.getBoundingClientRect();
    const [tx, ty] = center(target);
    const flights = boom.map((b) => {
      const c = this.cards[b.id];
      const el = c.el;
      c.el = null;
        if (!el || reduced()) {
        el?.remove();
        return Promise.resolve();
      }
      const [ax, ay] = center(el.getBoundingClientRect());
      el.style.zIndex = 9999;
      el.style.rotate = '0deg';
      return toss(el, { r0: c.rot }, { x1: tx - ax, y1: ty - ay - 20, s1: 1.2 }, 0).then(() => el.remove());
    });
    Promise.all(flights).then(() => {
      if (!reduced()) {
        const flash = document.createElement('div');
        flash.className = 'boom-flash';
        flash.style.cssText = `left:${tx}px;top:${ty}px`;
        this.el.append(flash);
        flash.animate([{ scale: 0.2, opacity: 1 }, { scale: 3.2, opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' }).finished.then(() => flash.remove());
        this.el.animate(
          [{ translate: '0 0' }, { translate: '-8px 4px' }, { translate: '7px -5px' }, { translate: '-5px 3px' }, { translate: '3px -2px' }, { translate: '0 0' }],
          { duration: 420, easing: 'ease-out' },
        );
      }
      buzz();
      toast(`¡Bum! La bomba quemó ${rects.length} carta${rects.length === 1 ? '' : 's'} de tu mazo`);
      ghosts.forEach((f, k) => {
        f.classList.add('burning');
        if (reduced()) return f.remove();
        f.animate(
          [
            { translate: '0 0', rotate: '0deg', scale: 1, opacity: 1 },
            { translate: `${(k - 1) * 20}px -40px`, rotate: `${(k - 1) * 15}deg`, scale: 1.25, opacity: 1, offset: 0.35 },
            { translate: `${(k - 1) * 60}px -170px`, rotate: `${(k - 1) * 45}deg`, scale: 0.6, opacity: 0 },
          ],
          { duration: 1000, easing: 'ease-out', fill: 'forwards', delay: k * 80 },
        ).finished.then(() => f.remove());
      });
    });
  }

  // Vuela a un hueco del mazo: la carta voladora llega justo encima de su lugar y ahí la releva
  // la carta real del mazo, que baja en su capa: así se ve cómo se mete detrás de las de enfrente.
  intoSlot(f, slot, x, y, spin) {
    const lift = (this.stockEl.offsetHeight || 60) * 0.75;
    return toss(f, {}, { x1: x, y1: y - lift }, spin).then(() => {
      f.remove();
      slot.style.opacity = '';
      return slot.animate([{ translate: `0 ${-lift}px` }, { translate: '0 0' }], { duration: 230, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' }).finished;
    });
  }

  // El premio sale de los puntos de racha, se presume un momento y se mete en su hueco del mazo.
  flyReward(kind, slot) {
    if (!slot || reduced()) return squash(slot);
    const to = slot.getBoundingClientRect();
    const [px, py] = center((this.comboEl.querySelector('.prize') || this.comboEl).getBoundingClientRect());
    const f = this.flyer({}, { left: px - to.width / 2, top: py - (to.width * 1.4) / 2 + 30, width: to.width }, false);
    f.classList.add(kind === 'wild' ? 'gift-wild' : 'gift-card');
    slot.style.opacity = 0;
    f.animate(
      [
        { scale: 0.2, rotate: '-20deg', opacity: 0 },
        { scale: 1.12, rotate: '6deg', opacity: 1, offset: 0.6 },
        { scale: 1, rotate: '0deg', opacity: 1 },
      ],
      { duration: 380, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)', fill: 'forwards' },
    )
      .finished.then(() => new Promise((ok) => setTimeout(ok, 260)))
      .then(() => {
        const t = slot.getBoundingClientRect();
        return this.intoSlot(f, slot, t.left - parseFloat(f.style.left), t.top - parseFloat(f.style.top), 0);
      })
      .then(() => {
        squash(slot);
        const st = this.stockEl;
        st.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
      });
  }

  // Carta regalo: resalta en su sitio, sus cartas vuelan una por una al final del mazo y se desvanece.
  flyPack(c) {
    const el = c.el;
    c.el = null;
    const n = c.pack.length;
    this.renderStock();
    const slots = this.stockEls.slice(0, n); // las de la izquierda son el final del mazo
    if (reduced() || !el) {
      el?.remove();
      return slots.forEach((e) => squash(e));
    }
    slots.forEach((e) => (e.style.opacity = 0));
    this.busy = true;
    el.style.zIndex = 9000;
    // Se endereza y crece un poco, sin saltar (en iPhone el salto con rebote se veía como un brinco), y brilla.
    el.animate(
      [
        { rotate: `${c.rot}deg`, scale: 1 },
        { rotate: '0deg', scale: 1.2 },
      ],
      { duration: 340, easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)', fill: 'forwards' },
    );
    el.animate([{ filter: 'drop-shadow(0 0 0 #ffd85a00)' }, { filter: 'drop-shadow(0 0 12px #ffd85a)' }], { duration: 340, fill: 'forwards' });
    const from = () => el.getBoundingClientRect();
    const one = (k) => {
      const a = from();
      const slot = slots[n - 1 - k]; // la primera en salir queda más adentro del mazo
      const to = slot.getBoundingClientRect();
      const left = a.left + a.width / 2 - to.width / 2;
      const top = a.top + a.height / 2 - (to.width * 1.4) / 2;
      const f = this.flyer({}, { left, top, width: to.width }, false);
      return this.intoSlot(f, slot, to.left - left, to.top - top, 360).then(() => squash(slot));
    };
    const runs = slots.map((_, k) => new Promise((ok) => setTimeout(() => one(k).then(ok), 400 + k * 180)));
    Promise.all(runs).then(() => {
      el.animate([{ rotate: '0deg', scale: 1.2, opacity: 1 }, { rotate: '0deg', scale: 0.4, opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).finished.then(() => el.remove());
      if (!this.done) this.busy = false;
    });
  }

  // Deshacer una carta regalo: sus cartas salen del final del mazo y regresan a ella, que reaparece.
  // `rects` son las posiciones de esas cartas en el mazo antes de deshacer (el estado ya está restaurado).
  unflyPack(c, rects) {
    this.makeCardEl(c);
    const el = c.el;
    if (reduced()) return;
    el.style.opacity = 0;
    const b = el.getBoundingClientRect();
    const runs = rects.map((a, k) => {
      const f = this.flyer({}, a, false);
      return new Promise((ok) => setTimeout(ok, k * 90))
        .then(() => toss(f, {}, { x1: b.left + b.width / 2 - a.left - a.width / 2, y1: b.top + b.height / 2 - a.top - a.height / 2, s1: b.width / a.width }, 360))
        .then(() => f.remove());
    });
    Promise.all(runs).then(() => {
      el.style.opacity = '';
      el.animate([{ scale: 0.6 }, { scale: 1.2, offset: 0.6 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)' });
    });
  }

  // Carta moneda: al jugarla, sus monedas saltan al monedero.
  coinCard(c) {
    save.coins += c.coin;
    persist();
    const [x, y] = center(this.wasteEl.getBoundingClientRect());
    flyToWallet('coins', { x, y }, c.coin, shownCoins() - c.coin);
    this.showStreak(`+${c.coin} monedas`);
  }

  // ---------- Nave ladrona ----------
  // Aviso al empezar: la nave cruza el tablero con un letrero.
  shipBanner() {
    toast(`${icon('nave')} ¡Aquí pasan naves!`);
    if (reduced()) return;
    const b = this.boardEl.getBoundingClientRect();
    const sh = this.shipEl();
    sh.animate([{ translate: `${-90}px ${b.top + b.height * 0.3}px` }, { translate: `${innerWidth + 20}px ${b.top + b.height * 0.2}px` }], { duration: 1600, easing: 'ease-in-out' }).finished.then(() => sh.remove());
  }
  shipEl() {
    const sh = document.createElement('div');
    sh.className = 'ship-fly';
    sh.innerHTML = `${icon('nave')}<i class="beam"></i>`;
    this.el.append(sh);
    return sh;
  }
  // Llega, prende su rayo sobre el mazo, sube la carta y se va con ella.
  shipSteals(st, from) {
    toast(`${icon('nave')} ¡La nave se llevó una carta!`);
    buzz(30);
    if (reduced()) return;
    const [x, y] = center(from);
    const sh = this.shipEl();
    const c = this.flyer(st.card, { left: from.left, top: from.top, width: from.width }, true);
    c.style.opacity = 0;
    const stay = { translate: `${x - 40}px ${y - 130}px` };
    sh.animate([{ translate: `${-100}px ${y - 200}px` }, stay], { duration: 700, easing: 'ease-out', fill: 'forwards' }).finished.then(() => {
      sh.classList.add('on');
      c.style.opacity = 1;
      return c.animate([{ translate: '0 0', scale: 1 }, { translate: `0 ${-110}px`, scale: 0.4 }], { duration: 700, easing: 'ease-in', fill: 'forwards' }).finished;
    }).then(() => {
      c.remove();
      sh.classList.remove('on');
      return sh.animate([stay, { translate: `${innerWidth + 40}px ${y - 260}px` }], { duration: 700, easing: 'ease-in', fill: 'forwards' }).finished;
    }).then(() => sh.remove());
  }
  // Racha: la nave se asusta y regresa la última carta que se llevó; cae a su hueco del mazo.
  // msg: el aviso (deshacer el robo en que se llevó una carta también la regresa con la nave).
  shipGives(back, msg = '¡Racha! La nave te regresa una carta') {
    toast(`${icon('nave')} ${msg}`);
    this.renderStock();
    const slot = this.stockEls?.[this.stockEls.length - 1 - back.pos];
    if (!slot || reduced()) return squash(slot);
    const to = slot.getBoundingClientRect();
    const sh = this.shipEl();
    slot.style.opacity = 0;
    const [x, y] = center(to);
    sh.animate([{ translate: `${innerWidth + 40}px ${y - 220}px` }, { translate: `${x - 40}px ${y - 130}px` }], { duration: 600, easing: 'ease-out', fill: 'forwards' }).finished.then(() => {
      // Baja la carta del mazo misma (no una copia encima de todo): así entra por detrás de las que la tapan y no
      // brinca de adelante hacia atrás al llegar (8 nov 2026).
      slot.style.opacity = '';
      return slot.animate([{ translate: `0 ${y - 110 - to.top}px`, scale: 0.4, opacity: 0.6 }, { translate: '0 0', scale: 1, opacity: 1 }], { duration: 450, easing: 'ease-in' }).finished.then(() => {
        squash(slot);
        sh.classList.add('flee');
        return sh.animate([{ translate: `${x - 40}px ${y - 130}px` }, { translate: `${x + 120}px ${-120}px`, rotate: '25deg' }], { duration: 650, easing: 'ease-in', fill: 'forwards' }).finished;
      });
    }).then(() => sh.remove());
  }

  // Escoba (premio de racha 30; 13 nov 2026): la escoba entra por la izquierda a la altura de la capa del fondo,
  // barre meciéndose y cada carta sale empujada hacia la derecha, girando, en cuanto la escoba la alcanza, con polvo
  // de estrellas.
  sweep(ids) {
    toast(`${icon('escoba')} ¡Escoba!`);
    const els = ids.map((id) => {
      const c = this.cards[id], el = c.el;
      c.el = null;
      return el;
    }).filter(Boolean);
    if (reduced()) return els.forEach((el) => el.remove());
    const b = this.boardEl.getBoundingClientRect();
    const rects = els.map((e) => e.getBoundingClientRect());
    const size = Math.max(64, this.u * 1.6);
    const y = rects.length ? rects.reduce((a, r) => a + r.top + r.height / 2, 0) / rects.length - size / 2 : b.top + b.height / 3;
    const x0 = b.left - size, x1 = b.right + size * 0.2, dur = 1100;
    const br = document.createElement('div');
    br.className = 'broom-fly';
    br.style.width = br.style.height = `${size}px`;
    br.innerHTML = icon('escoba');
    this.el.appendChild(br);
    br.animate([
      { translate: `${x0}px ${y}px`, rotate: '-25deg' },
      { translate: `${x0 + (x1 - x0) * 0.25}px ${y + 6}px`, rotate: '10deg', offset: 0.25 },
      { translate: `${x0 + (x1 - x0) * 0.5}px ${y}px`, rotate: '-15deg', offset: 0.5 },
      { translate: `${x0 + (x1 - x0) * 0.75}px ${y + 6}px`, rotate: '10deg', offset: 0.75 },
      { translate: `${x1}px ${y - 30}px`, rotate: '-30deg' },
    ], { duration: dur, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => br.remove());
    els.forEach((el, i) => {
      const r = rects[i], at = Math.max(0, Math.min(1, (r.left + r.width / 2 - x0 - size * 0.6) / (x1 - x0)));
      const delay = at * dur;
      el.style.zIndex = 9999;
      setTimeout(() => sparkle({ x: r.left + r.width / 2, y: r.top + r.height * 0.8 }, 8), delay);
      el.animate([
        { translate: '0 0', rotate: '0deg', opacity: 1 },
        { translate: `${this.u * 0.6}px ${-this.u * 0.35}px`, rotate: '18deg', opacity: 1, offset: 0.35 },
        { translate: `${this.u * 2.2}px ${this.u * 0.4}px`, rotate: '70deg', opacity: 0 },
      ], { duration: 560, delay, easing: 'ease-out', fill: 'forwards' }).finished.then(() => el.remove());
    });
  }

  // Deshacer un premio de racha: la carta sale de su hueco del mazo y regresa a los puntos de racha.
  unflyReward(a, kind) {
    if (!a || reduced()) return;
    const f = this.flyer({}, a, false);
    f.classList.add(kind === 'wild' ? 'gift-wild' : 'gift-card');
    const [px, py] = center((this.comboEl.querySelector('.prize') || this.comboEl).getBoundingClientRect());
    toss(f, {}, { x1: px - a.left - a.width / 2, y1: py - a.top - a.height / 2, s1: 0.4 }, 360).then(() => f.remove());
  }

  // Deshacer una explosión: las cartas quemadas caen de vuelta al principio del mazo.
  unburn(boom) {
    const n = (boom || []).reduce((a, b) => a + b.burned.length, 0);
    if (!n || reduced()) return;
    this.stockEls.slice(-n).forEach((e, k) =>
      e.animate([{ translate: '0 -70px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 320, delay: k * 70, easing: 'ease-in', fill: 'backwards' }),
    );
  }

  draw() {
    this.playedAt = performance.now();
    if (this.coach && !this.coach.allows('stock')) return;
    if (this.wandOn) this.wandClose(null, true);
    if (!this.stock.length) {
      if (this.hasMove()) {
        toast('¡Aún tienes jugadas!');
        return this.hint();
      }
      return this.buyExtra();
    }
    const missed = this.playable();
    this.magnetAimOff();
    const before = this.st;
    const { s, ev } = E.draw(this.level, before);
    this.history.push({ t: 'draw', before, ev, best: this.best, bonus: this.bonus, ...(foeLock(ev) && { lock: FOE_LOCK }) });
    const a = this.stockTop().getBoundingClientRect();
    const burnRects = this.burnRects(ev.boom, 1);
    this.st = s;
    this.showCombo();
    if ('pulled' in ev) this.magnetFx(ev.pulled, ev.aim, a);
    this.flyFromStock(ev.card, a);
    if (ev.ship) this.shipSteals(ev.ship, a);
    this.burn(ev.boom, burnRects);
    this.cometsGone(ev.gone);
    // Lo que destapó la explosión (o el cometa que se fue) se activa ya.
    if (ev.packs.length) this.renderStock();
    for (const id of ev.packs) this.flyPack(this.cards[id]);
    for (const id of ev.defused) this.defuse(this.cards[id]);
    if (ev.wished.length) this.flyComets(ev, 0, this.rewardSlots(ev.wishes));
    this.caught = (this.caught || 0) + ev.wished.length;
    if (ev.turbo) this.launchTurbo(ev);
    if (ev.cst) this.cstFx(ev);
    if (ev.rocks) toast(`${icon('asteroide')} ¡Cayeron asteroides!`), buzz(30);
    if (ev.paint) this.paintFx(ev.paint);
    if (ev.pong) this.pongFx(ev.pong);
    if (ev.boss) this.foeFx(ev.boss);
    this.refresh();
    if (missed.length) setTimeout(() => this.warnMissed(missed), FLY_MS);
    this.save();
    this.checkEnd();
    this.coach?.after();
  }

  // Robaste teniendo jugada: tiemblan las cartas que podías jugar y late el botón de deshacer.
  warnMissed(missed) {
    if (this.done) return;
    const els = missed.filter((c) => !c.removed && c.el).map((c) => c.el);
    if (!els.length) return;
    for (const el of els) {
      this.shake(el);
    }
    const u = this.el.querySelector('.undo-btn');
    u.classList.remove('nudge');
    void u.offsetWidth;
    u.classList.add('nudge');
  }

  flyFromStock(c, a) {
    const b = this.wasteEl.getBoundingClientRect();
    const f = this.flyer(c, { left: a.left, top: a.top, width: b.width }, false);
    // Quita la carta del mazo ya, pero deja el descarte viejo hasta que aterrice.
    this.renderStock();
    f.getBoundingClientRect();
    f.classList.add('up');
    toss(f, {}, { x1: b.left - a.left, y1: b.top - a.top }, 360).then(() => {
      f.remove();
      this.landWaste();
    });
  }

  // Deshacer una jugada: la carta sale del descarte y regresa volando a su lugar.
  returnToBoard(c, from) {
    this.makeCardEl(c);
    c.el.classList.add('up');
    const [ax, ay] = center(from);
    const [bx, by] = center(c.el.getBoundingClientRect());
    const el = c.el;
    el.style.rotate = '0deg';
    el.style.zIndex = 9999;
    toss(el, { x0: ax - bx, y0: ay - by, s0: from.width / this.u }, { r1: c.rot }, 360).then(() => {
      el.style.rotate = `${c.rot}deg`;
      el.style.zIndex = c.z * 100 + c.id;
      if (this.level.scroll === 'gravedad' && c.el === el) this.placeGrav(c);
      el.getAnimations().forEach((x) => x.cancel());
      squash(el);
    });
  }

  // Deshacer un robo: la carta regresa al mazo y se voltea.
  returnToStock(c, a) {
    const slot = this.stockTop();
    slot.style.opacity = 0;
    const f = this.flyer(c, a, true);
    const b = slot.getBoundingClientRect();
    f.getBoundingClientRect();
    f.classList.remove('up');
    toss(f, {}, { x1: b.left - a.left, y1: b.top - a.top }, 360).then(() => {
      f.remove();
      slot.style.opacity = '';
      squash(slot);
    });
  }

  // Deshacer el comodín: sale del descarte y regresa girando a su botón.
  returnWild(a) {
    const btn = this.el.querySelector('.wild-card');
    const b = btn.getBoundingClientRect();
    const f = this.flyer({ wild: true }, a, true);
    toss(f, {}, { x1: b.left + b.width / 2 - a.left - a.width / 2, y1: b.top + b.height / 2 - a.top - a.height / 2, s1: b.width / a.width }, 360).then(() => {
      f.remove();
      squash(btn);
    });
  }

  // Deshacer: se restaura el estado anterior completo y se anima al revés lo que pasó.
  undo() {
    if (this.coach) return;
    // Reloj del vacío (16 nov 2026, el usuario: «agrega la complejidad de no poder usar el deshacer»): mientras esté.
    if (this.level.foe?.kind === 'clock' && this.st.hp > 0) return toast('El Reloj del vacío no te deja deshacer');
    if (!this.history.length) return toast('Nada que deshacer');
    // Abrir una puerta no se deshace (9 nov 2026, pedido del usuario): ni eso ni lo de antes.
    if (this.history[this.history.length - 1].t === 'door') return toast('Abrir una puerta no se puede deshacer');
    // Raspadita (13 nov 2026, el usuario): lo que la raspa o la juega, y fallarle, no se deshace (si no, se ve el número
    // y se regresa para cobrar las monedas).
    if (this.history[this.history.length - 1].lock) return toast(typeof this.history[this.history.length - 1].lock === 'string' ? this.history[this.history.length - 1].lock : 'Lo que raspa la raspadita no se puede deshacer');
    if (this.wandOn) this.wandClose(null, true);
    this.magnetAimOff();
    this.clawHold = 0;
    const inf = this.opts.dev?.infinite;
    if (save.undo <= 0 && !inf) return save.coins < this.priceOf('undo') ? this.noWayOut('undo') : this.offerBuy('undo');
    if (!inf) save.undo--;
    const h = this.history.pop();
    const ev = h.ev || {};
    this.usedUndo = true;
    this.caught = Math.max(0, (this.caught || 0) - (ev.wished?.length || 0));
    // Posiciones actuales (antes de restaurar) de lo que va a regresar.
    const wasteRect = this.wasteEl.getBoundingClientRect();
    const els = this.stockEls || [];
    const packRects = [];
    let left = 0;
    for (const id of ev.packs || []) {
      const n = this.cards[id].pack.length;
      packRects.push(els.slice(left, left + n).map((e) => e.getBoundingClientRect()));
      left += n;
    }
    const rewards = [ev.reward, ev.boost, ...(ev.wishes || [])];
    const rewardRects = this.rewardSlots(rewards).map((e) => e?.getBoundingClientRect());
    this.comboAt = null;
    this.turboHold = false;

    this.st = h.before;
    this.best = h.best;
    this.bonus = h.bonus;
    this.sync();
    this.renderStock();
    this.renderWaste();

    rewards.forEach((r, i) => {
      if (r?.kind === 'bank') save.wild = Math.max(0, save.wild - 1);
      if (r && r.kind !== 'broom') this.unflyReward(rewardRects[i], r.kind);
    });
    (ev.packs || []).forEach((id, i) => this.unflyPack(this.cards[id], packRects[i]));
    // Constelación juntada: el premio se regresa.
    if (h.cstPrize) {
      if (h.cstPrize.coins) save.coins = Math.max(0, save.coins - h.cstPrize.coins);
      else save.helps[h.cstPrize.help] = Math.max(0, (save.helps[h.cstPrize.help] || 0) - 1);
      updateCoins();
    }
    this.cstPts = (this.cstPts || []).slice(0, Math.max(0, this.st.cst || 0));
    if (h.t === 'play') {
      // Carta moneda: se devuelven las monedas.
      const cc = this.cards[ev.id];
      if (cc.coin && !ev.split) (save.coins = Math.max(0, save.coins - cc.coin)), updateCoins();
      if (h.slPay) (save.coins = Math.max(0, save.coins - h.slPay)), updateCoins();
      if (ev.split) this.unsplitTicket(this.cards[ev.id], ev, wasteRect);
      else if (ev.tri?.left) this.untearStub(this.cards[ev.id], ev, wasteRect);
      else if (ev.tug != null) {
        // Cartas con cable: la pareja regresa a su lugar desde el de la jugada, y ahí vuelve a estar la jugada.
        const a = this.cards[ev.id], from = a.el?.getBoundingClientRect() || wasteRect;
        this.twinHold = null;
        if (a.el) (a.el.style.visibility = ''), this.repaintFace(a), squash(a.el);
        this.returnToBoard(this.cards[ev.tug], from);
      } else this.returnToBoard(this.cards[ev.id], wasteRect);
      // Gemelas: la otra también regresa a su lugar.
      if (ev.twin != null) setTimeout(() => this.returnToBoard(this.cards[ev.twin], wasteRect), reduced() ? 0 : 120);
    } else if (h.t === 'hold') {
      // Astronauta: la carta que guardó regresa a su lugar.
      this.returnToBoard(this.cards[ev.id], h.astroRect || wasteRect);
    } else if (h.t === 'send') {
      // La carta vuelve a las manos del astronauta (refresh lo pinta) y él regresa.
      const cc = this.cards[ev.id];
      if (cc.coin) (save.coins = Math.max(0, save.coins - cc.coin)), updateCoins();
      if (ev.twin != null) setTimeout(() => this.returnToBoard(this.cards[ev.twin], wasteRect), reduced() ? 0 : 120);
    } else if (h.t === 'draw') {
      this.returnToStock(ev.card, wasteRect);
      // La nave se había llevado una carta en ese robo: la regresa a su lugar (debajo de la que vuelve arriba).
      if (ev.ship) setTimeout(() => this.shipGives({ pos: ev.ship.pos + 1 }, 'La nave te regresa la carta'), reduced() ? 0 : 200);
    } else if (h.t === 'wild') {
      this.returnWild(wasteRect);
      if (!inf) save.wild++;
    } else if (h.t === 'door') {
      // Puerta: se cierra (refresh regresa sus cartas adentro), vuelve la llave y, si era de monedas, las monedas.
      const x = this.level.doors[ev.d];
      if (x.prize === 'coin') (save.coins = Math.max(0, save.coins - x.coins)), updateCoins();
    } else if (h.t === 'help') {
      // Reloj de arena o llave maestra: vuelve a tu mazo de ayudas.
      if (!inf) save.helps[h.k] = (save.helps[h.k] || 0) + 1;
      squash(this.el.querySelector('.wild-card'));
    }
    // Bombas que se desactivaron o explotaron con esa acción vuelven al tablero (y los cometas, atrapados o idos).
    const swept = [...rewards.flatMap((r) => (r?.kind === 'broom' ? r.ids : [])), ...(ev.bolted || [])];
    for (const id of [...(ev.defused || []), ...(ev.boom || []).map((b) => b.id), ...(ev.wished || []), ...(ev.gone || []), ...swept]) {
      const c = this.cards[id];
      if (c.el || c.removed) continue;
      this.makeCardEl(c);
      if (!reduced()) c.el.animate([{ scale: 0.4, opacity: 0 }, { scale: 1.15, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
    }
    this.unburn(ev.boom);
    this.showCombo();
    persist();
    this.refresh();
    this.updateCounts();
    this.save();
  }

  // ---------- Mazo de ayudas (7 nov 2026) ----------
  // 8 nov 2026: inventario. El botón dorado de la bandeja abre un panel morado como el cajón de los menús del mapa (no
  // un abanico flotante): cada ayuda es una carta de la
  // misma baraja que el comodín, con cuántas tienes; abajo su botón de comprar (+1 con un toque, sin otra ventana). Lo
  // comprado se suma a la carta y tú decides cuándo usarla: tocar la carta la usa y vuela al tablero. Sin tener, la carta
  // se ve apagada. Solo salen las que sirven en este tablero (reloj si hay algo con cuenta, llave si hay candados o
  // cortinas cerrados, ver si hay cartas boca abajo; ver 4 y 5 s solo si las tienes). Parado y en PC el panel va sobre la
  // bandeja; acostado, a la izquierda de la columna. Detrás, un velo separa la capa del tablero.
  helpKeys() {
    const { level, st } = this, left = (c) => !st.rem[c.id] && c.el;
    const useful = {
      reloj: this.cards.some((c) => left(c) && (c.bomb || c.comet || c.live || c.ghost || c.cham || c.ring || c.belt)) || !!level.rocks || !!level.orbit || !!level.pong || E.vineLeft(level, st) != null || E.bossAlive(level, st),
      laser: !!level.rocks,
      escudo: !!level.ship && !st.shield,
      // El imán se vende cuando ya conoces la carta imán (nivel 531).
      iman: this.stock.length > 0 && !st.magnet && (!!save.seen.magnet || save.helps.iman > 0),
      // La varita se vende cuando ya conoces la carta (nivel 681) o tienes alguna.
      varita: !st.wand && this.cards.some((c) => c.el && E.canWand(level, c, { ...st, wand: true })) && (!!save.seen.wand || save.helps.varita > 0),
      llave: this.cards.some((c) => left(c) && ((c.lock != null && !E.lockOpen(level, c, st)) || (c.curtain != null && !E.curtainOpen(level, c, st)))),
      ver: this.cards.some((c) => left(c) && !this.shownUp(c)) || !!st.ash?.length,
      // Telescopio y astronauta (14 nov 2026): se venden cuando ya los conoces (niveles 81 y 171) o si tienes alguno.
      tele: this.cards.some((c) => left(c) && !this.shownUp(c)) && !(st.scope > 0) && (!!save.seen.scope || save.helps.tele > 0),
      astro: this.astroTable() && !E.astroHere(level, st) && st.hold == null && (!!save.seen.astro || save.helps.astro > 0),
      // Burbuja (21 nov 2026): se vende cuando ya conoces la carta (nivel 831) o tienes alguna.
      burbuja: !st.bub && (!!save.seen.bubble || save.helps.burbuja > 0),
    };
    // 13 nov 2026 (pedido del usuario): de la más barata a la más cara; las que no se compran (ver 4 y 5 s), al final.
    const cost = (k) => (k === 'wild' || buyable(k) ? this.priceOf(k) : Infinity);
    if (this.opts.arena) return ['wild', 'burbuja', 'iman', 'varita', 'reloj', 'laser', 'escudo', 'ver2', 'ver3', 'ver4', 'ver5', 'astro', 'tele', 'llave'].filter((k) => this.helpHave(k) > 0);
    return ['wild', 'burbuja', 'iman', 'varita', 'reloj', 'laser', 'escudo', 'ver2', 'ver3', 'ver4', 'ver5', 'astro', 'tele', 'llave'].filter((k) => k === 'wild' || ((buyable(k) || (save.helps[k] || 0) > 0) && useful[HELPS[k].secs ? 'ver' : k])).sort((a, b) => cost(a) - cost(b));
  }
  helpName(k) {
    return k === 'wild' ? 'Comodín' : HELPS[k].secs ? `Ver ${HELPS[k].secs} s` : k === 'reloj' ? 'Reloj' : k === 'laser' ? 'Láser' : k === 'escudo' ? 'Escudo' : k === 'iman' ? 'Imán' : k === 'varita' ? 'Varita' : k === 'burbuja' ? 'Burbuja' : k === 'tele' ? 'Telescopio' : k === 'astro' ? 'Astronauta' : 'Llave';
  }
  // El astronauta solo cabe en mesas normales (como cuando sale en el nivel).
  astroTable() {
    const L = this.level;
    return !L.scroll && !L.tide && !L.belt && !L.doors && !L.hole && !L.rocks && !L.neb;
  }
  helpBack(k) {
    return cardBackURL(k === 'wild' ? 'comodin' : k === 'reloj' ? 'hreloj' : k === 'llave' ? 'hllave' : k === 'laser' ? 'hlaser' : k === 'escudo' ? 'hescudo' : k === 'iman' ? 'himan' : k === 'varita' ? 'hvarita' : k === 'burbuja' ? 'hburbuja' : k === 'tele' ? 'htele' : k === 'astro' ? 'hastro' : 'hver');
  }
  helpHave(k) {
    return k === 'wild' ? save.wild : save.helps[k] || 0;
  }
  openHelps() {
    if (this.coach) return;
    if (this.opts.arena && !this.helpKeys().length) return toast('Ya no tienes ayudas');
    if (this.el.querySelector('.help-sheet')) return this.closeHelps();
    const keys = this.helpKeys();
    const scrim = document.createElement('div');
    scrim.className = 'help-scrim';
    const sheet = document.createElement('div');
    sheet.className = 'help-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', 'Ayudas');
    sheet.innerHTML = `<header class="hs-head"><b class="outl">Ayudas</b><button class="hs-x" aria-label="Cerrar">${icon('close')}</button></header>
      <div class="hs-grid">${keys.map((k) => `<div class="hs-item" data-k="${k}"><button class="hs-card" data-use="${k}" style="background-image:${this.helpBack(k)}"><b class="badge"></b>${HELPS[k]?.secs ? `<span class="hs-name">${HELPS[k].secs} s</span>` : ''}</button><button class="hs-buy" data-buy="${k}"></button></div>`).join('')}</div>`;
    this.el.append(scrim, sheet);
    this.paintHelps();
    // Tamaño: hasta 4 por renglón (7 caben en 2), del tamaño que quepa (más grandes en PC).
    const r = this.el.querySelector('.wild-card').getBoundingClientRect();
    const side = innerWidth > innerHeight && innerHeight <= 500; // acostado: la bandeja es una columna a la derecha
    const big = innerWidth >= 900 && innerHeight >= 700;
    const n = keys.length, cols = n <= 4 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols);
    const gap = 10, pad = 14, head = 44, below = 52; // below: botón de comprar y su espacio
    // Acostado: a la izquierda de toda la bandeja (no encima del mazo ni de deshacer).
    const trayL = side ? Math.min(r.left, this.el.querySelector('.tray')?.getBoundingClientRect().left ?? r.left) : r.left;
    const roomW = side ? trayL - 24 : Math.min(innerWidth - 16, big ? 560 : 460);
    const roomH = side ? innerHeight - 16 : r.top - 20;
    const cw = Math.floor(Math.max(54, Math.min(big ? 96 : 82, (roomW - pad * 2 - (cols - 1) * gap) / cols, ((roomH - head - pad - (rows - 1) * gap) / rows - below) / 1.4)));
    sheet.style.setProperty('--hw', `${cw}px`);
    sheet.style.setProperty('--cols', cols);
    const W = sheet.offsetWidth, H = sheet.offsetHeight;
    const left = side ? Math.max(8, trayL - 14 - W) : Math.max(8, Math.min(innerWidth - W - 8, r.left + r.width / 2 - W / 2));
    const top = side ? Math.max(8, Math.min(innerHeight - H - 8, r.top + r.height / 2 - H / 2)) : Math.max(8, r.top - H - 14);
    Object.assign(sheet.style, { left: `${left}px`, top: `${top}px` });
    if (!reduced()) {
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      // Sale de la carta de la bandeja y las cartas llegan una tras otra.
      sheet.style.transformOrigin = side ? '100% 50%' : `${r.left + r.width / 2 - left}px 100%`;
      sheet.animate([{ scale: 0.4, opacity: 0, translate: side ? '30px 0' : '0 30px' }, { scale: 1, opacity: 1, translate: '0 0' }], { duration: 340, easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)' });
      sheet.querySelectorAll('.hs-item').forEach((it, i) => it.animate([{ opacity: 0, translate: '0 18px', rotate: '-6deg' }, { opacity: 1, translate: '0 0', rotate: '0deg' }], { duration: 320, delay: 80 + i * 45, easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)', fill: 'backwards' }));
    }
    sheet.addEventListener('click', (e) => {
      if (e.target.closest('.hs-x')) return this.closeHelps();
      const buy = e.target.closest('[data-buy]'), use = e.target.closest('[data-use]');
      if (buy) return this.buyHelp(buy.dataset.buy, buy);
      if (use) return this.tapHelp(use.dataset.use, use);
    });
    this.helpOutside = (e) => !e.target.closest('.help-sheet, .wild-card') && this.closeHelps();
    document.addEventListener('pointerdown', this.helpOutside, true);
    // Al girar el teléfono cambia dónde va: se cierra.
    this.helpTurn = () => this.closeHelps();
    addEventListener('orientationchange', this.helpTurn);
  }
  // Cuántas tienes y el botón de comprar de cada carta (gris si no te alcanza; ver 4 y 5 s no se compran).
  paintHelps() {
    const sheet = this.el.querySelector('.help-sheet');
    if (!sheet) return;
    const inf = this.opts.dev?.infinite;
    sheet.querySelectorAll('.hs-item').forEach((it) => {
      // Ver 4 y 5 s no se venden (no tienen precio): pedirles precio tronaba el panel y ya no dejaba escoger (5 dic 2026).
      const k = it.dataset.k, n = this.helpHave(k), sells = k === 'wild' || buyable(k), p = sells ? this.priceOf(k) : 0, off = -this.helpRate(k);
      it.classList.toggle('none', !n && !inf);
      it.querySelector('.badge').textContent = inf ? '∞' : n;
      it.querySelector('.hs-card').setAttribute('aria-label', `${this.helpName(k)}: tienes ${inf ? 'todas' : n}`);
      const b = it.querySelector('.hs-buy');
      b.classList.toggle('nobuy', !sells);
      b.classList.toggle('short', save.coins < p);
      b.innerHTML = `${coin()}${money(p)}${off > 0 ? `<i class="hs-off">−${Math.round(off * 100)}%</i>` : ''}`;
      b.setAttribute('aria-label', `Comprar 1 ${this.helpName(k)} por ${p} monedas`);
    });
  }
  // Comprar con un toque: las monedas salen del monedero a la carta y su número sube. No se usa: tú decides cuándo.
  async buyHelp(k, btn) {
    if (k !== 'wild' && !buyable(k)) return;
    const p = this.priceOf(k), card = btn.previousElementSibling;
    if (save.coins < p) {
      if (!reduced()) btn.animate([{ translate: '0 0' }, { translate: '-5px 0' }, { translate: '5px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], { duration: 260 });
      buzz(30);
      return toast(`Te faltan ${money(p - save.coins)} monedas`);
    }
    save.coins -= p;
    if (k === 'wild') save.wild++;
    else save.helps[k] = (save.helps[k] || 0) + 1;
    persist();
    const r = card.getBoundingClientRect();
    btn.parentElement.classList.add('got');
    await spendFromWallet('coins', { x: r.left + r.width / 2, y: r.top + r.height / 2 }, p);
    this.updateCounts();
    this.paintHelps();
    if (reduced()) return;
    squash(card);
    sparkle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 10);
    card.querySelector('.badge').animate([{ scale: 1 }, { scale: 1.6 }, { scale: 1 }], { duration: 360, easing: 'cubic-bezier(0.34, 1.6, 0.64, 1)' });
  }
  // Tocar la carta la usa. Sin tener, la carta tiembla y su botón de comprar late.
  tapHelp(k, card) {
    if (!this.helpHave(k) && !this.opts.dev?.infinite) {
      const b = card.nextElementSibling;
      if (!reduced()) {
        card.animate([{ rotate: '0deg' }, { rotate: '-5deg' }, { rotate: '5deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 300 });
        b.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 300, delay: 120, easing: 'ease-out' });
      }
      return;
    }
    const why = this.helpUseless(k);
    if (why) return toast(why);
    const from = card.getBoundingClientRect();
    this.closeHelps();
    this.useHelp(k, from);
  }
  // El panel se encoge y se va; el velo se apaga.
  closeHelps() {
    const sheet = this.el.querySelector('.help-sheet'), scrim = this.el.querySelector('.help-scrim');
    document.removeEventListener('pointerdown', this.helpOutside, true);
    removeEventListener('orientationchange', this.helpTurn);
    if (scrim) reduced() ? scrim.remove() : scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).finished.then(() => scrim.remove());
    if (!sheet) return;
    sheet.classList.replace('help-sheet', 'help-sheet-out');
    if (reduced()) return sheet.remove();
    sheet.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.6 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).finished.then(() => sheet.remove());
  }
  // Que no se gaste en balde.
  helpUseless(k) {
    if (k === 'wild') return this.st.top?.wild ? 'Ya tienes un comodín en juego' : null;
    const { level, st } = this, left = (c) => !st.rem[c.id] && c.el;
    if (k === 'reloj' && !level.rocks && E.vineLeft(level, st) == null && !E.bossAlive(level, st) && !this.cards.some((c) => left(c) && (c.bomb || c.comet || c.live || c.ghost || c.cham || c.ring || c.belt))) return 'Aquí no hay cuentas que congelar';
    if (k === 'laser' && !Object.keys(st.rock || {}).length) return 'No hay piedras que romper';
    if (k === 'burbuja') return st.bub ? 'Ya tienes la burbuja puesta' : null;
    if (k === 'varita') return st.wand ? 'Ya tienes la varita lista: toca una carta' : !this.cards.some((c) => c.el && E.canWand(level, c, { ...st, wand: true })) ? 'No hay carta libre que cambiar' : null;
    if (k === 'iman') return !this.stock.length ? 'Ya no hay cartas en el mazo' : st.magnet ? 'Ya tienes un imán esperando tu robo' : null;
    if (k === 'escudo') return !level.ship ? 'Aquí no pasa la nave ladrona' : st.shield ? 'Ya tienes el escudo puesto' : null;
    if (k === 'llave' && !this.cards.some((c) => left(c) && ((c.lock != null && !E.lockOpen(level, c, st)) || (c.curtain != null && !E.curtainOpen(level, c, st))))) return 'No hay candados ni cortinas cerrados';
    if ((HELPS[k].secs || k === 'tele') && !this.cards.some((c) => left(c) && !this.shownUp(c)) && !(HELPS[k].secs && st.ash?.length)) return 'Ya ves todas las cartas';
    if (k === 'tele' && st.scope > 0) return 'Ya estás viendo todas las cartas';
    if (k === 'astro') return !this.astroTable() ? 'El astronauta no cabe en esta mesa' : E.astroHere(level, st) || st.hold != null ? 'El astronauta ya está aquí' : null;
    return null;
  }
  // from: la carta del panel (sale volando de ahí al tablero, crece, gira y se deshace en chispas antes de hacer efecto).
  async useHelp(k, from) {
    if (k === 'wild') return this.useWild(from);
    const why = this.helpUseless(k), inf = this.opts.dev?.infinite;
    if (why) return toast(why);
    if (!(save.helps[k] > 0) && !inf) return this.openHelps();
    if (!inf) save.helps[k]--;
    persist();
    this.updateCounts();
    this.busy = true;
    await this.helpFly(k, from);
    this.busy = false;
    // Ver cartas no cambia la partida (no se deshace): solo enseña.
    if (HELPS[k].secs) return this.peekAll(HELPS[k].secs);
    const st = this.st;
    this.history.push({ t: 'help', k, before: st, best: this.best, bonus: this.bonus });
    this.st = k === 'reloj' ? E.useClock(st) : k === 'laser' ? E.useLaser(st) : k === 'escudo' ? E.useShield(st) : k === 'iman' ? E.useMagnet(st) : k === 'varita' ? E.useWandHelp(st) : k === 'burbuja' ? E.useBubble(st) : k === 'tele' ? E.useScope(st) : k === 'astro' ? E.useAstro(st) : E.useMaster(st);
    if (k === 'laser') this.laserHit = true;
    // (El escudo trae su propio aviso: shieldFx, con la burbuja sobre el mazo.)
    if (k !== 'escudo') toast(k === 'tele' ? `${icon('telescopio')} ¡Ves todas las cartas ${E.SCOPE_HELP} turnos!` : k === 'astro' ? `${icon('astronauta')} ¡Llegó Peter! Tócalo para que te guarde una carta` : k === 'iman' ? `${icon('iman')} ¡Imán! Tu siguiente robo te sirve` : k === 'varita' ? `${icon('varitaEstrella')} ¡Varita! Toca una carta libre` : k === 'burbuja' ? `${icon('burbujaRacha')} ¡Tu racha está protegida!` : k === 'reloj' ? `${icon('arena')} ¡Todo congelado ${E.CLOCK_TURNS} turnos!` : k === 'laser' ? `${icon('laser')} ¡Piedras rotas!` : `${icon('llaveMaestra')} ¡Candados y cortinas abiertos!`);
    this.refresh();
    if (k === 'burbuja') this.showCombo();
    if (k === 'escudo') this.shieldFx();
    this.updateCounts();
    this.save();
  }
  // Ver cartas: todas las del tablero se voltean unos segundos (con cuenta grande) y regresan.
  peekAll(secs) {
    this.busy = true;
    const hidden = this.cards.filter((c) => !c.removed && c.el && !this.st.rem[c.id] && !this.shownUp(c));
    hidden.forEach((c, i) => setTimeout(() => c.el?.classList.add('up', 'peek-all'), reduced() ? 0 : i * 25));
    // Fénix: el fuego se apaga mientras dura.
    this.el.classList.add('fire-off');
    const big = document.createElement('div');
    big.className = 'peek-count outl';
    this.el.append(big);
    for (let i = 0; i < secs; i++) setTimeout(() => (big.textContent = secs - i), i * 1000);
    setTimeout(() => {
      big.remove();
      hidden.forEach((c) => c.el?.classList.remove('peek-all'));
      this.el.classList.remove('fire-off');
      this.busy = false;
      this.refresh();
    }, secs * 1000);
  }
  helpFly(k, from) {
    const br = this.boardEl.getBoundingClientRect();
    const [bx, by] = center(br);
    if (reduced() || !from) return Promise.resolve(sparkle({ x: bx, y: by }, 18));
    const f = document.createElement('div');
    f.className = 'help-fly';
    f.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;background-image:${this.helpBack(k)}`;
    document.body.append(f);
    const dx = bx - (from.left + from.width / 2), dy = by - (from.top + from.height / 2);
    return f
      .animate(
        [
          { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 40}px) rotate(-14deg) scale(1.25)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy}px) rotate(8deg) scale(1.7)`, opacity: 1, offset: 0.75 },
          { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(2.3)`, opacity: 0, filter: 'brightness(2.2)' },
        ],
        { duration: 640, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' },
      )
      .finished.then(() => {
        f.remove();
        sparkle({ x: bx, y: by }, 22);
      });
  }

  useWild(from) {
    if (this.coach) return;
    if (this.st.top?.wild) return toast('Ya tienes un comodín en juego');
    // Sin comodines no se llega aquí: el grupo de ayudas lo compra con un toque (11 nov 2026: ya no hay ventana).
    if (save.wild <= 0 && !this.opts.dev?.infinite) return;
    if (!this.opts.dev?.infinite) save.wild--;
    persist();
    this.usedWild = true;
    this.history.push({ t: 'wild', before: this.st, best: this.best, bonus: this.bonus });
    // Marea: el comodín cuenta como jugada (baja el agua).
    // Reloj: el comodín cuenta como una carta para el sello.
    this.st = E.clockWild(this.level, E.setTide(this.level, { ...E.cloneState(this.st), top: { wild: true } }, -1));
    this.foePaint();
    // Constelación a la mitad: el comodín la apaga (es otra carta en medio).
    if (E.cstStep(this.level, this.st, false) === 'lost') this.cstFx({ cst: 'lost' });
    this.updateStuck(); // con el comodín arriba ya hay jugada: se quita el aviso de atorado
    const a = from || this.el.querySelector('.wild-card').getBoundingClientRect();
    const b = this.wasteEl.getBoundingClientRect();
    const f = this.flyer({ wild: true }, { left: a.left + (a.width - b.width) / 2, top: a.top + (a.height - b.height) / 2, width: b.width }, true);
    toss(f, {}, { x1: b.left - a.left - (a.width - b.width) / 2, y1: b.top - a.top - (a.height - b.height) / 2 }, 360).then(() => {
      f.remove();
      this.landWaste();
    });
    this.updateCounts();
    this.save();
  }

  playable() {
    return E.legal(this.level, this.st).map((c) => this.cards[c.id]);
  }

  hasMove() {
    // Astronauta: mandar la que guarda, o guardar una para destapar lo de abajo, también es salida.
    const { level, st } = this;
    if (E.canSend(st) || (E.astroHere(level, st) && st.hold == null && level.cards.some((c) => !st.rem[c.id] && E.canHold(level, c, st)))) return true;
    return this.playable().length > 0;
  }

  hint() {
    const c = this.playable()[0];
    const target = c ? c.el : this.stock.length ? this.stockTop() : null;
    if (!target) return toast('Sin jugadas: usa un comodín o compra cartas');
    target.classList.remove('hint');
    void target.offsetWidth;
    target.classList.add('hint');
    setTimeout(() => target.classList.remove('hint'), 1300);
  }

  // Precio de los boosters según el nivel que se juega (mismos escalones que los boletos).
  // En el evento y las festividades todo cuesta 15% más (también +5); con la lluvia de meteoritos, comodín y
  // deshacer cuestan 30% menos.
  // Apuesta (8 nov 2026): con ×N las ayudas de este nivel cuestan ×N (no se dice en los textos de la apuesta).
  priceOf(kind) {
    const r = this.helpRate(kind), m = this.opts.bet || 1;
    return round5((r ? round5(this.basePrice(kind) * (1 + r)) : this.basePrice(kind)) * m);
  }
  basePrice(kind) {
    return price(kind, this.level.world * LEVELS_PER_WORLD, Math.max(this.level.world, save.open || 0) * LEVELS_PER_WORLD);
  }
  helpRate(kind) {
    return this.opts.event ? EV_MARKUP : this.opts.meteor ? -helpOff(this.opts.meteor, kind) : 0;
  }

  // kind: 'undo' (3 deshacer) o 'extra' (+5 cartas al mazo, solo atascado). El comodín se compra en el grupo de ayudas.
  offerBuy(kind) {
    const cost = kind === 'extra' ? this.extraCost() : this.priceOf(kind);
    const n = { undo: 3, extra: 5 }[kind];
    const onSale = this.helpRate(kind) < 0;
    this.modalOpen = true;
    // Lo que se compra se ve en grande, flotando con rayos detrás.
    const hero = {
      undo: `<div class="hero-undo">${[0, 1, 2].map((k) => `<span style="--k:${k}">${icon('undo')}</span>`).join('')}</div>`,
      extra: `<div class="hero-fan">${[0, 1, 2, 3, 4].map((k) => `<i style="--k:${k}"></i>`).join('')}</div>`,
    }[kind];
    const text = {
      undo: 'Con <b>deshacer</b> regresas tu última jugada o robo.',
      extra: `Llegan <b>5 cartas</b> a tu mazo. ${this.opts.event ? 'Te pueden salvar el nivel.' : 'Con +5 siempre te llevas al menos 1 estrella.'}`,
    }[kind];
    openModal({
      title: { undo: '¡Te quedaste sin deshacer!', extra: '¿Comprar +5 cartas?' }[kind],
      color: { undo: 'green', extra: 'violet' }[kind],
      cls: 'buy-modal',
      body: `<div class="buy-hero"><div class="rays"></div>${hero}<b class="qty outl">${kind === 'extra' ? '+5' : `×${n}`}</b></div>
        <p class="lead">${text}</p>
        ${onSale ? `<p class="met-sale">${icon(this.opts.meteor.ico)}${this.opts.meteor.name}: <b>−${Math.round(-this.helpRate(kind) * 100)}%</b></p>` : ''}
        ${save.coins < cost ? '<p class="note">No te alcanzan las monedas.</p>' : ''}`,
      onClose: () => (this.modalOpen = false),
      buttons: [
        {
          label: `Comprar ${coin()} ${onSale ? `<s>${this.basePrice(kind)}</s> ` : ''}${cost}`,
          cls: 'green grow',
          disabled: save.coins < cost,
          onClick: () => {
            if (kind === 'extra') return this.payExtra(cost);
            save.coins -= cost;
            save[kind] += n;
            persist();
            this.buyFx(kind, cost, n);
          },
        },
        { label: 'Ahora no', cls: 'later' },
      ],
    });
  }

  // Compra con animación: las monedas salen del monedero hacia el botón y luego llega lo comprado, que rebota en su sitio.
  async buyFx(kind, cost, n) {
    const btn = this.el.querySelector('.undo-btn');
    const r = btn.getBoundingClientRect();
    const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const counter = btn.querySelector('.badge');
    counter.textContent = save[kind] - n;
    await spendFromWallet('coins', to, cost);
    if (reduced()) return this.updateCounts();
    // Salen casi juntos (uno tras otro, encimados) para que no se haga larga la espera.
    let got = 0;
    const one = async (i) => {
      const f = document.createElement('div');
      f.className = 'fly-prize gain';
      f.innerHTML = icon('undo');
      f.style.cssText = `left:${innerWidth / 2}px;top:${innerHeight * 0.42}px`;
      this.el.append(f);
      const dx = to.x - innerWidth / 2, dy = to.y - innerHeight * 0.42;
      await f.animate(
        [
          { translate: '0 0', scale: 0, rotate: '-20deg' },
          { translate: '0 -10px', scale: 2.2, rotate: '8deg', offset: 0.3 },
          { translate: '0 -10px', scale: 2, rotate: '0deg', offset: 0.45 },
          { translate: `${dx}px ${dy}px`, scale: 0.8, rotate: '0deg' },
        ],
        { duration: 480, delay: i * 110, easing: 'cubic-bezier(0.5, 0, 0.5, 1)', fill: 'backwards' },
      ).finished;
      f.remove();
      counter.textContent = save[kind] - n + ++got;
      squash(btn);
      sparkle(to, 8);
      buzz(12);
    };
    await Promise.all([...Array(n).keys()].map(one));
  }

  // +5 cartas compradas: van al final del mazo y también a los estados guardados para deshacer
  // (deshacer nunca quita lo que se compró). Las monedas salen hacia el mazo y las cartas llegan volando una por una.
  async addExtra(cost) {
    this.extras++;
    const free = this.cards.filter((c) => E.isOpen(this.level, c, this.st));
    const add = [];
    for (let i = 0; i < 5; i++) {
      const f = free[i % Math.max(1, free.length)];
      const rank = f ? (E.rankOf(f, this.st) + (Math.random() < 0.5 ? 1 : 12)) % 13 : Math.floor(Math.random() * 13);
      add.push({ rank, suit: Math.floor(Math.random() * 4) });
    }
    this.busy = true;
    const sr = this.stockEl.getBoundingClientRect();
    if (cost) await spendFromWallet('coins', { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2 }, cost);
    this.st = E.cloneState(this.st);
    this.st.stock.push(...add);
    for (const h of this.history) h.before = { ...h.before, stock: [...h.before.stock, ...add] };
    this.renderPiles();
    this.save();
    const slots = this.stockEls.slice(0, 5).reverse();
    if (!reduced()) {
      slots.forEach((e) => (e.style.opacity = 0));
      const w = this.stockEl.offsetHeight / 1.4;
      const x0 = innerWidth / 2 - w / 2, y0 = innerHeight * 0.38;
      await Promise.all(
        slots.map((slot, i) =>
          wait(i * 140).then(async () => {
            // Aparece al centro con un salto y luego se mete en su hueco del mazo.
            const f = this.flyer({}, { left: x0, top: y0, width: w }, false);
            await f.animate([{ scale: 0.2, rotate: '-25deg', opacity: 0 }, { scale: 1.15, rotate: '6deg', opacity: 1, offset: 0.7 }, { scale: 1, rotate: '0deg', opacity: 1 }], { duration: 260, easing: 'ease-out' }).finished;
            const t = slot.getBoundingClientRect();
            await this.intoSlot(f, slot, t.left - x0, t.top - y0, 0);
            squash(slot);
          }),
        ),
      );
    }
    this.busy = false;
    toast('+5 cartas al mazo');
    this.updateStuck();
  }

  checkEnd() {
    if (!E.won(this.st, this.level)) return;
    // Cohete (16 nov 2026, el usuario: «me encanta que se vaya, pero cuida que sí se vaya»): primero despega completo y
    // luego sale la ventana.
    if (this.level.rocket) {
      if (this.rkWaiting) return;
      this.rocketPay();
      if (this.rkLaunching) {
        this.rkWaiting = true;
        this.busy = true;
        return this.rkLaunching.then(() => ((this.busy = false), this.win()));
      }
    }
    return this.win();
  }

  // Sin mazo y sin jugadas: la carta +5 y "Finalizar nivel" saltan para que se vean (sin ventana).
  updateStuck(announce) {
    const stuck = this.isStuck();
    const was = this.el.classList.contains('no-moves');
    this.el.classList.toggle('no-moves', stuck);
    if (!stuck || was || !announce) return;
    setTimeout(() => {
      // Se revisa de nuevo: pudo usar un comodín en este rato (y ya tener jugada).
      if (!this.isStuck()) return this.updateStuck();
      // Arena (20 nov 2026, el usuario: «dale un +5 como oportunidad y ya, sin decir nada»): la primera vez que se
      // atora, le llegan 5 cartas gratis, sin aviso.
      if (this.opts.arena && !this.arenaExtra) {
        this.arenaExtra = true;
        this.el.classList.remove('no-moves');
        return this.addExtra(0);
      }
      if (this.broke()) return this.noWayOut();
      toast(this.opts.arena ? 'Sin jugadas: usa una ayuda o finaliza' : 'Sin jugadas: compra +5 cartas o finaliza el nivel');
      if (reduced()) return;
      const pop = [{ scale: 0.4, opacity: 0 }, { scale: 1.15, opacity: 1, offset: 0.6 }, { scale: 1, opacity: 1 }];
      this.el.querySelector('.end-btn')?.animate(pop, { duration: 420, easing: 'ease-out' });
      this.stockEl.querySelector('.buy5')?.animate([{ rotate: '0deg' }, { rotate: '-8deg' }, { rotate: '7deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 600, delay: 200 });
    }, 350);
  }

  // Atorado y sin con qué salir: sin comodines y sin monedas para +5 ni para un comodín.
  broke() {
    return !this.opts.dev?.infinite && save.wild <= 0 && save.coins < Math.min(this.extraCost(), this.priceOf('wild'));
  }
  // Le dice qué hacer en vez de dejarlo atorado: esperar el regalo diario, o abandonar este nivel para juntar
  // monedas en otros (jugar otro nivel pide abandonar el que está a medias). Con los botones de la pausa.
  // kind: 'stuck' (sin jugadas) · 'wild' o 'undo' (tocó uno que tiene en 0 y no le alcanza para comprarlo).
  noWayOut(kind = 'stuck') {
    if (this.done || this.modalOpen) return;
    // Arena: sin ayudas para seguir, se acaba la pelea; sin deshacer, solo el aviso.
    if (this.opts.arena) {
      if (kind === 'undo') return toast('Ya no tienes deshacer');
      this.done = true;
      return setTimeout(() => this.opts.arena.onEnd(false), 500);
    }
    this.modalOpen = true;
    const left = this.cards.filter((c) => !c.removed && !this.inDoor(c)).length, have = `(tienes ${save.coins})`;
    const lead = {
      stuck: `Te ${left === 1 ? 'falta 1 carta' : `faltan ${left} cartas`}, pero ya no tienes <b>comodines</b> y para <b>+5 cartas</b> necesitas ${coin()} ${Math.min(this.extraCost(), this.priceOf('wild'))} ${have}.`,
      undo: `Ya no tienes <b>deshacer</b> y 3 cuestan ${coin()} ${this.priceOf('undo')} ${have}.`,
    }[kind];
    const m = openModal({
      title: { stuck: '¡Te quedaste sin ayudas!', undo: '¡Sin deshacer ni monedas!' }[kind],
      color: 'violet',
      cls: 'ev-intro broke-modal',
      body: `<div class="evi-hero"><div class="rays"></div><span class="evi-ico">${icon(kind === 'undo' ? 'undo' : 'wild', 0, 0, 'big')}</span></div>
        <p class="lead">${lead}</p>
        <ul class="evi-rules">
          <li>${icon('gift')}<span>Reclama tu <b>regalo diario</b>: trae monedas y a veces comodines.${this.opts.saved && this.opts.canExit !== false ? ' <b>Guarda y sal</b>: tu partida te espera.' : ''}</span></li>
          <li>${this.opts.event ? icon(this.opts.event.ico) : icon('star')}<span>${this.opts.event ? 'Junta monedas en los niveles de <b>tu camino</b> y regresa con más.' : this.opts.saved ? 'Para juntar monedas en <b>otros niveles</b> tienes que <b>abandonar</b> este.' : 'Junta monedas en <b>otros niveles</b>: cada estrella nueva paga.'}</span></li>
        </ul>`,
      onClose: () => (this.modalOpen = false),
      buttons: this.pauseButtons(),
    });
    if (!reduced()) m.el.querySelectorAll('.evi-rules li').forEach((el, i) => el.animate([{ opacity: 0, translate: '-14px 0' }, { opacity: 1, translate: '0 0' }], { duration: 320, delay: 300 + i * 120, easing: 'ease-out', fill: 'backwards' }));
  }

  isStuck() {
    // Con una llave en la mano todavía puedes abrir una puerta.
    return !this.done && !this.stock.length && !this.hasMove() && !this.level.doors?.some((_, d) => E.canOpen(this.level, this.st, d));
  }

  // Comprar +5 cartas tocando la carta +5 (solo si estás atascado y te alcanza).
  // Tocar el hueco +5 del mazo: abre la ventana de compra (como deshacer).
  buyExtra() {
    if (this.done || this.busy || this.modalOpen) return;
    if (this.opts.arena) {
      if (!this.isStuck()) return toast('¡Aún tienes jugadas!');
      if (this.arenaExtra) return this.endLevel();
      this.arenaExtra = true;
      return this.addExtra(0);
    }
    if (this.broke() && this.isStuck()) return this.noWayOut();
    this.offerBuy('extra');
  }
  payExtra(cost) {
    save.coins -= cost;
    persist();
    this.el.classList.remove('no-moves');
    this.addExtra(cost);
  }


  // "Finalizar nivel": rendirse o seguir jugando (para usar comodín o deshacer). 10 nov 2026: sin «Reintentar · nuevo
  // boleto» (acostado se veía mal; el usuario lo quitó): para reintentar se rinde y vuelve a entrar.
  endLevel() {
    if (this.done || this.modalOpen) return;
    this.modalOpen = true;
    if (this.opts.arena) {
      return openModal({ title: '¿Finalizar la pelea?', color: 'pink', onClose: () => (this.modalOpen = false),
        buttons: [{ label: 'Rendirse', cls: 'pink grow', onClick: () => this.opts.onAbandon(true) }, { label: 'Seguir jugando', cls: 'ghost grow' }] });
    }
    const cost = this.extraCost(), short = save.coins < cost;
    const fan = [0, 1, 2, 3, 4].map((k) => `<div class="card mini-back" style="left:${6 + k * 9}px;rotate:${-14 + k * 7}deg"></div>`).join('');
    const m = openModal({
      title: '¿Finalizar el nivel?',
      color: 'pink',
      // El cuadro es el botón de comprar +5: el precio al lado del título y se toca para gastar (gris si no alcanza).
      // 18 nov 2026 (el usuario): compacto, sin la descripción.
      body: `<button class="offer buy press"${short ? ' disabled' : ''}><div class="fan">${fan}</div><div><b>Comprar +5 cartas</b><em class="cost${short ? ' short' : ''}">${coin()} ${cost || 'gratis'}${short ? ' · te faltan' : ''}</em></div></button>${this.opts.event || this.opts.free ? '' : betLoseHTML(this.opts.bet, this.opts.betPaid, 'si te rindes')}${this.streakWarn(true)}`,
      onClose: () => (this.modalOpen = false),
      buttons: [
        { label: 'Rendirse', cls: 'pink grow', onClick: () => (this.trackEnd(false), this.opts.onAbandon(true)) },
        { label: 'Seguir jugando', cls: 'ghost grow' },
      ],
    });
    m.el.querySelector('.offer.buy').addEventListener('click', () => {
      if (short) return;
      m.close();
      this.payExtra(cost);
    });
  }


  // Rendirse o abandonar (nivel nuevo o repetido) reinicia la racha: se avisa solo si hay algo que perder.
  // Igual con la carrera de 7 (18 nov 2026, el usuario): si el nivel es de la carrera, también se avisa que se acaba.
  streakWarn(end) {
    const r = this.opts.rachaRisk?.(), c = this.opts.raceRisk?.();
    const when = !end ? 'Si abandonas' : 'Si te rindes';
    return (r ? streakWarnHTML(r.n, r.pend, when) : '') + (c ? raceWarnHTML(c.step, c.total, when) : '');
  }

  // Misiones y logros (missions.js): lo que se hizo en el nivel, al terminarlo (no en la galería del modo dev).
  // Se cuenta del estado final (deshacer ya lo dejó como quedó); los cometas atrapados se llevan aparte.
  trackEnd(won, stars = 0, left = 0, coins = 0) {
    if (this.tracked || this.opts.noTrack) return;
    this.tracked = true;
    const { level, st } = this, gone = (f) => level.cards.filter((c) => c[f] != null && st.rem[c.id]).length;
    let rewards = 0, brooms = 0;
    for (let n = 1; n <= this.best; n++) {
      const r = E.streakReward(n, level.rewardStep ?? 1);
      if (r) rewards++;
      if (E.BROOM[r]) brooms++;
    }
    const turboLeft = st.stock.filter((c) => c.turbo).length;
    const stats = {
      cards: st.plays, streak: this.best, rewards, locks: gone('lock'), packs: gone('pack'), ice: gone('ice'),
      bombs: level.cards.filter((c) => c.bomb && st.rem[c.id] && !st.boom.includes(c.id)).length, comets: this.caught || 0,
      turbo: gone('turbo') + Math.max(0, level.stock.filter((c) => c.turbo).length - turboLeft), halves: gone('half'),
      coincards: gone('coin'), ghosts: gone('ghost'), cham: gone('cham'),
      arrows: gone('arrow'), doubles: gone('alt'), lives: gone('live'), curtains: gone('curtain'), brooms,
      ...(won && { win: 1, stars, three: +(stars === 3), noundo: +!this.usedUndo, noextra: +!this.extras, nowild: +!this.usedWild, left, boss: +!!(level.boss && !level.secret), event: +!!this.opts.event, secret: +!!level.secret, coins,
        boss3: +!!(level.boss && !level.secret && stars === 3), pure: +(stars === 3 && !this.usedUndo && !this.usedWild && !this.extras),
        // Logros Apostador ×N (10 nov 2026): niveles ganados con cada apuesta.
        ...(this.opts.bet > 1 && { [`bet${this.opts.bet}`]: 1 }) }),
    };
    const done = track(stats, !this.opts.noAchieve);
    done.forEach((x, i) => setTimeout(() => toast(`${icon('check')} ¡Misión cumplida! ${missionDef(x.id).text(x.goal)}`), 900 + i * 1600));
  }

  win() {
    this.done = true;
    this.coach?.end();
    if (this.opts.arena) return setTimeout(() => this.opts.arena.onEnd(true, !!this.foeBeat), 450);
    const left = this.stock.length;
    const stars = this.extras ? 1 : E.starsFor(this.level, left);
    const shown = shownCoins();
    const res = this.opts.onWin(stars);
    this.trackEnd(true, stars, left, res.coins || 0);
    // Las monedas del nivel se suman al volver al mapa, volando al monedero: detrás de la ventana la ficha se queda
    // como estaba (onWin ya las guardó y las pintaba de golpe).
    const pill = this.el.querySelector('.hud-r [data-coins]');
    if (pill) pill.textContent = money(shown);
    const { coins, tickets, prev, gold, cgold, wild, undo, col } = res;
    const ev = this.opts.event;
    const title = ev ? res.title : this.level.secret ? '¡Nivel secreto!' : this.level.foe ? (this.foeBeat ? '¡Jefe derrotado!' : '¡Le ganaste al jefe!') : this.level.boss ? '¡Nivel final superado!' : '¡Nivel superado!';
    // Los premios son burbujas (icono + cantidad, sin texto) que salen de las estrellas y suben despacio; se pueden
    // tronar y cuentan para el premio de burbujas (countPop en ui.js).
    // 9 nov 2026: las burbujas traen la cantidad ya multiplicada y SIN etiqueta ×N ni ×2 de la lluvia (parecía que se
    // ganaba eso ×N otra vez); el ×N de la apuesta va solo en el sello.
    const bet = res.bet > 1 ? res.bet : 0;
    const bub = (ico, n) => `${ico}<b>+${n}</b>`;
    const loot = [
      coins && bub(coin(), coins),
      tickets && bub(icon('ticket'), tickets),
      gold && bub(icon('gold'), 1),
      cgold && bub(icon('constTicket'), 1),
      wild && bub(icon('wild'), wild),
      undo && bub(icon('undo'), undo),
      col && bub(icon(col.ico), col.n),
      ev && res.items?.length && bub(icon('capsula'), res.items.length),
      ...Object.entries(res.helps || {}).map(([k, n]) => bub(icon(HELPS[k].ico), n)),
    ].filter(Boolean);
    const note = ev ? (res.repeat ? '<p class="note">Ya tenías los exclusivos de este planeta: te tocan ayudas.</p>' : '')
      : !coins && prev >= 3
      ? '<p class="note">Ya cobraste las 3 estrellas de este nivel.</p>'
      : prev && stars <= prev
        ? `<p class="note">Tu récord aquí es de ${prev} estrella${prev > 1 ? 's' : ''}: solo se pagan las nuevas.</p>`
      : stars > prev && prev ? '<p class="note">¡Nuevo récord de estrellas!</p>' : '';
    setTimeout(() => {
      confetti();
      const m = openModal({
        title,
        color: 'gold',
        closable: false,
        cls: 'win',
        body: `<div class="win-top"><div class="rays"></div>${ev ? `<div class="ev-win${ev.boss ? ' boss' : ''}">${icon(ev.ico, 0, 0, 'big')}</div>` : `<div class="big-stars">${starsHTML(stars)}</div>`}${bet ? `<span class="win-bet b${bet}">×${bet}</span>` : ''}</div>${bet ? `<p class="note bet-note">¡Apostaste ×${bet}: todo lo que ganaste va multiplicado!</p>` : ''}${note}`,
        // Sin las 3 estrellas puede repetirlo ahí mismo (gratis: ya lo ganó). Se queda su mejor resultado.
        // Repetir es solo el ícono; Continuar ocupa el resto del renglón (o todo, si no hay Repetir).
        buttons: [
          !ev && res.replay && stars < 3 && { label: icon('replay'), cls: 'ghost sq', title: 'Repetir', onClick: () => this.opts.onReplay() },
          { label: `Continuar ${icon('next')}`, cls: `green ${!ev && res.replay && stars < 3 ? 'grow' : 'wide'}`, onClick: () => this.opts.onDone?.(res) },
        ].filter(Boolean),
      });
      // Jefe sin cofre (el del evento o uno ya ganado): los globos salen aquí. Si hay cofre, salen en su ventana.
      if (((this.level.boss && !this.level.secret) || ev?.boss) && !res.chest) balloons(m);
      // Las burbujas se colocan cuando la ventana ya terminó de entrar (si no, salen desfasadas), justo debajo de las estrellas.
      const top = m.el.querySelector('.win-top');
      const settled = () => Promise.all(m.el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity && !a.effect.target?.closest?.('.balloons')).map((a) => a.finished.catch(() => {})));
      const launch = () => settled().then(() => m.el.isConnected && lootBubbles(m, loot, top, { lift: 40 - top.offsetHeight }));
      if (reduced()) return launch();
      // Cada estrella cae con su golpe; luego salen los premios.
      m.el.querySelectorAll('.big-stars .star').forEach((el, i) => {
        if (i >= stars) return;
        setTimeout(() => {
          buzz(15);
          const r = el.getBoundingClientRect();
          sparkle({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 8);
        }, 520 + i * 200);
      });
      setTimeout(launch, ev ? 700 : 600 + stars * 200);
    }, 450);
  }

  // Nivel nuevo: salir guarda la partida (al volver sigues donde ibas) o la abandonas.
  // Repetición: salir pierde el intento.
  // Los 3 botones de la pausa (seguir, guardar y salir, abandonar): también en la ventana de "sin ayudas".
  pauseButtons() {
    const free = () => (this.modalOpen = false);
    const confirmLeave = () =>
      openModal({
        title: '¿Abandonar el nivel?',
        color: 'pink',
        onClose: free,
        body: `<p class="lead">${this.opts.event ? (this.opts.event.tk ? 'Se gasta tu boleto del evento: el siguiente llega en 48 horas.' : 'Pierdes este intento; puedes volver a jugarlo.') : this.opts.free ? 'Se pierde este intento.' : 'Pierdes los boletos y lo que gastaste en este intento.'}</p>${this.opts.event || this.opts.free ? '' : betLoseHTML(this.opts.bet, this.opts.betPaid)}${this.streakWarn()}`,
        buttons: [{ label: 'Seguir jugando', cls: 'ghost' }, { label: 'Abandonar', cls: 'pink', onClick: () => (this.trackEnd(false), this.opts.onAbandon(true)) }],
      });
    return [
      { label: `${icon('play')} Continuar`, cls: 'green wide' },
      // Sin Guardar y salir (canExit: false) en eventos y desde la constelación 2 (7 nov 2026).
      this.opts.saved && this.opts.canExit !== false && { label: `${icon('door')} Guardar y salir`, cls: 'ghost wide', onClick: () => this.opts.onExit() },
      { label: this.opts.saved ? 'Abandonar nivel' : `${icon('door')} Salir`, cls: 'pink wide', onClick: () => setTimeout(() => ((this.modalOpen = true), confirmLeave()), 0) },
    ].filter(Boolean);
  }

  exit() {
    if (this.modalOpen) return;
    this.modalOpen = true;
    const free = () => (this.modalOpen = false);
    // Sin haber jugado nada: sale directo y no cuenta como abandonar (la racha no se pierde).
    if (!this.opts.saved && !this.history.length && !this.opts.dev) return free(), this.opts.onAbandon(false);
    openModal({
      title: 'Pausa',
      color: 'gray',
      onClose: free,
      body: (this.opts.saved ? (this.opts.canExit === false ? '<p class="note">Este nivel no se puede dejar a medias: termínalo o abandónalo. Si cierras el juego, tienes 30 minutos para volver.</p>' : '<p class="note">Tu partida se guarda: al volver sigues donde te quedaste.</p>') : this.level.secret && this.opts.rachaRisk?.()?.isNew ? '<p class="note">Si sales del nivel secreto, se pierde este intento.</p>' : '<p class="note">Estás repitiendo un nivel: si sales, se pierde este intento.</p>')
        + (this.opts.saved ? '' : this.streakWarn()),
      buttons: this.pauseButtons(),
      cls: 'pause',
    });
  }

  // ---------- Modo dev (ver js/dev.js) ----------
  // Si sin comodines no sale (niveles que piden ayuda), lo intenta con hasta 3.
  solveHere() {
    for (let w = 0; w <= 3; w++) {
      const path = E.solve(this.level, this.st, w ? 60000 : 250000, w);
      if (path) return path;
    }
    return null;
  }

  devReveal(on) {
    this.boardEl.classList.toggle('reveal', on);
  }

  // Numera las cartas en el orden de una solución desde el estado actual.
  devSolution() {
    this.boardEl.querySelectorAll('.dev-num').forEach((e) => e.remove());
    const path = this.solveHere();
    if (!path) return toast('Sin solución desde aquí: deshaz algo');
    let k = 0;
    const wilds = path.filter((m) => m === 'wild').length;
    for (const m of path) if (m !== 'draw' && m !== 'wild') this.cards[m].el?.insertAdjacentHTML('beforeend', `<span class="dev-num">${++k}</span>`);
    toast(`Solución: ${k} jugadas, ${path.length - k - wilds} robos${wilds ? ` y ${wilds} comodín${wilds > 1 ? 'es' : ''}` : ''}`);
  }

  devStep() {
    if (this.done) return false;
    if (this.busy) return true; // animación en curso (barajeo o carta regalo): esperar

    const path = this.solveHere();
    if (!path) {
      toast('Sin solución desde aquí: deshaz algo');
      return false;
    }
    this.boardEl.querySelectorAll('.dev-num').forEach((e) => e.remove());
    if (path[0] === 'draw') this.draw();
    else if (path[0] === 'wild') {
      if (save.wild <= 0 && !this.opts.dev?.infinite) {
        toast('Aquí va un comodín y no tienes');
        return false;
      }
      this.useWild();
    } else this.play(this.cards[path[0]]);
    return true;
  }

  // ms: entre jugada y jugada (17 nov 2026, el usuario pidió otro más lento: 600). El lento además espera a que
  // terminen los efectos (jefe, premios, cartas que vuelan): algunos arrancan con retraso, así que pide dos revisiones
  // seguidas sin nada animándose (las que se repiten para siempre no cuentan), con tope de 8 s.
  async devAuto(ms = 220) {
    if (this.autoplay) return (this.autoplay = false);
    this.autoplay = true;
    const moving = () => this.busy || !!document.querySelector('.modal-back') || [this.el, document.body].some((el) => el.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity));
    const settle = async () => {
      const t0 = performance.now();
      for (let calm = 0; calm < 2 && performance.now() - t0 < 8000; ) {
        await wait(150);
        calm = moving() ? 0 : calm + 1;
      }
    };
    while (this.autoplay && !this.done && this.devStep()) {
      await wait(ms);
      if (ms > 220) await settle();
    }
    this.autoplay = false;
  }

  // Dev (13 nov 2026): la racha a 1 del siguiente premio, para probarlo con la siguiente jugada (la escoba en 30).
  devStreak() {
    const next = E.nextReward(this.st.streak, this.level.rewardStep ?? 1);
    if (!next) return;
    this.st = { ...E.cloneState(this.st), streak: next.at - 1 };
    this.refresh();
    this.showCombo();
    toast(`Racha ${next.at - 1}: la siguiente jugada da ${next.kind === 'broom' ? 'la escoba' : 'el premio'}`);
  }

  // Dev: la racha a 1 de la escoba (29; en el evento, 59).
  devBroom() {
    const step = this.level.rewardStep ?? 1;
    if (!step) return toast('Aquí no hay premios de racha');
    this.st = { ...E.cloneState(this.st), streak: 30 * step - 1 };
    this.refresh();
    this.showCombo();
    toast(`${icon('escoba')} Racha ${30 * step - 1}: la siguiente jugada trae la escoba`);
  }

  devWin() {
    this.st = { ...E.cloneState(this.st), rem: this.st.rem.map(() => true) };
    for (const c of this.cards) {
        c.removed = true;
      c.el?.remove();
      c.el = null;
    }
    this.refresh();
    this.win();
  }
}
