// Modo dev: probar niveles rápido sin jugarlos a mano.
// Se prende y apaga con los botones de pruebas de Ajustes (8 toques seguidos al título). Queda guardado en el navegador.
import { save, prefs, persist, backupOnce, restoreBackup, setDev, backupInfo } from './storage.js';
import { missions, missionDone, ACHIEVEMENTS, ACHIEVEMENT_TOP, achievementGot, achievementNeed, achievementsVisible } from './missions.js';
import { streakWin, streakLose, dailyStreak, nextGoal, col, daysToNextCol, ev, daysToNextEvent, evEnter, evWin, EVENT_PER_PLANET, EVENT_LEVELS, festival, festEnter, festWin, nextFestival, daysToNextFestival, daysToFestival, festShape, isOn, UNLOCK } from './events.js';
import { TIERS, generateLevel, hardHelp, scrollKind, festivalLevel, eventLevel, eventGroup, EVENT_WORLDS, packGroups, worldInfo, TOTAL_LEVELS, LEVELS_PER_WORLD, MECH_NAMES, MECHANICS, MECH_INTRO, SCROLL_FROM, EXTRA, extraDebut, tideFirst, holeFirst, doorsFirst, bandaFirst, rocksFirst, zeroFirst, orbitFirst, pongFirst, BOSS_ORDER, BOSS_NAMES, BOSS_KILL, bossExtra } from './levels.js';
import { playCasual, solve, initState, BOSS_EVERY, BOSS_FIRST, KRAKEN_TICKLE, KRAKEN_SLAM, WHALE_SPIT, MEDUSA_HOP, MEDUSA_CALM, medusaMax, CLOCK_FREEZE, CLOCK_SEAL, CLOCK_HIT, CLOCK_CARD, clockSeal, WIND_HOLD, WIND_HIT, HAND_BACK, HAND_HIT, HAND_DROP } from './engine.js';
import { openModal, toast, updateCoins, popGoal } from './ui.js';
import { openSlot, slotWhy, SLOT_PAY, SLOT_PAY_RICH, SLOT_EXTRA, SLOT_MONTH_DAYS } from './slot.js';
import { mulberry32 } from './rng.js';
import { FOE_ICON, ART } from './game.js';
import { icon, miniPlanet } from './art.js';
import { tableHTML, BIOMES, biomeKey } from './biomes.js';
import { peek } from './galaxy.js';
import { STATION_STYLES, PIECES as ST_PIECES, PIECE_COST, BUILD_PRIZES, built, styleOf, startBuild, stationPrize, buildBonus } from './station.js';
import { EVENTS, COLLECTIONS, FESTIVALS, festivalDays } from './events.js';
import { ITEMS, SECTIONS, owns, lockedUntil } from './shop.js';
import { PASS_MAX, SECRET_MAX, secretGoal, passGoal, passPrize, secretPrize, passCount, secretCount } from './passport.js';
import { meteor, nextShowers, metItems, MET_FROM, STAR_FROM, metPrizes, SHOWERS, NEW_RAINS } from './meteor.js';
import { BET_STEPS, BET_BOSS_FEE, BET_FEE, maxBet, RESCUE_WEEK, RESCUE_COINS, RESCUE_ITEMS, ticketCost, TICKET_PRICE, foeBeatPrize, RICH_OFF, richOff } from './economy.js';
import { crew, crewTotal, CREW_GOALS } from './crew.js';
import { race, raceOn, raceStart, raceWin, raceLose, RACE_STEPS, RACE_BOTS, RACE_WAIT, RACE_LOSE, racePrize, raceLosePrize, raceK } from './race.js';
import { KINDS, TREASURE, makeLot, makeCode, rewardName, lotText, usedHere, lotNonces } from './codes.js';
// Darte los exclusivos del pasaporte (kind 'pase') o de los secretos ('secreto'), sin cobrar sus premios.
function passGive(kind) {
  const list = SECTIONS.flatMap(({ k: sec }) => ITEMS[sec].filter((it) => it[kind]).map((it) => `${sec}:${it.k}`));
  list.forEach((key) => (save.owned[key] = 1));
  persist();
  toast(`Ya tienes los ${list.length} exclusivos ${kind === 'pase' ? 'del pasaporte' : 'de secretos'}`);
}
const GIFT_KIND_DEV = { avatar: 'Disfraz', ring: 'Marco', title: 'Título', back: 'Reverso', face: 'Caras', traveler: 'Viajero', space: 'Fondo', frame: 'Postal' };
// Icono de cada sección de la tienda (para el recuento).
const SEC_ICO = { avatar: 'disfraz', ring: 'star', title: 'crown', back: 'deck', face: 'face', traveler: 'rocket', space: 'planet', frame: 'album' };

export const dev = {
  get on() {
    return !!prefs.dev;
  },
  get infinite() {
    return !!prefs.devInfinite;
  },
};

// Dónde estaba la galería, para volver a la misma página y filtros al salir de un nivel.
// src: camino · eventos (del mes y festividades). open / evOpen: renglón abierto de cada uno ·
// all: el camino entero por páginas (desde start) · rows: lo que ya encontró cada renglón del camino.
export const gallery = { start: 0, active: false, src: 'camino', year: null, grp: null, open: null, evOpen: null, all: false, rows: {} };

// Evento o festividad (traen k): su número dentro del evento; si no, mundo y nivel.
const label = (L) => (L.k != null ? `Nivel ${L.k + 1} de ${L.fest ? 'la festividad' : 'el evento del mes'}` : `#${L.g + 1} · Mundo ${Math.floor(L.g / LEVELS_PER_WORLD) + 1} · Nivel ${(L.g % LEVELS_PER_WORLD) + 1}`);

function askLevel(current) {
  const v = prompt(`Ir a nivel (1-${TOTAL_LEVELS}). También vale "mundo-nivel", ej. 12-3`, String(current + 1));
  if (!v) return null;
  const m = v.match(/^(\d+)\s*-\s*(\d+)$/);
  const g = m ? (+m[1] - 1) * LEVELS_PER_WORLD + (+m[2] - 1) : +v - 1;
  return Number.isInteger(g) && g >= 0 && g < TOTAL_LEVELS ? g : null;
}

export function casualRate(level, tries = 60) {
  const r = mulberry32(level.g + 1);
  let w = 0;
  for (let i = 0; i < tries; i++) w += playCasual(level, r);
  return Math.round((w / tries) * 100);
}

