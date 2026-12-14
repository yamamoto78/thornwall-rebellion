// Thornwall Rebellion — an original turn-based tactics game.
// Revision: staged screenshot scenes now fill the frame exactly, the battle
// log panel is taller so wrapped lines stay inside it, and the forecast
// scene stages an adjacent duel so counterattack numbers are visible.
// Five rebels fight the Ashen Empire across three maps: a burning village,
// a river crossing, and the throne hall of the Ember Captain. Grid movement
// with terrain costs, hit/damage forecasts, counterattacks, status effects
// (burn, poison, ward), relic drafts between maps, and an S/A/B/C rating.
//
// Controls: click a blue unit to see its movement, click a highlighted tile
// to move, click a red enemy in range to preview the forecast, click the
// enemy again (or press F) to strike. E ends the turn, Esc cancels, arrow
// keys move the cursor, Enter selects. Fully offline, canvas only.

'use strict';

// ---------------------------------------------------------------- constants
const VIEW_W = 1280;
const VIEW_H = 800;
const COLS = 12;
const ROWS = 9;
const TILE = 64;
const BOARD_X = 24;
const BOARD_Y = 104;
const PANEL_X = 824;

const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, avo: 0, color: '#7fae56', dark: '#6f9c4a' },
  R: { name: 'Road', cost: 1, def: 0, avo: 0, color: '#c9b083', dark: '#b89e6f' },
  F: { name: 'Thornwood', cost: 2, def: 2, avo: 20, color: '#4c7a3f', dark: '#3f6834' },
  H: { name: 'Hill', cost: 2, def: 1, avo: 10, color: '#a8a06b', dark: '#948c58' },
  W: { name: 'River', cost: 99, def: 0, avo: 0, color: '#3f7fae', dark: '#356f99' },
  B: { name: 'Bridge', cost: 1, def: 0, avo: 0, color: '#9a7448', dark: '#85643c' },
  T: { name: 'Fort', cost: 1, def: 3, avo: 15, color: '#8d8d99', dark: '#767684' },
  S: { name: 'Throne', cost: 1, def: 3, avo: 15, color: '#b04a5a', dark: '#98404e' },
};

const CLASSES = {
  knight: { label: 'Knight', glyph: 'K', hp: 38, atk: 11, def: 7, spd: 5, mov: 5, rng: [1, 1], hit: 90, crit: 5, color: '#3b6fd4', skill: 'Bulwark: takes 2 less damage when beside an ally.' },
  archer: { label: 'Archer', glyph: 'A', hp: 27, atk: 10, def: 4, spd: 8, mov: 5, rng: [2, 3], hit: 92, crit: 12, color: '#2e9e6b', skill: 'Longshot: +1 range standing on a hill.' },
  mage: { label: 'Pyromancer', glyph: 'M', hp: 25, atk: 13, def: 3, spd: 6, mov: 5, rng: [1, 2], hit: 85, crit: 8, color: '#d4553b', skill: 'Ember splash: hits splash 3 damage and may burn.' },
  cleric: { label: 'Cleric', glyph: 'C', hp: 28, atk: 7, def: 4, spd: 7, mov: 5, rng: [1, 2], hit: 88, crit: 0, color: '#e3c341', skill: 'Mend: heal an ally for 12 and grant a ward.' },
  rogue: { label: 'Rogue', glyph: 'R', hp: 29, atk: 10, def: 4, spd: 11, mov: 6, rng: [1, 1], hit: 94, crit: 25, color: '#7a4fd0', skill: 'Venom edge: strikes poison; +4 damage from behind.' },
  soldier: { label: 'Ash Soldier', glyph: 's', hp: 26, atk: 9, def: 5, spd: 5, mov: 5, rng: [1, 1], hit: 86, crit: 4, color: '#a03a3a', skill: 'Imperial drill.' },
  crossbow: { label: 'Crossbowman', glyph: 'x', hp: 21, atk: 9, def: 3, spd: 6, mov: 5, rng: [2, 2], hit: 88, crit: 8, color: '#8a5a2b', skill: 'Piercing bolts ignore 2 defense.' },
  brute: { label: 'Brute', glyph: 'b', hp: 40, atk: 13, def: 5, spd: 3, mov: 4, rng: [1, 1], hit: 78, crit: 6, color: '#6e3b8a', skill: 'Heavy swings shake the ground.' },
  warlock: { label: 'Warlock', glyph: 'w', hp: 22, atk: 12, def: 3, spd: 6, mov: 5, rng: [1, 2], hit: 84, crit: 10, color: '#3a3a55', skill: 'Hexfire burns the target.' },
  captain: { label: 'Ember Captain', glyph: '!', hp: 50, atk: 14, def: 8, spd: 7, mov: 5, rng: [1, 2], hit: 90, crit: 12, color: '#c2183f', skill: 'Boss: counterattacks at any range, shrugs off poison.' },
};

const RELICS = [
  { id: 'banner', name: 'Rebel Banner', text: 'All rebels +2 attack.', apply: (g) => g.bonus.atk += 2 },
  { id: 'mail', name: 'Thornmail', text: 'All rebels +2 defense.', apply: (g) => g.bonus.def += 2 },
  { id: 'boots', name: 'Wind Boots', text: 'All rebels +1 movement.', apply: (g) => g.bonus.mov += 1 },
  { id: 'vial', name: 'Ember Vial', text: 'All rebels heal 10 now, +6 max HP.', apply: (g) => { g.bonus.hp += 6; } },
  { id: 'lens', name: 'Hawk Lens', text: 'All rebels +12 hit, +8 crit.', apply: (g) => { g.bonus.hit += 12; g.bonus.crit += 8; } },
];

