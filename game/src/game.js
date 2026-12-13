// Emberline Archive — a roguelike deckbuilder in a burning library.
// You are the last archivist. Climb 9 branching floors, build a deck of
// marginalia, read every enemy intent, and face The Final Redaction.
// Static files only: procedural SVG art, WebAudio sound, zero network.

import { CARDS, CARD_BY_ID, STARTER_DECK, ENEMIES, ELITES, BOSS, ENEMY_BY_ID, RELICS, RELIC_BY_ID, EVENTS, NODE_META } from './data.js';
import { backdropSVG, archivistSVG, enemySVG, cardArtPanel } from './art.js';
import { sfx, setMuted, isMuted } from './audio.js';

/* ---------------- seeded rng ---------------- */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
let uidSeq = 1;

/* ---------------- run state ---------------- */
let S = null;
let emberLevel = 0; // ascension: 0 = a fair fire, 3 = the stacks fight back
function newRun(seed) {
  const rng = mulberry(seed);
  S = {
    screen: 'title', seed, rng, ascension: emberLevel,
    hp: 78, maxHp: 78, gold: 99,
    deck: STARTER_DECK.map(id => ({ id, up: false })),
    relics: [], phoenixUsed: false,
    map: genMap(rng), cur: null, floor: 0,
    combat: null, reward: null, shop: null, event: null, eventResult: null,
    restMode: null, selected: -1, busy: false, deckView: false, helpView: false,
    log: [], floaters: [], toast: null, shake: false,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, floorsCleared: 0, turns: 0 },
    muted: isMuted(),
  };
  return S;
}
const ri = (lo, hi) => lo + Math.floor(S.rng() * (hi - lo + 1));
const pick = arr => arr[Math.floor(S.rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(S.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const hasRelic = id => S.relics.includes(id);
function log(html) { S.log.unshift(html); S.log = S.log.slice(0, 3); }
function toast(msg) {
  S.toast = msg; render();
  setTimeout(() => { if (S.toast === msg) { S.toast = null; render(); } }, 2400);
}
function floater(x, y, text, color = '#fca5a5', size = 34) {
  const f = { id: uidSeq++, x, y, text, color, size };
  S.floaters.push(f);
  setTimeout(() => { S.floaters = S.floaters.filter(o => o.id !== f.id); render(); }, 1080);
}

/* ---------------- map: 9 branching floors ---------------- */
function genMap(rng) {
  const counts = [3, 3, 4, 3, 4, 3, 4, 3, 1];
  const floors = counts.map((n, f) => Array.from({ length: n }, (_, i) => {
    let type = 'battle';
    if (f === 8) type = 'boss';
    else if (f === 7) type = ['rest', 'shop', 'rest'][i % 3];
    else if (f > 0) {
      const r = rng();
      if (f >= 3 && r < .16) type = 'elite';
      else if (r < .34) type = 'event';
      else if (r < .46) type = 'shop';
      else if (r < .58) type = 'rest';
    }
    if (f === 4 && i === 1) type = 'elite';
    if (f === 5 && i === 0) type = 'shop';
    if (f === 6 && i === n - 1) type = 'rest';
    return {
      id: `f${f}n${i}`, floor: f, idx: i, type, done: false,
      x: n === 1 ? 640 : 300 + (680 / (n - 1)) * i + (rng() * 44 - 22) + (f === 7 && i === 1 ? 104 : 0),
      y: 478 - f * 54, next: [],
    };
  }));
  for (let f = 0; f < 8; f++) {
    for (const node of floors[f]) {
      const sorted = [...floors[f + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < .62) node.next.push(sorted[1].id);
    }
    for (const nxt of floors[f + 1]) {
      if (!floors[f].some(n => n.next.includes(nxt.id))) {
        const nearest = [...floors[f]].sort((a, b) => Math.abs(a.x - nxt.x) - Math.abs(b.x - nxt.x))[0];
        nearest.next.push(nxt.id);
      }
    }
  }
  return floors;
}
const nodeById = id => S.map.flat().find(n => n.id === id);
function reachableIds() {
  if (!S.cur) return S.map[0].map(n => n.id);
  const cur = nodeById(S.cur);
  return cur && cur.done ? cur.next : [];
}

/* ---------------- cards ---------------- */
const defOf = inst => CARD_BY_ID[inst.id];
const fxOf = inst => ({ ...defOf(inst).fx, ...(inst.up ? defOf(inst).up : {}) });
const nameOf = inst => defOf(inst).name + (inst.up ? '+' : '');
const textOf = inst => inst.up ? defOf(inst).text2 : defOf(inst).text;
function cardCost(inst) {
  const c = S.combat;
  if (c && hasRelic('velvet-glove') && c.cardsPlayedThisCombat === 0) return 0;
  return defOf(inst).cost;
}
function randomCardChoices(n = 3) {
  const pool = CARDS.filter(c => c.rarity !== 'starter');
  const out = [], seen = new Set();
  while (out.length < n) {
    const r = S.rng();
    const rarity = r < .58 ? 'common' : r < .88 ? 'uncommon' : 'rare';
    const c = pick(pool.filter(x => x.rarity === rarity));
    if (!seen.has(c.id)) { seen.add(c.id); out.push({ id: c.id, up: false }); }
  }
  return out;
}
function randomRelicChoices(n = 3) {
  const pool = RELICS.filter(r => !S.relics.includes(r.id));
  return shuffle([...pool]).slice(0, n).map(r => r.id);
}
function gainRelic(id) {
  if (S.relics.includes(id)) return;
  S.relics.push(id);
  log(`Wax seal gained: <span class="who">${RELIC_BY_ID[id].name}</span>.`);
  if (id === 'candle-of-vigil') { S.maxHp += 12; healPlayer(12); }
}

/* ---------------- combat setup ---------------- */
function makeEnemy(defId, floorScale = 0) {
  const d = ENEMY_BY_ID[defId];
  const hp = Math.round((d.hp + floorScale + ri(0, 4)) * (1 + .08 * S.ascension));
  return {
    uid: uidSeq++, defId, name: d.name, art: d.art, hue: d.hue,
    hp, maxHp: hp, block: 0, burn: 0, fray: 0, exp: 0, might: 0,
    dmgBonus: S.ascension, // Ember levels: +1 damage per hit, shown in intents
    intent: null, moveIdx: ri(0, d.moves.length - 1), hitFlash: false, lunging: false,
    elite: !!d.elite, boss: !!d.boss,
  };
}
function chooseIntent(e) {
  const d = ENEMY_BY_ID[e.defId];
  e.intent = d.moves[e.moveIdx % d.moves.length];
  e.moveIdx++;
}
function encounterFor(node) {
  if (node.type === 'boss') return [makeEnemy(BOSS.id)];
  if (node.type === 'elite') return [makeEnemy(pick(ELITES).id, node.floor)];
  const tier = node.floor >= 4 ? ENEMIES : ENEMIES.slice(0, Math.min(ENEMIES.length, 6 + node.floor));
  const count = node.floor < 3 ? ri(1, 2) : node.floor < 5 ? 2 : (S.rng() < .68 ? 2 : 3);
  return Array.from({ length: count }, () => makeEnemy(pick(tier).id, node.floor));
}
function startCombat(node) {
  const drawPile = shuffle(S.deck.map(c => ({ ...c, uid: uidSeq++ })));
  S.combat = {
    nodeId: node.id, nodeType: node.type, enemies: encounterFor(node),
    drawPile, hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 0, block: 0,
    might: 0, ward: 0, fray: 0, exp: 0, burn: 0, nextDraw: 0,
    powers: { ember: 0, draw: 0, energy: 0, ashes: 0, emberAll: 0 },
    cardsPlayedThisCombat: 0, strikePlayedThisTurn: false, over: false,
  };
  S.screen = 'combat'; S.selected = -1;
  if (hasRelic('wax-seal-ring')) S.combat.ward += 2;
  if (hasRelic('iron-bookplate')) S.combat.block += 10;
  if (hasRelic('red-pen')) S.combat.might += 1;
  if (hasRelic('soot-censer')) S.combat.enemies.forEach(e => { e.burn += 1; });
  S.combat.enemies.forEach(chooseIntent);
  const names = S.combat.enemies.map(e => e.name).join(' & ');
  log(`<span class="who">${names}</span> ${S.combat.enemies.length > 1 ? 'bar' : 'bars'} the way. Read the intents, then strike.`);
  startPlayerTurn(true);
}
function drawCards(n) {
  const c = S.combat;
  let watchBonus = false;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = shuffle(c.discard); c.discard = [];
      log('The discard pile is reshuffled into a fresh deck.');
      if (hasRelic('ashen-pocketwatch') && !watchBonus) { watchBonus = true; n++; }
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
  sfx.draw();
}
function startPlayerTurn(first = false) {
  const c = S.combat;
  c.turn++; S.stats.turns++;
  c.strikePlayedThisTurn = false;
  if (c.burn > 0) {
    hurtPlayer(c.burn, true);
    log(`Burn sears you for <b>${c.burn}</b>.`);
    c.burn = Math.max(0, c.burn - 1);
    if (checkDefeat()) return;
  }
  c.block = first ? c.block + c.ward : c.ward; // Ward refills Block each turn; relic Block stacks on turn 1
  c.maxEnergy = 3 + c.powers.energy + (hasRelic('ashen-hourglass') && c.turn % 3 === 0 ? 1 : 0);
  c.energy = c.maxEnergy + (first && hasRelic('brass-lamp') ? 1 : 0);
  if (c.powers.ember > 0) {
    const alive = c.enemies.filter(e => e.hp > 0);
    if (alive.length) { const t = pick(alive); t.burn += c.powers.ember; log(`Your standing order sets <span class="who">${t.name}</span> smouldering — Burn ${t.burn}.`); }
  }
  if (c.powers.emberAll > 0) {
    c.enemies.filter(e => e.hp > 0).forEach(e => { e.burn += c.powers.emberAll; });
    log(`Cinders drift over every enemy — +${c.powers.emberAll} Burn to all.`);
  }
  if (c.powers.ashes > 0) c.block += c.powers.ashes;
  const drawN = 5 + c.powers.draw + c.nextDraw + (first && hasRelic('spare-quill') ? 1 : 0);
  c.nextDraw = 0;
  drawCards(drawN);
  S.busy = false;
  render();
}

/* ---------------- damage & status ---------------- */
const enemyX = i => 640 + (i - (S.combat.enemies.length - 1) / 2) * 238;
function damageEnemy(e, raw, { ignoreBlock = false, silent = false } = {}) {
  if (e.hp <= 0) return 0;
  let dmg = raw;
  if (e.exp > 0 && !ignoreBlock) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoreBlock && e.block > 0) {
    const absorbed = Math.min(e.block, dmg);
    e.block -= absorbed; dealt = dmg - absorbed;
    if (absorbed > 0 && !silent) floater(enemyX(S.combat.enemies.indexOf(e)), 252, `🛡 ${absorbed}`, '#bae6fd', 24);
  }
  e.hp = Math.max(0, e.hp - dealt);
  S.stats.damageDealt += dealt;
  e.hitFlash = true;
  setTimeout(() => { e.hitFlash = false; render(); }, 400);
  if (!silent) floater(enemyX(S.combat.enemies.indexOf(e)) + ri(-26, 26), 268, dealt > 0 ? `−${dealt}` : 'blocked', dealt > 0 ? '#fca5a5' : '#bae6fd', dealt >= 16 ? 44 : 34);
  if (e.hp <= 0) { sfx.enemyDie(); log(`<span class="who">${e.name}</span> unravels into loose pages.`); }
  return dealt;
}
function hurtPlayer(raw, ignoreBlock = false) {
  const c = S.combat;
  let dmg = raw;
  if (c && c.exp > 0 && !ignoreBlock) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (c && !ignoreBlock && c.block > 0) {
    const absorbed = Math.min(c.block, dmg);
    c.block -= absorbed; dealt = dmg - absorbed;
    if (absorbed > 0) floater(150, 252, `🛡 ${absorbed}`, '#bae6fd', 24);
  }
  S.hp = Math.max(0, S.hp - dealt);
  if (dealt > 0) { floater(150, 268, `−${dealt}`, '#fda4af', 36); sfx.hurt(); shake(); }
  return dealt;
}
function shake() {
  S.shake = true; render();
  setTimeout(() => { S.shake = false; render(); }, 340);
}
function healPlayer(n) {
  const before = S.hp;
  S.hp = Math.min(S.maxHp, S.hp + n);
  if (S.hp > before) { floater(150, 268, `+${S.hp - before} HP`, '#6ee7b7', 30); sfx.heal(); }
  return S.hp - before;
}
function checkDefeat() {
  if (S.hp > 0) return false;
  if (hasRelic('phoenix-bookmark') && !S.phoenixUsed) {
    S.phoenixUsed = true; S.hp = 15;
    toast('🔖 The Phoenix Bookmark flares — you survive at 15 HP!');
    log('The <span class="who">Phoenix Bookmark</span> burns itself to save you.');
    return false;
  }
  S.screen = 'end'; S.combat && (S.combat.over = true); S.busy = false;
  sfx.defeat(); render();
  return true;
}

/* ---------------- playing cards ---------------- */
function needsTarget(inst) {
  const fx = fxOf(inst);
  return !fx.all && (fx.dmg || fx.burn || fx.fray || fx.exp);
}
function tryPlayCard(handIdx) {
  const c = S.combat;
  if (!c || S.busy || c.over) return;
  const inst = c.hand[handIdx];
  if (!inst) return;
  if (cardCost(inst) > c.energy) { toast('Not enough Energy for that card.'); return; }
  const alive = c.enemies.filter(e => e.hp > 0);
  if (needsTarget(inst) && alive.length > 1) {
    S.selected = S.selected === handIdx ? -1 : handIdx;
    sfx.click(); render();
    return;
  }
  playCard(handIdx, alive[0]);
}
function playCard(handIdx, target) {
  const c = S.combat;
  const inst = c.hand[handIdx];
  if (!inst) return;
  const fx = fxOf(inst), def = defOf(inst);
  c.energy -= cardCost(inst);
  c.hand.splice(handIdx, 1);
  S.selected = -1;
  c.cardsPlayedThisCombat++; S.stats.cardsPlayed++;
  flyCard(def, target);
  sfx.playCard();
  const targets = fx.all ? c.enemies.filter(e => e.hp > 0) : (target && target.hp > 0 ? [target] : []);
  if (fx.dmg) {
    sfx.slash();
    const knifeBonus = def.type === 'Strike' && hasRelic('quill-knife') && !c.strikePlayedThisTurn ? 4 : 0;
    for (const t of targets) {
      let perHit = fx.dmg + c.might + (fx.dmgPerBurn ? fx.dmgPerBurn * t.burn : 0);
      if (c.fray > 0) perHit = Math.floor(perHit * .75); // Frayed weakens your attacks too
      for (let h = 0; h < (fx.hits || 1); h++) {
        damageEnemy(t, perHit + (h === 0 && t === targets[0] ? knifeBonus : 0));
      }
    }
    log(`<span class="who">${nameOf(inst)}</span> — ${def.type === 'Strike' ? 'the quill finds its mark.' : 'ink flies.'}`);
  }
  if (def.type === 'Strike') c.strikePlayedThisTurn = true;
  if (fx.cleanse) {
    c.burn = 0; c.fray = 0; c.exp = 0;
    floater(150, 352, '✦ Cleansed', '#99f6e4', 27);
    log('You shake the ash, webs and ink from your coat — cleansed.');
  }
  if (fx.burn) { targets.forEach(t => { t.burn += fx.burn; floater(enemyX(c.enemies.indexOf(t)), 300, `🔥 Burn ${t.burn}`, '#fdba74', 25); }); sfx.burn(); }
  if (fx.fray) targets.forEach(t => { t.fray += fx.fray; floater(enemyX(c.enemies.indexOf(t)), 326, `🕸 Frayed ${t.fray}`, '#c4b5fd', 23); });
  if (fx.exp) targets.forEach(t => { t.exp += fx.exp; floater(enemyX(c.enemies.indexOf(t)), 326, `◎ Exposed ${t.exp}`, '#fda4af', 23); });
  if (fx.block) { c.block += fx.block; floater(150, 300, `🛡 +${fx.block} Block`, '#bae6fd', 26); sfx.block(); }
  if (fx.blockPerBurn) {
    const n = c.enemies.filter(e => e.hp > 0 && e.burn > 0).length;
    c.block += fx.blockPerBurn * Math.max(1, n); sfx.block();
    floater(150, 300, `🛡 +${fx.blockPerBurn * Math.max(1, n)} Block`, '#bae6fd', 26);
  }
  if (fx.might) { c.might += fx.might; floater(150, 326, `✒ Might ${c.might}`, '#fde68a', 25); }
  if (fx.ward) { c.ward += fx.ward; floater(150, 326, `✦ Ward ${c.ward}`, '#99f6e4', 25); }
  if (fx.energy) { c.energy += fx.energy; floater(84, 560, `+${fx.energy} Energy`, '#fde68a', 27); }
  if (fx.heal) healPlayer(fx.heal);
  if (fx.gold) { S.gold += fx.gold; S.stats.goldEarned += fx.gold; sfx.coin(); floater(150, 352, `+${fx.gold} gold`, '#f0b64f', 25); }
  if (fx.self) hurtPlayer(fx.self, true);
  if (fx.nextDraw) c.nextDraw += fx.nextDraw;
  if (fx.power) { c.powers[fx.power] += fx.amt || 1; log(`Standing order posted: <span class="who">${nameOf(inst)}</span>.`); }
  if (fx.draw) drawCards(fx.draw);
  if (fx.exh || def.type === 'Standing Order') {
    c.exhaust.push(inst);
    if (hasRelic('inkwell-charm') && fx.exh) drawCards(1);
  } else c.discard.push(inst);
  render();
  if (checkDefeat()) return;
  checkCombatEnd();
}
function flyCard(def, target) {
  const stage = document.getElementById('stage');
  if (!stage) return;
  const el = document.createElement('div');
  el.className = 'fly-card';
  el.textContent = def.name;
  const tx = target ? enemyX(S.combat.enemies.indexOf(target)) : 640;
  el.style.left = '560px'; el.style.top = '470px';
  stage.appendChild(el);
  el.animate([
    { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
    { transform: `translate(${tx - 620}px,-210px) rotate(${tx > 640 ? 14 : -14}deg) scale(.72)`, opacity: .15 },
  ], { duration: 430, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => el.remove();
}
function checkCombatEnd() {
  const c = S.combat;
  if (!c || c.over) return false;
  if (c.enemies.some(e => e.hp > 0)) return false;
  c.over = true; S.busy = true;
  const node = nodeById(c.nodeId);
  node.done = true; S.stats.floorsCleared = Math.max(S.stats.floorsCleared, node.floor + 1);
  if (node.type === 'elite') S.stats.elites++; else S.stats.battles++;
  if (hasRelic('mending-glue')) healPlayer(4);
  sfx.reward();
  setTimeout(() => {
    S.busy = false;
    if (node.type === 'boss') { S.won = true; S.screen = 'end'; sfx.victory(); render(); return; }
    const baseGold = node.type === 'elite' ? ri(42, 58) : ri(17, 32);
    const gold = Math.round(baseGold * (hasRelic('gilded-ribbon') ? 1.25 : 1))
      + (node.type === 'elite' && hasRelic('golden-bookend') ? 15 : 0);
    S.gold += gold; S.stats.goldEarned += gold;
    S.reward = {
      gold, cards: randomCardChoices(3), pickedCard: false,
      relics: node.type === 'elite' ? randomRelicChoices(3) : null, pickedRelic: false,
      elite: node.type === 'elite',
    };
    S.screen = 'reward'; render();
  }, 750);
  render();
  return true;
}

/* ---------------- enemy phase ---------------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
async function endTurn() {
  const c = S.combat;
  if (!c || S.busy || c.over) return;
  S.busy = true; S.selected = -1;
  const retained = c.hand.filter(inst => fxOf(inst).retain);
  c.discard.push(...c.hand.filter(inst => !fxOf(inst).retain));
  c.hand = retained; // Retain cards stay in hand for next turn
  sfx.turn(); render();
  await wait(340);
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.burn > 0) {
      const tick = e.burn + (hasRelic('ember-heart') ? 1 : 0);
      damageEnemy(e, tick, { ignoreBlock: true });
      log(`Burn consumes <span class="who">${e.name}</span> for <b>${tick}</b>.`);
      e.burn = Math.max(0, e.burn - 1);
      sfx.burn(); render();
      await wait(430);
      if (checkCombatEnd()) return;
      if (e.hp <= 0) continue;
    }
    e.block = 0;
    const mv = e.intent;
    e.lunging = true; render();
    await wait(210);
    e.lunging = false;
    if (mv.kind === 'attack') {
      let per = mv.dmg + e.might + (e.dmgBonus || 0);
      if (e.fray > 0) per = Math.floor(per * .75);
      for (let h = 0; h < (mv.hits || 1); h++) { hurtPlayer(per); render(); await wait(240); }
      if (mv.burn) { c.burn += mv.burn; log(`<span class="who">${e.name}</span> sets your margins alight — Burn ${c.burn}.`); }
      log(`<span class="who">${e.name}</span> uses ${mv.label}.`);
    } else if (mv.kind === 'defend') {
      e.block += mv.block;
      floater(enemyX(c.enemies.indexOf(e)), 300, `🛡 +${mv.block} Block`, '#bae6fd', 25); sfx.block();
      log(`<span class="who">${e.name}</span> uses ${mv.label} (+${mv.block} Block).`);
    } else if (mv.kind === 'buff') {
      if (mv.might) e.might += mv.might;
      if (mv.block) e.block += mv.block;
      floater(enemyX(c.enemies.indexOf(e)), 300, `✒ Might ${e.might}`, '#fde68a', 25);
      log(`<span class="who">${e.name}</span> uses ${mv.label}.`);
    } else if (mv.kind === 'hex') {
      if (mv.fray) c.fray += mv.fray;
      if (mv.exp) c.exp += mv.exp;
      floater(150, 300, mv.exp ? `◎ Exposed ${c.exp}` : `🕸 Frayed ${c.fray}`, '#fda4af', 25);
      log(`<span class="who">${e.name}</span> uses ${mv.label} on you.`);
    } else if (mv.kind === 'burn') {
      c.burn += mv.burn; sfx.burn();
      floater(150, 300, `🔥 Burn ${c.burn}`, '#fdba74', 26);
      log(`<span class="who">${e.name}</span> uses ${mv.label} — you are Burning.`);
    } else if (mv.kind === 'summon') {
      if (c.enemies.filter(x => x.hp > 0).length < 3) {
        const blot = makeEnemy('blot-sprite', 2); chooseIntent(blot);
        c.enemies.push(blot);
        log(`<span class="who">${e.name}</span> annotates a <span class="who">Blot Sprite</span> into existence!`);
      } else log(`<span class="who">${e.name}</span> tries to summon, but the margins are full.`);
    }
    render();
    if (checkDefeat()) return;
    await wait(330);
  }
  for (const e of c.enemies) {
    e.fray = Math.max(0, e.fray - 1);
    e.exp = Math.max(0, e.exp - 1);
    if (e.hp > 0) chooseIntent(e);
  }
  c.fray = Math.max(0, c.fray - 1);
  c.exp = Math.max(0, c.exp - 1);
  if (S.combat.enemies.find(e => e.boss && e.hp > 0 && e.hp < e.maxHp / 2) && !c.bossEnraged) {
    c.bossEnraged = true;
    const boss = S.combat.enemies.find(e => e.boss);
    boss.might += 2;
    toast('⬛ The Final Redaction is half-unwritten — and furious. +2 Might!');
    log('The <span class="who">Final Redaction</span> tears at its own margins: +2 Might.');
  }
  startPlayerTurn();
}

/* ---------------- node resolution ---------------- */
function enterNode(id) {
  const node = nodeById(id);
  if (!node || node.done || !reachableIds().includes(id)) return;
  S.cur = id; S.floor = node.floor; sfx.click();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') { startCombat(node); return; }
  node.done = true;
  if (hasRelic('margin-compass')) healPlayer(3);
  S.stats.floorsCleared = Math.max(S.stats.floorsCleared, node.floor + 1);
  if (node.type === 'rest') { S.screen = 'rest'; S.restMode = null; }
  if (node.type === 'shop') { S.screen = 'shop'; S.shop = makeShop(); }
  if (node.type === 'event') { S.screen = 'event'; S.event = pick(EVENTS); S.eventResult = null; }
  render();
}
function makeShop() {
  const price = base => Math.round(base * (hasRelic('catalog-key') ? .75 : 1));
  const cards = randomCardChoices(3).map(inst => ({
    inst, price: price({ common: 48, uncommon: 78, rare: 128 }[defOf(inst).rarity]), sold: false,
  }));
  const relicId = randomRelicChoices(1)[0];
  return { cards, relic: relicId ? { id: relicId, price: price(150), sold: false } : null, removal: price(75), removalUsed: false, healPrice: price(42), healUsed: false, removing: false };
}
function applyEventFx(fx) {
  const notes = [];
  if (fx.hp) { S.hp = Math.max(1, S.hp + fx.hp); notes.push(`Lost ${-fx.hp} HP.`); }
  if (fx.heal) notes.push(`Healed ${healPlayer(fx.heal)} HP.`);
  if (fx.gold) { S.gold += fx.gold; S.stats.goldEarned += fx.gold; sfx.coin(); notes.push(`Gained ${fx.gold} gold.`); }
  if (fx.relic) { const id = randomRelicChoices(1)[0]; if (id) { gainRelic(id); sfx.relic(); notes.push(`Relic gained: ${RELIC_BY_ID[id].name}.`); } }
  if (fx.upgradeRandom) {
    const cands = S.deck.filter(c => !c.up);
    if (cands.length) { const c = pick(cands); c.up = true; notes.push(`${nameOf(c)} was upgraded.`); }
  }
  if (fx.rareCard) {
    const rare = pick(CARDS.filter(c => c.rarity === 'rare'));
    S.deck.push({ id: rare.id, up: false });
    notes.push(`${rare.name} joined your deck.`);
  }
  if (fx.maxHp) { S.maxHp += fx.maxHp; S.hp += fx.maxHp; notes.push(`Max HP +${fx.maxHp} (now ${S.maxHp}).`); }
  if (fx.removeRandom && S.deck.length > 5) {
    const [gone] = S.deck.splice(Math.floor(S.rng() * S.deck.length), 1);
    notes.push(`${nameOf(gone)} was struck from your deck.`);
  }
  return notes.join(' ');
}

/* ---------------- rendering ---------------- */
const stage = document.getElementById('stage');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function cardHTML(inst, { key = null, cls = '', act = null, idx = null } = {}) {
  const def = defOf(inst), fx = fxOf(inst);
  const cost = S.combat && S.screen === 'combat' ? cardCost(inst) : def.cost;
  const unplayable = S.screen === 'combat' && S.combat && cost > S.combat.energy ? ' unplayable' : '';
  return `<button class="card r-${def.rarity}${unplayable} ${cls}" ${act ? `data-act="${act}" data-idx="${idx}"` : ''}
    title="${esc(def.name)} — ${esc(textOf(inst).replace(/<[^>]+>/g, ''))}">
    <span class="cost">${cost}</span>
    ${key ? `<span class="key-hint">${key}</span>` : ''}
    <h4>${esc(nameOf(inst))}</h4>
    ${cardArtPanel(def)}
    <div class="type-line">${def.type} · ${def.rarity}</div>
    <div class="rules">${textOf(inst)}</div>
    ${fx.exh ? '<div class="exhaust-tag">EXHAUST</div>' : fx.retain ? '<div class="retain-tag">RETAIN</div>' : ''}
  </button>`;
}
function statusChips(o, isPlayer = false) {
  const chips = [];
  if (o.block > 0) chips.push(`<span class="status st-block">🛡 Block ${o.block}</span>`);
  if (o.burn > 0) chips.push(`<span class="status st-burn">🔥 Burn ${o.burn}</span>`);
  if (o.fray > 0) chips.push(`<span class="status st-frayed">🕸 Frayed ${o.fray}</span>`);
  if (o.exp > 0) chips.push(`<span class="status st-exposed">◎ Exposed ${o.exp}</span>`);
  if (o.might > 0) chips.push(`<span class="status st-might">✒ Might ${o.might}</span>`);
  if (isPlayer && o.ward > 0) chips.push(`<span class="status st-ward">✦ Ward ${o.ward}</span>`);
  return chips.join('');
}
function intentHTML(e) {
  const mv = e.intent;
  if (!mv) return '';
  let main = '', calm = false;
  if (mv.kind === 'attack') {
    let per = mv.dmg + e.might + (e.dmgBonus || 0);
    if (e.fray > 0) per = Math.floor(per * .75);
    main = `⚔ ATTACK ${per}${mv.hits > 1 ? ` ×${mv.hits}` : ''}`;
  } else if (mv.kind === 'defend') { main = `🛡 DEFEND ${mv.block}`; calm = true; }
  else if (mv.kind === 'buff') { main = `✒ BUFF${mv.might ? ` +${mv.might} Might` : ''}${mv.block ? ` · ${mv.block} Block` : ''}`; calm = true; }
  else if (mv.kind === 'hex') main = `🕸 HEX${mv.exp ? ` ${mv.exp} Exposed` : ''}${mv.fray ? ` ${mv.fray} Frayed` : ''}`;
  else if (mv.kind === 'burn') main = `🔥 BURN ${mv.burn}`;
  else if (mv.kind === 'summon') main = `✚ SUMMON`;
  return `<div class="intent${calm ? ' calm' : ''}">${main} <small>${esc(mv.label)}</small></div>`;
}
function hudHTML() {
  if (S.screen === 'title') return '';
  const pct = Math.max(0, S.hp / S.maxHp * 100);
  return `<div id="hud">
    <div class="brand">EMBERLINE ARCHIVE</div>
    <div class="hud-hp">♥ <div class="hpbar"><i style="width:${pct}%"></i><span>${S.hp} / ${S.maxHp}</span></div></div>
    <div class="hud-chip">🪙 <b>${S.gold}</b> gold</div>
    <button class="hud-chip" data-act="deck" title="View your deck">▦ Deck <b>${S.deck.length}</b></button>
    <div class="hud-chip">Floor <b>${Math.min(9, S.floor + 1)}</b> / 9</div>
    ${S.ascension > 0 ? `<div class="hud-chip ember-chip" title="Ember level ${S.ascension}: enemies have +${S.ascension * 8}% HP and +${S.ascension} damage per hit">🔥 Ember <b>${S.ascension}</b></div>` : ''}
    <div class="relic-row">${S.relics.map(id => `<div class="relic-ico" title="${esc(RELIC_BY_ID[id].name)} — ${esc(RELIC_BY_ID[id].text)}">${RELIC_BY_ID[id].icon}</div>`).join('')}</div>
    <div class="spacer"></div>
    <div class="seed">seed ${S.seed}</div>
    <button class="icon-btn" data-act="help" title="How to play (H)">?</button>
    <button class="icon-btn" data-act="mute" title="Mute (M)">${S.muted ? '🔇' : '🔊'}</button>
    <button class="hud-chip" data-act="newrun" title="Abandon this run and start over">↻ New run</button>
  </div>`;
}
function embersHTML() {
  return Array.from({ length: 26 }, (_, i) => {
    const x = (i * 173) % 1260 + 10, s = 3 + (i % 4) * 1.7;
    return `<span class="ember" style="left:${x}px;bottom:${(i * 37) % 120}px;width:${s}px;height:${s}px;animation-duration:${7 + (i % 6)}s;animation-delay:${-(i * 1.37) % 9}s"></span>`;
  }).join('');
}

function titleHTML() {
  const showcase = ['pyre-sentence', 'grand-index', 'standing-order-sun'].map((id, i) =>
    `<div style="--rot:${[-9, 0, 9][i]}deg;--ty:${[14, 0, 14][i]}px">${cardHTML({ id, up: i === 1 })}</div>`).join('');
  return `<div class="screen" style="padding-top:16px"><div class="title-wrap">
    <div>
      <div class="kicker">A roguelike deckbuilder · 9 floors · one archivist</div>
      <h1 class="game-title">Emberline<br>Archive</h1>
      <p class="tagline">The library is burning, and the ink has come alive. You are the last archivist — climb to the top floor and unwrite the thing that unwrites books.</p>
      <div class="objective"><h3>YOUR OBJECTIVE</h3>
        <p>Cross <b>9 branching floors</b> of battles, elites, rests, shops and strange shelves. Build a deck card by card, collect wax-seal relics, and defeat <b>The Final Redaction</b> on floor 9. Die, and the run ends — every seed reshuffles the library.</p></div>
      <div class="tutorial">
        <div class="tut"><div class="n">1</div><h4>Read the intent</h4><p>Every enemy telegraphs its exact move — attack numbers, blocks, hexes — before you commit.</p></div>
        <div class="tut"><div class="n">2</div><h4>Spend 3 Energy</h4><p>Draw 5 cards a turn. Click a card, then its target — or press <b>1–9</b>. <b>E</b> ends the turn.</p></div>
        <div class="tut"><div class="n">3</div><h4>Stack the statuses</h4><p><b>Burn</b> ticks, <b>Frayed</b> weakens, <b>Exposed</b> amplifies, <b>Might</b> &amp; <b>Ward</b> endure.</p></div>
      </div>
      <div class="title-cta">
        <button class="btn btn-primary" data-act="begin">▶ &nbsp;Begin the climb</button>
        <button class="btn btn-ghost" data-act="reseed">🎲 New seed · ${S.seed}</button>
        <button class="btn btn-ghost" data-act="daily" title="Today's seed — same library for everyone, all day">📅 Daily seed</button>
        <button class="btn btn-ghost" data-act="help">? How to play</button>
      </div>
      <div class="asc-row" title="Ember levels make the stacks fight back: tougher, harder-hitting enemies and stingier rests">
        <span class="asc-label">🔥 Ember level</span>
        ${[0, 1, 2, 3].map(n => `<button class="asc-btn ${S.ascension === n ? 'on' : ''}" data-act="ascension" data-idx="${n}">${n}</button>`).join('')}
        <span class="asc-desc">${['A fair fire.', 'Enemies +8% HP, +1 damage.', 'Enemies +16% HP, +2 damage. Rests heal less.', 'Enemies +24% HP, +3 damage. The stacks fight back.'][S.ascension]}</span>
      </div>
      <div class="feature-chips">
        <span class="chip"><b>50</b> unique cards + upgrades</span>
        <span class="chip"><b>13</b> enemies · <b>3</b> elites · <b>1</b> boss</span>
        <span class="chip"><b>20</b> wax-seal relics</span>
        <span class="chip"><b>8</b> strange shelves (events)</span>
        <span class="chip">seeded + daily runs · Ember ascension</span>
      </div>
    </div>
    <div class="title-art">
      <div class="boss-sil">${enemySVG('redaction', 355)}</div>
      <div class="hero">${archivistSVG(true)}</div>
      <div class="title-cards">${showcase}</div>
    </div>
  </div></div>`;
}

function combatHTML() {
  const c = S.combat;
  const node = nodeById(c.nodeId);
  const alive = c.enemies.filter(e => e.hp > 0);
  const targeting = S.selected >= 0;
  const enemyHTML = c.enemies.map((e, i) => `
    <div class="fighter enemy ${e.hp <= 0 ? 'dead' : ''} ${e.hitFlash ? 'hit' : ''} ${e.lunging ? 'lunge' : ''} ${targeting && e.hp > 0 ? 'targetable' : ''}"
      style="--dir:-52px" ${targeting && e.hp > 0 ? `data-act="target" data-idx="${i}"` : ''}>
      ${e.hp > 0 ? intentHTML(e) : '<div class="intent calm">✦ UNWRITTEN</div>'}
      <div class="art">${enemySVG(e.art, e.hue)}</div>
      <div class="shadow"></div>
      <h3>${esc(e.name)}${e.elite ? ' 👑' : ''}${e.boss ? ' ⬛' : ''}</h3>
      <div class="hpbar"><i class="enemy-hp" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i><span>♥ ${e.hp} / ${e.maxHp}</span></div>
      <div class="status-row">${statusChips(e)}</div>
    </div>`).join('');
  const mid = (c.hand.length - 1) / 2;
  const handHTML = c.hand.map((inst, i) =>
    `<div style="--rot:${(i - mid) * 3.4}deg;--ty:${Math.abs(i - mid) * 7}px">${cardHTML(inst, { key: i + 1, act: 'card', idx: i, cls: S.selected === i ? 'selected' : '' })}</div>`).join('');
  return `<div class="screen" style="padding-bottom:0">
    ${targeting ? `<div class="target-banner">Choose a target for ${esc(nameOf(c.hand[S.selected]))} — click an enemy, or press Esc to cancel</div>` : ''}
    <div class="combat-top">
      <div class="floor-banner">FLOOR <b>${node.floor + 1}</b> · ${NODE_META[node.type].label.toUpperCase()}${node.type === 'boss' ? ' · THE LAST PAGE' : ''}<br>
        <span style="letter-spacing:.02em;font-size:13px">Turn ${c.turn} · ${alive.length} ${alive.length === 1 ? 'enemy' : 'enemies'} remain</span></div>
      <div class="log-ticker">${S.log.map((l, i) => `<div class="${i ? 'dim' : ''}">${l}</div>`).join('') || 'The stacks hold their breath.'}</div>
    </div>
    <div class="arena">
      <div class="fighter">
        <div style="height:38px"></div>
        <div class="art">${archivistSVG()}</div>
        <div class="shadow"></div>
        <h3>The Archivist</h3>
        <div class="hpbar"><i class="player-hp" style="width:${Math.max(0, S.hp / S.maxHp * 100)}%"></i><span>♥ ${S.hp} / ${S.maxHp}</span></div>
        <div class="status-row">${statusChips(c, true)}</div>
      </div>
      <div class="vs-badge">— versus —</div>
      <div class="enemies">${enemyHTML}</div>
    </div>
    <div class="hand-zone">
      <div class="energy-orb"><div class="orb">${c.energy}<small>/${c.maxEnergy}</small></div>
        <div class="lbl">ENERGY</div><div class="turn">Turn ${c.turn}</div></div>
      <div class="pile"><div class="ico">▦</div><div class="num">${c.drawPile.length}</div><div class="lbl">DRAW</div></div>
      <div class="hand">${handHTML || '<div style="color:var(--ink-dim);font-style:italic;padding-bottom:90px">Your hand is empty — end the turn.</div>'}</div>
      <div class="piles">
        <div class="pile"><div class="ico">♻</div><div class="num">${c.discard.length}</div><div class="lbl">DISCARD</div></div>
        <div class="pile"><div class="ico">✕</div><div class="num">${c.exhaust.length}</div><div class="lbl">EXHAUST</div></div>
      </div>
      <button class="end-turn" data-act="endturn" ${S.busy ? 'disabled' : ''}>
        <span class="big">${S.busy ? '…' : 'End turn'}</span><small>E / Space</small></button>
    </div>
  </div>`;
}

function mapHTML() {
  const reach = reachableIds();
  const lines = [];
  for (const floor of S.map) for (const n of floor) for (const nid of n.next) {
    const t = nodeById(nid);
    const active = reach.includes(nid) && S.cur === n.id;
    const walked = n.done && t.done;
    lines.push(`<line x1="${n.x}" y1="${n.y}" x2="${t.x}" y2="${t.y}" stroke="${active ? '#2dd4bf' : walked ? '#f0b64f' : 'rgba(201,180,140,.34)'}" stroke-width="${active ? 4 : 2.6}" ${active ? 'stroke-dasharray="7 6"' : ''}/>`);
  }
  const nodes = S.map.flat().map(n => {
    const meta = NODE_META[n.type];
    const cls = ['node', n.type === 'boss' ? 'boss-node' : '', n.done ? 'done' : '', reach.includes(n.id) ? 'reachable' : '', S.cur === n.id ? 'current' : ''].join(' ');
    return `<button class="${cls}" style="left:${n.x / 12.8}%;top:${n.y}px" data-act="node" data-idx="${n.id}"
      title="Floor ${n.floor + 1} — ${meta.label}${n.done ? ' (cleared)' : reach.includes(n.id) ? ' (click to enter)' : ''}">
      <span>${n.done ? '✓' : meta.icon}</span><small>${meta.label}</small></button>`;
  }).join('');
  const tags = S.map.map((f, i) => `<div class="floor-tag" style="top:${478 - i * 54}px">FLOOR ${i + 1}</div>`).join('');
  return `<div class="screen">
    <div class="map-head">
      <div><h2>The Burning Stacks</h2>
        <p>${S.cur ? 'Choose your next room — the glowing paths are open. Every road ends at the Final Redaction.' : 'Choose a door on floor 1. Battles build your deck; elites guard wax seals; rests mend you.'}</p></div>
      <div class="legend">${Object.values(NODE_META).map(m => `<span>${m.icon} ${m.label}</span>`).join('')}</div>
    </div>
    <div class="map-board">
      <svg class="paths" viewBox="0 0 1280 520" preserveAspectRatio="none">${lines.join('')}</svg>
      ${tags}${nodes}
    </div>
  </div>`;
}

function rewardHTML() {
  const r = S.reward;
  if (r.relics && r.pickedCard && !r.pickedRelic) {
    return `<div class="screen"><div class="center-panel">
      <div class="kicker">Elite felled · a wax seal is yours</div>
      <h2>Claim a Relic</h2>
      <p class="sub">The elite guarded three seals. Break one — its power is yours for the rest of the run.</p>
      <div class="pick-row">${r.relics.map(id => { const rel = RELIC_BY_ID[id]; return `
        <button class="relic-card" data-act="relic" data-idx="${id}">
          <div class="seal">${rel.icon}</div><h4>${rel.name}</h4><p>${rel.text}</p></button>`; }).join('')}
      </div>
      <div style="margin-top:26px"><button class="btn btn-ghost" data-act="reward-skip-relic">Leave the seals unbroken</button></div>
    </div></div>`;
  }
  return `<div class="screen"><div class="center-panel">
    <div class="kicker">${r.elite ? 'Elite felled' : 'Victory'} · floor ${S.floor + 1} cleared</div>
    <h2>Spoils of the Stacks</h2>
    <div class="loot-row">
      <div class="loot">🪙 <b>+${r.gold} gold</b></div>
      <div class="loot">♥ <b>${S.hp} / ${S.maxHp} HP</b></div>
      ${r.relics ? '<div class="loot">👑 <b>A wax-seal relic awaits</b></div>' : ''}
    </div>
    <p class="sub">Add <b>one card</b> to your deck — or skip, and keep it lean. A smaller deck draws its best cards more often.</p>
    <div class="pick-row">${r.cards.map((inst, i) => cardHTML(inst, { act: 'reward-card', idx: i })).join('')}</div>
    <div style="margin-top:24px"><button class="btn btn-ghost" data-act="reward-skip">Skip — keep the deck lean →</button></div>
  </div></div>`;
}

function restHealAmt() {
  const base = Math.round(S.maxHp * .3 * (1 - .07 * S.ascension));
  return base + (hasRelic('stone-lectern') ? 15 : 0);
}
function restHTML() {
  const healAmt = restHealAmt();
  if (S.restMode === 'upgrade') {
    return `<div class="screen"><div class="center-panel" style="max-width:1120px">
      <div class="kicker">Reading nook · annotate</div><h2>Annotate a Card</h2>
      <p class="sub">Choose a card to upgrade permanently — stronger numbers, same cost.</p>
      <div class="deck-grid">${S.deck.map((inst, i) => cardHTML(inst, { act: inst.up ? null : 'rest-upgrade', idx: i, cls: inst.up ? 'unplayable' : '' })).join('')}</div>
      <button class="btn btn-ghost" data-act="rest-back">← Back</button>
    </div></div>`;
  }
  return `<div class="screen"><div class="center-panel">
    <div class="kicker">Floor ${S.floor + 1} · a quiet corner</div>
    <h2>The Reading Nook</h2>
    <p class="sub">One candle still burns politely. The fire, for once, waits outside the door.</p>
    <div class="event-art">${enemySVG('nun', 34)}</div>
    <div class="choice-grid">
      <button class="choice" data-act="rest-heal"><div class="ico">🕯️</div><h4>Rest by candlelight</h4>
        <p>Heal <b>${healAmt} HP</b> (30% of max${hasRelic('stone-lectern') ? ' + 15 from the Stone Lectern' : ''}). Currently ${S.hp} / ${S.maxHp}.</p></button>
      <button class="choice" data-act="rest-annotate"><div class="ico">✒️</div><h4>Annotate a card</h4>
        <p>Upgrade one card in your deck permanently. Upgraded cards gain a <b>+</b> and stronger numbers.</p></button>
    </div>
  </div></div>`;
}

function shopHTML() {
  const sh = S.shop;
  if (sh.removing) {
    return `<div class="screen"><div class="center-panel" style="max-width:1120px">
      <div class="kicker">The Clerk's Desk · card removal</div><h2>Strike a Card from the Record</h2>
      <p class="sub">Choose a card to remove from your deck forever (${sh.removal} gold).</p>
      <div class="deck-grid">${S.deck.map((inst, i) => cardHTML(inst, { act: 'shop-remove', idx: i })).join('')}</div>
      <button class="btn btn-ghost" data-act="shop-back">← Back to the desk</button>
    </div></div>`;
  }
  const item = (inner, act, idx, price, sold) => `<div class="shop-item">${inner}
    <div class="buy"><button class="btn ${sold ? 'btn-ghost' : 'btn-primary'}" style="padding:9px 22px;font-size:14.5px"
      data-act="${act}" data-idx="${idx}" ${sold || S.gold < price ? 'disabled style="padding:9px 22px;font-size:14.5px;opacity:.45"' : ''}>
      ${sold ? 'Sold' : `🪙 ${price} gold`}</button></div></div>`;
  return `<div class="screen"><div class="center-panel" style="max-width:1160px;margin-top:2px">
    <div class="kicker">Floor ${S.floor + 1} · no refunds, no survivors' discount</div>
    <h2>The Clerk's Desk</h2>
    <p class="sub">You carry <b style="color:var(--gold)">🪙 ${S.gold} gold</b>. ${hasRelic('catalog-key') ? 'The Catalog Key glints — prices are 25% lower.' : 'The clerk stamps everything twice, just in case.'}</p>
    <div class="shop-row">
      ${sh.cards.map((it, i) => item(cardHTML(it.inst), 'shop-card', i, it.price, it.sold)).join('')}
      ${sh.relic ? item(`<div class="relic-card" style="cursor:default"><div class="seal">${RELIC_BY_ID[sh.relic.id].icon}</div><h4>${RELIC_BY_ID[sh.relic.id].name}</h4><p>${RELIC_BY_ID[sh.relic.id].text}</p></div>`, 'shop-relic', 0, sh.relic.price, sh.relic.sold) : ''}
    </div>
    <div class="choice-grid" style="margin-top:20px">
      <button class="choice" style="width:340px;padding:15px 20px" data-act="shop-removal" ${sh.removalUsed || S.gold < sh.removal ? 'disabled' : ''}>
        <h4>✂️ Card removal — 🪙 ${sh.removal}</h4><p>${sh.removalUsed ? 'The clerk has struck one card already.' : 'Remove one card from your deck forever.'}</p></button>
      <button class="choice" style="width:340px;padding:15px 20px" data-act="shop-heal" ${sh.healUsed || S.gold < sh.healPrice || S.hp >= S.maxHp ? 'disabled' : ''}>
        <h4>🍵 Clerk's tea — 🪙 ${sh.healPrice}</h4><p>${sh.healUsed ? 'The pot is empty.' : 'Heal 22 HP. It tastes faintly of card catalogs.'}</p></button>
      <button class="btn btn-primary" data-act="leave" style="align-self:center">Leave the desk →</button>
    </div>
  </div></div>`;
}

function eventHTML() {
  const ev = S.event;
  return `<div class="screen"><div class="center-panel" style="max-width:1080px">
    <div class="kicker">Floor ${S.floor + 1} · an odd shelf</div>
    <h2>${esc(ev.title)}</h2>
    <div class="event-art" style="width:168px">${enemySVG(ev.art, 200)}</div>
    <p class="sub" style="max-width:760px;margin:4px auto">${esc(ev.body)}</p>
    ${S.eventResult !== null
      ? `<div class="loot-row"><div class="loot">${esc(S.eventResult) || 'Nothing happens. The library shrugs.'}</div></div>
         <button class="btn btn-primary" data-act="leave">Back to the stacks →</button>`
      : `<div class="choice-grid">${ev.choices.map((ch, i) => `
          <button class="choice" data-act="event" data-idx="${i}"><h4>${esc(ch.label)}</h4><p>${esc(ch.desc)}</p></button>`).join('')}
        </div>`}
  </div></div>`;
}

function endHTML() {
  const won = S.won;
  const st = S.stats;
  return `<div class="screen"><div class="center-panel" style="margin-top:44px">
    <div class="kicker">${won ? 'Floor 9 · the last page turns' : `The run ends on floor ${S.floor + 1}`}</div>
    <h2 style="font-size:64px">${won ? 'The Archive Endures' : 'Unwritten'}</h2>
    <p class="sub" style="max-width:680px;margin:10px auto">${won
      ? 'The Final Redaction dissolves into a thousand harmless footnotes. Dawn comes through the arched windows, and every book in the library exhales at once. You shelve the last ember, and close the cover.'
      : 'The ink closes over your name. Somewhere, a shelf sighs — and a new archivist, in a reshuffled library, picks up a quill. (That would be you. Again.)'}</p>
    <div class="event-art" style="width:190px">${won ? archivistSVG(true) : enemySVG('redaction', 355)}</div>
    <div class="end-stats">
      <div class="loot"><span class="v">${st.floorsCleared}/9</span><span class="k">FLOORS</span></div>
      <div class="loot"><span class="v">${st.battles + st.elites}</span><span class="k">BATTLES WON</span></div>
      <div class="loot"><span class="v">${S.deck.length}</span><span class="k">DECK SIZE</span></div>
      <div class="loot"><span class="v">${S.relics.length}</span><span class="k">RELICS</span></div>
      <div class="loot"><span class="v">${st.damageDealt}</span><span class="k">DAMAGE DEALT</span></div>
      <div class="loot"><span class="v">${st.cardsPlayed}</span><span class="k">CARDS PLAYED</span></div>
      <div class="loot"><span class="v">${st.goldEarned}</span><span class="k">GOLD EARNED</span></div>
      <div class="loot"><span class="v">${st.turns}</span><span class="k">TURNS</span></div>
      <div class="loot"><span class="v">${S.seed}</span><span class="k">SEED${S.ascension ? ` · EMBER ${S.ascension}` : ''}</span></div>
    </div>
    <button class="btn btn-primary" data-act="newrun">↻ &nbsp;New run — reshuffle the library</button>
    <div class="controls-note">Tip: Burn + Exposed melts elites. A lean deck beats a fat one. Ward is forever; Block is for one turn.</div>
  </div></div>`;
}

function deckModalHTML() {
  if (!S.deckView) return '';
  const sorted = [...S.deck].sort((a, b) => defOf(a).cost - defOf(b).cost || a.id.localeCompare(b.id));
  return `<div class="modal-back" data-act="deck-close"><div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h3>Your Deck — ${S.deck.length} cards</h3>
      <button class="btn btn-ghost" data-act="deck-close">✕ Close</button></div>
    <p style="color:var(--ink-dim);font-size:13.5px;margin-top:4px">Relics: ${S.relics.length ? S.relics.map(id => `${RELIC_BY_ID[id].icon} ${RELIC_BY_ID[id].name}`).join(' · ') : 'none yet — elites guard wax seals.'}</p>
    <div class="deck-grid" style="max-height:470px">${sorted.map(inst => cardHTML(inst)).join('')}</div>
  </div></div>`;
}

function helpModalHTML() {
  if (!S.helpView) return '';
  const row = (ico, name, text) => `<div class="help-row"><span class="help-ico">${ico}</span><div><b>${name}</b><p>${text}</p></div></div>`;
  return `<div class="modal-back" data-act="help-close"><div class="modal help-modal">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <h3>How to Play — Emberline Archive</h3>
      <button class="btn btn-ghost" data-act="help-close">✕ Close</button></div>
    <p class="help-intro">Climb <b>9 branching floors</b> and defeat <b>The Final Redaction</b>. Every enemy telegraphs its exact intent before you commit — the numbers never lie. After each battle, add 1 of 3 cards (or skip to stay lean); elites guard a choice of wax-seal relics.</p>
    <div class="help-grid">
      ${row('⚡', 'Energy & turns', 'Draw 5 cards, spend 3 Energy. Click a card, then its target — or press 1–9. E / Space ends the turn. Block fades at turn end; Ward refills it.')}
      ${row('🔥', 'Burn', 'Ticks for its full value at the start of the victim\'s turn, ignoring Block, then drops by 1. Stack it and watch elites melt.')}
      ${row('🕸', 'Frayed', 'Attacks deal 25% less damage. Fades by 1 each round. Works on you too — cleanse it or block through it.')}
      ${row('◎', 'Exposed', 'Takes 50% more damage from attacks. Fades by 1 each round. Pair with multi-hit Strikes.')}
      ${row('✒', 'Might & Ward', 'Might adds damage to every hit you deal. Ward is permanent Block that refills each turn. Both last the whole combat.')}
      ${row('📌', 'Retain & Exhaust', 'Retain cards stay in your hand at end of turn. Exhaust cards leave the combat. Standing Orders stay in play as powers.')}
      ${row('🗺', 'The map', 'Battles build your deck, elites guard relics, rests heal or upgrade, shops sell cards/relics/removal/tea, odd shelves hide events. Every road ends at the boss.')}
      ${row('🔥', 'Ember levels', 'Optional ascension on the title screen: enemies gain HP and damage, rests heal less. Daily seed gives everyone the same library for a day.')}
    </div>
    <p class="controls-note">Keys: <kbd>1</kbd>–<kbd>9</kbd> play card · <kbd>E</kbd> end turn · <kbd>H</kbd> help · <kbd>M</kbd> mute · <kbd>Esc</kbd> cancel/close. A lean deck beats a fat one.</p>
  </div></div>`;
}

function render() {
  const screens = { title: titleHTML, map: mapHTML, combat: combatHTML, reward: rewardHTML, rest: restHTML, shop: shopHTML, event: eventHTML, end: endHTML };
  stage.innerHTML = `
    <div class="backdrop">${backdropSVG()}</div>
    ${embersHTML()}
    <div class="${S.shake ? 'shake' : ''}" style="position:absolute;inset:0">${(screens[S.screen] || titleHTML)()}</div>
    <div class="vignette"></div>
    ${hudHTML()}
    ${S.floaters.map(f => `<div class="floater" style="left:${f.x}px;top:${f.y}px;color:${f.color};font-size:${f.size}px">${f.text}</div>`).join('')}
    ${S.toast ? `<div class="toast">${esc(S.toast)}</div>` : ''}
    ${deckModalHTML()}
    ${helpModalHTML()}`;
  fitStage();
}
function fitStage() {
  const scale = Math.min(1, innerWidth / 1280, innerHeight / 720);
  stage.style.transform = scale < 1 ? `scale(${scale})` : '';
  stage.style.transformOrigin = 'top center';
}
addEventListener('resize', fitStage);

/* ---------------- actions & input ---------------- */
function toMap() { S.screen = 'map'; S.combat = null; S.reward = null; render(); }

const actions = {
  begin() { sfx.reward(); S.screen = 'map'; render(); },
  reseed() { newRun(Math.floor(Math.random() * 90000000) + 10000000); sfx.click(); render(); },
  daily() {
    const d = new Date();
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    newRun(seed); sfx.click(); toast(`📅 Daily seed ${seed} — same library for everyone today.`); render();
  },
  ascension(el) { emberLevel = Number(el.dataset.idx); S.ascension = emberLevel; sfx.click(); render(); },
  help() { S.helpView = true; sfx.click(); render(); },
  'help-close'() { S.helpView = false; render(); },
  newrun() { newRun(Math.floor(Math.random() * 90000000) + 10000000); sfx.click(); render(); },
  mute() { S.muted = !S.muted; setMuted(S.muted); render(); },
  deck() { S.deckView = true; sfx.click(); render(); },
  'deck-close'() { S.deckView = false; render(); },
  node(el) { enterNode(el.dataset.idx); },
  card(el) { tryPlayCard(Number(el.dataset.idx)); },
  target(el) {
    const e = S.combat.enemies[Number(el.dataset.idx)];
    if (S.selected >= 0 && e && e.hp > 0) playCard(S.selected, e);
  },
  endturn() { endTurn(); },
  'reward-card'(el) {
    const inst = S.reward.cards[Number(el.dataset.idx)];
    S.deck.push(inst); S.reward.pickedCard = true; sfx.reward();
    log(`<span class="who">${nameOf(inst)}</span> joins your deck (${S.deck.length} cards).`);
    if (S.reward.relics && !S.reward.pickedRelic) render(); else toMap();
  },
  'reward-skip'() {
    S.reward.pickedCard = true; sfx.click();
    if (S.reward.relics && !S.reward.pickedRelic) render(); else toMap();
  },
  relic(el) { gainRelic(el.dataset.idx); S.reward.pickedRelic = true; sfx.relic(); toMap(); },
  'reward-skip-relic'() { S.reward.pickedRelic = true; toMap(); },
  'rest-heal'() {
    const amt = restHealAmt();
    healPlayer(amt); toast(`🕯️ You rest and heal ${amt} HP.`); toMap();
  },
  'rest-annotate'() { S.restMode = 'upgrade'; render(); },
  'rest-back'() { S.restMode = null; render(); },
  'rest-upgrade'(el) {
    const inst = S.deck[Number(el.dataset.idx)];
    if (inst && !inst.up) { inst.up = true; sfx.relic(); toast(`✒️ ${nameOf(inst)} annotated — permanently stronger.`); }
    toMap();
  },
  'shop-card'(el) {
    const it = S.shop.cards[Number(el.dataset.idx)];
    if (!it || it.sold || S.gold < it.price) return;
    S.gold -= it.price; it.sold = true; S.deck.push(it.inst); sfx.coin();
    toast(`▦ ${nameOf(it.inst)} added to your deck.`); render();
  },
  'shop-relic'() {
    const r = S.shop.relic;
    if (!r || r.sold || S.gold < r.price) return;
    S.gold -= r.price; r.sold = true; gainRelic(r.id); sfx.relic();
    toast(`${RELIC_BY_ID[r.id].icon} ${RELIC_BY_ID[r.id].name} is yours.`); render();
  },
  'shop-removal'() { S.shop.removing = true; render(); },
  'shop-back'() { S.shop.removing = false; render(); },
  'shop-remove'(el) {
    const i = Number(el.dataset.idx);
    if (S.gold < S.shop.removal || !S.deck[i]) return;
    S.gold -= S.shop.removal; S.shop.removalUsed = true; S.shop.removing = false;
    const [gone] = S.deck.splice(i, 1); sfx.coin();
    toast(`✂️ ${nameOf(gone)} struck from the record.`); render();
  },
  'shop-heal'() {
    if (S.shop.healUsed || S.gold < S.shop.healPrice) return;
    S.gold -= S.shop.healPrice; S.shop.healUsed = true;
    healPlayer(22); toast("🍵 The clerk's tea heals 22 HP."); render();
  },
  event(el) {
    const ch = S.event.choices[Number(el.dataset.idx)];
    S.eventResult = applyEventFx(ch.fx); sfx.reward(); render();
  },
  leave() { sfx.click(); toMap(); },
};
stage.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) { ev.stopPropagation(); fn(el); }
});
addEventListener('keydown', ev => {
  if (ev.key === 'm' || ev.key === 'M') { actions.mute(); return; }
  if (ev.key === 'h' || ev.key === 'H' || ev.key === '?') { S.helpView = !S.helpView; render(); return; }
  if (ev.key === 'Escape') {
    if (S.helpView) { S.helpView = false; render(); }
    else if (S.deckView) { S.deckView = false; render(); }
    else if (S.selected >= 0) { S.selected = -1; render(); }
    return;
  }
  if (S.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { actions.begin(); return; }
  if (S.screen !== 'combat') return;
  if (/^[1-9]$/.test(ev.key)) tryPlayCard(Number(ev.key) - 1);
  else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); endTurn(); }
});

/* ---------------- screenshot presets (?shot=…) ----------------
   Deterministic, richly staged scenes so the four screenshots show the
   game at its best: mid-combat, the branching map, a card reward, the boss. */
function presetCombat(enemyIds, handIds, tweak) {
  const node = S.map.flat().find(n => n.type === 'battle') || S.map[0][0];
  S.cur = node.id; S.floor = node.floor;
  S.combat = {
    nodeId: node.id, nodeType: node.type,
    enemies: enemyIds.map(id => makeEnemy(id)),
    drawPile: Array.from({ length: 7 }, () => ({ id: 'quill-stab', up: false, uid: uidSeq++ })),
    hand: handIds.map(h => ({ id: h.id || h, up: !!h.up, uid: uidSeq++ })),
    discard: Array.from({ length: 3 }, () => ({ id: 'margin-guard', up: false, uid: uidSeq++ })),
    exhaust: [{ id: 'mending-verse', up: false, uid: uidSeq++ }],
    energy: 2, maxEnergy: 3, turn: 3, block: 5, might: 1, ward: 2, fray: 0, exp: 0, burn: 0,
    nextDraw: 0, powers: { ember: 0, draw: 0, energy: 0, ashes: 0, emberAll: 0 },
    cardsPlayedThisCombat: 6, strikePlayedThisTurn: false, over: false,
  };
  S.combat.enemies.forEach(chooseIntent);
  S.screen = 'combat';
  if (tweak) tweak(S.combat);
}
function setupShot(name, seed) {
  newRun(seed);
  S.maxHp = 72; S.hp = 58; S.gold = 137;
  S.deck = [...STARTER_DECK, 'kindling-fan', 'red-ink-slash', 'wax-seal', 'ember-volley'].map((id, i) => ({ id, up: i === 12 }));
  S.relics = ['brass-lamp', 'ember-heart', 'wax-seal-ring'];
  if (name === 'combat') {
    S.floor = 3;
    S.relics = ['brass-lamp', 'ember-heart', 'wax-seal-ring', 'soot-censer'];
    presetCombat(['paper-dragon', 'torn-folio'],
      ['cinder-rain', 'kindling-fan', { id: 'margin-guard', up: true }, 'phoenix-quill', 'ashen-dab'],
      c => {
        c.enemies[0].hp = 31; c.enemies[0].burn = 4; c.enemies[0].exp = 1;
        c.enemies[0].intent = { kind: 'attack', label: 'Wing Gust', dmg: 7, hits: 2 };
        c.enemies[1].hp = 24; c.enemies[1].burn = 2;
        c.enemies[1].intent = { kind: 'attack', label: 'Page Slam', dmg: 9 };
        const n = nodeById(c.nodeId); n.floor = 3;
      });
    S.floor = 3;
    S.log = [
      'Kindling set the <span class="who">Paper Dragon</span> smouldering — Burn 4, and it stands Exposed.',
      '<span class="who">Torn Folio</span> winds up a Page Slam for 9.',
      'Your Ward holds. Phoenix Quill retains — spend the last 2 Energy wisely.',
    ];
  } else if (name === 'map') {
    S.floor = 3;
    S.ascension = 2;
    S.relics = ['brass-lamp', 'ember-heart', 'wax-seal-ring', 'soot-censer'];
    for (const f of S.map.slice(0, 3)) f.forEach(n => { n.done = true; });
    const cur = S.map[2][1]; S.cur = cur.id; cur.done = true;
    S.screen = 'map';
  } else if (name === 'reward') {
    S.floor = 3;
    S.reward = {
      gold: 34, pickedCard: false, pickedRelic: false, elite: false,
      cards: [{ id: 'closing-argument', up: false }, { id: 'purge-the-margin', up: false }, { id: 'grand-index', up: false }],
      relics: null,
    };
    S.screen = 'reward';
  } else if (name === 'boss') {
    S.floor = 8; S.hp = 47; S.gold = 212;
    S.relics = ['brass-lamp', 'ember-heart', 'wax-seal-ring', 'red-pen', 'phoenix-bookmark'];
    presetCombat(['final-redaction'],
      [{ id: 'final-edit', up: true }, 'bell-of-closing', { id: 'binders-knot', up: true }, 'stoke-the-stacks', 'standing-order-cinders'],
      c => {
        const b = c.enemies[0];
        b.hp = 118; b.might = 2; b.burn = 6; b.exp = 2; b.block = 12;
        b.intent = { kind: 'attack', label: 'Black Bar Barrage', dmg: 7, hits: 3 };
        c.energy = 3; c.turn = 6; c.block = 14; c.ward = 4; c.might = 2;
        const n = nodeById(c.nodeId); n.floor = 8; n.type = 'boss';
        c.nodeType = 'boss';
      });
    S.floor = 8;
    S.log = [
      'The <span class="who">Final Redaction</span> raises three black bars — 9 ×3 incoming.',
      'Burn 6 and Exposed 2: The Final Edit+ would end this paragraph.',
    ];
  }
  render();
}

/* ---------------- boot ---------------- */
const shot = params.get('shot');
const seedParam = Number(params.get('seed')) || 20261212;
if (shot && ['combat', 'map', 'reward', 'boss'].includes(shot)) {
  stage.classList.add('shot-mode');
  setupShot(shot, seedParam);
} else { newRun(seedParam); render(); }

// Headless smoke-test hook (also handy for curious players in the console).
window.__ember = {
  get state() { return S; },
  newRun, enterNode, tryPlayCard, endTurn, reachableIds, actions,
};