// ---------- Barra dentro de la partida ----------
// Iconos de la barra dev (trazo blanco, para que se lean sobre la mesa).
const DSV = (d) => `<svg class="db-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DI = {
  grid: DSV('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>'),
  prev: DSV('<path d="M15 5l-7 7 7 7"/>'),
  next: DSV('<path d="M9 5l7 7-7 7"/>'),
  eye: DSV('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  flag: DSV('<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>'),
  step: DSV('<path d="M6 5l9 7-9 7z"/><path d="M18.5 5v14"/>'),
  play: DSV('<path d="M7 4.5l12 7.5-12 7.5z"/>'),
  trophy: DSV('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3M8 20h8"/>'),
  info: DSV('<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.1"/>'),
};
export function attachDevBar(game, { go, toGallery }) {
  const g = game.level.g;
  const bar = document.createElement('div');
  bar.className = 'dev-bar';
  // Botón DEV flotante (siempre a la vista, no quita lugar al tablero) que abre el menú como uno de hamburguesa.
  // Tres grupos: ir (galería y niveles), probar (ver, solución, paso, resolver, ganar) e Info. Iconos de trazo, sin emojis.
  const L = game.level;
  // Evento o festividad (traen k): su número dentro del evento; si no, mundo y nivel.
  const set = L.k != null, num = set ? L.k + 1 : g + 1;
  const where = set ? (L.fest ? 'festividad' : 'evento del mes') : `M${Math.floor(g / LEVELS_PER_WORLD) + 1} · N${(g % LEVELS_PER_WORLD) + 1}`;
  const btn = (d, ico, txt, extra = '') => `<button data-d="${d}" ${extra}>${DI[ico]}${txt ? `<span>${txt}</span>` : ''}</button>`;
  bar.innerHTML = `
    <button class="db-fab" data-d="menu" aria-label="Menú dev" aria-expanded="false">DEV</button>
    <div class="db-menu">
    <div class="db-grp">${btn('gal', 'grid', 'Galería')}</div>
    <div class="db-grp db-nav">${btn('prev', 'prev', '', `aria-label="Nivel anterior" ${g === 0 ? 'disabled' : ''}`)}<button data-d="goto" class="db-lvl" title="Ir a nivel"><b>#${num}</b><small>${where}${L.tier ? ` · ${TIERS[L.tier].name.toLowerCase()}` : ''}</small></button>${btn('next', 'next', '', `aria-label="Nivel siguiente" ${g >= TOTAL_LEVELS - 1 ? 'disabled' : ''}`)}</div>
    <div class="db-grp">${btn('reveal', 'eye', 'Ver todo')}${btn('sol', 'flag', 'Solución')}${btn('step', 'step', 'Paso')}${btn('auto', 'play', 'Resolver')}${btn('slow', 'play', 'Resolver lento')}${btn('win', 'trophy', 'Ganar')}${btn('streak', 'next', 'Premio de racha')}${btn('broom', 'next', 'A 1 de la escoba')}</div>
    <div class="db-grp">${btn('info', 'info', 'Info')}</div>
    </div>`;
  const open = (on) => {
    bar.classList.toggle('open', on);
    bar.querySelector('.db-fab').setAttribute('aria-expanded', on);
  };
  // Tocar fuera lo cierra (lo de adentro lo deja abierto: Paso o Ver todo se usan varias veces seguidas).
  const outside = (e) => {
    if (!bar.isConnected) return document.removeEventListener('pointerdown', outside, true);
    if (!bar.contains(e.target)) open(false);
  };
  document.addEventListener('pointerdown', outside, true);
  let reveal = false;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    const act = {
      menu: () => open(!bar.classList.contains('open')),
      gal: () => toGallery(),
      prev: () => go(g - 1),
      next: () => go(g + 1),
      goto: () => {
        const n = askLevel(g);
        if (n != null) go(n);
      },
      reveal: () => {
        reveal = !reveal;
        b.classList.toggle('on', reveal);
        game.devReveal(reveal);
      },
      sol: () => game.devSolution(),
      step: () => game.devStep(),
      auto: () => {
        b.classList.toggle('on', !game.autoplay);
        game.devAuto().then(() => b.classList.remove('on'));
      },
      // A la mitad de velocidad.
      slow: () => {
        b.classList.toggle('on', !game.autoplay);
        game.devAuto(600).then(() => b.classList.remove('on'));
      },
      win: () => game.devWin(),
      streak: () => game.devStreak(),
      broom: () => game.devBroom(),
      info: () => showInfo(game.level),
    };
    act[b.dataset.d]?.();
  });
  game.el.append(bar);
}

function showInfo(L) {
  const t0 = performance.now();
  let solution = null, w = 0;
  for (; w <= 3 && !solution; w++) solution = solve(L, initState(L), w ? 60000 : 250000, w);
  w--;
  const ms = Math.round(performance.now() - t0);
  const free = L.cards.filter((c) => !c.coveredBy.length).length;
  const rows = [
    ['Nivel', `${label(L)}${L.boss ? ' · JEFE' : ''}`],
    ['Forma', `${tplName(L)} (${L.groups.length} grupo${L.groups.length > 1 ? 's' : ''})`],
    ['Dificultad d', L.d.toFixed(2)],
    ['Cartas tablero', `${L.cards.length} (${free} libres al inicio)`],
    ['Mazo', `${L.stock.length} = ${L.meta.chains - 1} inicios de cadena + ${L.meta.decoys} señuelos + ${L.meta.spares} sobrantes`],
    ['Mecánicas', L.meta.mechs.length ? L.meta.mechs.map((m) => MECH_NAMES[m]).join(', ') : 'ninguna'],
    ['Candados', L.meta.locks],
    ['Carta regalo', L.meta.pack ? `+${L.meta.pack} cartas al mazo` : 'no'],
    ...(L.tier ? [['Nivel duro', `${TIERS[L.tier].name} (bot meta ${TIERS[L.tier].aim}%) · 3★ si te quedan ${L.stars[1]} en el mazo, 2★ con ${L.stars[0]}`]] : []),
    ['Bot casual gana', ((p) => `${p}% · ${rateTag(L, p)}`)(casualRate(L))],
    ['Solucionador', solution ? `resuelve en ${solution.length} pasos${w ? ` con ${w} comodín${w > 1 ? 'es' : ''}` : ''} (${ms} ms)` : `no encontró (${ms} ms)`],
  ];
  openModal({
    title: 'Info del nivel',
    body: `<ul class="summary dev-info">${rows.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('')}</ul>`,
    buttons: [{ label: 'Cerrar', cls: 'ghost' }],
  });
}

// ---------- Galería: muchos niveles de un vistazo ----------
const PAGE = 24;
// Tableros y piezas en el orden en que salen en el camino, con el nivel donde aparecen por primera vez
// (medido recorriendo los 5,200; si cambia el generador, volver a medir).
const TEMPLATES = [['pyramid', 1], ['peaks', 2], ['clusters', 3], ['star', 10], ['layers', 12], ['wall', 19], ['towers', 23], ['butterfly', 33], ['diamond', 34], ['spiral', 35], ['mesa', 40], ['heart', 42], ['gravedad', 70], ['scatter', 71], ['nebulosa', 100], ['invPyramid', 148], ['hourglass', 169], ['cohete', 651]];
// Fase 7: piezas nuevas (solo salen en niveles sin ayudas) y respiros.
// Iconos chiquitos de las mesas especiales (para el recuento).
const SV = (b) => `<svg class="ico" viewBox="0 0 32 32" fill="none" stroke="#2a1f5c" stroke-width="2" stroke-linejoin="round">${b}</svg>`;
const TABLE_ICONS = {
  mesa: SV('<rect x="3" y="9" width="20" height="16" rx="3" fill="#3fa0a8"/><rect x="21" y="6" width="8" height="22" rx="4" fill="#6fc6cc"/><path d="M25 9v16" stroke-width="1.4"/>'),
  gravedad: SV('<rect x="4" y="3" width="10" height="26" rx="3" fill="#c9bff0"/><rect x="18" y="3" width="10" height="26" rx="3" fill="#c9bff0"/><rect x="5.5" y="17" width="7" height="10" rx="1.6" fill="#fff"/><rect x="19.5" y="17" width="7" height="10" rx="1.6" fill="#fff"/><path d="M9 7v6l-2-2M9 13l2-2M23 7v6l-2-2M23 13l2-2" stroke-width="1.6" stroke-linecap="round"/>'),
  hangar: SV('<rect x="3" y="5" width="18" height="22" rx="3" fill="#43378e"/><rect x="6" y="15" width="5" height="8" rx="1.2" fill="#fff"/><rect x="13" y="15" width="5" height="8" rx="1.2" fill="#fff"/><rect x="21" y="3" width="9" height="26" rx="2" fill="#9aa3c7"/><path d="M21 7h9M21 25h9" stroke="#ffd54a" stroke-width="3"/>'),
  bitacora: SV('<rect x="5" y="4" width="22" height="25" rx="2.5" fill="#1d2a62"/><path d="M5 9h22" stroke="#9ff3ff" stroke-width="1.6"/><rect x="11" y="13" width="10" height="12" rx="3" fill="#fff" stroke="#9aa3c7" stroke-width="2.4"/>'),
  portal: SV('<path d="M16 1v6" stroke-width="2"/><rect x="10" y="6" width="12" height="6" rx="2" fill="#ffc83d"/><path d="M13 12q-5 4-3 10M19 12q5 4 3 10" stroke="#c9d0ea" stroke-width="3" stroke-linecap="round"/><rect x="11" y="18" width="10" height="12" rx="2" fill="#fff"/>'),
  voltea: SV('<rect x="5" y="4" width="22" height="24" rx="9" fill="#5b4bb8"/><rect x="10" y="9" width="5" height="7" rx="1.2" fill="#fff"/><rect x="17" y="16" width="5" height="7" rx="1.2" fill="#fff"/><path d="M27 9a12 12 0 0 1-4 15" stroke="#ffd54a" stroke-width="2.4" stroke-linecap="round"/>'),
  cohete: SV('<path d="M16 2c5 4 7 10 7 16v6H9v-6c0-6 2-12 7-16z" fill="#e9eef7"/><path d="M9 17h14M9 11h14" stroke-width="1.6"/><path d="M9 19l-5 7h5zM23 19l5 7h-5z" fill="#e0496b"/><path d="M12 25l4 6 4-6z" fill="#ffb347"/>'),
  nebulosa: SV('<circle cx="16" cy="16" r="13" fill="#8a5cf0"/><path d="M16 16c0-3 4-3 4 0s-3 6-7 5-6-5-4-9 8-6 12-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'),
  // Mesas sobre un tablero normal (8 nov 2026: faltaban en el recuento y en los filtros).
  banda: SV('<rect x="3" y="11" width="26" height="11" rx="3" fill="#5d5a7a"/><rect x="9" y="8" width="6" height="9" rx="1.4" fill="#fff"/><rect x="17" y="8" width="6" height="9" rx="1.4" fill="#fff"/><rect x="1" y="7" width="5" height="18" rx="2" fill="#ffb066"/><rect x="26" y="7" width="5" height="18" rx="2" fill="#ffb066"/>'),
  puertas: SV('<rect x="5" y="4" width="22" height="25" rx="3" fill="#b5763f"/><path d="M16 4v25" stroke-width="1.6"/><circle cx="13" cy="17" r="1.6" fill="#2a1f5c"/><circle cx="19" cy="17" r="1.6" fill="#2a1f5c"/>'),
  hoyo: SV('<circle cx="16" cy="16" r="13" fill="#8a5cf0"/><circle cx="16" cy="16" r="9" fill="#ff8a3d"/><circle cx="16" cy="16" r="5.5" fill="#05030f"/>'),
  rocas: SV('<path d="M8 8l8-3 7 5 1 8-5 6-9 1-5-6z" fill="#a99bbd"/><circle cx="12" cy="13" r="2.4" fill="#7a6c94"/><circle cx="18" cy="18" r="1.8" fill="#7a6c94"/><path d="M25 5l3-2M27 10l3 0" stroke-width="1.8" stroke-linecap="round"/>'),
  // 17 nov 2026: cartas que se mueven.
  zero: SV('<rect x="4" y="12" width="10" height="14" rx="2" fill="#fff" transform="rotate(-10 9 19)"/><rect x="16" y="5" width="10" height="14" rx="2" fill="#fff" transform="rotate(8 21 12)"/><path d="M6 6l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM27 24l.8 1.6 1.6.8-1.6.8-.8 1.6-.8-1.6-1.6-.8 1.6-.8z" fill="#9fe6ff" stroke-width="1"/>'),
  orbit: SV('<ellipse cx="16" cy="17" rx="13" ry="5" stroke-dasharray="2 2"/><circle cx="16" cy="16" r="5" fill="#ffc23a"/><circle cx="27" cy="17" r="4" fill="#ff8aa6"/><circle cx="6" cy="15" r="3" fill="#7fd8ff"/>'),
  // Cartas al vuelo (20 nov 2026, antes tubos): una carta y flechas que llegan de los cuatro lados.
  tubos: SV('<rect x="11" y="9" width="10" height="14" rx="2" fill="#fff"/><path d="M16 1v5M13.5 4l2.5 2.5L18.5 4M16 31v-5M13.5 28l2.5-2.5 2.5 2.5M1 16h6M4.5 13.5L7 16l-2.5 2.5M31 16h-6M27.5 13.5L25 16l2.5 2.5" stroke="#ffc83d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  // Meteoro fugaz (19 nov 2026, antes ping-pong): piedra con su cola de fuego.
  pong: SV('<path d="M17 7C11 11 6 18 3 29c10-3 16-8 20-15z" fill="#ff8a3d"/><path d="M16 12c-4 3-7 7-9 12 5-2 9-5 11-9z" fill="#ffd54a" stroke="none"/><circle cx="21" cy="11" r="7" fill="#a07a5c"/><circle cx="23" cy="9" r="1.8" fill="#7d5a40" stroke="none"/><circle cx="19" cy="14" r="1.4" fill="#7d5a40" stroke="none"/>'),
  marea: SV('<rect x="5" y="3" width="22" height="26" rx="3" fill="#fff6e6"/><path d="M5 18c4-3 7 3 11 0s7 3 11 0v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#4aa8de"/>'),
};
export const tableIcon = (t) => TABLE_ICONS[t] || '';
const RAIN_NOTE = { comet: '1 vez por semana, 20 minutos sin aviso: jugar no gasta boletos y cada victoria da 1 boleto más.', aurora: '1 vez por semana, 20 minutos sin aviso y solo con colección abierta: fichas ×2 y hasta 2 premios.', crystal: '1 vez cada dos semanas, 10 minutos sin aviso: cada nivel ganado puede dar una ayuda al azar (3★ 70%, 2★ 47%, 1★ 23%; el jugador no lo ve).' };
const SCROLL_NAMES = { cohete: 'cohete', mesa: 'mesa enrollada', gravedad: 'gravedad', nebulosa: 'nebulosa', voltea: 'mesa que se voltea', hangar: 'hangar', bitacora: 'bitácora', portal: 'grúa de feria', tubos: 'cartas al vuelo' };
// Mesas que van sobre un tablero normal (no son tira): se filtran por su bandera del nivel.
// Mesas que son gravedad por dentro (13 nov 2026): se filtran por su bandera.
const colKind = (L) => (L.flip ? 'voltea' : L.portal ? 'portal' : L.hangar ? 'hangar' : L.tubes ? 'tubos' : null);
const COL_TABLES = [['hangar', 'Hangar', SCROLL_FROM.hangar + 1], ['bitacora', 'Bitácora', SCROLL_FROM.bitacora + 1], ['portal', 'Grúa de feria', SCROLL_FROM.portal + 1], ['voltea', 'Mesa que se voltea', SCROLL_FROM.voltea + 1], ['tubos', 'Cartas al vuelo', SCROLL_FROM.tubos + 1]];
const OVERLAY_TABLES = [['marea', 'Marea', tideFirst() + 1, (L) => !!L.tide], ['hoyo', 'Agujero negro', holeFirst() + 1, (L) => !!L.hole], ['puertas', 'Puertas', doorsFirst() + 1, (L) => !!L.doors], ['banda', 'Banda transportadora', bandaFirst() + 1, (L) => !!L.belt], ['rocas', 'Asteroides', rocksFirst() + 1, (L) => !!L.rocks], ['zero', 'Gravedad cero', zeroFirst() + 1, (L) => !!L.zero], ['orbit', 'Planetas en órbita', orbitFirst() + 1, (L) => !!L.orbit], ['pong', 'Meteoro fugaz', pongFirst() + 1, (L) => !!L.pong]];
const PIECES = [['steps', 3], ['cross', 3], ['crown', 8], ['rosette', 13], ['sandwich', 16], ['tiltFan', 21]];
// Nombres en español de formas y piezas (galería e Info).
const TPL_NAMES = { cohete: 'Cohete', pyramid: 'Pirámide', peaks: 'Picos', clusters: 'Grupitos', star: 'Estrella', layers: 'Capas', wall: 'Muro', towers: 'Torres', butterfly: 'Mariposa', diamond: 'Diamante', spiral: 'Espiral', mesa: 'Mesa enrollada', heart: 'Corazón', gravedad: 'Gravedad', scatter: 'Dispersas', nebulosa: 'Nebulosa', invPyramid: 'Pirámide invertida', hourglass: 'Reloj de arena', bitacora: 'Bitácora' };
const PIECE_NAMES = { steps: 'escalerita', cross: 'cruz', crown: 'corona', rosette: 'roseta', sandwich: 'sándwich', tiltFan: 'abanico inclinado' };
// Filtro de tablero, en grupos: formas, mesas especiales y piezas (cada una con el nivel donde sale primero).
const TPL_GROUPS = [
  ['Formas', [...TEMPLATES.filter(([t]) => !SCROLL_NAMES[t]).map(([t, n]) => [t, `${TPL_NAMES[t]} · ${n}`]), ['respiros', 'Respiros · 12']]],
  ['Mesas especiales', [...TEMPLATES.filter(([t]) => SCROLL_NAMES[t]).map(([t, n]) => [t, `${TPL_NAMES[t]} · ${n}`]), ...COL_TABLES.map(([k, name, n]) => [`cv:${k}`, `${name} · ${n}`]), ...OVERLAY_TABLES.map(([k, name, n]) => [`ov:${k}`, `${name} · ${n}`])]],
  ['Piezas', PIECES.map(([k, n]) => [`pz:${k}`, `${PIECE_NAMES[k]} · ${n}`])],
];
// Cartas en el orden en que salen (nivel de estreno: el primero de su mundo; cometa y turbo, el primero normal).
const mechDebut = (m) => (EXTRA.includes(m) ? extraDebut(m) : MECH_INTRO[m] * LEVELS_PER_WORLD) + 1;
const MECH_ORDER = MECHANICS.slice().sort((a, b) => mechDebut(a) - mechDebut(b));
const okTpl = (L, t) => t === 'todas' || (t === 'respiros' ? !!L.respite : t.startsWith('pz:') ? !!L.pieces?.includes(t.slice(3)) : t.startsWith('ov:') ? OVERLAY_TABLES.find(([k]) => k === t.slice(3))[3](L) : t.startsWith('cv:') ? (t === 'cv:bitacora' ? !!L.sheets : colKind(L) === t.slice(3)) : t === 'gravedad' ? L.template === t && !colKind(L) : L.template === t);
// Mesas del nivel para las etiquetas de la galería (20 nov 2026, el usuario: «unos están mal y otros no tienen»): la de
// tira o columnas y las que van sobre un tablero normal.
const TABLE_TAGS = { mesa: 'Mesa enrollada', gravedad: 'Gravedad', nebulosa: 'Nebulosa', cohete: 'Cohete', bitacora: 'Bitácora', voltea: 'Se voltea', portal: 'Grúa', hangar: 'Hangar', tubos: 'Cartas al vuelo', ...Object.fromEntries(OVERLAY_TABLES.map(([k, name]) => [k, name])) };
const tableKeys = (L) => [colKind(L) || (L.sheets ? 'bitacora' : L.rocket ? 'cohete' : L.scroll), ...OVERLAY_TABLES.filter(([, , , ok]) => ok(L)).map(([k]) => k)].filter(Boolean);
const tplName = (L) => (colKind(L) ? TABLE_TAGS[colKind(L)] : TPL_NAMES[L.template] || L.template) + (L.pieces ? ` + ${L.pieces.map((k) => PIECE_NAMES[k] || k).join(', ')}` : '');
// Etiqueta según el % del bot casual: fácil ≥75, medio ≥50, difícil ≥25, muy difícil ≥14, extremo ≥6 y demasiado
// extremo (los niveles duros del camino buscan 18, 10 y 3%, ver TIERS).
export const rateTag = (L, p) => (p >= 75 ? 'fácil' : p >= 50 ? 'medio' : p >= 25 ? 'difícil' : p >= 14 ? 'muy difícil' : p >= 6 ? 'extremo' : 'demasiado extremo');
// Color de la dificultad en la tarjeta (mismo corte que rateTag).
const rateCls = (L, p) => (p >= 75 ? 'r-easy' : p >= 50 ? 'r-mid' : p >= 25 ? 'r-hard' : 'r-max');

function preview(L, W = 150, H = 104) {
  const { u, bw, bh, offsets } = packGroups(L.groups, W - 8, H - 8, 0.7, 26);
  const ox = (W - bw * u) / 2;
  const oy = (H - bh * u) / 2;
  const hue = worldInfo(L.world).hue;
  return L.cards
    .map((c) => {
      const o = offsets[c.group];
      const cls = ['m', c.coveredBy.length ? '' : 'free', c.lock != null ? 'lock' : '', c.key != null ? 'key' : '', c.pack ? 'pack' : '', c.ice ? 'ice' : '', c.bomb ? 'bomb' : '', c.live ? 'live' : '', c.comet ? 'comet' : '', c.turbo ? 'turbo' : '', c.alt != null ? 'alt' : '', c.half != null ? 'ticket' : '', c.arrow ? 'arrow' : '', c.curtain != null ? 'curtain' : ''].join(' ');
      return `<i class="${cls}" style="left:${ox + (o.x + c.x) * u}px;top:${oy + (o.y + c.y) * u}px;width:${u}px;height:${u * 1.4}px;rotate:${c.rot}deg;z-index:${c.z};--hue:${hue}"></i>`;
    })
    .join('');
}

// Galería del camino por renglones (16 nov 2026, pedido del usuario: los filtros «comienzan a chafear» y la página se
// trababa armando cientos de niveles seguidos). Cada renglón (tablero, mesa, pieza, carta, dificultad, jefes) dice
// desde qué nivel sale; al abrirlo, sus niveles salen de poco en poco (unos milisegundos por cuadro, sin trabar) y
// «Ver más» busca los siguientes. key: id del renglón · from: nivel (0-based) donde empieza a buscar · ok: si el nivel
// entra · step: siguiente nivel a revisar.
const debutOf = (label) => Math.max(0, (+String(label).split('· ').pop().replace(/\D/g, '') || 1) - 1);
// 16 nov 2026 (el usuario): primero mesas, cartas especiales y jefes; luego lo demás. Cada sección sale cerrada y
// todo va por orden de aparición (la mesa, con el nivel de su estreno en el calendario).
const tableDebut = (k) => (SCROLL_FROM[k] != null ? SCROLL_FROM[k] : null);
const ROW_GROUPS = () => [
  ['Mesas especiales', TPL_GROUPS[1][1].map(([k, t]) => {
    const sk = k.replace(/^(cv|ov):/, ''), d = tableDebut(sk);
    return { key: k, name: t.split(' · ')[0], ico: tableIcon(sk), from: d ?? debutOf(t), ok: (L) => okTpl(L, k), pre: SCROLL_NAMES[sk] && sk !== 'gravedad' ? (g) => scrollKind(g) === sk : null };
  }).sort((a, b) => a.from - b.from)],
  ['Cartas especiales', MECH_ORDER.map((m) => ({ key: `m:${m}`, name: MECH_NAMES[m], ico: `<span class="dmc">${ART.mechCard(m)}</span>`, from: mechDebut(m) - 1, ok: (L) => L.meta.mechs.includes(m) }))],
  ['Jefes', [
    { key: 'boss', name: 'Nivel final de cada mundo', ico: icon('trophy'), from: LEVELS_PER_WORLD - 1, ok: (L) => !!L.boss, step: (g) => g + LEVELS_PER_WORLD },
    // 16 nov 2026 (el usuario): un renglón por jefe de constelación, con su dibujo (se turnan cada 100 niveles).
    ...BOSS_ORDER.map((k, i) => ({ key: `foe:${k}`, name: BOSS_NAMES[k], ico: `<span class="rd-foe">${FOE_ICON[k]()}</span>`, from: (i + 1) * 10 * LEVELS_PER_WORLD - 1, ok: (L) => L.foe?.kind === k, step: (g) => g + BOSS_ORDER.length * 10 * LEVELS_PER_WORLD })),
  ]],
  ['Formas', TPL_GROUPS[0][1].map(([k, t]) => ({ key: k, name: t.split(' · ')[0], from: debutOf(t), ok: (L) => okTpl(L, k) })).sort((a, b) => a.from - b.from)],
  ['Piezas', TPL_GROUPS[2][1].map(([k, t]) => ({ key: k, name: t.split(' · ')[0], from: debutOf(t), ok: (L) => okTpl(L, k) })).sort((a, b) => a.from - b.from)],
  ['Dificultad', [2, 3, 4].map((i) => ({ key: `h:${i}`, name: TIERS[i].name, from: 0, ok: (L) => L.tier === i, pre: (g) => hardHelp(g) + 1 === i }))],
];
const ROW_WANT = 12;

const MONTHS_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// Grupos de mundos del evento y las festividades (sus niveles cambian según las cartas que ya conoce el jugador).
const GRP_NAMES = EVENT_WORLDS.map((w, i) => (i ? `Mundos ${w + 1}${EVENT_WORLDS[i + 1] ? `-${EVENT_WORLDS[i + 1]}` : ' en adelante'}` : `Mundos 1-${EVENT_WORLDS[1]}`));

export function galleryScreen({ onPlay, onPlayLevel, onBack }) {
  const st = gallery;
  st.secs ??= [];
  if (st.src !== 'camino') st.src = 'eventos';
  const now = new Date().getFullYear();
  const evs = Object.entries(EVENTS).filter(([, e]) => e.ready).map(([m, e]) => [+m, e]).sort((a, b) => a[0] - b[0]);
  st.year ??= now;
  st.grp ??= eventGroup(save.open || 0);
  const festDays = () => festivalDays(st.year, true);
  const el = document.createElement('div');
  el.className = 'screen gallery';
  // 16 nov 2026 (el usuario: «actualiza filtros de eventos, podrías juntarlos»): el mes y las festividades
  // van juntos en Eventos, por renglones como el camino.
  const SRCS = [['camino', 'Camino'], ['eventos', 'Eventos']];
  const hardN = [...Array(TOTAL_LEVELS).keys()].filter((g) => hardHelp(g)).length;
  const fmt = (n) => n.toLocaleString('es-MX');
  const opt = (v, t, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${t}</option>`;
  const pick = (k, title, opts) => `<label><small>${title}</small><select data-g="${k}">${opts}</select></label>`;
  // Renglones de Eventos. Los del mes y las festividades arman su lista completa (set: se juega el tablero tal cual,
  // por planeta).
  const evGroups = () => [
    ['Eventos del mes', evs.map(([m, e]) => ({ key: `ev:${m}`, name: e.name, ico: icon(e.ico), sub: MONTHS_C[m], set: () => ({ look: { ico: e.ico, table: e.key }, planets: e.planets, n: EVENT_LEVELS, make: (k) => eventLevel(st.year * 12 + m, k, EVENT_WORLDS[st.grp]) }) }))],
    ['Festividades', festDays().map(({ f, day }) => {
      const d = new Date(day * 864e5), { N, L } = festShape(f);
      return { key: `fi:${f.key}`, name: f.name, ico: icon(f.ico), sub: `${d.getUTCDate()} ${MONTHS_C[d.getUTCMonth()]}`, set: () => ({ look: { ico: f.ico, table: f.key }, planets: f.planets || [], n: L, make: (k) => festivalLevel(day, k, EVENT_WORLDS[st.grp], N) }) };
    })],
  ];
  const groups = () => (st.src === 'camino' ? ROW_GROUPS() : evGroups());
  // El renglón abierto, uno por fuente.
  const OPEN = () => (st.src === 'camino' ? 'open' : 'evOpen');

  function controls() {
    const seg = `<div class="g-seg">${SRCS.map(([k, t]) => `<button data-src="${k}" class="${st.src === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    if (st.src === 'camino') {
      el.querySelector('.g-filters').innerHTML = `${seg}
      <p class="g-what">Los ${fmt(TOTAL_LEVELS)} niveles del mapa (${fmt(hardN)} duros: muy difícil, extremo y demasiado extremo; se ganan sin ayudas con el camino acertado). No cambian con el año.</p>
      <button class="g-all" data-g="all">${st.all ? `${icon('prev')}Por renglones` : `${icon('cards')}Todos los niveles, en orden`}</button>`;
      return;
    }
    const years = [...Array(6).keys()].map((i) => now - 1 + i);
    el.querySelector('.g-filters').innerHTML = `${seg}
      <div class="g-pick g-source">${pick('year', 'Año', years.map((y) => opt(y, y, st.year)).join(''))}${pick('grp', 'Jugador en', GRP_NAMES.map((n, i) => opt(i, n, st.grp)).join(''))}</div>
      <p class="g-what">Los del mes tienen la misma forma todos los años (con el año solo cambian los números). Las festividades se arman con su fecha: cada año otros tableros. Los dos cambian con el grupo de mundos del jugador.</p>`;
  }
  el.innerHTML = `
    <header class="top">
      <button class="icon-btn" data-g="back" aria-label="Volver">${icon('close')}</button>
      <b>Galería de niveles</b>
      <button class="g-jump" data-g="goto" title="Ir a un nivel del camino">${icon('next')}<span>Ir a…</span></button>
    </header>
    <div class="g-filters"></div>
    <div class="g-grid"></div>
    <nav class="g-pager"><button data-g="prev" aria-label="Anteriores">${icon('prev')}</button><span class="g-range"></span><button data-g="next" aria-label="Siguientes">${icon('next')}</button></nav>`;
  const grid = el.querySelector('.g-grid');

  // Tarjeta: el tablero grande con su número y lo que lo distingue encima; abajo forma, cartas y dificultad.
  // pickI: índice en la lista del mes/día (se juega el tablero tal cual); si no, el id del nivel.
  const tile = (L, pickI) => {
    const badges = [L.boss && `<i class="gb gb-boss">${icon(L.foe ? 'crown' : 'trophy')}${L.foe ? 'Jefe' : 'Final'}</i>`, L.tier && `<i class="gb gb-tier gb-t${L.tier}">${TIERS[L.tier].name}</i>`, L.respite && '<i class="gb gb-rest">Respiro</i>', ...tableKeys(L).map((k) => `<i class="gb gb-mesa">${tableIcon(k)}${TABLE_TAGS[k]}</i>`)].filter(Boolean).join('');
    const inSet = pickI != null;
    const num = inSet ? L.k + 1 : L.g + 1;
    const where = inSet ? `Nivel ${L.k + 1}` : `Mundo ${Math.floor(L.g / LEVELS_PER_WORLD) + 1} · nivel ${(L.g % LEVELS_PER_WORLD) + 1}`;
    return `<button class="tile" ${inSet ? `data-pick="${pickI}"` : `data-play="${L.g}"`}>
      <div class="g-pv"><div class="pv">${preview(L)}</div><b class="g-num">${num}</b><div class="g-badges">${badges}</div></div>
      <div class="g-where">${where}</div>
      <div class="g-shape">${tplName(L)}</div>
      <div class="g-stats"><span>${L.cards.length} cartas</span><span>mazo ${L.stock.length}</span><span>d ${L.d.toFixed(2)}</span></div>
      <div class="g-mechs">${L.meta.mechs.map((m) => `<i class="tag m-${m}">${MECH_NAMES[m]}</i>`).join('')}</div>
      <div class="g-rate" data-rate="${inSet ? `p${pickI}` : L.g}"><i></i><span>bot …</span></div>
    </button>`;
  };
  // El % del bot, después y de uno en uno (list: [nivel, data-rate]; se corta si cambias de renglón o de pantalla).
  const rateAll = (list, box, my) => {
    const next = () => {
      const it = list.shift();
      if (!it || (my != null && my !== scanId) || !el.isConnected) return;
      const b = box.querySelector(`[data-rate="${it[1]}"]`);
      if (b) {
        const p = casualRate(it[0], 40);
        b.className = `g-rate ${rateCls(it[0], p)}`;
        b.querySelector('i').style.width = `${p}%`;
        b.querySelector('span').textContent = `bot ${p}% · ${rateTag(it[0], p)}`;
      }
      setTimeout(next, 0);
    };
    setTimeout(next, 30);
  };
  let set = null; // lo del evento o festividad abierto (sus niveles se juegan tal cual)
  // Los renglones. El abierto busca sus niveles en pedacitos (rowScan) y guarda lo encontrado (st.rows), para que al
  // volver de jugar uno siga ahí.
  let scanId = 0;
  function renderRows() {
    controls();
    el.querySelector('.g-pager').hidden = true;
    grid.classList.add('g-list');
    const open = st[OPEN()];
    grid.innerHTML = groups().map(([h, rows]) => `<button class="g-rsec${st.secs.includes(h) ? ' open' : ''}" data-sec="${h}"><span class="dchev">${icon('chev')}</span>${h}<small>${rows.length}</small></button><div class="g-secb"${st.secs.includes(h) ? '' : ' hidden'}>${rows.map((r) => `<section class="g-row${open === r.key ? ' open' : ''}" data-rowk="${r.key}">
      <button class="g-rh" data-row="${r.key}">${r.ico ? `<span class="g-ri">${r.ico}</span>` : ''}<b>${r.name}</b><small>${r.sub || (r.from ? `desde el ${fmt(r.from + 1)}` : '')}</small><span class="dchev">${icon('chev')}</span></button>
      <div class="g-rb"></div></section>`).join('')}</div>`).join('');
    if (open) rowScan(open, false);
  }
  function rowScan(key, more) {
    const row = groups().flatMap(([, rs]) => rs).find((r) => r.key === key), box = grid.querySelector(`[data-rowk="${key}"] .g-rb`);
    if (!row || !box) return;
    if (row.set) return setScan(row, box);
    const end = TOTAL_LEVELS, id = (g) => g;
    const rs = (st.rows[key] ??= { g: row.from, ids: [], want: ROW_WANT });
    if (more) rs.want = rs.ids.length + ROW_WANT;
    const my = ++scanId, step = row.step || ((g) => g + 1);
    box.innerHTML = `<div class="g-grid g-in"></div><p class="g-rstat"></p>`;
    const inner = box.querySelector('.g-in'), stat = box.querySelector('.g-rstat');
    const rates = [];
    const add = (L) => (inner.insertAdjacentHTML('beforeend', tile(L)), rates.push([L, L.g]));
    // Lo que ya se había encontrado (también de poco en poco: armar un nivel puede tardar).
    let k = 0;
    const tick = () => {
      if (my !== scanId || !el.isConnected) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 12) {
        if (k < rs.ids.length) add(generateLevel(rs.ids[k++]));
        else if (rs.ids.length < rs.want && rs.g < end) {
          if (row.pre && !row.pre(rs.g)) {
            rs.g = step(rs.g);
            continue;
          }
          const L = generateLevel(id(rs.g));
          if (row.ok(L)) (rs.ids.push(id(rs.g)), k++, add(L));
          rs.g = step(rs.g);
        } else break;
      }
      const done = rs.g >= end, full = k >= rs.ids.length && rs.ids.length >= rs.want;
      stat.innerHTML = full || done
        ? `${rs.ids.length ? '' : 'No sale en el camino. '}${done ? 'Ya no hay más.' : `<button class="g-more" data-more="${key}">Ver ${ROW_WANT} más</button>`}`
        : `Buscando… nivel ${fmt(Math.min(rs.g, end))} · ${rs.ids.length} encontrados`;
      if (!(full || done)) return requestAnimationFrame(tick);
      rateAll(rates, inner, my);
    };
    requestAnimationFrame(tick);
  }
  // Un evento o festividad: todos sus niveles, por planeta, de poco en poco.
  function setScan(row, box) {
    const S = (set = { ...row.set(), levels: [] }), my = ++scanId;
    box.innerHTML = `<div class="g-grid g-in"></div><p class="g-rstat"></p>`;
    const inner = box.querySelector('.g-in'), stat = box.querySelector('.g-rstat');
    const per = S.n / Math.max(1, S.planets.length);
    let k = 0, last = null;
    const tick = () => {
      if (my !== scanId || !el.isConnected) return;
      const t0 = performance.now();
      while (k < S.n && performance.now() - t0 < 12) {
        const L = (S.levels[k] = S.make(k)), p = L.planet ?? Math.floor(k / per);
        if (p !== last) (last = p), inner.insertAdjacentHTML('beforeend', `<h3 class="g-planet">${icon(S.look.ico || 'planet')}Planeta ${+p + 1}${S.planets[p] ? ` · ${S.planets[p]}` : ''}</h3>`);
        inner.insertAdjacentHTML('beforeend', tile(L, k++));
      }
      if (k < S.n) return (stat.textContent = `Armando… ${k} de ${S.n}`), requestAnimationFrame(tick);
      stat.textContent = `${S.n} niveles`;
      rateAll(S.levels.map((L, i) => [L, `p${i}`]), inner, my);
    };
    requestAnimationFrame(tick);
  }

  function render() {
    grid.classList.remove('g-list');
    if (!(st.src === 'camino' && st.all)) return renderRows();
    // Todos los niveles del camino, en orden, por páginas.
    controls();
    const pager = el.querySelector('.g-pager');
    const items = [];
    let g = st.start;
    while (items.length < PAGE && g < TOTAL_LEVELS) items.push(generateLevel(g++));
    st.end = g;
    pager.hidden = false;
    el.querySelector('.g-range').textContent = `Niveles ${st.start + 1} – ${g}`;
    el.querySelector('[data-g="prev"]').disabled = st.start <= 0;
    el.querySelector('[data-g="next"]').disabled = g >= TOTAL_LEVELS;
    grid.innerHTML = items.map((L) => tile(L)).join('');
    rateAll(items.map((L) => [L, L.g]), grid);
    const y = st.scroll || 0;
    st.scroll = 0;
    requestAnimationFrame(() => (grid.scrollTop = y));
  }

  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-play]');
    if (t) {
      st.active = true;
      st.scroll = grid.scrollTop;
      return onPlay(+t.dataset.play);
    }
    const pk = e.target.closest('[data-pick]');
    if (pk) {
      st.active = true;
      st.scroll = grid.scrollTop;
      const L = set.levels[+pk.dataset.pick];
      return onPlayLevel(L, { ...set.look, boss: !!L.boss });
    }
    const src = e.target.closest('[data-src]')?.dataset.src;
    if (src) {
      st.src = src;
      st.start = 0;
      scanId++;
      return render();
    }
    const sec = e.target.closest('[data-sec]')?.dataset.sec;
    if (sec) {
      const on = !st.secs.includes(sec);
      st.secs = on ? [...st.secs, sec] : st.secs.filter((x) => x !== sec);
      const b = e.target.closest('[data-sec]');
      b.classList.toggle('open', on);
      b.nextElementSibling.hidden = !on;
      return;
    }
    const rk = e.target.closest('[data-row]')?.dataset.row;
    if (rk) {
      const open = (st[OPEN()] = st[OPEN()] === rk ? null : rk);
      scanId++;
      grid.querySelectorAll('.g-row').forEach((r) => {
        const on = r.dataset.rowk === open;
        r.classList.toggle('open', on);
        if (!on) r.querySelector('.g-rb').innerHTML = '';
      });
      if (open) rowScan(open, false);
      return;
    }
    const mk = e.target.closest('[data-more]')?.dataset.more;
    if (mk) return rowScan(mk, true);
    const a = e.target.closest('[data-g]')?.dataset.g;
    if (a === 'all') {
      st.all = !st.all;
      st.start = 0;
      scanId++;
      return render();
    }
    if (a === 'back') {
      st.active = false;
      return onBack();
    }
    if (a === 'prev') {
      st.start = Math.max(0, st.start - PAGE);
      render();
    }
    if (a === 'next') {
      st.start = st.end;
      render();
    }
    if (a === 'goto') {
      const n = askLevel(st.start);
      if (n != null) {
        st.src = 'camino';
        st.all = true;
        st.start = n;
        render();
      }
    }
  });
  el.addEventListener('change', (e) => {
    const k = e.target.dataset.g, v = +e.target.value;
    if (k === 'grp') st.grp = v;
    if (k === 'year') {
      st.year = v;
      // Otro año, otras fechas: la festividad abierta puede ya no estar.
      if (st.evOpen?.startsWith('fi:') && !festDays().some((o) => `fi:${o.f.key}` === st.evOpen)) st.evOpen = null;
    }
    scanId++;
    render();
  });
  render();
  return el;
}