const MAPS = [
  {
    title: 'Chapter I — Village of Cinders',
    goal: 'Rout the Ashen patrol. Keep every rebel standing.',
    rows: [
      '....FF......',
      '.RR...F..H..',
      '.R..TT....F.',
      '.R......FF..',
      '.RRR..HH....',
      '...R....F.T.',
      '.F.R..FF....',
      '.F.RR....H..',
      '....RR......',
    ],
    heroes: [['knight', 1, 4], ['archer', 0, 3], ['mage', 0, 5], ['cleric', 1, 6], ['rogue', 2, 7]],
    foes: [['soldier', 8, 2], ['soldier', 9, 5], ['crossbow', 10, 3], ['brute', 8, 6], ['warlock', 11, 4]],
  },
  {
    title: 'Chapter II — The Thornwater Crossing',
    goal: 'Cross the river and break the bridge guard.',
    rows: [
      '.....WW.F...',
      '.F...WW..H..',
      '.....WW.....',
      '..H..BB..F..',
      '.RRRRBBRRT..',
      '.....WW.....',
      '.F...WW..F..',
      '.....WW.H...',
      '..F..WW.....',
    ],
    heroes: [['knight', 3, 4], ['archer', 1, 3], ['mage', 1, 5], ['cleric', 0, 4], ['rogue', 2, 6]],
    foes: [['soldier', 7, 4], ['soldier', 8, 3], ['crossbow', 9, 5], ['brute', 8, 4], ['warlock', 10, 2], ['crossbow', 10, 6], ['soldier', 9, 4]],
  },
  {
    title: 'Chapter III — Hall of the Ember Captain',
    goal: 'Defeat the Ember Captain on his throne.',
    rows: [
      'TTT......TTT',
      'T..........T',
      '...FF..FF...',
      '...F....F...',
      '.H...SS...H.',
      '...F....F...',
      '...FF..FF...',
      'T..........T',
      'TTT......TTT',
    ],
    heroes: [['knight', 1, 4], ['archer', 0, 3], ['mage', 0, 5], ['cleric', 1, 6], ['rogue', 2, 4]],
    foes: [['captain', 6, 4], ['soldier', 5, 3], ['soldier', 5, 5], ['warlock', 8, 3], ['crossbow', 9, 5], ['brute', 7, 6], ['warlock', 8, 5]],
  },
];

const NAMES = {
  knight: 'Bram', archer: 'Wren', mage: 'Sola', cleric: 'Mira', rogue: 'Fenn',
};

// ------------------------------------------------------------------- state
let uid = 1;
const G = {
  screen: 'title', // title | battle | relic | victory | defeat
  mapIndex: 0,
  grid: [],
  units: [],
  turn: 1,
  phase: 'player', // player | enemy | anim
  selected: null,
  reachable: new Map(),
  forecast: null,
  cursor: { x: 1, y: 4 },
  log: [],
  banner: '',
  bannerT: 0,
  bonus: { atk: 0, def: 0, mov: 0, hp: 0, hit: 0, crit: 0 },
  relics: [],
  relicChoices: [],
  stats: { kills: 0, losses: 0, turns: 0, damageDealt: 0 },
  floaters: [],
  enemyQueue: [],
  enemyTimer: 0,
  shake: 0,
  seed: 1234567,
  shot: 0,
};