// ---------- Galería de planetas: cada tipo de planeta con su mesa ----------
// Tocar el planeta lo abre en el mapa (con colores aunque esté cerrado); tocar la mesa juega su primer nivel.
export const planetGal = { active: false, scroll: 0 };
export function planetsScreen({ onWorld, onPlay, onBack }) {
  const el = document.createElement('div');
  el.className = 'screen gallery';
  el.innerHTML = `
    <header class="top">
      <button class="icon-btn" data-g="back" aria-label="Volver">${icon('close')}</button>
      <b>Planetas dev</b>
      <span></span>
    </header>
    <div class="g-grid">${firstWorlds().map(([place, w]) => `<div class="tile ptile">
      <button class="pt-table" data-mesa="${w}" style="--k:.42;--sl:0px;--sr:0px;--st:0px;--sb:0px">${tableHTML(w)}<span class="pt-pl" data-world="${w}">${miniPlanet(BIOMES[biomeKey(place)].emblem)}</span></button>
      <div class="tl"><b>${place}</b> · mundo ${w + 1}</div>
      <div class="pt-btns"><button data-world="${w}">Planeta</button><button data-mesa="${w}">Mesa</button></div>
    </div>`).join('')}</div>`;
  const grid = el.querySelector('.g-grid');
  requestAnimationFrame(() => (grid.scrollTop = planetGal.scroll));
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-world], [data-mesa], [data-g]');
    if (!t) return;
    planetGal.scroll = grid.scrollTop;
    if (t.dataset.g === 'back') return (planetGal.active = false), onBack();
    planetGal.active = true;
    if (t.dataset.world != null) return (peek.on = true), onWorld(+t.dataset.world);
    onPlay(+t.dataset.mesa * LEVELS_PER_WORLD);
  });
  return el;
}

// ---------- Menú dev (desde el mapa) ----------
// Botones chicos en dos columnas (solo son de prueba). Todo se hace sobre la copia del modo dev:
// al salir del modo dev tu partida vuelve como estaba.
const REGION = 10;
// Días que hay que mover el reloj (del modo dev) para caer en el 1 del mes m: este año, o el que sigue si ya pasó.
function daysToMonth(m) {
  const d = new Date(Date.now() + (save.devDay || 0) * 864e5), day0 = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const t = new Date(d.getFullYear() + (m < d.getMonth() ? 1 : 0), m, 1);
  return Math.round((t - day0) / 864e5);
}
// Primer mundo de cada lugar (Bosque, Isla…), en el orden en que salen.
function firstWorlds() {
  const seen = new Map();
  for (let w = 0; w < TOTAL_LEVELS / LEVELS_PER_WORLD; w++) { const { place } = worldInfo(w); if (!seen.has(place)) seen.set(place, w); }
  return [...seen];
}
function completeWorlds(from, to) {
  for (let w = from; w <= to; w++) for (let l = 0; l < LEVELS_PER_WORLD; l++) save.stars[w * LEVELS_PER_WORLD + l] = 3;
  save.next = Math.max(save.next, Math.min(TOTAL_LEVELS - 1, (to + 1) * LEVELS_PER_WORLD));
  save.open = Math.max(save.open, Math.min(Math.floor(save.next / LEVELS_PER_WORLD), to + 1));
  save.run = null;
  persist();
}
// Apuesta: el primer nivel (índice, como save.next) donde se abre cada ×N.
const BET_AT = BET_STEPS.slice(1).map((m) => { let g = 0; while (g < TOTAL_LEVELS && maxBet(g) < m) g += LEVELS_PER_WORLD; return [m, g]; });
// Deja el camino justo en el nivel g (sin ganar): si vas antes, gana con 3★ lo de en medio; si vas después, borra
// lo ganado desde ahí. Vuelven a salir la presentación de ese ×N (en el ×2 la de "¡Nuevo!") y su partida gratis.
function goToLevel(g, betBefore) {
  if (save.next < g) completeWorlds(Math.floor(save.next / LEVELS_PER_WORLD), g / LEVELS_PER_WORLD - 1);
  for (let k = g; k < TOTAL_LEVELS; k++) delete save.stars[k];
  save.next = g;
  save.open = Math.floor(g / LEVELS_PER_WORLD);
  save.run = null;
  const intro = (save.intro ||= {});
  for (const m of BET_STEPS) intro[`apuesta${m}`] = m <= betBefore || undefined;
  if (betBefore < 2) delete intro.apuesta;
  else intro.apuesta = true;
  save.betFreeN = betBefore;
  delete save.betFree;
  delete save.betGift;
  persist();
}
// card: dibuja la carta de una mecánica (mechCard de main.js) para el recuento.
// Para ver el festejo de la portada (10 nov 2026): cumple una cosa de verdad y al cerrar el menú se cobra y se festeja.
// Devuelve lo que falta abrir (texto) si todavía no se puede.
const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
function devMisOne() {
  if (!isOn('mis')) return `misiones (nivel ${UNLOCK.mis + 1})`;
  const x = pickOne(missions().list.filter((m) => !missionDone(m)));
  if (x) x.n = x.goal;
  return '';
}
function devAchievementOne() {
  if (!isOn('logros')) return `logros (nivel ${UNLOCK.logros + 1})`;
  const l = pickOne(achievementsVisible().filter((x) => achievementGot(x) < ACHIEVEMENT_TOP));
  if (!l) return '';
  const st = (save.stats ||= {}), k = l.best ? `${l.k}Best` : l.k;
  st[k] = Math.max(st[k] || 0, achievementNeed(l));
  return '';
}
function devStreakNext() {
  if (!isOn('racha')) return `racha (nivel ${UNLOCK.racha + 1})`;
  const g = nextGoal();
  while (dailyStreak().n < g.n) streakWin(Math.min(3, g.n - dailyStreak().n));
  return '';
}
// Regalo diario en pruebas: toca reclamar el día `day` (0-27) y la última vez fue hace `ago` días.
function devDaily(day, ago, onRefresh) {
  save.daily = { ...save.daily, day, last: new Date(Date.now() - ago * 864e5).toDateString() };
  persist();
  onRefresh();
  toast(ago > 1 ? 'Faltaste un día: abre el regalo diario' : `Abre el regalo diario: toca el día ${(day % 7) + 1}`);
}
const devDo = (fns, onRefresh) => {
  const no = fns.map((f) => f()).filter(Boolean);
  persist();
  if (no.length) toast(`Aún no se abren: ${no.join(', ')}`);
  onRefresh();
};
// Cuántas veces llegó la nave en los últimos 7 días y si hoy ya vino.
function rescueSub() {
  const log = (save.rescues || (save.rescueAt ? [save.rescueAt] : [])).filter((t) => Date.now() - t < 7 * 864e5);
  const hoy = log.some((t) => new Date(t).toDateString() === new Date().toDateString());
  return `${log.length}/${RESCUE_WEEK} esta semana${hoy ? ' · hoy ya vino' : log.length >= RESCUE_WEEK ? ' · llena' : ' · lista'}`;
}