function rng() {
  G.seed = (G.seed * 1103515245 + 12345) & 0x7fffffff;
  return G.seed / 0x7fffffff;
}
function randInt(n) { return Math.floor(rng() * n); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function key(x, y) { return x + ',' + y; }
function inBounds(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
function tileAt(x, y) { return G.grid[y][x]; }
function unitAt(x, y) { return G.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null; }
function heroes() { return G.units.filter((u) => u.side === 'hero' && u.hp > 0); }
function foes() { return G.units.filter((u) => u.side === 'foe' && u.hp > 0); }
function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

function makeUnit(cls, side, x, y) {
  const c = CLASSES[cls];
  const u = {
    id: uid++, cls, side, x, y,
    name: side === 'hero' ? NAMES[cls] : c.label,
    maxHp: c.hp + (side === 'hero' ? G.bonus.hp : 0),
    atk: c.atk + (side === 'hero' ? G.bonus.atk : 0),
    def: c.def + (side === 'hero' ? G.bonus.def : 0),
    spd: c.spd,
    mov: c.mov + (side === 'hero' ? G.bonus.mov : 0),
    rng: c.rng.slice(),
    hit: c.hit + (side === 'hero' ? G.bonus.hit : 0),
    crit: c.crit + (side === 'hero' ? G.bonus.crit : 0),
    acted: false, moved: false,
    burn: 0, poison: 0, ward: 0,
    flash: 0, lungeX: 0, lungeY: 0,
  };
  u.hp = u.maxHp;
  if (cls === 'archer' && tileAtSafe(x, y) === 'H') u.rng[1] += 1;
  return u;
}
function tileAtSafe(x, y) { return G.grid[y] ? G.grid[y][x] : '.'; }

function loadMap(index) {
  const m = MAPS[index];
  G.mapIndex = index;
  G.grid = m.rows.map((r) => r.split(''));
  G.units = [];
  for (const [cls, x, y] of m.heroes) G.units.push(makeUnit(cls, 'hero', x, y));
  for (const [cls, x, y] of m.foes) G.units.push(makeUnit(cls, 'foe', x, y));
  G.turn = 1;
  G.phase = 'player';
  G.selected = null;
  G.forecast = null;
  G.reachable = new Map();
  G.log = [m.title, m.goal];
  G.banner = m.title;
  G.bannerT = 150;
  G.screen = 'battle';
}

function startCampaign() {
  G.bonus = { atk: 0, def: 0, mov: 0, hp: 0, hit: 0, crit: 0 };
  G.relics = [];
  G.stats = { kills: 0, losses: 0, turns: 0, damageDealt: 0 };
  G.seed = 987654321;
  loadMap(0);
}

function logLine(s) {
  G.log.push(s);
  if (G.log.length > 7) G.log.shift();
}
function floater(x, y, text, color) {
  G.floaters.push({ x, y, text, color, t: 0 });
}

// --------------------------------------------------------------- movement
function computeReachable(unit) {
  const best = new Map();
  const pq = [{ x: unit.x, y: unit.y, cost: 0 }];
  best.set(key(unit.x, unit.y), 0);
  while (pq.length) {
    let bi = 0;
    for (let i = 1; i < pq.length; i++) if (pq[i].cost < pq[bi].cost) bi = i;
    const cur = pq.splice(bi, 1)[0];
    if (cur.cost > best.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = TERRAIN[tileAt(nx, ny)].cost;
      if (step >= 99) continue;
      const occ = unitAt(nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot pass through enemies
      const nc = cur.cost + step;
      if (nc > unit.mov) continue;
      if (best.has(key(nx, ny)) && best.get(key(nx, ny)) <= nc) continue;
      best.set(key(nx, ny), nc);
      pq.push({ x: nx, y: ny, cost: nc });
    }
  }
  // cannot stop on an occupied tile (except own)
  for (const k of [...best.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(x, y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

function rangeOf(unit, atX, atY) {
  let hi = unit.rng[1];
  if (unit.cls === 'archer' && tileAt(atX, atY) === 'H') hi += 1;
  return [unit.rng[0], hi];
}
function canHitFrom(unit, fx, fy, target) {
  const d = Math.abs(fx - target.x) + Math.abs(fy - target.y);
  const [lo, hi] = rangeOf(unit, fx, fy);
  return d >= lo && d <= hi;
}

// ----------------------------------------------------------------- combat
function effectiveDef(defender, attacker) {
  let d = defender.def + TERRAIN[tileAt(defender.x, defender.y)].def;
  if (attacker && attacker.cls === 'crossbow') d -= 2;
  if (defender.cls === 'knight') {
    const beside = heroes().some((h) => h !== defender && dist(h, defender) === 1);
    if (beside) d += 2;
  }
  return Math.max(0, d);
}

function forecast(attacker, defender, fromX, fromY) {
  const fx = fromX === undefined ? attacker.x : fromX;
  const fy = fromY === undefined ? attacker.y : fromY;
  let atk = attacker.atk;
  if (attacker.cls === 'rogue' && fx < defender.x) atk += 4; // strike from behind (west flank)
  let dmg = Math.max(0, atk - effectiveDef(defender, attacker));
  const avo = TERRAIN[tileAt(defender.x, defender.y)].avo;
  const hit = clamp(attacker.hit - avo - Math.max(0, defender.spd - attacker.spd) * 2, 5, 100);
  const crit = clamp(attacker.crit + Math.max(0, attacker.spd - defender.spd), 0, 80);
  const doubles = attacker.spd - defender.spd >= 4;
  let counter = null;
  const d = Math.abs(fx - defender.x) + Math.abs(fy - defender.y);
  const [clo, chi] = defender.cls === 'captain' ? [1, 3] : rangeOf(defender, defender.x, defender.y);
  if (d >= clo && d <= chi && defender.hp - dmg > 0) {
    const cdmg = Math.max(0, defender.atk - effectiveDef(attacker, defender));
    const chit = clamp(defender.hit - TERRAIN[tileAt(fx, fy)].avo, 5, 100);
    counter = { dmg: cdmg, hit: chit, crit: defender.crit };
  }
  return { dmg, hit, crit, doubles, counter, lethal: dmg * (doubles ? 2 : 1) >= defender.hp };
}

function applyDamage(target, amount, source) {
  if (amount <= 0) { floater(target.x, target.y, '0', '#ccc'); return 0; }
  if (target.ward > 0) {
    const absorbed = Math.min(target.ward, amount);
    target.ward -= absorbed;
    amount -= absorbed;
    if (absorbed > 0) floater(target.x, target.y, 'ward -' + absorbed, '#ffe27a');
    if (amount <= 0) return 0;
  }
  target.hp -= amount;
  target.flash = 12;
  floater(target.x, target.y, '-' + amount, target.side === 'hero' ? '#ff8a7a' : '#ffd27a');
  if (source && source.side === 'hero') G.stats.damageDealt += amount;
  if (target.hp <= 0) {
    target.hp = 0;
    logLine(target.name + ' falls!');
    floater(target.x, target.y, 'KO', '#ffffff');
    if (target.side === 'foe') G.stats.kills++;
    else G.stats.losses++;
  }
  return amount;
}

function strike(attacker, defender, isCounter) {
  const f = forecast(attacker, defender);
  const roll = randInt(100);
  attacker.lungeX = Math.sign(defender.x - attacker.x) * 10;
  attacker.lungeY = Math.sign(defender.y - attacker.y) * 10;
  if (roll >= f.hit) {
    floater(defender.x, defender.y, 'MISS', '#bcd');
    logLine(attacker.name + ' misses ' + defender.name + '.');
    return;
  }
  let dmg = f.dmg;
  if (randInt(100) < f.crit) {
    dmg = Math.floor(dmg * 1.8) + 2;
    floater(defender.x, defender.y, 'CRIT!', '#ffdf4d');
    G.shake = 6;
  }
  applyDamage(defender, dmg, attacker);
  logLine(attacker.name + ' hits ' + defender.name + ' for ' + dmg + '.');
  if (defender.hp > 0) {
    if ((attacker.cls === 'mage' || attacker.cls === 'warlock') && randInt(100) < 55) {
      defender.burn = 2;
      floater(defender.x, defender.y, 'BURN', '#ff9a3d');
    }
    if (attacker.cls === 'rogue' && defender.cls !== 'captain') {
      defender.poison = 3;
      floater(defender.x, defender.y, 'POISON', '#9fe870');
    }
  }
  if (attacker.cls === 'mage') {
    for (const u of G.units) {
      if (u.hp > 0 && u !== defender && u.side !== attacker.side && dist(u, defender) === 1) {
        applyDamage(u, 3, attacker);
        logLine('Ember splash singes ' + u.name + ' for 3.');
      }
    }
  }
  if (!isCounter && defender.hp > 0) {
    const back = forecast(defender, attacker);
    const d = dist(attacker, defender);
    const [lo, hi] = defender.cls === 'captain' ? [1, 3] : rangeOf(defender, defender.x, defender.y);
    if (d >= lo && d <= hi) strike(defender, attacker, true);
    else void back;
  }
  if (!isCounter && attacker.hp > 0 && defender.hp > 0 && f.doubles) {
    logLine(attacker.name + ' strikes again!');
    strike(attacker, defender, true);
  }
}

function healAlly(cleric, ally) {
  const amount = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += amount;
  ally.ward += 6;
  ally.burn = 0; ally.poison = 0;
  floater(ally.x, ally.y, '+' + amount, '#8aff9a');
  floater(ally.x, ally.y, 'WARD', '#ffe27a');
  logLine(cleric.name + ' mends ' + ally.name + ' (+' + amount + ', ward 6).');
}

function checkEnd() {
  if (heroes().length === 0) {
    G.screen = 'defeat';
    return true;
  }
  const bossMap = G.mapIndex === 2;
  const captainDown = bossMap && !foes().some((u) => u.cls === 'captain');
  if (foes().length === 0 || captainDown) {
    G.stats.turns += G.turn;
    if (G.mapIndex >= MAPS.length - 1) {
      G.screen = 'victory';
    } else {
      const pool = RELICS.filter((r) => !G.relics.includes(r.id));
      G.relicChoices = [];
      while (G.relicChoices.length < 3 && pool.length) {
        G.relicChoices.push(pool.splice(randInt(pool.length), 1)[0]);
      }
      G.screen = 'relic';
    }
    return true;
  }
  return false;
}

function rating() {
  let score = 100 - G.stats.losses * 18 - Math.max(0, G.stats.turns - 18) * 2;
  if (score >= 88) return 'S';
  if (score >= 72) return 'A';
  if (score >= 52) return 'B';
  return 'C';
}

// -------------------------------------------------------------- enemy AI
function enemyAct(unit) {
  if (unit.hp <= 0) return;
  const targets = heroes();
  if (!targets.length) return;
  const reach = computeReachable(unit);
  let bestPlan = null;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    for (const t of targets) {
      if (!canHitFrom(unit, x, y, t)) continue;
      const f = forecast(unit, t, x, y);
      let score = f.dmg * (f.hit / 100) + (f.lethal ? 40 : 0) + (t.hp <= 12 ? 8 : 0);
      score += TERRAIN[tileAt(x, y)].def * 1.5;
      if (!bestPlan || score > bestPlan.score) bestPlan = { x, y, target: t, score };
    }
  }
  if (bestPlan) {
    unit.x = bestPlan.x; unit.y = bestPlan.y;
    strike(unit, bestPlan.target, false);
    return;
  }
  // advance toward the nearest hero, preferring cover
  let bestTile = { x: unit.x, y: unit.y };
  let bestScore = Infinity;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    let nearest = Infinity;
    for (const t of targets) nearest = Math.min(nearest, Math.abs(x - t.x) + Math.abs(y - t.y));
    const score = nearest - TERRAIN[tileAt(x, y)].def * 0.4;
    if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  unit.x = bestTile.x; unit.y = bestTile.y;
}

function startEnemyPhase() {
  G.phase = 'enemy';
  G.selected = null;
  G.forecast = null;
  G.banner = 'Enemy phase';
  G.bannerT = 70;
  // status ticks for foes at the start of their phase
  for (const u of foes()) tickStatus(u);
  if (checkEnd()) return;
  G.enemyQueue = foes().slice();
  G.enemyTimer = 26;
}

function tickStatus(u) {
  if (u.hp <= 0) return;
  if (u.burn > 0) {
    u.burn--;
    applyDamage(u, 4, null);
    logLine(u.name + ' burns for 4.');
  }
  if (u.hp > 0 && u.poison > 0) {
    u.poison--;
    applyDamage(u, 3, null);
    logLine(u.name + ' suffers poison (3).');
  }
  if (u.hp > 0 && (tileAt(u.x, u.y) === 'T' || tileAt(u.x, u.y) === 'S')) {
    const healed = Math.min(5, u.maxHp - u.hp);
    if (healed > 0) { u.hp += healed; floater(u.x, u.y, '+' + healed, '#8aff9a'); }
  }
}

function startPlayerPhase() {
  G.turn++;
  G.phase = 'player';
  G.banner = 'Turn ' + G.turn + ' — Rebel phase';
  G.bannerT = 70;
  for (const u of heroes()) {
    tickStatus(u);
    u.acted = false;
    u.moved = false;
  }
  checkEnd();
}

function endTurn() {
  if (G.phase !== 'player' || G.screen !== 'battle') return;
  startEnemyPhase();
}

// ------------------------------------------------------------------ input
function selectUnit(u) {
  G.selected = u;
  G.forecast = null;
  G.reachable = u && !u.acted ? computeReachable(u) : new Map();
}

function clickTile(x, y) {
  if (G.screen !== 'battle' || G.phase !== 'player') return;
  G.cursor = { x, y };
  const clicked = unitAt(x, y);
  const sel = G.selected;

  if (sel && !sel.acted) {
    // attack / heal a clicked unit in range from current position
    if (clicked && clicked !== sel && canHitFrom(sel, sel.x, sel.y, clicked)) {
      if (clicked.side === 'foe') {
        if (G.forecast && G.forecast.target === clicked) {
          strike(sel, clicked, false);
          sel.acted = true;
          G.forecast = null;
          selectUnit(null);
          checkEnd();
        } else {
          G.forecast = { attacker: sel, target: clicked, data: forecast(sel, clicked) };
        }
        return;
      }
      if (clicked.side === 'hero' && sel.cls === 'cleric') {
        healAlly(sel, clicked);
        sel.acted = true;
        selectUnit(null);
        return;
      }
    }
    // move to a highlighted tile
    if (!clicked && G.reachable.has(key(x, y)) && (x !== sel.x || y !== sel.y)) {
      sel.x = x; sel.y = y; sel.moved = true;
      G.forecast = null;
      G.reachable = computeReachable(sel);
      // after moving, movement is spent: only own tile stays reachable
      G.reachable = new Map([[key(sel.x, sel.y), 0]]);
      logLine(sel.name + ' moves to ' + TERRAIN[tileAt(x, y)].name + '.');
      return;
    }
    if (clicked === sel) {
      // wait in place
      sel.acted = true;
      selectUnit(null);
      logLine(sel.name + ' waits.');
      return;
    }
  }
  if (clicked && clicked.side === 'hero' && !clicked.acted) {
    selectUnit(clicked);
  } else if (clicked) {
    G.selected = clicked;
    G.reachable = new Map();
    G.forecast = null;
  } else {
    selectUnit(null);
  }
}

// ---------------------------------------------------------------- drawing
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrainGlyph(ch, px, py) {
  ctx.save();
  ctx.translate(px, py);
  if (ch === 'F') {
    ctx.fillStyle = '#2f5c28';
    for (const [ox, oy, s] of [[18, 40, 15], [40, 30, 18], [30, 48, 13]]) {
      ctx.beginPath();
      ctx.moveTo(ox, oy - s);
      ctx.lineTo(ox - s * 0.7, oy + s * 0.6);
      ctx.lineTo(ox + s * 0.7, oy + s * 0.6);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(28, 46, 7, 12);
  } else if (ch === 'H') {
    ctx.fillStyle = '#7d7648';
    ctx.beginPath();
    ctx.moveTo(8, 52); ctx.lineTo(32, 16); ctx.lineTo(56, 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e4d2';
    ctx.beginPath();
    ctx.moveTo(25, 27); ctx.lineTo(32, 16); ctx.lineTo(39, 27); ctx.lineTo(34, 24); ctx.lineTo(30, 28);
    ctx.closePath(); ctx.fill();
  } else if (ch === 'W') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.5;
    for (const oy of [20, 34, 48]) {
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const wx = 6 + i * 13;
        const wy = oy + (i % 2 ? -3 : 3);
        if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
  } else if (ch === 'B') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 4; i++) ctx.fillRect(4 + i * 15, 4, 3, 56);
    ctx.fillRect(0, 10, 64, 4); ctx.fillRect(0, 50, 64, 4);
  } else if (ch === 'T' || ch === 'S') {
    ctx.fillStyle = ch === 'S' ? '#7e2436' : '#5c5c68';
    ctx.fillRect(12, 22, 40, 34);
    ctx.fillRect(12, 14, 9, 12); ctx.fillRect(27, 14, 9, 12); ctx.fillRect(43, 14, 9, 12);
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(27, 38, 10, 18);
    if (ch === 'S') {
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.moveTo(32, 4); ctx.lineTo(37, 13); ctx.lineTo(27, 13); ctx.closePath(); ctx.fill();
    }
  } else if (ch === 'R') {
    ctx.fillStyle = 'rgba(120,95,55,0.35)';
    ctx.beginPath(); ctx.arc(20, 22, 3, 0, 7); ctx.arc(44, 42, 3.5, 0, 7); ctx.arc(30, 54, 2.5, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(18, 20, 2.4, 0, 7); ctx.arc(46, 46, 2.4, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(u) {
  const px = BOARD_X + u.x * TILE + u.lungeX;
  const py = BOARD_Y + u.y * TILE + u.lungeY;
  const c = CLASSES[u.cls];
  ctx.save();
  // shadow + token
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(px + 32, py + 54, 20, 6, 0, 0, 7); ctx.fill();
  const grad = ctx.createRadialGradient(px + 24, py + 20, 6, px + 32, py + 32, 28);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, c.color);
  grad.addColorStop(1, '#22242e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(px + 32, py + 32, 24, 0, 7); ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = u.side === 'hero' ? '#bfe0ff' : '#ffb3a0';
  if (u.side === 'hero' && u.acted) ctx.strokeStyle = '#7c8798';
  ctx.stroke();
  if (u.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (u.flash / 18) + ')';
    ctx.beginPath(); ctx.arc(px + 32, py + 32, 24, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.glyph, px + 32, py + 31);
  // hp bar
  const frac = clamp(u.hp / u.maxHp, 0, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(px + 6, py + 56, 52, 7, 3); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#57d977' : frac > 0.25 ? '#ffc94d' : '#ff5a4d';
  if (frac > 0) { rr(px + 7, py + 57, 50 * frac, 5, 2); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(u.hp + '', px + 32, py + 12);
  // status pips
  let pip = 0;
  const pips = [];
  if (u.burn > 0) pips.push(['#ff9a3d', 'B']);
  if (u.poison > 0) pips.push(['#9fe870', 'P']);
  if (u.ward > 0) pips.push(['#ffe27a', 'W']);
  for (const [col, ch] of pips) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px + 12 + pip * 15, py + 12, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText(ch, px + 12 + pip * 15, py + 12);
    pip++;
  }
  ctx.restore();
}

function drawBoard() {
  // frame
  ctx.fillStyle = '#1d212e';
  rr(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10); ctx.fill();
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = tileAt(x, y);
      const t = TERRAIN[ch];
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.fillStyle = (x + y) % 2 ? t.color : t.dark;
      ctx.fillRect(px, py, TILE, TILE);
      drawTerrainGlyph(ch, px, py);
    }
  }
  // movement highlights
  if (G.selected && G.phase === 'player') {
    for (const k of G.reachable.keys()) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(80,160,255,0.38)';
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
    // attackable enemies glow
    const sel = G.selected;
    if (sel.side === 'hero' && !sel.acted) {
      for (const f of foes()) {
        if (canHitFrom(sel, sel.x, sel.y, f)) {
          ctx.strokeStyle = '#ff4d4d';
          ctx.lineWidth = 3.5;
          ctx.strokeRect(BOARD_X + f.x * TILE + 3, BOARD_Y + f.y * TILE + 3, TILE - 6, TILE - 6);
        }
      }
      if (sel.cls === 'cleric') {
        for (const h of heroes()) {
          if (h !== sel && canHitFrom(sel, sel.x, sel.y, h)) {
            ctx.strokeStyle = '#57d977';
            ctx.lineWidth = 3;
            ctx.strokeRect(BOARD_X + h.x * TILE + 3, BOARD_Y + h.y * TILE + 3, TILE - 6, TILE - 6);
          }
        }
      }
    }
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(BOARD_X + sel.x * TILE + 2, BOARD_Y + sel.y * TILE + 2, TILE - 4, TILE - 4);
  }
  // cursor
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.strokeRect(BOARD_X + G.cursor.x * TILE + 5, BOARD_Y + G.cursor.y * TILE + 5, TILE - 10, TILE - 10);
  ctx.setLineDash([]);
  for (const u of G.units) if (u.hp > 0) drawUnit(u);
  // floaters
  ctx.textAlign = 'center';
  for (const f of G.floaters) {
    const px = BOARD_X + f.x * TILE + 32;
    const py = BOARD_Y + f.y * TILE - f.t * 0.9;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(f.text, px + 1.5, py + 1.5);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, px, py);
  }
}

function panelBox(x, y, w, h, title) {
  ctx.fillStyle = 'rgba(24,28,40,0.92)';
  rr(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,0.35)';
  ctx.lineWidth = 1.5;
  rr(x, y, w, h, 10); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 14, y + 24);
  }
}

function drawUnitCard(u, x, y, w) {
  const c = CLASSES[u.cls];
  panelBox(x, y, w, 150, u.name + ' — ' + c.label);
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(x + w - 34, y + 30, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.glyph, x + w - 34, y + 36);
  ctx.textAlign = 'left';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  const terr = TERRAIN[tileAt(u.x, u.y)];
  const lines = [
    'HP ' + u.hp + '/' + u.maxHp + '    ATK ' + u.atk + '    DEF ' + u.def + ' (+' + terr.def + ' ' + terr.name + ')',
    'SPD ' + u.spd + '    MOV ' + u.mov + '    RNG ' + u.rng[0] + '-' + rangeOf(u, u.x, u.y)[1] + '    HIT ' + u.hit + '    CRIT ' + u.crit,
  ];
  const status = [];
  if (u.burn) status.push('Burn ' + u.burn);
  if (u.poison) status.push('Poison ' + u.poison);
  if (u.ward) status.push('Ward ' + u.ward);
  if (status.length) lines.push('Status: ' + status.join(' · '));
  lines.push(c.skill);
  let ly = y + 52;
  for (const line of lines) {
    wrapText(line, x + 14, ly, w - 28, 19);
    ly += line.length > 44 ? 38 : 21;
  }
}

function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

function drawForecast(x, y, w) {
  const { attacker, target, data } = G.forecast;
  panelBox(x, y, w, 168, 'Forecast — click target again to strike');
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#bfe0ff';
  ctx.textAlign = 'left';
  ctx.fillText(attacker.name, x + 14, y + 52);
  ctx.fillStyle = '#ffb3a0';
  ctx.textAlign = 'right';
  ctx.fillText(target.name, x + w - 14, y + 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('VS', x + w / 2, y + 52);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#e8ecf4';
  ctx.textAlign = 'left';
  const rows = [
    ['Damage', data.dmg + (data.doubles ? ' x2' : ''), data.counter ? data.counter.dmg + '' : '—'],
    ['Hit', data.hit + '%', data.counter ? data.counter.hit + '%' : '—'],
    ['Crit', data.crit + '%', data.counter ? data.counter.crit + '%' : '—'],
    ['HP after', Math.max(0, attacker.hp - (data.counter ? data.counter.dmg : 0)) + '', Math.max(0, target.hp - data.dmg * (data.doubles ? 2 : 1)) + ''],
  ];
  let ry = y + 82;
  for (const [label, left, right] of rows) {
    ctx.fillStyle = '#9fb2cc';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, ry);
    ctx.fillStyle = '#e8ecf4';
    ctx.textAlign = 'left';
    ctx.fillText(left, x + 40, ry);
    ctx.textAlign = 'right';
    ctx.fillText(right, x + w - 40, ry);
    ry += 22;
  }
  if (data.lethal) {
    ctx.fillStyle = '#ffdf4d';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LETHAL — this strike can finish ' + target.name, x + w / 2, ry + 2);
  }
}

function drawSide() {
  const x = PANEL_X, w = VIEW_W - PANEL_X - 24;
  const m = MAPS[G.mapIndex];
  panelBox(x, 104, w, 86, m.title);
  ctx.fillStyle = '#c7d2e4';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  wrapText(m.goal, x + 14, 104 + 48, w - 28, 18);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('Turn ' + G.turn + ' · ' + (G.phase === 'player' ? 'Rebel phase' : 'Enemy phase') +
    ' · Rebels ' + heroes().length + ' · Foes ' + foes().length, x + 14, 104 + 76);

  let y = 202;
  if (G.forecast) {
    drawForecast(x, y, w);
    y += 180;
  } else if (G.selected) {
    drawUnitCard(G.selected, x, y, w);
    y += 162;
  } else {
    panelBox(x, y, w, 96, 'Orders');
    ctx.fillStyle = '#c7d2e4';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    wrapText('Select a blue rebel. Blue tiles are movement, red frames are targets in range. Forests and forts grant defense; hills extend archer range.', x + 14, y + 48, w - 28, 19);
    y += 108;
  }

  // roster
  panelBox(x, y, w, 148, 'Rebel company');
  let ry = y + 46;
  for (const u of G.units.filter((v) => v.side === 'hero')) {
    const c = CLASSES[u.cls];
    ctx.fillStyle = u.hp <= 0 ? '#555' : c.color;
    ctx.beginPath(); ctx.arc(x + 26, ry - 5, 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.glyph, x + 26, ry - 1);
    ctx.textAlign = 'left';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = u.hp <= 0 ? '#778' : u.acted ? '#93a3ba' : '#e8ecf4';
    ctx.fillText(u.name + '  ' + Math.max(0, u.hp) + '/' + u.maxHp + (u.hp <= 0 ? '  fallen' : u.acted ? '  done' : ''), x + 46, ry);
    const frac = clamp(u.hp / u.maxHp, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(x + 190, ry - 11, 150, 8, 4); ctx.fill();
    ctx.fillStyle = frac > 0.5 ? '#57d977' : frac > 0.25 ? '#ffc94d' : '#ff5a4d';
    if (frac > 0) { rr(x + 191, ry - 10, 148 * frac, 6, 3); ctx.fill(); }
    ry += 21;
  }
  y += 160;

  // log
  panelBox(x, y, w, 152, 'Battle log');
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#c7d2e4';
  ctx.textAlign = 'left';
  let ly = y + 46;
  for (const line of G.log.slice(-4)) {
    wrapText(line, x + 14, ly, w - 28, 17);
    ly += line.length > 46 ? 34 : 19;
  }

  // end turn button
  const bx = x, by = VIEW_H - 64, bw = w, bh = 44;
  const active = G.phase === 'player' && heroes().some((h) => !h.acted);
  ctx.fillStyle = active ? '#b04a2e' : '#3a4152';
  rr(bx, by, bw, bh, 10); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1.5;
  rr(bx, by, bw, bh, 10); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(G.phase === 'player' ? 'End Turn  (E)' : 'Enemy phase…', bx + bw / 2, by + 29);
  G.endBtn = { x: bx, y: by, w: bw, h: bh };
}

function drawHeader() {
  ctx.fillStyle = '#141824';
  ctx.fillRect(0, 0, VIEW_W, 88);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THORNWALL REBELLION', 24, 44);
  ctx.fillStyle = '#9fb2cc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Turn-based tactics · three chapters · terrain, forecasts, relics', 26, 70);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c7d2e4';
  ctx.font = '15px system-ui, sans-serif';
  const relicText = G.relics.length ? 'Relics: ' + G.relics.map((id) => RELICS.find((r) => r.id === id).name).join(', ') : 'No relics yet';
  ctx.fillText(relicText, VIEW_W - 24, 44);
  ctx.fillText('Kills ' + G.stats.kills + ' · Fallen ' + G.stats.losses, VIEW_W - 24, 70);
}

function drawBanner() {
  if (G.bannerT <= 0) return;
  const a = clamp(G.bannerT / 40, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(16,19,30,0.82)';
  rr(140, 330, 560, 74, 12); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
  rr(140, 330, 560, 74, 12); ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(G.banner, 420, 377);
  ctx.restore();
}

function drawTitle() {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#1c2438');
  grad.addColorStop(0.6, '#3a2c33');
  grad.addColorStop(1, '#5c2e26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // thorn silhouettes
  ctx.strokeStyle = 'rgba(10,12,18,0.85)';
  ctx.lineWidth = 7;
  for (let i = 0; i < 9; i++) {
    const bx = 60 + i * 145;
    ctx.beginPath();
    ctx.moveTo(bx, VIEW_H);
    ctx.quadraticCurveTo(bx + 30, VIEW_H - 210, bx - 14, VIEW_H - 330 - (i % 3) * 46);
    ctx.stroke();
    ctx.lineWidth = 4;
    for (let j = 0; j < 4; j++) {
      const ty = VIEW_H - 90 - j * 66;
      ctx.beginPath();
      ctx.moveTo(bx + 8, ty);
      ctx.lineTo(bx + 44, ty - 26);
      ctx.stroke();
    }
    ctx.lineWidth = 7;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('THORNWALL', VIEW_W / 2, 196);
  ctx.fillStyle = '#f4e7c8';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('R E B E L L I O N', VIEW_W / 2, 262);
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Five rebels. Three battlefields. One Ember Captain.', VIEW_W / 2, 316);

  // hero tokens row
  const showcase = ['knight', 'archer', 'mage', 'cleric', 'rogue'];
  showcase.forEach((cls, i) => {
    const c = CLASSES[cls];
    const cx = VIEW_W / 2 - 264 + i * 132;
    const cy = 420;
    const g2 = ctx.createRadialGradient(cx - 12, cy - 14, 6, cx, cy, 44);
    g2.addColorStop(0, '#ffffff');
    g2.addColorStop(0.3, c.color);
    g2.addColorStop(1, '#22242e');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(cx, cy, 42, 0, 7); ctx.fill();
    ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.fillText(c.glyph, cx, cy + 13);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(NAMES[cls], cx, cy + 72);
    ctx.fillStyle = '#cbbd97';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(c.label, cx, cy + 94);
  });

  ctx.fillStyle = '#e8ddc2';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Click a rebel to move and strike · forecasts show damage, hit and crit · forests, hills and forts shape every fight', VIEW_W / 2, 586);
  ctx.fillText('Draft a relic after each chapter · burn, poison and wards turn the tide', VIEW_W / 2, 614);

  const bx = VIEW_W / 2 - 170, by = 652, bw = 340, bh = 58;
  ctx.fillStyle = '#b04a2e';
  rr(bx, by, bw, bh, 12); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
  rr(bx, by, bw, bh, 12); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('Begin the Rebellion', VIEW_W / 2, by + 38);
  G.startBtn = { x: bx, y: by, w: bw, h: bh };
}

function drawRelic() {
  drawBoard();
  drawHeader();
  ctx.fillStyle = 'rgba(10,12,20,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Chapter won — choose a relic', VIEW_W / 2, 168);
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('The company marches on. One blessing travels with you.', VIEW_W / 2, 202);
  G.relicBtns = [];
  G.relicChoices.forEach((r, i) => {
    const bx = 190 + i * 310, by = 260, bw = 280, bh = 250;
    ctx.fillStyle = '#232a3d';
    rr(bx, by, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
    rr(bx, by, bw, bh, 14); ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(bx + bw / 2, by + 66, 34, 0, 7); ctx.fill();
    ctx.fillStyle = '#5c2e26';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(r.name[0], bx + bw / 2, by + 78);
    ctx.fillStyle = '#f4e7c8';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(r.name, bx + bw / 2, by + 142);
    ctx.fillStyle = '#c7d2e4';
    ctx.font = '16px system-ui, sans-serif';
    const words = r.text.split(' ');
    let line = '', ly = by + 178;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > bw - 44 && line) {
        ctx.fillText(line, bx + bw / 2, ly);
        line = word; ly += 23;
      } else line = test;
    }
    if (line) ctx.fillText(line, bx + bw / 2, ly);
    G.relicBtns.push({ x: bx, y: by, w: bw, h: bh, relic: r });
  });
}

function drawEnd(win) {
  drawBoard();
  drawHeader();
  ctx.fillStyle = 'rgba(10,12,20,0.8)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#ffd27a' : '#ff8a7a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(win ? 'THE THORNWALL STANDS' : 'THE REBELLION FALLS', VIEW_W / 2, 240);
  ctx.fillStyle = '#e8ddc2';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(win ? 'The Ember Captain is broken and the village bells ring again.' : 'The thornwood keeps its secrets. Rally and try once more.', VIEW_W / 2, 288);
  if (win) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(VIEW_W / 2, 400, 62, 0, 7); ctx.fill();
    ctx.fillStyle = '#5c2e26';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText(rating(), VIEW_W / 2, 426);
    ctx.fillStyle = '#c7d2e4';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Campaign rating', VIEW_W / 2, 492);
  }
  ctx.fillStyle = '#e8ecf4';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Foes defeated ' + G.stats.kills + ' · Rebels fallen ' + G.stats.losses +
    ' · Turns ' + G.stats.turns + ' · Damage dealt ' + G.stats.damageDealt, VIEW_W / 2, 540);
  const bx = VIEW_W / 2 - 150, by = 586, bw = 300, bh = 54;
  ctx.fillStyle = '#b04a2e';
  rr(bx, by, bw, bh, 12); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2;
  rr(bx, by, bw, bh, 12); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Play again', VIEW_W / 2, by + 36);
  G.againBtn = { x: bx, y: by, w: bw, h: bh };
}

function draw() {
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((rng() - 0.5) * G.shake, (rng() - 0.5) * G.shake);
  }
  ctx.fillStyle = '#141824';
  ctx.fillRect(-10, -10, VIEW_W + 20, VIEW_H + 20);
  if (G.screen === 'title') drawTitle();
  else if (G.screen === 'relic') drawRelic();
  else if (G.screen === 'victory') drawEnd(true);
  else if (G.screen === 'defeat') drawEnd(false);
  else {
    drawHeader();
    drawBoard();
    drawSide();
    drawBanner();
  }
  ctx.restore();
}

// ------------------------------------------------------------------- loop
function tick() {
  if (G.bannerT > 0) G.bannerT--;
  if (G.shake > 0) G.shake *= 0.82;
  if (G.shake < 0.4) G.shake = 0;
  for (const u of G.units) {
    if (u.flash > 0) u.flash--;
    u.lungeX *= 0.78; u.lungeY *= 0.78;
  }
  for (const f of G.floaters) f.t++;
  G.floaters = G.floaters.filter((f) => f.t < 55);
  if (G.screen === 'battle' && G.phase === 'enemy') {
    G.enemyTimer--;
    if (G.enemyTimer <= 0) {
      const next = G.enemyQueue.shift();
      if (next) {
        enemyAct(next);
        G.enemyTimer = 34;
        if (checkEnd()) { /* handled */ }
      } else if (G.screen === 'battle') {
        startPlayerPhase();
      }
    }
  }
  draw();
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ events
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (VIEW_W / rect.width),
    y: (evt.clientY - rect.top) * (VIEW_H / rect.height),
  };
}
function inBtn(p, b) { return b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

canvas.addEventListener('click', (evt) => {
  const p = canvasPos(evt);
  if (G.screen === 'title') {
    if (inBtn(p, G.startBtn)) startCampaign();
    return;
  }
  if (G.screen === 'relic') {
    for (const b of G.relicBtns || []) {
      if (inBtn(p, b)) {
        b.relic.apply(G);
        G.relics.push(b.relic.id);
        loadMap(G.mapIndex + 1);
        logLine('Relic claimed: ' + b.relic.name + '.');
        return;
      }
    }
    return;
  }
  if (G.screen === 'victory' || G.screen === 'defeat') {
    if (inBtn(p, G.againBtn)) startCampaign();
    return;
  }
  if (inBtn(p, G.endBtn)) { endTurn(); return; }
  const tx = Math.floor((p.x - BOARD_X) / TILE);
  const ty = Math.floor((p.y - BOARD_Y) / TILE);
  if (inBounds(tx, ty)) clickTile(tx, ty);
});

document.addEventListener('keydown', (evt) => {
  const k = evt.key.toLowerCase();
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startCampaign(); return; }
  if ((G.screen === 'victory' || G.screen === 'defeat') && k === 'enter') { startCampaign(); return; }
  if (G.screen !== 'battle') return;
  if (k === 'arrowleft') G.cursor.x = clamp(G.cursor.x - 1, 0, COLS - 1);
  else if (k === 'arrowright') G.cursor.x = clamp(G.cursor.x + 1, 0, COLS - 1);
  else if (k === 'arrowup') G.cursor.y = clamp(G.cursor.y - 1, 0, ROWS - 1);
  else if (k === 'arrowdown') G.cursor.y = clamp(G.cursor.y + 1, 0, ROWS - 1);
  else if (k === 'enter') clickTile(G.cursor.x, G.cursor.y);
  else if (k === 'e') endTurn();
  else if (k === 'escape') { selectUnit(null); G.forecast = null; }
  else if (k === 'f' && G.forecast) clickTile(G.forecast.target.x, G.forecast.target.y);
  else if (k === 'tab') {
    evt.preventDefault();
    const ready = heroes().filter((h) => !h.acted);
    if (ready.length) {
      const idx = ready.indexOf(G.selected);
      const next = ready[(idx + 1) % ready.length];
      G.cursor = { x: next.x, y: next.y };
      selectUnit(next);
    }
  }
});

// ------------------------------------------------------------- shot scenes
function stageShot(n) {
  G.shot = n;
  startCampaign();
  if (n === 1) {
    // mid-battle village: advance both sides, show selection + highlights
    const knight = heroes().find((u) => u.cls === 'knight');
    const rogue = heroes().find((u) => u.cls === 'rogue');
    knight.x = 5; knight.y = 4;
    rogue.x = 6; rogue.y = 6;
    const soldier = foes()[0];
    soldier.x = 6; soldier.y = 4; soldier.hp = 19;
    const brute = foes().find((u) => u.cls === 'brute');
    brute.x = 8; brute.y = 6; brute.hp = 31;
    G.turn = 3;
    G.stats.kills = 1;
    logLine('Bram holds the road against the patrol.');
    logLine('Fenn slips through the thornwood.');
    selectUnit(knight);
    G.cursor = { x: 6, y: 4 };
    G.bannerT = 0;
  } else if (n === 2) {
    // forecast: mage about to blast the brute
    loadMap(1);
    G.turn = 4;
    const mage = heroes().find((u) => u.cls === 'mage');
    const knight = heroes().find((u) => u.cls === 'knight');
    const cleric = heroes().find((u) => u.cls === 'cleric');
    mage.x = 5; mage.y = 4;
    knight.x = 4; knight.y = 4; knight.hp = 26; knight.ward = 6;
    cleric.x = 3; cleric.y = 4;
    const brute = foes().find((u) => u.cls === 'brute');
    brute.x = 7; brute.y = 4; brute.hp = 28; brute.burn = 2;
    const soldier = foes()[0];
    soldier.x = 6; soldier.y = 4; soldier.poison = 2; soldier.hp = 17;
    selectUnit(mage);
    G.forecast = { attacker: mage, target: soldier, data: forecast(mage, soldier) };
    G.cursor = { x: 6, y: 4 };
    logLine('Sola readies ember splash on the bridge.');
    G.bannerT = 0;
  } else if (n === 3) {
    // relic draft after chapter I
    G.stats = { kills: 6, losses: 0, turns: 6, damageDealt: 148 };
    G.relicChoices = [RELICS[0], RELICS[2], RELICS[4]];
    G.screen = 'relic';
    G.bannerT = 0;
  } else if (n === 4) {
    // victory screen
    loadMap(2);
    G.stats = { kills: 19, losses: 1, turns: 17, damageDealt: 512 };
    G.relics = ['banner', 'boots'];
    G.screen = 'victory';
    G.bannerT = 0;
  }
}

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) stageShot(shot);
else {
  G.screen = 'title';
  loadMap(0);
  G.screen = 'title';
}

// hooks for automated verification (harmless in normal play)
window.__thornwall = { G, startCampaign, clickTile, endTurn, heroes, foes, forecast, loadMap, checkEnd };

requestAnimationFrame(tick);