// Carrera de 7 en dev: ganar un escalón o acomodar el final para quedar en el lugar n.
function devRaceWin(n) {
  if (!raceOn()) raceStart();
  race().lv = save.next;
  raceWin(save.next, n);
  devOnPrize('carrera');
}
function devRaceEnd(place) {
  const r = raceStart();
  const me = place === 1 ? 3 : 2;
  r.step = r.seen = RACE_STEPS - 1;
  r.stars = Array(RACE_STEPS - 1).fill(me);
  // Los primeros place-1 viajeros llegan con 21★; uno llega con poquitas; los demás se caen en algún escalón.
  r.bots.forEach((b, i) => {
    if (i < place - 1) Object.assign(b, { fall: RACE_STEPS, stars: Array(RACE_STEPS).fill(3) });
    else if (i === place - 1) Object.assign(b, { fall: RACE_STEPS, stars: Array(RACE_STEPS).fill(1) });
    else b.fall = 2 + i;
  });
  devRaceWin(me);
}
let devOnPrize = () => {};
export function openDevMenu({ onGallery, onPlanets, onFestivals, onGoLevel, onRefresh, onRescue, onPrize, card }) {
  devOnPrize = onPrize;
  const w = Math.min(Math.floor(save.next / LEVELS_PER_WORLD), save.open);
  const r = Math.floor(w / REGION);
  const evNow = ev(), colNow = col();
  const evSet = (patch) => { Object.assign(ev().state, { run: null, tk: 1, at: 0, ...patch }); persist(); onRefresh(); };
  // fiNext: la siguiente fiesta que no es la de hoy ni la de mañana (para brincar al día antes de ella).
  const metNow = meteor(), metOn = metNow?.K.kind === 'met', starOn = metNow?.K.kind === 'star';
  const DAYS_SHORT = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const when = (x) => { const d = new Date(x.at); return `${DAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} · ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  // Cuánto falta para una lluvia (con el reloj del modo dev, si se movió de día).
  const until = (x) => {
    const ms = x.at - (Date.now() + (save.devDay || 0) * 864e5);
    if (ms <= 0) return 'cayendo ahora';
    const m = Math.ceil(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
    return `en ${d ? `${d} d ` : ''}${d || h ? `${h} h ` : ''}${m % 60} min`;
  };
  const festNow = festival(), festNext = nextFestival(festNow?.soon ? festNow.inDays : 0), festOn = festNow && !festNow.soon;
  const { N: FN, L: FL } = festShape(festNow);
  const festSet = (patch) => { Object.assign(festival().state, { run: null, ...patch }); persist(); onRefresh(); };
  // Deja la cuenta a 1 del premio: el siguiente globo (jefe) o burbuja (cofre) que truene lo da.
  const popTxt = (k) => { const p = save.pops?.[k] || { n: 0, lvl: 0 }; return `${k}s ${p.n} de ${popGoal(k, p.lvl)}`; };
  const popNear = (k) => { const p = ((save.pops ||= {})[k] ||= { n: 0, lvl: 0 }); p.n = popGoal(k, p.lvl) - 1; persist(); onRefresh(); };
  const toDay = (d) => ((save.devDay = (save.devDay || 0) + d), persist(), onRefresh());
  // Gana uno por uno los niveles que faltan antes del último jefe: se cobran sus monedas y sus regalos (como si se jugaran).
  const winTo = (get, enter, win, last) => {
    let n = 0;
    while (get()?.state && get().state.k < last && enter()) {
      if (get().state.run) get().state.run.state = null;
      win();
      n++;
    }
    persist();
    toast(n ? `Ganaste ${n} nivel${n === 1 ? '' : 'es'}: sigue el último jefe` : 'Ya estás en el último jefe');
    onRefresh();
  };
  // Recuento: cuántos eventos hay de cada tipo (y cuáles) y cuántas cosas hay en la tienda según de dónde salen.
  const MONTHS_ABBR = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const evs = Object.entries(EVENTS).filter(([, e]) => e.ready).sort((a, b) => a[0] - b[0]);
  const fis = FESTIVALS.filter((f) => f.ready), y = new Date().getFullYear();
  const origin = (it) => (!it.ev ? 'tienda' : it.code ? 'codigo' : it.met ? 'meteoro' : it.star ? 'estrellas' : it.rain ? it.ev : it.logro ? 'logro' : it.pase ? 'pasaporte' : it.secreto ? 'secretos' : it.obra ? 'construir' : FESTIVALS.some((f) => f.key === it.ev) ? 'fiesta' : Object.values(EVENTS).some((e) => e.key === it.ev) ? 'mes' : 'col');
  const ORIGINS_DEV = [['tienda', 'De la tienda', 'bag'], ['col', 'Colecciones', 'concha'], ['mes', 'Evento del mes', 'planet'], ['fiesta', 'Festividades', 'flame'], ['codigo', 'Códigos de regalo', 'cofre'], ['meteoro', 'Lluvia de meteoritos', 'meteoro'], ['estrellas', 'Lluvia de estrellas', 'starFall'], ['cometas', 'Lluvia de cometas', 'cometaLluvia'], ['aurora', 'Aurora', 'aurora'], ['cristales', 'Lluvia de cristales', 'cristal'], ['logro', 'Logros', 'trophy'], ['pasaporte', 'Pasaporte', 'pasaporte'], ['secretos', 'Niveles secretos', 'starSecret']];
  const cnt = (sec, o) => ITEMS[sec].filter((it) => origin(it) === o).length;
  const mine = (sec, o) => ITEMS[sec].filter((it) => origin(it) === o && owns(sec, it.k)).length;
  const sum = (f) => SECTIONS.reduce((n, { k }) => n + f(k), 0);
  // Totales de la tienda: en verde las que tienes y en rojo las que te faltan.
  // Tienes (verde), faltan (rojo) y cuántas hay, cada una en su columna.
  const nums = (y, n) => `<td class="d-yes">${y}</td><td class="${n - y ? 'd-no' : ''}">${n - y || '–'}</td><td>${n}</td>`;
  const have = (n, of) => `<span class="d-yes" title="tienes">${n}</span>${of - n ? ` <span class="d-no" title="faltan">${of - n}</span>` : ''}`;
  // Desde qué nivel ganado se abre cada cosa, y si tú ya llegaste.
  const won = save.next || 0;
  const opens = (lvl) => (won >= lvl ? '' : `<span class="d-no" title="faltan ${lvl - won} niveles">${lvl - won}</span>`);
  // Los eventos de cada tipo (van dentro de su renglón, como acordeón): del mes por mes, colecciones, de un día por fecha.
  const festDay = (f) => f.date(y);
  const colsOf = (plus) => COLLECTIONS.filter((c) => (c.plus || 0) === plus).map((c) => [c.token, c.name, '']);
  const fisOf = (local, grp) => fis.filter((f) => !!f.local === local && (f.grp || 0) === (grp || 0)).sort((a, b) => festDay(a) - festDay(b)).map((f) => [f.ico, f.name, `${festDay(f).getDate()} ${MONTHS_ABBR[festDay(f).getMonth()]}${f.days > 1 ? ` · ${f.days} días` : ''}`, `f:${f.key}`]);
  // Todo lo que sale en el camino, en el orden en que aparece (nivel = el primero donde lo ves; los eventos se abren al ganar el anterior).
  const UN = [
    // 19 nov 2026 (el usuario): construir y la carrera de 7 también van en el camino.
    ['Construir con estrellas', UNLOCK.construir, 'estacionBase', null, 'Cada estrella nueva es un bloque; al abrirse te dan uno por cada estrella que ya tenías.'],
    ['Racha cohete', UNLOCK.racha, 'rocket'],
    ['Misiones del día', UNLOCK.mis, 'misiones', null, '3 cada día (las de cartas especiales, cuando ya llegaste a su mundo). Se cambian a medianoche.'],
    ['Logros', UNLOCK.logros, 'trophy', null, 'Para siempre. Los de cartas especiales salen al llegar al mundo de su carta.'],
    ['Carrera de 7', UNLOCK.carrera, 'carrera', null, 'Sale «¡Nueva: Carrera de 7!» con sus reglas. Tú le das Empezar; al terminar, 1 hora para la siguiente.'],
    ['Tripulación lunar', UNLOCK.tripulacion, 'tripulacion', null, 'Cada semana (lunes a domingo), con 4 viajeros: 3 bases con cofre (90, 150 y 210 estrellas de todos).'],
    // Las próximas lluvias del horario: iguales en todos los teléfonos, a la misma hora de cada uno.
    ['Lluvia de meteoritos', MET_FROM, 'meteoro', nextShowers(6).map((x) => ['meteoro', when(x), until(x), '']), '2 o 3 veces por semana, 30 minutos a cualquier hora, sin aviso. Es igual en todos los teléfonos.'],
    ['Lluvia de estrellas', STAR_FROM, 'starFall', nextShowers(6, true).map((x) => ['starFall', when(x), until(x), '']), '2 o 3 veces por semana, 15 minutos sin aviso, en días sin lluvia de meteoritos: monedas ×3 y hasta 3 premios (con sus 5 exclusivos). Igual en todos los teléfonos.'],
    // Lluvias nuevas (14 nov 2026): cometas, aurora y cristales.
    ...NEW_RAINS.map((k) => [SHOWERS[k].name, SHOWERS[k].from, SHOWERS[k].ico, nextShowers(6, false, k).map((x) => [SHOWERS[k].ico, when(x), until(x), '']), RAIN_NOTE[k]]),
    ['Colecciones', UNLOCK.col, 'concha', colsOf(0), 'Se turnan: 2 semanas al mes (la del 1.er y la del 3.er lunes)'],
    ['Eventos del mes', UNLOCK.mes, 'planet', evs.map(([m, e]) => [e.ico, e.name, MONTHS_ABBR[m], `m:${m}`])],
    ['Colecciones nuevas y 3.ª semana', UNLOCK.col2, 'fosil', colsOf(true), 'Se suman a las de antes y se turnan: 3 semanas al mes'],
    ['Festividades de un día', UNLOCK.fiesta, 'pinata', fisOf(false)],
    ['Colecciones de Arte, Música y Cine', UNLOCK.col3, 'nota', colsOf(2), 'Se suman a las de antes y se turnan: todas las semanas'],
    ['Festividades de leyendas mexicanas', UNLOCK.fiesta2, 'catrina', fisOf(true)],
    ['Fiestas de México', UNLOCK.fiesta3, 'piramide', fisOf(false, 3)],
    ['Fiestas de América', UNLOCK.fiesta4, 'antifaz', fisOf(false, 4)],
    ['Fiestas de Europa', UNLOCK.fiesta5, 'cascovikingo', fisOf(false, 5)],
    ['Fiestas de Oriente', UNLOCK.fiesta6, 'koinobori', fisOf(false, 6)],
  ];
  const KINDS = { ev: 'Evento', card: 'Carta', mesa: 'Mesa', jefe: 'Jefe' };
  const rows = [
    ...UN.map(([name, l, ico, sub, note]) => ({ n: l + 1, k: 'ev', name, pic: icon(ico), sub, note })),
    ...MECH_ORDER.map((m) => ({ n: mechDebut(m), k: 'card', name: MECH_NAMES[m], pic: `<span class="dmc">${card(m)}</span>` })),
    ...Object.entries(SCROLL_FROM).map(([t, g]) => ({ n: g + 1, k: 'mesa', name: SCROLL_NAMES[t], pic: tableIcon(t) })),
    ...OVERLAY_TABLES.map(([k, name, n]) => ({ n, k: 'mesa', name: name.toLowerCase(), pic: tableIcon(k) })),
    // Jefes de constelación (15 nov 2026): la primera vez de cada uno; luego se turnan cada 100 niveles.
    ...BOSS_ORDER.map((k, i) => ({ n: (i + 1) * 100, k: 'jefe', name: BOSS_NAMES[k], pic: `<span class="rd-foe">${FOE_ICON[k]()}</span>`, note: 'Se turnan y cuando pasan todos vuelven más fuertes.' })),
    ...BET_AT.map(([m, g], i) => ({ n: g + 1, k: 'ev', name: `Apuesta hasta ×${m}`, pic: `<i class="go-bet dbet b${m}">×${m}</i>`, note: `${i ? `Sale su presentación "¡Subiste a ×${m}!"` : 'Sale la presentación "¡Nuevo: Apuestas!" con sus reglas (antes del evento del mes)'}. Su primera partida va forzada a ×${m} y gratis; cuota ${BET_FEE * (m - 1)} monedas, en jefes ${BET_BOSS_FEE[m]} (× el boleto de entrada); con lluvia de meteoritos, los boletos a mitad.` })),
  ].sort((a, b) => a.n - b.n || Object.keys(KINDS).indexOf(a.k) - Object.keys(KINDS).indexOf(b.k));
  // Choques: dos ventanas de desbloqueo (eventos) en el mismo nivel salen una tras otra. Se marcan en rojo.
  const evAt = {};
  for (const r of rows) if (r.k === 'ev') evAt[r.n] = (evAt[r.n] || 0) + 1;
  const clash = (r) => r.k === 'ev' && evAt[r.n] > 1;
  const clashes = Object.entries(evAt).filter(([, n]) => n > 1).map(([n]) => n);
  const subRow = (i) => ([ico, name, when, go]) => `<tr class="dsub" data-of="${i}" hidden><td></td><td class="dpic">${icon(ico)}</td><td class="dname">${name}</td><td colspan="2">${when}</td><td>${go ? `<button class="dgo" data-go="${go}" title="Mueve el reloj al día en que empieza">Ir</button>` : ''}</td></tr>`;
  const line = (r, i) => `<tr class="${r.sub || r.note ? 'dacc' : ''}${clash(r) ? ' dclash' : ''}"${r.sub || r.note ? ` data-acc="${i}"` : ''}${clash(r) ? ' title="Se abre en el mismo nivel que otra cosa: salen dos ventanas seguidas"' : ''}><td><i class="dkind k-${r.k}" title="${KINDS[r.k]}">${KINDS[r.k][0]}</i></td><td class="dpic">${r.pic}</td><td class="dname">${r.name}${r.sub ? ` <b class="dnum">${r.sub.length}</b>` : ''}${r.sub || r.note ? `<span class="dchev">${icon('chev')}</span>` : ''}</td><td>${r.n}</td><td>${Math.ceil(r.n / LEVELS_PER_WORLD)}</td><td>${opens(r.n - 1)}</td></tr>${r.note ? `<tr class="dsub dnote" data-of="${i}" hidden><td></td><td colspan="5">${r.note}</td></tr>` : ''}${(r.sub || []).map(subRow(i)).join('')}`;
  const lastNeed = Math.max(...Object.values(ITEMS).flat().map((it) => it.need || 0));
  const shopLocked = sum((k) => ITEMS[k].filter((it) => lockedUntil(k, it.k)).length);
  // Pasaporte y secretos (12 nov 2026): qué da cada sello y cada premio de secretos, si ya lo cobraste y si tienes su
  // exclusivo (los botones para dártelos están en Pruebas → Pasaporte y secretos).
  const itName = (it) => (it ? `${GIFT_KIND_DEV[it[0]] || it[0]} ${ITEMS[it[0]].find((x) => x.k === it[1])?.name || it[1]}` : '–');
  const ppRow = (n, goal, pr, got) => `<tr><td>${n}</td><td>${goal.toLocaleString('es-MX')}</td><td>${pr.coins.toLocaleString('es-MX')}</td><td class="dname">${itName(pr.item)}${pr.item && owns(pr.item[0], pr.item[1]) ? ' <span class="d-yes">✓</span>' : ''}</td><td>${got ? '<span class="d-yes">cobrado</span>' : ''}</td></tr>`;
  const passTable = `<table class="dtable"><tr><th>Sello</th><th>Niveles</th><th>Monedas</th><th>Exclusivo</th><th></th></tr>${Array.from({ length: PASS_MAX }, (_, i) => ppRow(i + 1, passGoal(i + 1), passPrize(i + 1), i < (save.pass?.s || 0))).join('')}</table>`;
  const secretTable = `<table class="dtable"><tr><th>Premio</th><th>Secretos</th><th>Monedas</th><th>Exclusivo</th><th></th></tr>${Array.from({ length: SECRET_MAX }, (_, i) => ppRow(i + 1, secretGoal(i + 1), secretPrize(i + 1), i < (save.pass?.x || 0))).join('')}</table>`;
  // Tragamonedas galáctico (14 nov 2026, js/slot.js): cómo funciona y si hoy sale.
  const SLOT_FACE = ['Todos distintos', 'Un par', 'Dos pares', 'Tres iguales', '4 planetas iguales', '4 agujeros negros (jackpot)'];
  const slotTable = `<p class="dline">Sale al entrar al juego o volver al mapa, en la <b>preventa</b> (3 días antes) y el <b>mero día</b> (festividad: su día; mes: del 1 al ${SLOT_MONTH_DAYS}), si no compró la entrada (traiga lo que traiga). Una tirada por edición; si hay dos abiertas, una sola <b>×2</b>. No se puede saltar y al terminar abre la compra.</p>
    <p class="dline">Tres escalones: si le <b>falta</b> para la entrada, lo que falta + ${SLOT_EXTRA[0]} a ${SLOT_EXTRA[1]} al azar (los planetas salen según el monto); si trae <b>hasta el doble</b>, la tabla normal; si trae <b>más del doble</b>, la tabla chica. El jackpot (${SLOT_PAY.at(-1)[1]}%) sale en todos.</p>
    <table class="dtable"><tr><th>Resultado</th><th>Hasta el doble</th><th>Más del doble</th><th>%</th></tr>${SLOT_PAY.map(([c, w], i) => `<tr><td class="dname">${SLOT_FACE[i]}</td><td>${c.toLocaleString('es-MX')}</td><td>${(SLOT_PAY_RICH[i]?.[0] ?? c).toLocaleString('es-MX')}</td><td>${w}%</td></tr>`).join('')}</table>`;
  // Nave de rescate (15 nov 2026, el usuario: explicada como la tragamonedas).
  const g0 = Math.min(save.next || 0, TOTAL_LEVELS - 1), need0 = ticketCost(g0), top0 = Math.ceil(need0 * 1.5);
  const rescueTable = `<p class="dline">Llega sola al entrar al juego o volver al mapa (galaxia o planeta) cuando <b>no te alcanza</b> para el siguiente nivel nuevo: menos boletos de los que pide, sin monedas para comprar los que faltan (${TICKET_PRICE} c/u), sin el regalo de boletos listo y sin partida a medias. Hasta <b>${RESCUE_WEEK} veces en 7 días</b> y nunca dos el mismo día.</p>
    <p class="dline">Sin ventana: se oscurece, cruza la nave y suelta <b>4 cápsulas</b> en paracaídas; tocas una, se abre y sus premios salen en burbujas (ya sumados). Las demás se caen sin decir qué traían. Todas traen ${RESCUE_ITEMS.wild} comodín, ${RESCUE_ITEMS.undo} deshacer y 1 ver cartas 3 s; cambian los boletos (de los que pide el nivel a ×1.5) y las monedas: la de más boletos trae más.</p>
    <table class="dtable"><tr><th>Cápsula</th><th>Boletos (aquí)</th><th>Monedas</th></tr>${RESCUE_COINS.map((c, k) => `<tr><td>${k + 1}</td><td>${need0 + Math.round((k * (top0 - need0)) / 3)}</td><td>${c.toLocaleString('es-MX')}</td></tr>`).join('')}</table>`;
  // Jefes de constelación (15 nov 2026, pedido del usuario): cómo se hacen más difíciles cada vez que vuelven. Se
  // turnan cada 100 niveles y cuando pasan todos dan una vuelta (r); lo que sube deja de subir en la vuelta 8.
  const foeDoes = (k, r) => ({
    fenix: `Fuego en ${1 + r} a todas las libres`,
    ilus: 'Cambia ±1 o ±2 todas las boca arriba',
    medusa: `Chispas en ${['1-2', '2', '2-3', '3'][Math.min(3, r)]} libres (hasta ${medusaMax(r)} a la vez)`,
    kraken: `Hasta ${1 + Math.min(2, r)} mancha${r ? 's' : ''} de tinta (${r ? '3-4' : '2-3'} cartas c/u)`,
    whale: ['Jala 1-2', 'Jala 2', 'Jala 2-3', 'Jala 3-4'][Math.min(3, r)],
    clock: `Rebobina ${r ? 2 : '1-2'} y congela ${CLOCK_FREEZE}; sello de ${clockSeal(r)}`,
    wind: `Se lleva ${r ? '2-3' : '1-2'} del descarte`,
    hand: `Se lleva 3 del mazo; con ${HAND_BACK} seguidas las regresa y con ${HAND_DROP} robos las avienta`,
  })[k];
  const foeRows = [];
  for (let g = 99, i = 0; g < TOTAL_LEVELS; g += 100, i++) {
    const k = BOSS_ORDER[i % BOSS_ORDER.length], r = Math.floor(i / BOSS_ORDER.length);
    if (r > 8) break;
    foeRows.push(`<tr${i % BOSS_ORDER.length === 0 && i ? ' style="border-top:3px solid #c9bfe6"' : ''}><td>${(g + 1).toLocaleString('es-MX')}</td><td class="dname"><span class="rd-foe dfoe">${FOE_ICON[k]()}</span> ${BOSS_NAMES[k]}</td><td>${r + 1}</td><td>${BOSS_EVERY[k][Math.min(3, r)]}</td><td class="dname">${foeDoes(k, r)}</td><td>+${bossExtra(r)}</td><td>${foeBeatPrize(r).coins.toLocaleString('es-MX')}</td></tr>`);
  }
  // 16 nov 2026 (el usuario: «salen todas juntas en un párrafo, dale formatito»): cada jefe en su bloque, con su
  // dibujo, su nombre y sus reglas en renglones.
  const FOE_RULES = {
    fenix: ['Cae fuego sobre las libres: se juegan igual, pero tapa su número (se ve por partes).', 'Con racha de 5, 10, 15… el fuego baja un turno y se ve el número.', 'Tocar una con fuego que no conecta cuenta como robo.', 'También le quita el hielo y la enredadera a la carta donde cae.'],
    ilus: ['Cambia ±1 o ±2 todas las boca arriba.', 'Lo único que sube por vuelta es qué tan seguido lo hace.'],
    medusa: ['Una carta con chispas solo entra sobre una de su mismo color.', 'Jugarla la descarga.', `Con ${MEDUSA_CALM} jugadas seguidas se apaga la más vieja (robar reinicia la cuenta).`, `Cada ${MEDUSA_HOP} robos con chispas, la más vieja se pasa a otra libre (se mueve, no se multiplica).`, 'Sin mazo ni nada que jugar, se apagan todas.'],
    kraken: ['La carta con tinta no se juega hasta quedar limpia.', `Con ${KRAKEN_TICKLE} jugadas seguidas se lava la mancha más vieja.`, `Con ${KRAKEN_SLAM} robos con tinta, manotazo: revuelve el 90% de las que no tienen tinta y limpia la mitad de las manchadas.`, 'Si no queda nada que jugar por la tinta, la mancha más vieja se limpia sola.'],
    clock: ['Rebobina como video las últimas cartas que bajaste de la mesa, aunque después hayas robado (solo sin mecánica o ya liberadas: hielo, enredadera, cortina, candado). El descarte vuelve al de antes solo si seguían arriba.', `Se quedan congeladas ${CLOCK_FREEZE} acciones.`, 'Si lo último fue robar, la robada sube encima de una libre de la mesa (como la Ballena), congelada; la de abajo queda tapada hasta jugarla. El descarte vuelve al de antes.', 'Si todavía no bajas ninguna que se pueda rebobinar, espera a tu siguiente jugada.', `Con ${CLOCK_SEAL} cartas seguidas desde tu último robo (${CLOCK_SEAL + 1} desde la 2.ª vuelta; el comodín cuenta) tu descarte queda sellado: si ataca, se le traba la cinta y pierde ${CLOCK_HIT} de vida.`, `Le pega cada carta desde la 3.ª de la racha y cada una le quita ${CLOCK_CARD} (a los demás, 1 desde la 2.ª).`, 'Mientras esté, no se puede deshacer.', 'Si lo congelado te deja sin ninguna jugada, se descongela con 2 robos (no 3).'],
    wind: ['Cuando le toca, sopla solo si tu descarte tiene jugada en la mesa; si no, espera (tu descarte sigue temblando).', 'Se lleva cartas del descarte: 1-2 en la 1.ª vuelta y 2-3 desde la 2.ª. Si es 1, va al fondo del mazo; si son más, la de arriba se pierde y las demás van al fondo.', `Con ${WIND_HOLD} cartas seguidas desde tu último robo (el comodín cuenta) tus cartas pesan: sopla, no se lleva nada y pierde ${WIND_HIT} de vida.`, 'Lo que hace no se deshace.'],
    hand: ['Cuando le toca, sale de la orilla (abajo; acostado, de la derecha) y se lleva 3 cartas de arriba del mazo. Siempre deja al menos 1.', `Con ${HAND_BACK} cartas seguidas sin robar (el comodín cuenta) regresa todo arriba del mazo y pierde ${HAND_HIT} de vida.`, 'Sin mazo ni nada que jugar, regresa todo sin perder vida. Al vencerla también.', `Si robas ${HAND_DROP} veces mientras tiene tus cartas, las avienta al espacio: se pierden.`],
    whale: ['Jala cualquier volteada (siempre al menos 1).', `La escupe ${WHALE_SPIT} acciones después encima de otra: la de abajo queda tapada.`, 'Para ganar no se puede quedar con ninguna; sin mazo ni nada que jugar, escupe todo ya.'],
  };
  const foeTable = `<ul class="dfacts">
      <li><b>Cuándo</b>: el último nivel de cada constelación (cada 100). Cuando pasan los ${BOSS_ORDER.length} vuelven más fuertes (una <b>vuelta</b> más).</li>
      <li><b>Ataques</b>: el primero llega ${BOSS_FIRST} acciones antes de «Ataca cada»; luego cada «Ataca cada» acciones. El reloj de arena los detiene.</li>
      <li><b>Vida</b>: 60% de las cartas + lo de la columna; cada carta en racha le quita 1. Si así no se puede vencer (el solucionador venciéndolo y el bot casual venciéndolo al menos ${Math.round(BOSS_KILL * 100)}% de las veces), otro tablero o menos vida: 45%, 35%, 25% o 18% de las cartas.</li>
      <li><b>Cofre</b>: monedas de la columna, además 1 comodín, 3 deshacer, reloj y ver 3 s (la apuesta no lo toca).</li>
    </ul>
    ${BOSS_ORDER.map((k) => `<div class="dfoe-rule"><h5><span class="rd-foe dfoe">${FOE_ICON[k]()}</span>${BOSS_NAMES[k]}</h5><ul>${FOE_RULES[k].map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}
    <table class="dtable"><tr><th>Nivel</th><th>Jefe</th><th>Vuelta</th><th>Ataca cada</th><th>Qué hace</th><th>Vida</th><th>Cofre</th></tr>${foeRows.join('')}</table>
    <p class="dline">Después de la vuelta 9 ya no sube nada (ataques desde la vuelta 4, vida desde la 5, cofre desde la 9).</p>`;
  const countHTML = `<p class="dline ${clashes.length ? 'd-no' : 'd-yes'}">${clashes.length ? `<b>Choque:</b> en el nivel ${clashes.join(', ')} se abren dos cosas a la vez (en rojo).` : 'Sin choques: cada ventana de desbloqueo sale en su propio nivel.'}</p><table class="dtable dorder"><tr><th></th><th></th><th>Qué</th><th>Nivel</th><th>Mundo</th><th>Tú</th></tr>${rows.map(line).join('')}</table>
    <p class="dline"><b>Tienda: tienes ${sum((k) => ITEMS[k].filter((it) => owns(k, it.k)).length)} de ${Object.values(ITEMS).flat().length}</b> (tuyas / que hay)</p>
    <table class="dtable dshop"><tr><th>De dónde sale</th><th>Tienes</th><th>Faltan</th><th>Hay</th></tr>${ORIGINS_DEV.map(([o, name, ico]) => { const n = sum((k) => cnt(k, o)), y = sum((k) => mine(k, o)); return !n ? '' : `<tr class="dshop-g dacc" data-acc="s${o}"><td class="dname">${icon(ico)}${name}<span class="dchev">${icon('chev')}</span></td>${nums(y, n)}</tr>${SECTIONS.filter(({ k }) => cnt(k, o)).map(({ k, name: sn }) => `<tr class="dsub" data-of="s${o}" hidden><td class="dname">${icon(SEC_ICO[k])}${sn}</td>${nums(mine(k, o), cnt(k, o))}</tr>`).join('')}`; }).join('')}<tr class="dtot"><td><b>Total</b></td>${nums(sum((k) => ITEMS[k].filter((it) => owns(k, it.k)).length), Object.values(ITEMS).flat().length)}</tr></table>

    <p class="dline">De la tienda, ${shopLocked} siguen con candado por mundo; lo último se abre en el mundo ${lastNeed + 1} (nivel ${lastNeed * LEVELS_PER_WORLD + 1}).</p>`;
  // Construir con estrellas (19 nov 2026, pedido del usuario): cómo salen los bloques, lo que cuesta cada pieza y los
  // premios de estación y de constelación.
  const fmtN = (n) => n.toLocaleString('es-MX');
  const r0 = Math.floor((save.open || 0) / 10);
  const doneSt = Object.values(save.build || {}).filter((n) => n >= ST_PIECES).length;
  const buildSub = `${save.bloques == null ? `sin abrir (nivel ${UNLOCK.construir + 1})` : `${fmtN(save.bloques)} bloques`} · ${doneSt} estacion${doneSt === 1 ? '' : 'es'} terminada${doneSt === 1 ? '' : 's'}`;
  const buildTable = `<p class="dline">Se abre en el nivel ${UNLOCK.construir + 1}. Cada <b>estrella nueva</b> (la que sube tu récord en un nivel del camino o secreto) es <b>1 bloque</b>. Las estrellas <b>no se gastan</b>: siguen abriendo mundos. Al abrirse te dan de golpe un bloque por cada estrella que ya tenías.</p>
    <p class="dline">Cada planeta abierto tiene en su polo norte una estación de <b>${ST_PIECES} piezas</b> que se compran en orden (${PIECE_COST.reduce((a, b) => a + b, 0)} bloques la estación; un planeta da hasta 30 estrellas). Cada constelación tiene su estilo y se turnan los ${Object.keys(STATION_STYLES).length}.</p>
    <table class="dtable"><tr><th>Pieza</th><th>Bloques</th></tr>${PIECE_COST.map((c, i) => `<tr><td>${i + 1}</td><td>${c}</td></tr>`).join('')}</table>
    <p class="dline"><b>Estación completa:</b> cofre de oro con ${fmtN(stationPrize(r0 * 10).coins)} monedas (aquí; +13% por constelación, tope ×3) y ${stationPrize(0).undo} deshacer. <b>Las 10 de una constelación:</b> cápsula con el siguiente exclusivo que no tengas de esta lista; ya con todos, un cofre de ${fmtN(buildBonus(r0).coins)} monedas (aquí; +13% por constelación, tope ×3).</p>
    <table class="dtable"><tr><th>#</th><th>Exclusivo</th><th></th></tr>${BUILD_PRIZES.map((it, i) => `<tr><td>${i + 1}</td><td class="dname">${itName(it)}</td><td>${owns(it[0], it[1]) ? '<span class="d-yes">✓</span>' : ''}</td></tr>`).join('')}</table>`;
  // Carrera de 7 (19 nov 2026, pedido del usuario): reglas y premios por lugar.
  const HELP_NAME = { wild: 'comodín', undo: 'deshacer', reloj: 'reloj de arena', ver3: 'ver cartas 3 s' };
  const helpsTxt = (p) => [['wild', p.wild], ['undo', p.undo], ...Object.entries(p.helps || {})].filter(([, n]) => n).map(([k, n]) => `${n} ${HELP_NAME[k] || k}`).join(', ') || '–';
  const rc = race();
  const raceSub = rc?.on ? `escalón ${rc.step}/${RACE_STEPS}${rc.out ? ' · te caíste' : rc.done ? ' · terminada' : ''}` : isOn('carrera') ? 'sin carrera' : `se abre en el nivel ${UNLOCK.carrera + 1}`;
  const raceTable = `<p class="dline">Se abre en el nivel ${UNLOCK.carrera + 1}. Tú le das <b>Empezar</b> (inscripción gratis). Corres contra <b>${RACE_BOTS} viajeros</b> simulados en el teléfono, sin servidor: todo se sortea al empezar y recargar no cambia nada.</p>
    <p class="dline">Cada <b>nivel nuevo del camino</b> que ganas <b>al primer intento</b> es un escalón. Perderlo, rendirte o abandonarlo te saca (se avisa antes). Las ayudas sí se valen; repetir niveles ganados, eventos y secretos no cuentan. Sin tiempo límite. Los viajeros suben contigo escalón por escalón o se caen (cada uno pasa cada nivel con 86%).</p>
    <p class="dline">Al llegar al ${RACE_STEPS}: el lugar es por <b>estrellas</b> entre los que llegaron (${RACE_STEPS * 3}★ = 1.º; si empatas, el lugar es tuyo; tope 4.º). Si te caes: cofre chico de cobre con ${RACE_LOSE.base} + ${RACE_LOSE.step} por escalón (aquí, con 3 escalones: ${fmtN(raceLosePrize(3).coins)}). Siempre se da algo. Al terminar, <b>${RACE_WAIT / 60000} minutos</b> para la siguiente. Premios ×${raceK().toFixed(1)} aquí (+10% por constelación, tope ×3).</p>
    <table class="dtable"><tr><th>Lugar</th><th>Cofre</th><th>Monedas</th><th>Ayudas</th></tr>${[1, 2, 3, 4].map((n) => { const p = racePrize(n); return `<tr><td>${n}.º</td><td>${p.metal}</td><td>${fmtN(p.coins)}</td><td class="dname">${helpsTxt(p)}</td></tr>`; }).join('')}</table>`;
  // Reglas (15 nov 2026, pedido del usuario): lo de cómo funcionan las cosas, aparte del recuento (camino y tienda).
  // 15 nov 2026 (pedido del usuario): cada regla en su tarjeta, con su icono, título y subtítulo (cómo va hoy).
  const rule = (k, ico, t, sub, html) => `<section class="dsec drule r-${k}"><h4><span class="dr-ico">${ico}</span><span class="dr-t">${t}<small>${sub}</small></span></h4>${html}</section>`;
  const rulesHTML = [
    rule('foe', `<span class="rd-foe">${FOE_ICON.kraken()}</span>`, 'Jefes de constelación', BOSS_ORDER.map((k) => BOSS_NAMES[k].replace(/^El /, '')).join(' → '), foeTable),
    rule('build', icon('estacionBase'), 'Construir con estrellas', buildSub, buildTable),
    rule('race', icon('carrera'), 'Carrera de 7', raceSub, raceTable),
    rule('slot', icon('tragamonedas'), 'Tragamonedas', slotWhy(), slotTable),
    rule('rescue', icon('nave'), 'Nave de rescate', rescueSub(), rescueTable),
    rule('pass', icon('pasaporte'), 'Pasaporte', `${passCount().toLocaleString('es-MX')} niveles distintos · ${save.pass?.s || 0} de ${PASS_MAX} sellos`, passTable),
    rule('secret', icon('starSecret'), 'Secretos', `${secretCount()} ganados · ${save.pass?.x || 0} de ${SECRET_MAX} premios`, secretTable),
  ].join('');
  // Secciones con título; cada botón dice en corto lo que hace (la explicación larga va en su title).
  const S = [
    // Orden del menú (10 nov 2026, pedido del usuario): de lo más importante a lo menos.
    // General (10 nov 2026): herramientas, volver a explicar y códigos de regalo en un grupo, cada uno con su parte.
    { t: 'General', items: [], parts: [
      { k: 'gen', h: 'Herramientas', ico: 'gear', items: [
        { l: 'Galería de niveles', cls: 'gold', fn: onGallery },
        { l: 'Ir al tablero', cls: 'gold', title: 'Escribe un nivel y juega su tablero (gratis, sin guardar), como desde la galería', fn: onGoLevel },
        { l: 'Galería de planetas', cls: 'gold', title: 'Cada tipo de planeta: verlo en el mapa o jugar en su mesa', fn: onPlanets },
        { l: `Avisos fuera del nivel: ${prefs.devQuiet ? 'no' : 'sí'}`, title: 'Apaga las ventanas que salen solas en el mapa (desbloqueos, festejos, nave de rescate, tragamonedas…) para moverte sin cerrarlas; lo pendiente sale al prenderlos', fn: () => { prefs.devQuiet = !prefs.devQuiet; persist(); updateCoins(); toast(`Avisos fuera del nivel: ${prefs.devQuiet ? 'no' : 'sí'}`); onRefresh(); } },
        { l: `Boosters infinitos: ${prefs.devInfinite ? 'sí' : 'no'}`, fn: () => { prefs.devInfinite = !prefs.devInfinite; persist(); toast(`Boosters infinitos: ${prefs.devInfinite ? 'sí' : 'no'}`); } },
        { l: '+20,000 monedas', fn: () => ((save.coins += 20000), persist(), updateCoins()) },
        // 9 nov 2026: para ver todo sin avanzar niveles (dev es caja de pruebas: al apagarlo vuelve tu partida).
        { l: 'Darme toda la tienda', title: 'Te da todo lo que se compra en la tienda, aunque tenga candado por mundo', fn: () => { for (const sec in ITEMS) ITEMS[sec].forEach((it) => !it.ev && (save.owned[`${sec}:${it.k}`] = 1)); persist(); toast('Ya tienes toda la tienda'); } },
        { l: 'Darme todos los exclusivos', title: 'Te da todos los premios exclusivos: evento del mes, festividades, colecciones, lluvia de meteoritos, código de regalo y logros', fn: () => { for (const sec in ITEMS) ITEMS[sec].forEach((it) => it.ev && (save.owned[`${sec}:${it.k}`] = 1)); persist(); toast('Ya tienes todos los exclusivos'); } },
        { l: `Medidas de pantalla: ${prefs.screenInfo ? 'sí' : 'no'}`, title: 'Recuadro con lo que dice el navegador del tamaño de la pantalla (para revisar el iPhone)', fn: () => { prefs.screenInfo = !prefs.screenInfo; persist(); dispatchEvent(new Event('screeninfo')); toast(`Medidas de pantalla: ${prefs.screenInfo ? 'sí' : 'no'}`); } },
      ] },
      { k: 'exp', h: 'Volver a explicar', ico: 'replay', items: [
        { l: 'Explicar mecánicas', title: 'Las explicaciones de cada mecánica salen otra vez', fn: () => ((save.seen = {}), persist(), toast('Las explicaciones saldrán otra vez')) },
        { l: 'Recorrido de botones', title: 'El recorrido de los botones (izquierda, arriba, eventos y Jugar) sale otra vez al cerrar este menú', fn: () => { delete save.sideTour; persist(); onRefresh(); } },
        // 8 nov 2026: los avisos de desbloqueo salen una sola vez por jugador (Reiniciar progreso los conserva).
        { l: 'Avisos de desbloqueo', title: 'Racha, misiones, lluvia de meteoritos, logros, colecciones, evento del mes y festividades: sus ventanas de "¡Nuevo!" salen otra vez (las que ya tengas abiertas, al volver al mapa)', fn: () => { save.intro = {}; delete save.metSeen; persist(); toast('Los avisos de desbloqueo saldrán otra vez'); onRefresh(); } },
      ] },
      { k: 'cod', h: 'Códigos de regalo', ico: 'gift', sub: prefs.codeLot ? `${prefs.codeLot.length} hechos` : 'aún no hay', items: [
        { l: prefs.codeLot ? 'Hacer otro lote' : 'Hacer lote', cls: 'gold', title: 'Uno de cada cosa del Tesoro escondido, 20 de monedas (100 a 500), comodines, deshacer y boletos. Los de antes siguen sirviendo', fn: () => (makeLot(), openCodeList()) },
        prefs.codeLot && { l: 'Ver los códigos', fn: openCodeList },
        { l: 'Un código suelto', title: 'Elige qué da: monedas, ayudas o una cosa del Tesoro escondido', fn: openOneCode },
      ] },
    ] },
    { t: 'Avance', sub: `vas en el mundo ${w + 1}`, items: [
      { l: `Abrir mundo ${w + 1}`, fn: () => (completeWorlds(w, w), onRefresh()) },
      { l: `Abrir constelación ${r + 1}`, fn: () => (completeWorlds(w, Math.min(r * REGION + REGION - 1, TOTAL_LEVELS / LEVELS_PER_WORLD - 1)), onRefresh()) },
      { l: 'Abrir todo', fn: () => { save.next = TOTAL_LEVELS - 1; save.open = Math.floor(save.next / LEVELS_PER_WORLD); save.run = null; persist(); onRefresh(); } },
      // Volver a jugar como nuevo el último nivel ganado (cobra boleto, cuenta para la racha, festejo completo).
      save.next > 0 && { l: `Reiniciar nivel ${save.next}`, title: 'El último nivel normal ganado vuelve a estar sin ganar', fn: () => {
        const g = save.next - 1, wg = Math.floor(g / LEVELS_PER_WORLD);
        delete save.stars[g];
        save.next = g;
        // Si era el jefe: el mundo siguiente se vuelve a cerrar (o se quita el boleto dorado que dio y no se gastó),
        // así al ganarlo otra vez salen el cofre y la apertura del mundo como la primera vez.
        if (g % LEVELS_PER_WORLD === LEVELS_PER_WORLD - 1) {
          const tk = wg % 10 === 9 ? 'cgold' : 'gold';
          if (save.open > wg) save.open = wg;
          else if (save[tk] > 0) save[tk]--;
        }
        // Jefe de constelación: su cofre de jefe derrotado se puede volver a cobrar.
        if (save.foeWon) save.foeWon = save.foeWon.filter((x) => x !== g);
        // Y su plinko de antes de pelear vuelve a salir.
        if (save.plinko) save.plinko = save.plinko.filter((x) => x !== g);
        if (save.run?.g === g) save.run = null;
        persist();
        toast(`Nivel ${g + 1} otra vez sin ganar`);
        onRefresh();
      } },
      { l: `Ir al jefe del mundo ${w + 1}`, title: 'Gana con 3★ los niveles que faltan antes del jefe del planeta', fn: () => {
        const boss = w * LEVELS_PER_WORLD + LEVELS_PER_WORLD - 1;
        if (save.next >= boss) return toast('Ya estás en el jefe');
        for (let g = save.next; g < boss; g++) save.stars[g] = 3;
        save.next = boss;
        save.run = null;
        persist();
        toast(`Siguiente: el jefe del mundo ${w + 1}`);
        onRefresh();
      } },
      // Para probar cómo se abre la siguiente constelación (boleto de constelación y monedas).
      { l: `Ir al último jefe de la constelación ${r + 1}`, title: 'Gana con 3★ todo hasta el jefe del mundo 10 de esta constelación', fn: () => {
        const last = r * REGION + REGION - 1, boss = last * LEVELS_PER_WORLD + LEVELS_PER_WORLD - 1;
        if (save.next >= boss) return toast('Ya estás en el último jefe');
        if (last > w) completeWorlds(w, last - 1);
        for (let g = save.next; g < boss; g++) save.stars[g] = 3;
        save.next = boss;
        save.open = Math.max(save.open, last);
        save.run = null;
        persist();
        toast(`Siguiente: el jefe del mundo ${last + 1}, el último de la constelación`);
        onRefresh();
      } },
      // En pruebas, empezar de cero también vuelve a enseñar los avisos de desbloqueo (el Reiniciar de Ajustes no).
    ] },
    // Misiones del día, logros, racha y carrera de 7 (10 nov 2026): un solo grupo con su parte cada uno, de su color (como sus
    // tarjetas de festejo), y arriba "Premios mezclados" para ver los festejos juntos.
    { t: 'Misiones, logros y racha', items: [
      { l: 'Premios mezclados', cls: 'gold', title: 'Siguiente premio de racha, una misión y un logro: para ver sus festejos juntos', fn: () => devDo([devStreakNext, devMisOne, devAchievementOne], onRefresh) },
    ], parts: [
      { k: 'racha', h: 'Racha cohete', ico: 'rocket', sub: `va en ${dailyStreak().n}`, items: [
        { l: 'Siguiente premio', fn: () => devDo([devStreakNext], onRefresh) },
        { l: '+1 victoria (3★)', fn: () => (streakWin(3), onRefresh()) },
        { l: 'Perderla', fn: () => (streakLose(), onRefresh()) },
        { l: 'Pasar al otro día', fn: () => ((save.devDay = (save.devDay || 0) + 1), persist(), onRefresh()) },
      ] },
      // Regalo diario (13 nov 2026): mover el día sin esperar.
      { k: 'mis', h: 'Regalo diario', ico: 'gift', sub: `día ${((save.daily?.day || 0) % 28) + 1} · ${save.daily?.shield || 0} escudos`, items: [
        { l: 'Reclamar otra vez', title: 'Como si fuera el día siguiente', fn: () => devDaily(save.daily?.day || 0, 1, onRefresh) },
        { l: 'Ir al día 7', fn: () => devDaily(6, 1, onRefresh) },
        { l: 'Ir al día 28', title: 'El 4.º agujero de gusano: arma el planeta y da un escudo', fn: () => devDaily(27, 1, onRefresh) },
        { l: 'Faltar un día', title: 'Como si no hubieras entrado ayer (con escudo te salva)', fn: () => devDaily(save.daily?.day || 0, 2, onRefresh) },
        { l: 'Darme un escudo', fn: () => ((save.daily = { ...save.daily, shield: Math.min(3, (save.daily?.shield || 0) + 1) }), persist(), onRefresh()) },
        // 14 nov 2026 (pedido del usuario): volver a ver la ventana de reglas que sale la primera vez.
        { l: 'Ver el aviso del regalo diario', title: 'La ventana «¡Nuevo regalo diario!» con sus reglas: sale al abrir el regalo diario', fn: () => (save.intro && delete save.intro.regalo, persist(), onRefresh(), toast('Abre el regalo diario para ver su aviso')) },
      ] },
      { k: 'mis', h: 'Misiones del día', ico: 'misiones', sub: `${missions().list.filter(missionDone).length}/3 cumplidas`, items: [
        { l: 'Cumplir una', title: 'Una de las de hoy que falte, al azar', fn: () => devDo([devMisOne], onRefresh) },
        { l: 'Cumplir las 3', fn: () => { for (const x of missions().list) x.n = x.goal; persist(); onRefresh(); } },
        { l: 'Otras misiones', title: 'Escoge 3 nuevas (como si fuera otro día, sin mover la fecha)', fn: () => { save.misSeed = (save.misSeed || 0) + 1; save.mis = null; missions(); onRefresh(); } },
      ] },
      { k: 'logro', h: 'Logros', ico: 'trophy', sub: `${ACHIEVEMENTS.reduce((n, l) => n + achievementGot(l), 0)} medallas`, items: [
        { l: 'Completar uno', title: 'Uno al azar llega a su siguiente medalla y al cerrar se cobra su premio', fn: () => devDo([devAchievementOne], onRefresh) },
        { l: 'Subir todos un escalón', fn: () => { const st = (save.stats ||= {}); for (const l of ACHIEVEMENTS) { const k = l.best ? `${l.k}Best` : l.k; st[k] = Math.max(st[k] || 0, l.steps.find((n) => n > (st[k] || 0)) || st[k]); } persist(); onRefresh(); } },
      ] },
      // Carrera de 7 (18 nov 2026): cada momento sin jugar los 7 niveles (estos sí dan su premio).
      { k: 'carrera', h: 'Carrera de 7', ico: 'carrera', sub: race()?.on ? `escalón ${race().step}/${RACE_STEPS}${race().out ? ' · te caíste' : race().done ? ' · terminada' : ''}` : 'sin carrera', items: [
        { l: 'Ver la carrera', cls: 'gold', fn: () => onPrize('carrera') },
        // 18 nov 2026 (pedido del usuario): volver a ver la ventana «¡Nueva: Carrera de 7!» del nivel 61.
        { l: 'Ver el aviso de bienvenida', title: 'La ventana «¡Nueva: Carrera de 7!» con sus reglas: sale al volver al mapa', fn: () => { if (save.intro) delete save.intro.carrera; persist(); onRefresh(); } },
        { l: 'Empezar', fn: () => (raceStart(), onPrize('carrera')) },
        ...[3, 2, 1].map((n) => ({ l: `Ganar escalón ${n}★`, title: 'Cuenta como si ganaras el siguiente nivel al primer intento (no avanza el camino)', fn: () => devRaceWin(n) })),
        { l: 'Perder', title: 'Te caes: cofre chico por los escalones que llevabas', fn: () => { if (!raceOn()) raceStart(); race().lv = save.next; raceLose(save.next); onPrize('carrera'); } },
        ...[1, 2, 3, 4].map((n) => ({ l: `Terminar ${n}.º`, title: 'Te deja en el escalón 6 con los viajeros acomodados para ese lugar y gana el 7', fn: () => devRaceEnd(n) })),
        { l: 'Sin espera', title: 'Se puede empezar otra ya', fn: () => { if (race()) race().next = 0; persist(); onRefresh(); } },
      ] },
      // Tripulación lunar (19 nov 2026): unirte, sumar tus estrellas (los cofres salen al volver al mapa) y otra semana.
      { k: 'tripulacion', h: 'Tripulación lunar', ico: 'tripulacion', sub: crew().on ? `${crewTotal()} de ${CREW_GOALS.at(-1)} estrellas · ${crew().got} de 3 bases${crew().paid ? ' · cobrado' : ''}` : 'sin unirte esta semana', items: [
        { l: 'Ver la tripulación', cls: 'gold', fn: () => onPrize('tripulacion') },
        { l: 'Ver el aviso de bienvenida', title: 'La ventana «¡Nueva: Tripulación lunar!» con sus reglas: sale al volver al mapa', fn: () => { if (save.intro) delete save.intro.tripulacion; persist(); onRefresh(); } },
        ...[10, 30, 60].map((n) => ({ l: `+${n} mías`, title: 'Suma estrellas tuyas a la semana (te une si no estabas); los cofres salen al volver al mapa', fn: () => { const c = crew(); c.on = true; c.mine += n; persist(); onRefresh(); } })),
        { l: 'Terminar', cls: 'gold', title: 'Te inscribe y suma lo que falta para llegar al oro: al volver al mapa salen los cofres que falten y luego queda bloqueada con su reloj', fn: () => { const c = crew(); c.on = true; c.mine += Math.max(0, CREW_GOALS.at(-1) - crewTotal(c)); persist(); onRefresh(); } },
        { l: 'Cerrar la semana', title: 'Como si ya fuera lunes: te paga el cofre de la base más alta (si no llegaron al oro) y sale al volver al mapa; luego el boleto', fn: () => { const c = crew(); c.w--; persist(); onRefresh(); } },
        { l: 'Otra semana', title: 'Borra la de esta semana: viajeros nuevos y otra vez el boleto para inscribirte', fn: () => { delete save.crew; persist(); onRefresh(); } },
      ] },
      // Pasaporte y secretos (11 nov 2026): sumar lo que falta para el siguiente sello o premio (se festeja al volver al
      // mapa) y darte sus exclusivos sin cobrarlos. Van al final del grupo (Premios mezclados no los incluye).
      { k: 'pase', h: 'Pasaporte', ico: 'pasaporte', sub: `${passCount().toLocaleString('es-MX')} niveles · ${save.pass?.s || 0} de ${PASS_MAX} sellos`, items: [
        { l: 'Siguiente sello', cls: 'gold', title: 'Suma los niveles que faltan para el siguiente sello (solo cuenta en el pasaporte)', fn: () => (save.pass?.s || 0) < PASS_MAX && ((save.devPass = (save.devPass || 0) + passGoal((save.pass?.s || 0) + 1) - passCount()), persist(), onRefresh()) },
        { l: 'Darme sus exclusivos', title: 'Postales, título, fondo, reverso y marco de los sellos, sin cobrar los sellos', fn: () => passGive('pase') },
      ] },
      { k: 'sec', h: 'Secretos', ico: 'starSecret', sub: `${secretCount()} ganados · ${save.pass?.x || 0} de ${SECRET_MAX} premios`, items: [
        { l: 'Siguiente premio', cls: 'gold', title: 'Suma los secretos que faltan para el siguiente premio (solo aquí; no abre niveles)', fn: () => (save.pass?.x || 0) < SECRET_MAX && ((save.devSec = (save.devSec || 0) + Math.max(0, secretGoal((save.pass?.x || 0) + 1) - secretCount())), persist(), onRefresh()) },
        { l: 'Darme sus exclusivos', title: 'Título, postal, fondo, reverso, disfraz, marco y caras de los premios de secretos', fn: () => passGive('secreto') },
      ] },
    ] },
    // Eventos (10 nov 2026): del mes, del día (festividad) y colección en un solo grupo, cada uno con su parte.
    { t: 'Eventos', items: [], parts: [
      { k: 'mes', h: 'Evento del mes', ico: 'planet', tags: [['tragamonedas', 'Tragamonedas', 'Sale en la preventa y el mero día si no has comprado la entrada (una tirada por edición)']], sub: evNow ? `${evNow.name} · nivel ${Math.min(evNow.state.k + 1, EVENT_LEVELS)} de ${EVENT_LEVELS} · ${evNow.state.tk ? 'con boleto' : 'sin boleto'}` : 'no hay este mes', items: [
        { l: evNow ? 'Siguiente evento' : 'Ir al próximo', fn: () => ((save.devDay = (save.devDay || 0) + daysToNextEvent()), persist(), onRefresh()) },
        { l: 'Día antes del próximo', title: 'Mueve el reloj al último día del mes anterior: su botón sale gris con candado y la cuenta regresiva', fn: () => ((save.devDay = (save.devDay || 0) + daysToNextEvent() - 1), persist(), onRefresh()) },
        evNow && { l: 'Darme un boleto', title: 'Da el boleto sin esperar las 48 horas', fn: () => evSet({}) },
        evNow && { l: 'Ir al jefe del planeta', fn: () => evSet({ k: Math.min(EVENT_LEVELS - 1, Math.floor(evNow.state.k / EVENT_PER_PLANET) * EVENT_PER_PLANET + EVENT_PER_PLANET - 1) }) },
        evNow && { l: 'Siguiente planeta', fn: () => evSet({ k: Math.min(EVENT_LEVELS - 1, (Math.floor(evNow.state.k / EVENT_PER_PLANET) + 1) * EVENT_PER_PLANET) }) },
        evNow && { l: 'Ganar todo hasta el último jefe', title: 'Gana los niveles que faltan (con sus premios) y te deja en el jefe del último planeta', fn: () => (ev().state.tk = 1, ev().state.run = null, winTo(ev, evEnter, evWin, EVENT_LEVELS - 1)) },
      ] },
      { k: 'dia', h: 'Festividad del día', ico: 'calavera', tags: [['tragamonedas', 'Tragamonedas', 'Sale en la preventa y el mero día si no has comprado la entrada (una tirada por edición)']], sub: `${festNow ? `${festNow.name} · ${festNow.soon ? (festNow.inDays > 1 ? `en ${festNow.inDays} días` : 'mañana') : `nivel ${Math.min(festNow.state.k + 1, FL)} de ${FL}`}` : festNext ? `próxima: ${festNext.name} en ${festNext.days} días` : 'ninguna lista'}${isOn('fiesta') ? '' : ` · se abre en el nivel ${UNLOCK.fiesta}`}`, items: [
        festNext && festNext.days > 3 && { l: `3 días antes de: ${festNext.name}`, title: 'Mueve el reloj a 3 días de la siguiente fiesta: su botón sale gris con la cuenta regresiva', fn: () => toDay(festNext.days - 3) },
        festNow?.soon && { l: 'Empezarla', title: 'Mueve el reloj al día de la fiesta', fn: () => toDay(festNow.inDays) },
        festOn && { l: 'Ir al jefe del planeta', fn: () => festSet({ k: Math.min(FL - 1, Math.floor(festNow.state.k / FN) * FN + FN - 1) }) },
        festOn && { l: 'Siguiente planeta', fn: () => festSet({ k: Math.min(FL - 1, (Math.floor(festNow.state.k / FN) + 1) * FN) }) },
        festOn && { l: 'Ganar todo hasta el último jefe', title: 'Gana los niveles que faltan (con sus premios) y te deja en el jefe del último planeta', fn: () => ((festival().state.run = null), winTo(festival, festEnter, festWin, FL - 1)) },
        festOn && { l: 'Empezar de cero', fn: () => ((save.fi = null), persist(), onRefresh()) },
        // Tragamonedas galáctico (14 nov 2026, js/slot.js): sale en la preventa y el día de la fiesta si no has comprado
        // la entrada; una tirada por edición.
        { l: 'Tragamonedas otra vez', title: 'Borra las tiradas cobradas: vuelve a salir en el mapa (en preventa o el día de la fiesta)', fn: () => (delete save.spins, persist(), onRefresh()) },
        { l: 'Abrir la tragamonedas', title: 'De prueba: no da monedas ni marca nada', fn: () => openSlot({ test: true }) },
        { l: 'Ver el jackpot', title: 'De prueba: caen los 4 agujeros negros', fn: () => openSlot({ test: true, force: 'jackpot' }) },
        { l: 'Quedarme con 300 monedas', title: 'Para que salga la tirada', fn: () => ((save.coins = 300), persist(), onRefresh()) },
        { l: 'Ver el paquete de festividades', cls: 'gold', title: 'Leyendas y fiestas de México, América, Europa y Oriente: cada una con su mesa y sus 7 exclusivos (solo para ver, no te da nada)', fn: onFestivals },
        { l: 'Ver el aviso de Festividades', title: `La ventana que sale al desbloquearlas (nivel ${UNLOCK.fiesta + 1}), con 3 iconos`, fn: () => (save.intro && delete save.intro.fiesta, persist(), onRefresh()) },
        { l: 'Ver el aviso de Leyendas', title: `La ventana que sale al llegar al nivel ${UNLOCK.fiesta2}, con las festividades nuevas`, fn: () => (save.intro && delete save.intro.fiesta2, persist(), onRefresh()) },
        { l: 'Ver el aviso de Fiestas de México', title: `La ventana que sale al llegar al nivel ${UNLOCK.fiesta3 + 1}`, fn: () => (save.intro && delete save.intro.fiesta3, persist(), onRefresh()) },
        { l: 'Ver el aviso de Fiestas de América', title: `La ventana que sale al llegar al nivel ${UNLOCK.fiesta4 + 1}`, fn: () => (save.intro && delete save.intro.fiesta4, persist(), onRefresh()) },
        { l: 'Ver el aviso de Fiestas de Europa', title: `La ventana que sale al llegar al nivel ${UNLOCK.fiesta5 + 1}`, fn: () => (save.intro && delete save.intro.fiesta5, persist(), onRefresh()) },
        { l: 'Ver el aviso de Fiestas de Oriente', title: `La ventana que sale al llegar al nivel ${UNLOCK.fiesta6 + 1}`, fn: () => (save.intro && delete save.intro.fiesta6, persist(), onRefresh()) },
      ] },
      { k: 'col', h: 'Colección', ico: colNow?.token || COLLECTIONS[0].token, sub: colNow ? `${colNow.name} · ${colNow.state.n} fichas` : 'no hay esta semana', items: [
        { l: colNow ? 'Siguiente colección' : 'Ir a la próxima', fn: () => ((save.devDay = (save.devDay || 0) + daysToNextCol()), persist(), onRefresh()) },
        colNow && { l: '+500 fichas', fn: () => ((col().state.n += 500), persist(), onRefresh()) },
        colNow && { l: 'Ver su bienvenida', fn: () => ((col().state.intro = false), persist(), onRefresh()) },
      ] },
    ] },
    // Lluvias (12 nov 2026, el usuario: juntas): meteoritos y estrellas, cada una con sus botones en el mismo orden.
    { t: 'Lluvias', items: [], parts: [
      { k: 'met', h: 'Lluvia de meteoritos', ico: 'meteoro', sub: `${metOn ? `cayendo · quedan ${Math.ceil(metNow.left() / 6e4)} min · premio ${metNow.state.prize ? 'ya dado' : 'pendiente'}` : 'no está cayendo'}${(save.next || 0) >= MET_FROM ? '' : ` · te cae desde el nivel ${MET_FROM}`}`, items: [
        !metNow && { l: 'Hacerla caer', cls: 'gold', title: 'Empieza una lluvia de 30 minutos ahora (aunque no hayas llegado a su nivel)', fn: () => ((save.devMet = Date.now()), (save.devStar = 0), (save.devRain = null), persist(), onRefresh()) },
        metOn && { l: 'Terminarla', fn: () => { if (save.devMet) save.devMet = 0; else save.devMetOff = metNow.id; persist(); onRefresh(); } },
        metOn && { l: 'Premio otra vez', title: 'El siguiente nivel con 3★ vuelve a dar el premio de esta lluvia', fn: () => ((metNow.state.prize = false), persist(), toast('El premio vuelve a estar pendiente')) },
        metOn && { l: 'Siguiente premio: exclusivo', title: 'El siguiente nivel con 3★ da uno de los exclusivos de meteoro que te faltan (con su ventana)', fn: () => { if (!metItems().some((x) => !owns(x.sec, x.k))) return toast('Ya tienes los 5 exclusivos'); metNow.state.prize = false; save.devMetItem = 1; persist(); toast('Gana un nivel con 3★: te cae un exclusivo'); } },
        metOn && { l: 'Ver su aviso', title: 'El aviso de esta lluvia al volver al mapa', fn: () => ((metNow.state.intro = false), persist(), onRefresh()) },
        { l: 'A 1 meteoro de las monedas', title: `Los meteoros cruzan el cielo del mapa durante la lluvia · ${popTxt('meteoro')}`, fn: () => popNear('meteoro') },
        { l: 'Ver aviso de primera vez', title: 'Vuelven a salir la ventana de desbloqueo (al volver al mapa) y la explicación completa de la siguiente lluvia', fn: () => (delete save.metSeen, save.intro && delete save.intro.meteoro, persist(), toast('Saldrán la ventana de desbloqueo y el aviso completo')) },
        { l: 'Darme sus exclusivos', title: 'Meteorín, Cazaestrellas, Lluvia de estrellas, Meteoro y Cielo de meteoros: para verlos en tu perfil y en la tienda', fn: () => { metItems().forEach((x) => (save.owned[`${x.sec}:${x.k}`] = 1)); persist(); toast('Ya tienes los 5 exclusivos de meteoro'); } },
      ] },
      { k: 'star', h: 'Lluvia de estrellas', ico: 'starFall', sub: `${starOn ? `cayendo · quedan ${Math.ceil(metNow.left() / 6e4)} min · premios ${metPrizes(metNow.state)} de 3` : `próxima: ${new Date(nextShowers(1, true)[0].at - (save.devDay || 0) * 864e5).toLocaleString('es-MX', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`}${(save.next || 0) >= STAR_FROM ? '' : ` · te cae desde el nivel ${STAR_FROM + 1}`}`, items: [
        !metNow && { l: 'Hacerla caer', cls: 'gold', title: 'Empieza una lluvia de estrellas de 15 minutos ahora (aunque no hayas llegado a su nivel)', fn: () => ((save.devStar = Date.now()), (save.devMet = 0), (save.devRain = null), persist(), onRefresh()) },
        starOn && { l: 'Terminarla', fn: () => { if (save.devStar) save.devStar = 0; else save.devMetOff = metNow.id; persist(); onRefresh(); } },
        starOn && { l: 'Premios otra vez', title: 'Los siguientes 3 niveles con 3★ vuelven a dar premio', fn: () => ((metNow.state.prize = 0), persist(), toast('Los 3 premios vuelven a estar pendientes')) },
        starOn && { l: 'Siguiente premio: exclusivo', title: 'El siguiente nivel con 3★ da uno de los exclusivos de la lluvia de estrellas que te faltan (con su ventana)', fn: () => { if (!metItems('star').some((x) => !owns(x.sec, x.k))) return toast('Ya tienes los 5 exclusivos'); if (metPrizes(metNow.state) >= 3) metNow.state.prize = 2; save.devMetItem = 1; persist(); toast('Gana un nivel con 3★: te cae un exclusivo'); } },
        starOn && { l: 'Ver su aviso', title: 'El aviso de esta lluvia al volver al mapa', fn: () => ((metNow.state.intro = false), persist(), onRefresh()) },
        { l: 'A 1 estrella de las monedas', title: `Las estrellas fugaces cruzan el cielo del mapa durante la lluvia de estrellas · ${popTxt('estrella')}`, fn: () => popNear('estrella') },
        { l: 'Ver aviso de primera vez', title: 'Vuelven a salir la ventana de desbloqueo (al volver al mapa) y la explicación completa de la siguiente lluvia', fn: () => (delete save.starSeen, save.intro && delete save.intro.estrellas, persist(), toast('Saldrán la ventana de desbloqueo y el aviso completo')) },
        { l: 'Darme sus exclusivos', title: 'Pide un deseo, Deseo fugaz, Cielo de deseos, Lluvia dorada y Estrellas fugaces: para verlos en tu perfil y en la tienda', fn: () => { metItems('star').forEach((x) => (save.owned[`${x.sec}:${x.k}`] = 1)); persist(); toast('Ya tienes los 5 exclusivos de la lluvia de estrellas'); } },
      ] },
      // Lluvias nuevas (14 nov 2026): los mismos botones para cada una.
      ...NEW_RAINS.map((k) => {
        const K = SHOWERS[k], on = metNow?.K.kind === k, nx = nextShowers(1, false, k)[0];
        const UNL = { comet: 'cometas', aurora: 'aurora', crystal: 'cristales' }[k];
        return { k, h: K.name, ico: K.ico, sub: `${on ? `cayendo · quedan ${Math.ceil(metNow.left() / 6e4)} min · premios ${metPrizes(metNow.state)} de ${K.prizes}` : nx ? `próxima: ${new Date(nx.at - (save.devDay || 0) * 864e5).toLocaleString('es-MX', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}` : 'sin fecha'}${(save.next || 0) >= K.from ? '' : ` · te cae desde el nivel ${K.from}`}${k === 'aurora' && !colNow ? ' · solo con colección abierta' : ''}`, items: [
          !metNow && { l: 'Hacerla caer', cls: 'gold', title: `Empieza una ${K.name.toLowerCase()} de ${K.min} minutos ahora (aunque no hayas llegado a su nivel)`, fn: () => ((save.devRain = { kind: k, at: Date.now() }), (save.devMet = 0), (save.devStar = 0), persist(), onRefresh()) },
          on && { l: 'Terminarla', fn: () => { if (save.devRain) save.devRain = null; else save.devMetOff = metNow.id; persist(); onRefresh(); } },
          on && { l: 'Premios otra vez', title: `Los siguientes niveles con 3★ vuelven a dar premio (${K.prizes})`, fn: () => ((metNow.state.prize = 0), persist(), toast('Los premios vuelven a estar pendientes')) },
          on && { l: 'Siguiente premio: exclusivo', title: 'El siguiente nivel con 3★ da uno de sus exclusivos que te faltan (con su ventana)', fn: () => { if (!metItems(k).some((x) => !owns(x.sec, x.k))) return toast('Ya tienes sus 3 exclusivos'); if (metPrizes(metNow.state) >= K.prizes) metNow.state.prize = K.prizes - 1; save.devMetItem = 1; persist(); toast('Gana un nivel con 3★: te cae un exclusivo'); } },
          on && { l: 'Ver su aviso', title: 'El aviso de esta lluvia al volver al mapa', fn: () => ((metNow.state.intro = false), persist(), onRefresh()) },
          K.pop && { l: `A 1 ${K.pop} de las monedas`, title: `Los ${K.pop === 'cristal' ? 'cristales' : 'cometas'} cruzan el cielo del mapa durante la lluvia · ${popTxt(K.pop)}`, fn: () => popNear(K.pop) },
          { l: 'Ver aviso de primera vez', title: 'Vuelven a salir la ventana de desbloqueo (al volver al mapa) y la explicación completa de la siguiente lluvia', fn: () => (save.rainSeen && delete save.rainSeen[k], save.intro && delete save.intro[UNL], persist(), toast('Saldrán la ventana de desbloqueo y el aviso completo')) },
          { l: 'Darme sus exclusivos', title: metItems(k).map((x) => x.k).join(', '), fn: () => { metItems(k).forEach((x) => (save.owned[`${x.sec}:${x.k}`] = 1)); persist(); toast(`Ya tienes los exclusivos de la ${K.name.toLowerCase()}`); } },
        ] };
      }),
    ] },
    // Apuesta (9 nov 2026): brincar al nivel donde se abre cada ×N, para ver su ventana.
    { t: 'Apuesta', sub: `aquí hasta ×${maxBet(save.next)} · escogida ×${save.bet || 1} · gratis hasta ×${save.betFreeN ?? (save.betFree || save.betGift ? 2 : 1)}`, items: [
      ...BET_AT.map(([m, g], i) => ({ l: `Ir al inicio de ×${m} (nivel ${g + 1})`, title: `Deja el camino en el nivel ${g + 1} sin ganar (gana lo de antes o borra lo de después) y su ventana sale sola`, fn: () => (goToLevel(g, i ? BET_AT[i - 1][0] : 1), toast(`Siguiente: nivel ${g + 1}, apuesta hasta ×${m}`), onRefresh()) })),
    ] },
    // Nave de rescate (11 nov 2026): verla ya, o quedarse sin nada para que llegue sola al volver al mapa.
    // 13 nov 2026: hasta 3 veces en 7 días, una al día (save.rescues).
    { t: 'Nave de rescate', sub: rescueSub(), items: [
      { l: 'Ver la nave', cls: 'gold', title: 'Llega la nave con sus 4 cápsulas (sí te da el premio)', fn: onRescue },
      { l: 'Quedarme sin boletos ni monedas', title: 'Boletos y monedas en 0, el regalo de boletos sin listo y la nave lista: llega sola en el mapa', fn: () => ((save.tickets = 0), (save.coins = 0), (save.ticketAt = Date.now()), (save.rescues = []), (save.run = null), persist(), onRefresh()) },
      { l: 'Lista otra vez', title: 'Que pueda volver a llegar (borra las veces de esta semana)', fn: () => ((save.rescues = []), delete save.rescueAt, persist(), onRefresh()) },
    ] },
    // Cofres y cápsulas 3D (18 nov 2026): solo para verlos abrirse; no dan nada.
    { t: 'Cofres y cápsulas', sub: 'solo se ven, no dan nada', items: [
      { l: 'Cofre oro', cls: 'gold', title: 'Cofre del planeta con 30/30 estrellas', fn: () => onPrize('oro') },
      { l: 'Cofre plata', title: 'Cofre del planeta con 27+ estrellas', fn: () => onPrize('plata') },
      { l: 'Cofre bronce', title: 'Cofre del planeta con 23+ estrellas', fn: () => onPrize('bronce') },
      { l: 'Cofre cobre', title: 'Cofre del planeta con pocas estrellas', fn: () => onPrize('sello') },
      ...[1, 2, 3, 4].map((n) => ({ l: `Cofre de carrera ${n}.º`, title: 'La ventana del premio al terminar la carrera de 7 en ese lugar', fn: () => onPrize(`carrera-${n}`) })),
      { l: 'Cofre de carrera (te caíste)', title: 'El cofre chico de cobre por los escalones', fn: () => onPrize('carrera-0') },
      { l: 'Cofre de jefe', title: 'Cofre del jefe derrotado (Kraken), de su color y con su dibujo', fn: () => onPrize('jefe') },
      // 18 nov 2026 (pedido del usuario): cada ventana donde sale una cápsula.
      ...[['met', 'meteoritos'], ['star', 'estrellas'], ['comet', 'cometas'], ['aurora', 'aurora'], ['crystal', 'cristales']].map(([k, n]) => ({ l: `Píldora: ${n}`, title: 'El exclusivo que trae esa lluvia', fn: () => onPrize(`pildora-${k}`) })),
      { l: 'Píldora: código', title: 'Un exclusivo de un código de regalo', fn: () => onPrize('codigo') },
      { l: 'Píldora: código (monedas)', title: 'Un código de regalo de monedas', fn: () => onPrize('codigo-monedas') },
      { l: 'Esfera: evento del mes', title: 'Al completar un planeta del evento del mes', fn: () => onPrize('esfera') },
      { l: 'Esfera: festividad', title: 'Al completar un planeta de una festividad', fn: () => onPrize('esfera-fiesta') },
    ] },
    // Descuentazo (19 nov 2026): el boleto de descuento de 24 h. Sale al volver al mapa al llegar a un escalón de monedas.
    { t: 'Descuentazo', sub: `${(save.coins || 0).toLocaleString('es-MX')} monedas (daría −${Math.round(richOff(save.coins || 0) * 100)}%) · ${(save.vip?.until || 0) > Date.now() ? `−${Math.round(save.vip.off * 100)}% activo` : save.vip?.at && !save.vip.until && Date.now() - save.vip.at < 864e5 ? `boleto de −${Math.round(save.vip.off * 100)}% sin canjear` : 'sin boleto'}`, items: [
      ...RICH_OFF.map(([n, o]) => ({ l: `${n.toLocaleString('es-MX')} monedas (−${Math.round(o * 100)}%)`, title: 'Te deja con esas monedas justas: al volver al mapa sale el boleto si es de más valor que el último o ya pasaron 72 h', fn: () => ((save.coins = n), persist(), onRefresh()) })),
      { l: 'Que se venza el descuento', title: 'El boleto ya canjeado deja de valer', fn: () => (save.vip?.until && (save.vip.until = 1), persist(), onRefresh()) },
      { l: 'Que se vaya el boleto sin canjear', title: 'Pasan las 24 h para canjearlo: se quita su botón', fn: () => (save.vip && !save.vip.until && (save.vip.at = Date.now() - 864e5), persist(), onRefresh()) },
      { l: 'Pasar las 72 h de espera', title: 'Como si el último boleto hubiera salido hace 3 días: al volver al mapa sale otro (si tienes 5,000 o más)', fn: () => (save.vip && (save.vip.at = Date.now() - 72 * 3600e3), persist(), onRefresh()) },
      { l: 'Que me lo vuelvan a dar', title: 'Borra el boleto y el último escalón: sale otra vez al volver al mapa', fn: () => (delete save.vip, persist(), onRefresh()) },
    ] },
    // Construir con estrellas (18 nov 2026): bloques, estaciones y la vista previa de los estilos (10 desde el 19 nov).
    (() => {
      const ds = save.devStation || {}, set = (patch) => ((save.devStation = { n: 5, ...ds, ...patch }), persist(), onRefresh());
      const bset = (fn) => () => { startBuild(); save.build ||= {}; fn(); persist(); onRefresh(); };
      const done = Object.values(save.build || {}).filter((n) => n >= ST_PIECES).length;
      return { t: 'Construir con estrellas', sub: `nivel ${UNLOCK.construir + 1} · ${save.bloques == null ? 'sin abrir' : `${save.bloques} bloques`} · ${done} estacion${done === 1 ? '' : 'es'} terminada${done === 1 ? '' : 's'}`, items: [], parts: [
        { k: 'build', h: 'Estaciones', ico: 'estacionBase', sub: `este mundo (${w + 1}): ${built(w)} de ${ST_PIECES} piezas, estilo ${STATION_STYLES[styleOf(w)].name}`, items: [
          { l: 'Darme 20 bloques', cls: 'gold', fn: bset(() => (save.bloques += 20)) },
          { l: 'Quedarme sin bloques', title: 'Para ver la pieza en gris y el aviso de cuántos faltan', fn: bset(() => (save.bloques = 0)) },
          { l: 'A 1 pieza de terminar este mundo', title: 'Le faltará la última pieza y te alcanzan los bloques: al comprarla sale el cofre', fn: bset(() => { save.build[w] = ST_PIECES - 1; save.bloques = Math.max(save.bloques, PIECE_COST[ST_PIECES - 1]); }) },
          { l: 'A 1 pieza de terminar la constelación', title: 'Las otras 9 estaciones de la constelación quedan listas y a esta le falta una: al comprarla salen el cofre y la cápsula con el siguiente exclusivo (o el cofre extra si ya los tienes todos)', fn: bset(() => { for (let k = r * 10; k < r * 10 + 10; k++) save.build[k] = ST_PIECES; save.build[w] = ST_PIECES - 1; save.bloques = Math.max(save.bloques, PIECE_COST[ST_PIECES - 1]); }) },
          { l: 'Borrar estaciones', fn: bset(() => (save.build = {})) },
          { l: 'Ver el aviso de primera vez', title: 'Vuelve a salir «¡Nuevo: Construir!» al volver al mapa y te da otra vez un bloque por cada estrella', fn: () => { if (save.intro) delete save.intro.construir; delete save.bloques; save.build = {}; persist(); onRefresh(); } },
        ] },
        // 19 nov 2026: los 15 exclusivos de constelación construida, en orden (BUILD_PRIZES).
        { k: 'prizes', h: 'Exclusivos de constelación', ico: 'esfera', sub: (() => { const n = BUILD_PRIZES.findIndex(([sec, k]) => !save.owned[`${sec}:${k}`]); return n < 0 ? 'ya tienes los 15: sale el cofre extra' : `tienes ${n} de 15 · sigue: ${ITEMS[BUILD_PRIZES[n][0]].find((x) => x.k === BUILD_PRIZES[n][1])?.name}`; })(), items: [
          { l: 'Quitarme el siguiente', title: 'Te quita el último que ganaste, para que vuelva a salir', fn: () => { const it = [...BUILD_PRIZES].reverse().find(([sec, k]) => save.owned[`${sec}:${k}`]); if (it) delete save.owned[`${it[0]}:${it[1]}`]; persist(); onRefresh(); } },
          { l: 'Darme el siguiente', title: 'Como si construyeras una constelación (sin ventana)', fn: () => { const it = BUILD_PRIZES.find(([sec, k]) => !save.owned[`${sec}:${k}`]); if (it) save.owned[`${it[0]}:${it[1]}`] = 1; persist(); onRefresh(); } },
          { l: 'Darme los 15', title: 'Para ver el cofre extra al construir otra constelación', fn: () => { BUILD_PRIZES.forEach(([sec, k]) => (save.owned[`${sec}:${k}`] = 1)); persist(); onRefresh(); } },
          { l: 'Quitarme los 15', fn: () => { BUILD_PRIZES.forEach(([sec, k]) => delete save.owned[`${sec}:${k}`]); persist(); onRefresh(); } },
        ] },
        { k: 'preview', h: 'Vista previa de estilos', ico: 'martillo', sub: ds.style ? `${STATION_STYLES[ds.style].name} en todos · ${ds.n ?? 5} de 5 piezas${ds.play ? ' · se arma al entrar' : ''}` : 'apagada: cada constelación con su estilo', items: [
          ...Object.entries(STATION_STYLES).map(([k, x]) => ({ l: x.name, cls: ds.style === k ? 'gold' : '', title: x.pieces.join(', '), fn: () => set({ style: k }) })),
          ds.style && { l: 'Apagar la vista previa', fn: () => set({ style: null }) },
          ...(ds.style ? [1, 2, 3, 4, 5].map((n) => ({ l: `${n} pieza${n > 1 ? 's' : ''}`, cls: (ds.n ?? 5) === n ? 'gold' : '', title: STATION_STYLES[ds.style].pieces.slice(0, n).join(', '), fn: () => set({ n }) })) : []),
          ds.style && { l: `Armarse al entrar: ${ds.play ? 'sí' : 'no'}`, title: 'Al tocar un planeta, sus piezas caen del cielo una por una', fn: () => set({ play: !ds.play }) },
        ] },
      ] };
    })(),
    { t: 'Globos y burbujas', sub: ['globo', 'burbuja'].map(popTxt).join(' · '), items: [
      { l: 'A 1 globo del comodín', fn: () => popNear('globo') },
      { l: 'A 1 burbuja de las monedas', title: 'Las burbujas salen de los premios al ganar cualquier nivel y del cofre del jefe', fn: () => popNear('burbuja') },
    ] },
    // Una por festividad: mueve el reloj al día en que empieza (la de este año). Las de leyendas, solo desde UNLOCK.fiesta2.
  ].map((sec) => ({ ...sec, items: sec.items.filter(Boolean), parts: sec.parts?.map((p) => ({ ...p, items: p.items.filter(Boolean) })) }));
  const all = S.flatMap((sec) => [...sec.items, ...(sec.parts || []).flatMap((p) => p.items)]);
  const btns = (items) => `<div class="dbtns">${items.map((it) => `<button class="btn ${it.cls || 'ghost'}" data-i="${all.indexOf(it)}"${it.title ? ` title="${it.title}"` : ''}>${it.l}</button>`).join('')}</div>`;
  // parts: partes dentro de una sección, cada una con su icono, su color y sus botones.
  // tags: lo que ya trae esa parte (15 nov 2026, el usuario: ver qué tiene cada evento e ir viendo qué más meterle).
  const tagHTML = (t) => `<i class="dtag" title="${t[2] || t[1]}">${icon(t[0])}${t[1]}</i>`;
  const partHTML = (p) => `<div class="dpart dp-${p.k}"><h5>${icon(p.ico)}${p.h}${p.tags ? `<span class="dtags">${p.tags.map(tagHTML).join('')}</span>` : ''}${p.sub ? `<small>${p.sub}</small>` : ''}</h5>${btns(p.items)}</div>`;
  const secHTML = (sec) => `<section class="dsec"><h4>${sec.t}${sec.sub ? `<small>${sec.sub}</small>` : ''}</h4>${sec.html || ''}${sec.items.length ? btns(sec.items) : ''}${(sec.parts || []).map(partHTML).join('')}</section>`;
  const m = openModal({
    title: 'Modo dev',
    cls: 'devmenu',
    wide: true,
    // Tres pestañas: los botones primero (lo que más se usa), el recuento (camino y tienda) y las reglas.
    body: `<div class="dtabs"><button class="dtab on" data-tab="btns">Pruebas</button><button class="dtab" data-tab="count">Recuento</button><button class="dtab" data-tab="rules">Reglas</button></div>
      <div class="dpane" data-pane="count" hidden><section class="dsec">${countHTML}</section></div>
      <div class="dpane" data-pane="rules" hidden>${rulesHTML}</div>
      <div class="dpane" data-pane="btns"><p class="note">Todo lo que hagas aquí es de prueba: al salir del modo dev vuelve tu partida.${(() => { const b = backupInfo(); return b ? `<br>Tu partida guardada: <b>nivel ${b.next + 1}</b>, mundo ${b.open + 1}, ${b.coins.toLocaleString('es-MX')} monedas.` : '<br><b>No hay copia de tu partida</b>: sal y vuelve a entrar al modo dev.'; })()}</p>
      ${S.map(secHTML).join('')}</div>`,
    buttons: [
      { label: 'Empezar de cero las pruebas', cls: 'green', onClick: () => { restoreBackup(); backupOnce(); toast('Tu partida volvió a como estaba'); onRefresh(); } },
      { label: 'Salir del modo dev', cls: 'pink', onClick: () => ((peek.on = false), setDev(false), document.documentElement.classList.remove('dev-on'), toast('Tu partida volvió a como estaba'), onRefresh()) },
    ],
  });
  m.el.querySelector('.dtabs').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (!t) return;
    m.el.querySelectorAll('.dtab').forEach((b) => b.classList.toggle('on', b === t));
    m.el.querySelectorAll('.dpane').forEach((p) => (p.hidden = p.dataset.pane !== t.dataset.tab));
  });
  // Acordeón de los eventos: abre o cierra los renglones de su tipo.
  m.el.querySelectorAll('[data-acc]').forEach((r) => r.addEventListener('click', () => {
    const open = r.classList.toggle('open');
    m.el.querySelectorAll(`[data-of="${r.dataset.acc}"]`).forEach((x, k) => ((x.hidden = !open), x.style.setProperty('--d', `${k * 25}ms`)));
  }));
  m.el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const [t, k] = b.dataset.go.split(':');
    m.close();
    toDay(t === 'm' ? daysToMonth(+k) : daysToFestival(k));
  }));
  m.el.querySelectorAll('.dsec [data-i]').forEach((b) => b.addEventListener('click', () => { m.close(); all[+b.dataset.i].fn(); }));
}

// ---------- Códigos de regalo ----------
// En el teléfono se abre "Compartir" (Notas, WhatsApp…); en la PC se copia.
async function shareText(text, what = 'Copiado') {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      toast(`${icon('check')}${what}`);
    }
  } catch (e) {
    if (e?.name !== 'AbortError') toast('No se pudo copiar');
  }
}
// Todos los códigos hechos, por grupos (acordeón). Tocar uno lo copia. "usado" = ya se canjeó en este teléfono.
function openCodeList() {
  const lot = prefs.codeLot || [];
  const groups = [...new Set(lot.map((c) => c.group))];
  const rows = groups.map((g, i) => {
    const list = lot.filter((c) => c.group === g);
    return `<tr class="dacc" data-acc="c${i}"><td class="dname" colspan="2"><b>${g}</b> <b class="dnum">${list.length}</b><span class="dchev">${icon('chev')}</span></td></tr>
      ${list.map((c) => `<tr class="dsub dcode${usedHere(c.code) ? ' used' : ''}" data-of="c${i}" data-code="${c.code}" hidden><td class="dname">${c.name}</td><td><code>${c.code}</code></td></tr>`).join('')}`;
  }).join('');
  const m = openModal({
    title: 'Códigos de regalo',
    cls: 'devmenu',
    wide: true,
    body: `<p class="note">Cada código sirve una vez. Toca uno para copiarlo. Tachado = ya se usó en este teléfono.</p>
      <table class="dtable dcodes">${rows}</table>`,
    buttons: [
      { label: 'Compartir todos', cls: 'green', keep: true, onClick: () => shareText(lotText(), `${lot.length} códigos copiados`) },
      { label: 'Un código suelto', cls: 'ghost', onClick: openOneCode },
    ],
  });
  m.el.querySelectorAll('[data-acc]').forEach((r) => r.addEventListener('click', () => {
    const open = r.classList.toggle('open');
    m.el.querySelectorAll(`[data-of="${r.dataset.acc}"]`).forEach((x) => (x.hidden = !open));
  }));
  m.el.querySelectorAll('[data-code]').forEach((r) => r.addEventListener('click', () => shareText(`${r.dataset.code} · ${r.firstChild.textContent}`, `${r.dataset.code} copiado`)));
}
// Uno a la medida: qué da (monedas, ayudas o el Tesoro escondido) y cuánto o cuál.
function openOneCode() {
  const opts = KINDS.filter((k) => k.k !== 'event').map((k) => [k.k, k.name]);
  const m = openModal({
    title: 'Un código suelto',
    cls: 'devmenu',
    body: `<section class="dsec dform">
        <label><small>Qué da</small><select data-c="kind">${opts.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>
        <label data-c="nbox"><small>Cuánto</small><input data-c="n" type="number" inputmode="numeric" min="1" value="100"></label>
        <label data-c="ibox" hidden><small>Cuál</small><select data-c="item"></select></label>
      </section>
      <p class="dcode-out" hidden><code></code><small></small></p>`,
    buttons: [
      { label: 'Hacer código', cls: 'gold', keep: true, onClick: () => make() },
      { label: 'Copiar', cls: 'green', keep: true, disabled: true, onClick: () => shareText(`${last.code} · ${last.name}`, `${last.code} copiado`) },
    ],
  });
  const $ = (k) => m.el.querySelector(`[data-c="${k}"]`);
  const out = m.el.querySelector('.dcode-out'), copy = m.el.querySelectorAll('.mbtns .btn')[1];
  let last = null;
  const sync = () => {
    const v = $('kind').value, tre = v === 'item';
    $('nbox').hidden = tre;
    $('ibox').hidden = !tre;
    if (tre) $('item').innerHTML = TREASURE.map((it, i) => `<option value="${i}">${rewardName({ item: it })}</option>`).join('');
    else $('n').value = { coins: 100, wild: 1, undo: 3, tickets: 2 }[v];
  };
  $('kind').addEventListener('change', sync);
  const make = () => {
    const v = $('kind').value, n = Math.round(+$('n').value);
    const r = v === 'item' ? { item: TREASURE[+$('item').value] } : { [v]: v === 'coins' ? Math.round(n / 10) * 10 : n };
    const max = v === 'coins' ? 655350 : 65535;
    if (!r.item && !(r[v] >= 1 && r[v] <= max)) return toast(`Pon un número de 1 a ${max.toLocaleString('es-MX')}${v === 'coins' ? ' (de 10 en 10)' : ''}`);
    last = { group: 'Sueltos', name: rewardName(r), code: makeCode(r, lotNonces()) };
    (prefs.codeLot ||= []).push(last);
    persist();
    out.hidden = false;
    out.querySelector('code').textContent = last.code;
    out.querySelector('small').textContent = last.name;
    copy.disabled = false;
    out.animate([{ scale: 0.8, opacity: 0 }, { scale: 1.06, opacity: 1, offset: 0.6 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
  };
  sync();
}
