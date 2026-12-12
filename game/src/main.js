// Emberline Archive — a roguelike deckbuilder about an archivist fighting living ink
// in a burning library. Branching map, turn-based card combat with telegraphed intents,
// relics (wax seals), shops, rests, events, elites and a boss that ends the run.
import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, ENCOUNTERS, RELICS, RELIC_POOL, EVENTS, ROOM_META, RARITY, CARD_TYPES } from "./data.js";
import { cardArt, enemyArt, heroArt, relicArt } from "./art.js";
import { sfx, toggleMute, muted } from "./audio.js";

const $app = document.getElementById("app");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

// ---------- seeded rng ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(1);
const ri = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, SHOT ? 0 : ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let uidSeq = 1;
const inst = (id, up = false) => ({ id, up, uid: uidSeq++ });
const fxOf = (c) => ({ ...CARDS[c.id].fx, ...(c.up ? CARDS[c.id].up : {}) });
const needsTarget = (c) => { const f = fxOf(c); return !f.all && (f.dmg || f.burn || f.frayed || f.exposed) && !f.randomBurn && !f.doubleBurn; };

function cardText(c) {
  const def = CARDS[c.id], f = fxOf(c);
  const vals = { ...f, block: f.block ?? f.blockPerCard, draw: f.draw ?? f.turnDraw ?? f.drawOnKill, energy: f.energy ?? f.turnEnergy, gold: f.gold ?? f.goldOnKill };
  return esc(c.up && def.upText ? def.upText : def.text).replace(/\{(\w+)\}/g, (_, k) => `<b>${vals[k] ?? ""}</b>`);
}

// ---------- run state ----------
let S = null; // run
let screen = "title";
let modal = null; // {kind:'deck'|'pile'|'upgrade'|'remove', ...}
let selected = -1; // hand index awaiting target
let busy = false;
let logLines = [];

function newRun(seed) {
  rng = mulberry32(seed);
  S = {
    seed, hp: 72, maxHp: 72, gold: 55,
    deck: STARTER_DECK.map((id) => inst(id)),
    relics: [], map: genMap(), at: null, floor: 0,
    kills: 0, fights: 0, cardsPlayed: 0, startedAt: Date.now(),
  };
  screen = "map"; modal = null; selected = -1; logLines = [];
}

function genMap() {
  const rows = [];
  const widths = [3, 3, 4, 3, 4, 3, 3, 2];
  for (let r = 0; r < widths.length; r++) {
    const row = [];
    for (let i = 0; i < widths[r]; i++) {
      let type = "battle";
      const roll = rng();
      if (r === 0) type = "battle";
      else if (r === 7) type = i === 0 ? "rest" : "elite";
      else if (r === 3 && i === 1) type = "elite";
      else if (r === 4 && i === 2) type = "shop";
      else if (r === 6 && i === 0) type = "rest";
      else if (roll < 0.16) type = "event";
      else if (roll < 0.27) type = "rest";
      else if (roll < 0.36) type = "shop";
      else if (roll < 0.44 && r >= 2) type = "elite";
      row.push({ id: `${r}-${i}`, row: r, col: i, type, next: [], done: false,
        x: widths[r] === 1 ? 50 : 14 + (72 * i) / (widths[r] - 1) + (rng() * 6 - 3),
        y: 90 - r * 10.3 });
    }
    rows.push(row);
  }
  const boss = { id: "boss", row: 8, col: 0, type: "boss", next: [], done: false, x: 50, y: 6.5 };
  rows.push([boss]);
  for (let r = 0; r < rows.length - 1; r++) {
    for (const node of rows[r]) {
      const targets = rows[r + 1]
        .map((t) => ({ t, d: Math.abs(t.x - node.x) }))
        .sort((a, b) => a.d - b.d);
      node.next = [targets[0].t.id];
      if (targets[1] && rng() < 0.55) node.next.push(targets[1].t.id);
    }
    // guarantee every node above is reachable from somewhere
    for (const t of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(t.id))) {
        const nearest = rows[r].slice().sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
        nearest.next.push(t.id);
      }
    }
  }
  return rows;
}
const allNodes = () => S.map.flat();
const nodeById = (id) => allNodes().find((n) => n.id === id);
function reachable() {
  if (!S.at) return S.map[0].map((n) => n.id);
  return nodeById(S.at).next;
}
const hasRelic = (id) => S.relics.includes(id);
function gainRelic(id) {
  if (!id || hasRelic(id)) return null;
  S.relics.push(id);
  if (id === "iron_bookplate") { S.maxHp += 12; S.hp = Math.min(S.maxHp, S.hp + 12); }
  return id;
}
const unownedRelic = () => pick(RELIC_POOL.filter((r) => !hasRelic(r))) || null;

function weightedCard() {
  const roll = rng();
  const want = roll < 0.58 ? "common" : roll < 0.9 ? "uncommon" : "rare";
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === want);
  return pick(pool.length ? pool : REWARD_POOL);
}
function rewardChoices(n = 3) {
  const out = new Set();
  while (out.size < n) out.add(weightedCard());
  return [...out].map((id) => inst(id));
}

// ---------- combat ----------
let C = null;
function makeEnemy(id) {
  const def = ENEMIES[id];
  const hp = ri(def.hp[0], def.hp[1]);
  return { id, def, hp, maxHp: hp, block: 0, burn: 0, frayed: 0, exposed: 0, might: 0,
    moveIdx: ri(0, def.moves.length - 1), intent: null, burnAge: 0, enraged: false, flash: 0 };
}
function chooseIntent(e) {
  let move = e.def.moves[e.moveIdx % e.def.moves.length];
  e.moveIdx++;
  if (move.kind === "summon" && C.enemies.filter((x) => x.hp > 0).length >= 3)
    move = { kind: "attack", dmg: 8, label: "Lash Out" };
  e.intent = move;
}
function intentText(e) {
  const m = e.intent; if (!m) return "";
  const dmg = (m.dmg || 0) + (m.dmg ? e.might : 0);
  const shown = e.frayed > 0 && m.dmg ? Math.floor(dmg * 0.75) : dmg;
  switch (m.kind) {
    case "attack": return `⚔ ATTACK ${shown}${m.hits ? ` ×${m.hits}` : ""}${m.burn ? ` +${m.burn} Burn` : ""}${m.exposed ? ` +${m.exposed} Exposed` : ""}${m.frayed ? ` +${m.frayed} Frayed` : ""}`;
    case "defend": return `⛨ DEFEND ${m.block}${m.might ? ` · +${m.might} Might` : ""}`;
    case "buff": return `▲ BUFF +${m.might} Might`;
    case "debuff": return `✕ HEX${m.frayed ? ` ${m.frayed} Frayed` : ""}${m.exposed ? ` ${m.exposed} Exposed` : ""}`;
    case "summon": return `✚ SUMMON ${ENEMIES[m.id].name}`;
    default: return m.label;
  }
}
const intentMood = (e) => e.intent?.kind === "attack" ? "attack" : e.intent?.kind === "buff" ? "buff" : "calm";

function startCombat(kind) {
  const tier = S.floor <= 2 ? "early" : S.floor <= 5 ? "mid" : "late";
  const group = kind === "boss" ? ENCOUNTERS.boss[0] : kind === "elite" ? pick(ENCOUNTERS.elite) : pick(ENCOUNTERS[tier]);
  C = {
    kind, enemies: group.map(makeEnemy),
    drawPile: shuffle(S.deck.map((c) => ({ ...c }))), hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, turn: 0, block: 0, ward: 0,
    frayed: 0, exposed: 0, burn: 0, might: 0,
    powers: {}, firstAttackUsed: false, energyNext: 0, floaters: [],
  };
  if (hasRelic("brass_bookmark")) C.block += 6;
  if (hasRelic("ember_pocket") && C.enemies.length) pick(C.enemies).burn += 2;
  C.enemies.forEach(chooseIntent);
  screen = "combat"; selected = -1;
  log(kind === "boss" ? "The Final Redaction rises from the catalogue." :
      kind === "elite" ? `${C.enemies[0].def.name} bars the way!` : "Living ink spills from the shelves!");
  beginPlayerTurn(true);
}
function log(msg) { logLines = [msg, ...logLines].slice(0, 4); }

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = shuffle(C.discard); C.discard = [];
      log("Discard shuffled back into the deck.");
    }
    C.hand.push(C.drawPile.pop());
    sfx.draw();
  }
}
function beginPlayerTurn(first = false) {
  C.turn++;
  if (!first) {
    if (C.burn > 0) { hurtPlayer(C.burn, true); log(`Burn sears you for ${C.burn}.`); C.burn = Math.max(0, C.burn - 1); if (S.hp <= 0) return gameOver(false); }
    if (!C.powers.retainBlock) C.block = 0;
    if (C.frayed > 0) C.frayed--;
    if (C.exposed > 0) C.exposed--;
  }
  C.energy = C.maxEnergy + (C.powers.turnEnergy || 0) + C.energyNext;
  C.energyNext = 0;
  if (first && hasRelic("beeswax_seal")) C.energy += 1;
  C.firstAttackUsed = false;
  drawCards(5 + (C.powers.turnDraw || 0) + (first && hasRelic("reading_lamp") ? 1 : 0));
  render();
}
function floater(target, text, cls) {
  C.floaters.push({ target, text, cls, id: Math.random() });
  setTimeout(() => { C.floaters = C.floaters.filter((f) => f.text !== text || f.target !== target); if (screen === "combat") render(); }, 1100);
}
function damageEnemy(e, raw, isAttack = true) {
  if (e.hp <= 0) return 0;
  let dmg = raw;
  if (isAttack && e.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = Date.now();
  floater(e, blocked && !dmg ? `⛨ ${blocked}` : `-${dmg}`, dmg ? "dmg" : "blk");
  if (dmg) sfx.hit();
  if (e.def.boss && !e.enraged && e.hp > 0 && e.hp <= e.maxHp / 2) {
    e.enraged = true; e.might += 2; log("The Final Redaction tears out its own index — Might +2!");
  }
  if (e.hp <= 0) {
    S.kills++; sfx.death();
    log(`${e.def.name} dissolves into harmless ink.`);
    if (C.powers.phoenix && e.burn > 0) {
      S.hp = Math.min(S.maxHp, S.hp + C.powers.phoenix.heal);
      C.energy += C.powers.phoenix.energy; sfx.heal();
      log(`Phoenix Ink: healed ${C.powers.phoenix.heal}, +${C.powers.phoenix.energy} Energy.`);
    }
  }
  return dmg;
}
function hurtPlayer(raw, ignoreBlock = false) {
  let dmg = raw;
  if (!ignoreBlock && C.exposed > 0) dmg = Math.floor(dmg * 1.5);
  if (!ignoreBlock) {
    const b = Math.min(C.block, dmg); C.block -= b; dmg -= b;
    const w = Math.min(C.ward, dmg); C.ward -= w; dmg -= w;
    if (b + w > 0 && dmg === 0) sfx.block();
  }
  S.hp -= dmg;
  if (dmg > 0) { sfx.hurt(); floater("player", `-${dmg}`, "dmg"); }
  return dmg;
}

function playCard(handIdx, targetIdx = null) {
  if (busy || screen !== "combat") return;
  const card = C.hand[handIdx]; if (!card) return;
  const def = CARDS[card.id], f = fxOf(card);
  if (def.cost > C.energy) { log("Not enough Energy."); render(); return; }
  if (needsTarget(card) && targetIdx === null) { selected = handIdx; sfx.click(); render(); return; }
  C.energy -= def.cost;
  C.hand.splice(handIdx, 1);
  selected = -1;
  S.cardsPlayed++;
  const alive = C.enemies.filter((e) => e.hp > 0);
  const target = targetIdx !== null ? C.enemies[targetIdx] : alive[0];
  const targets = f.all ? alive : target ? [target] : [];
  const wasBurning = target && target.burn > 0;
  sfx.play();
  if (def.type === "power") {
    sfx.power();
    if (f.retainBlock) C.powers.retainBlock = true;
    if (f.thorns) C.powers.thorns = (C.powers.thorns || 0) + f.thorns;
    if (f.turnDraw || f.turnEnergy) { C.powers.turnDraw = (C.powers.turnDraw || 0) + (f.turnDraw || 0); C.powers.turnEnergy = (C.powers.turnEnergy || 0) + (f.turnEnergy || 0); }
    if (f.phoenix) C.powers.phoenix = { heal: f.heal, energy: f.energy };
    log(`${def.name} takes effect for the rest of the fight.`);
  }
  if (f.might) { C.might += f.might; log(`Might +${f.might}.`); }
  if (f.block) C.block += f.block;
  if (f.blockPerCard) C.block += f.blockPerCard * C.hand.length;
  if (f.ward) C.ward += f.ward;
  if (f.energy && def.type !== "power") C.energy += f.energy;
  if (f.energyNext) C.energyNext += f.energyNext;
  if (f.heal && def.type !== "power") { S.hp = Math.min(S.maxHp, S.hp + f.heal); sfx.heal(); }
  if (f.cleanse) { C.frayed = 0; C.exposed = 0; }
  if (f.gold) { S.gold += f.gold; sfx.gold(); }
  if (f.doubleBurn) { targets.forEach((e) => { e.burn *= 2; }); sfx.burn(); log("The stacks flare — Burn doubled!"); }
  if (f.randomBurn && alive.length) { const e = pick(alive); e.burn += f.burn; sfx.burn(); }
  for (const e of targets) {
    if (f.burn && !f.randomBurn) { e.burn += f.burn; sfx.burn(); }
    if (f.frayed) e.frayed += f.frayed;
    if (f.exposed) e.exposed += f.exposed;
  }
  let killed = false;
  if (f.dmg) {
    const hits = f.hits || 1;
    for (let h = 0; h < hits; h++) {
      for (const e of targets) {
        if (e.hp <= 0) continue;
        let base = f.dmg + C.might;
        if (hasRelic("red_thread") && !C.firstAttackUsed) base += 4;
        if (f.dmgPerBurn) base += f.dmgPerBurn * e.burn;
        if (C.frayed > 0) base = Math.floor(base * 0.75);
        const before = e.hp;
        damageEnemy(e, base);
        if (before > 0 && e.hp <= 0) killed = true;
      }
      C.firstAttackUsed = true;
    }
  }
  if (f.draw) drawCards(f.draw);
  if (f.drawIfBurn && wasBurning) drawCards(f.drawIfBurn);
  if (killed && f.goldOnKill) { S.gold += f.goldOnKill; sfx.gold(); }
  if (killed && f.drawOnKill) drawCards(f.drawOnKill);
  if (def.type === "power" || f.exhaustSelf) C.exhausted.push(card);
  else C.discard.push(card);
  if (checkCombatEnd()) return;
  render();
}

function checkCombatEnd() {
  if (S.hp <= 0) { gameOver(false); return true; }
  if (C.enemies.every((e) => e.hp <= 0)) { combatWon(); return true; }
  return false;
}
function combatWon() {
  S.fights++;
  if (hasRelic("quiet_corner")) S.hp = Math.min(S.maxHp, S.hp + 4);
  if (C.kind === "boss") return gameOver(true);
  let gold = C.kind === "elite" ? ri(38, 55) : ri(14, 26);
  if (hasRelic("gilded_initial")) gold = Math.round(gold * 1.4);
  S.gold += gold; sfx.gold();
  const relic = C.kind === "elite" ? gainRelic(unownedRelic()) : null;
  R = { gold, relic, choices: rewardChoices(3), elite: C.kind === "elite" };
  screen = "reward"; render();
}
let R = null; // reward state

async function endTurn() {
  if (busy || screen !== "combat") return;
  busy = true; selected = -1;
  C.discard.push(...C.hand); C.hand = [];
  render();
  await sleep(380);
  for (const e of C.enemies) {
    if (e.hp <= 0) continue;
    if (e.burn > 0) {
      log(`${e.def.name} burns for ${e.burn}.`);
      damageEnemy(e, e.burn, false); sfx.burn();
      e.burnAge++;
      if (!(hasRelic("ash_amulet") && e.burnAge % 2 === 1)) e.burn = Math.max(0, e.burn - 1);
      render(); await sleep(520);
      if (checkCombatEnd()) { busy = false; return; }
      if (e.hp <= 0) continue;
    }
    e.block = 0;
    const m = e.intent;
    if (m.kind === "attack") {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = m.dmg + e.might;
        if (e.frayed > 0) dmg = Math.floor(dmg * 0.75);
        const dealt = hurtPlayer(dmg);
        log(`${e.def.name} uses ${m.label} — ${dealt} damage${dealt < dmg ? " (blocked)" : ""}.`);
        if (C.powers.thorns) damageEnemy(e, C.powers.thorns, false);
        render(); await sleep(480);
        if (checkCombatEnd()) { busy = false; return; }
      }
      if (m.burn) C.burn += m.burn;
      if (m.frayed) C.frayed += m.frayed;
      if (m.exposed) C.exposed += m.exposed;
    } else if (m.kind === "defend") {
      e.block += m.block; if (m.might) e.might += m.might;
      log(`${e.def.name} uses ${m.label} — gains ${m.block} Block.`);
    } else if (m.kind === "buff") {
      e.might += m.might; log(`${e.def.name} uses ${m.label} — Might +${m.might}.`);
    } else if (m.kind === "debuff") {
      if (m.frayed) C.frayed += m.frayed;
      if (m.exposed) C.exposed += m.exposed;
      log(`${e.def.name} uses ${m.label} on you.`);
    } else if (m.kind === "summon") {
      const summoned = makeEnemy(m.id); chooseIntent(summoned);
      C.enemies.push(summoned);
      log(`${e.def.name} calls forth a ${ENEMIES[m.id].name}!`);
    }
    if (e.frayed > 0) e.frayed--;
    if (e.exposed > 0) e.exposed--;
    chooseIntent(e);
    render(); await sleep(420);
    if (checkCombatEnd()) { busy = false; return; }
  }
  busy = false;
  sfx.turn();
  beginPlayerTurn();
}

function gameOver(won) {
  screen = "end"; S.won = won;
  if (won) sfx.win(); else sfx.lose();
  render();
}

// ---------- rooms ----------
let SHOP = null, EVENT = null, RESTED = false;
function enterNode(id) {
  const node = nodeById(id);
  if (!reachable().includes(id)) return;
  S.at = id; S.floor = node.row + 1; selected = -1;
  sfx.click();
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") startCombat(node.type);
  else if (node.type === "rest") { screen = "rest"; RESTED = false; render(); }
  else if (node.type === "shop") { openShop(); }
  else if (node.type === "event") { EVENT = pick(EVENTS); screen = "event"; render(); }
}
function finishNode() {
  nodeById(S.at).done = true;
  screen = "map"; render();
}
function openShop() {
  const disc = hasRelic("archivists_key") ? 0.75 : 1;
  const price = (base) => Math.round(base * disc);
  SHOP = {
    cards: rewardChoices(3).map((c) => ({ card: c, price: price(CARDS[c.id].rarity === "rare" ? 145 : CARDS[c.id].rarity === "uncommon" ? 95 : 55), sold: false })),
    relics: [unownedRelic(), unownedRelic()].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i)
      .map((id) => ({ id, price: price(160), sold: false })),
    removePrice: price(75), removed: false,
  };
  screen = "shop"; render();
}
function applyEventFx(fx) {
  const notes = [];
  if (fx.gold) { S.gold = Math.max(0, S.gold + fx.gold); notes.push(`${fx.gold > 0 ? "+" : ""}${fx.gold} gold`); }
  if (fx.hp) { S.hp += fx.hp; notes.push(`${fx.hp} HP`); }
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); notes.push(`healed ${fx.heal}`); }
  if (fx.healFull) { S.hp = S.maxHp; notes.push("healed to full"); }
  if (fx.maxHp) { S.maxHp += fx.maxHp; S.hp = Math.min(S.hp, S.maxHp); notes.push(`${fx.maxHp} max HP`); }
  if (fx.relic) { const r = gainRelic(unownedRelic()); if (r) notes.push(`gained ${RELICS[r].name}`); }
  if (fx.rareCard) { const c = inst(pick(REWARD_POOL.filter((id) => CARDS[id].rarity === "rare"))); S.deck.push(c); notes.push(`gained ${CARDS[c.id].name}`); }
  if (fx.tradePage) {
    const idx = S.deck.findIndex((c) => CARDS[c.id].rarity === "starter");
    if (idx >= 0) S.deck.splice(idx, 1);
    const c = inst(pick(REWARD_POOL.filter((id) => CARDS[id].rarity === "rare")));
    S.deck.push(c); notes.push(`traded a page for ${CARDS[c.id].name}`);
  }
  if (fx.upgradeRandom) {
    const pool = S.deck.filter((c) => !c.up);
    if (pool.length) { const c = pick(pool); c.up = true; notes.push(`upgraded ${CARDS[c.id].name}`); }
  }
  if (fx.removeRandom && S.deck.length > 5) {
    const [gone] = S.deck.splice(ri(0, S.deck.length - 1), 1);
    notes.push(`offered ${CARDS[gone.id].name}`);
  }
  EVENT = { ...EVENT, resolved: notes.length ? notes.join(" · ") : "You walk on, unchanged." };
  if (S.hp <= 0) return gameOver(false);
  render();
}

// ---------- rendering ----------
function hud() {
  const hpPct = Math.max(0, (S.hp / S.maxHp) * 100);
  return `<header id="hud">
    <div class="hud-title">EMBERLINE ARCHIVE</div>
    <div class="hud-hp"><span class="hud-label">♥ HP</span>
      <div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div><span>${S.hp} / ${S.maxHp}</span></div></div>
    <div class="hud-stat" title="Gold">◐ <b>${S.gold}</b> gold</div>
    <button class="hud-stat hud-btn" data-act="deck" title="View your deck">▤ Deck <b>${S.deck.length}</b></button>
    <div class="hud-stat">Floor <b>${S.floor}</b> / 9</div>
    <div class="hud-relics">${S.relics.map((r) => `<span class="relic" title="${esc(RELICS[r].name)} — ${esc(RELICS[r].text)}">${relicArt(RELICS[r].art)}</span>`).join("") || '<span class="hud-dim">no wax seals yet</span>'}</div>
    <div class="hud-seed">seed ${S.seed}</div>
    <button class="hud-btn" data-act="mute" title="Toggle sound (M)">${muted ? "🔇" : "🔊"}</button>
    <button class="hud-btn" data-act="restart" title="Abandon run, start a new seed">↻ New run</button>
  </header>`;
}
function statusBadges(o, isPlayer = false) {
  const b = [];
  if (o.block > 0) b.push(`<span class="badge block">⛨ Block ${o.block}</span>`);
  if (isPlayer && o.ward > 0) b.push(`<span class="badge ward">◉ Ward ${o.ward}</span>`);
  if (o.burn > 0) b.push(`<span class="badge burn">✦ Burn ${o.burn}</span>`);
  if (o.frayed > 0) b.push(`<span class="badge frayed">≋ Frayed ${o.frayed}</span>`);
  if (o.exposed > 0) b.push(`<span class="badge exposed">◎ Exposed ${o.exposed}</span>`);
  if (o.might > 0) b.push(`<span class="badge might">▲ Might ${o.might}</span>`);
  return b.join("");
}
function cardHTML(c, opts = {}) {
  const def = CARDS[c.id];
  const cls = ["card", def.type, opts.selected ? "selected" : "", opts.disabled ? "disabled" : "", opts.small ? "small" : ""].join(" ");
  return `<div class="${cls}" style="--rarity:${RARITY[def.rarity]}" ${opts.attrs || ""} title="${esc(def.name)}">
    <div class="card-cost">${def.cost}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ""}
    <div class="card-name">${esc(def.name)}${c.up ? "+" : ""}</div>
    <div class="card-art">${cardArt(def.art, RARITY[def.rarity])}</div>
    <div class="card-type">${CARD_TYPES[def.type]} · ${def.rarity}</div>
    <div class="card-text">${cardText(c)}</div>
  </div>`;
}

function renderTitle() {
  $app.innerHTML = `<div id="title-screen">
    <div class="embers">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 9) * 0.7}s;animation-duration:${5 + (i % 5)}s"></i>`).join("")}</div>
    <div class="title-kicker">THE LIBRARY IS BURNING · THE INK IS ALIVE</div>
    <h1>EMBERLINE<br>ARCHIVE</h1>
    <p class="title-sub">You are the last archivist. Climb nine floors of a burning library,
    building your deck of marginalia as you go, and face <b>The Final Redaction</b> —
    the thing that unwrites books, and people.</p>
    <div class="title-rules">
      <span>⚔ Read enemy <b>intents</b> before you commit</span>
      <span>✦ <b>Burn</b> ticks every turn · <b>Frayed</b> weakens · <b>Exposed</b> amplifies</span>
      <span>◉ Collect <b>wax seals</b> from elites and the Clerk's Desk</span>
      <span>⌨ Keys <b>1–9</b> play cards · <b>E</b> ends turn · click a card, then its target</span>
    </div>
    <button class="big-btn" data-act="begin">Open the archive — begin run</button>
    <div class="title-foot">A complete roguelike deckbuilder · branching map · 28 cards · 10 seals · elites &amp; a boss · every run a new seed</div>
  </div>`;
}

function renderMap() {
  const reach = reachable();
  const nodes = allNodes();
  const edges = nodes.flatMap((n) => n.next.map((t) => {
    const m = nodeById(t);
    const lit = reach.includes(t) && (S.at === n.id || !S.at);
    const walked = n.done && m.done;
    return `<line x1="${n.x}" y1="${n.y}" x2="${m.x}" y2="${m.y}" class="edge ${lit ? "lit" : ""} ${walked ? "walked" : ""}"/>`;
  })).join("");
  const nodeHTML = nodes.map((n) => {
    const meta = ROOM_META[n.type];
    const state = n.done ? "done" : reach.includes(n.id) ? "open" : S.at === n.id ? "here" : "locked";
    return `<button class="map-node ${n.type} ${state}" style="left:${n.x}%;top:${n.y}%;--c:${meta.color}"
      ${state === "open" ? `data-act="node" data-id="${n.id}"` : "disabled"}
      title="${meta.label} — floor ${n.row + 1}">
      <span class="node-icon">${n.done ? "✓" : meta.icon}</span>
      <span class="node-label">${n.type === "boss" ? "FINAL REDACTION" : meta.label}</span>
    </button>`;
  }).join("");
  $app.innerHTML = `${hud()}<main id="map-screen">
    <div class="map-head">
      <h2>${S.at ? "Choose your next room" : "The ground floor — pick a door"}</h2>
      <div class="map-legend">${Object.entries(ROOM_META).map(([k, m]) =>
        `<span style="--c:${m.color}"><i>${m.icon}</i>${m.label}</span>`).join("")}</div>
      <p class="map-hint">Every path ends at the same black bar. Elites guard wax seals; nooks heal or sharpen a card; the Clerk sells marginalia for gold.</p>
    </div>
    <div id="map-board">
      <svg id="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${nodeHTML}
      <div class="map-floor-labels">${S.map.map((_, r) => `<span style="top:${r === 8 ? 6.5 : 90 - r * 10.3}%">${r === 8 ? "✕" : r + 1}</span>`).join("")}</div>
    </div>
  </main>${modalHTML()}`;
}

function renderCombat() {
  const targeting = selected >= 0;
  const enemies = C.enemies.map((e, i) => {
    if (e.hp <= 0) return `<div class="enemy dead"><div class="enemy-name">${esc(e.def.name)}</div><div class="dissolved">dissolved</div></div>`;
    const pct = Math.max(0, (e.hp / e.maxHp) * 100);
    const floats = C.floaters.filter((f) => f.target === e).map((f) => `<span class="floater ${f.cls}">${f.text}</span>`).join("");
    return `<div class="enemy ${e.def.boss ? "boss" : ""} ${e.def.elite ? "elite" : ""} ${targeting ? "targetable" : ""}"
        data-act="target" data-i="${i}" title="${esc(e.def.blurb)}">
      <div class="intent ${e.intent.kind}">${intentText(e)}<small>${esc(e.intent.label)}</small></div>
      <div class="enemy-art">${enemyArt(e.def.art, e.def.tint, intentMood(e))}${floats}</div>
      <div class="enemy-name">${esc(e.def.name)}${e.def.elite ? ' <span class="tag">ELITE</span>' : ""}${e.def.boss ? ' <span class="tag boss-tag">BOSS</span>' : ""}</div>
      <div class="enemy-hp"><div class="enemy-hpfill" style="width:${pct}%"></div><span>♥ ${e.hp} / ${e.maxHp}</span></div>
      <div class="badges">${statusBadges(e)}</div>
    </div>`;
  }).join("");
  const hand = C.hand.map((c, i) => cardHTML(c, {
    key: i + 1, selected: i === selected, disabled: CARDS[c.id].cost > C.energy || busy,
    attrs: `data-act="card" data-i="${i}"`,
  })).join("");
  const powers = [
    C.powers.retainBlock ? "Iron Binding: Block persists" : "",
    C.powers.thorns ? `Thorned Margin ${C.powers.thorns}` : "",
    C.powers.turnDraw ? `Living Index +${C.powers.turnDraw} draw` : "",
    C.powers.phoenix ? "Phoenix Ink" : "",
  ].filter(Boolean).map((p) => `<span class="badge power">❦ ${p}</span>`).join("");
  const pFloats = C.floaters.filter((f) => f.target === "player").map((f) => `<span class="floater ${f.cls}">${f.text}</span>`).join("");
  $app.innerHTML = `${hud()}<main id="combat-screen">
    <section id="arena">
      <div id="hero">
        <div class="enemy-art">${heroArt()}${pFloats}</div>
        <div class="enemy-name">The Archivist</div>
        <div class="enemy-hp hero-hp"><div class="enemy-hpfill" style="width:${Math.max(0, S.hp / S.maxHp * 100)}%"></div><span>♥ ${S.hp} / ${S.maxHp}</span></div>
        <div class="badges">${statusBadges(C, true)}${powers}</div>
      </div>
      <div id="enemies">${enemies}</div>
      <div id="combat-log">${logLines.map((l, i) => `<div class="${i === 0 ? "log-new" : ""}">${esc(l)}</div>`).join("")}</div>
    </section>
    <section id="hand-bar">
      <div id="energy" title="Energy — refills each turn">
        <div class="energy-orb">${C.energy}<small>/ ${C.maxEnergy + (C.powers.turnEnergy || 0)}</small></div>
        <div class="energy-label">ENERGY</div>
        <div class="turn-label">Turn ${C.turn}</div>
      </div>
      <button class="pile" data-act="pile" data-pile="draw" title="Draw pile — click to peek">▤<b>${C.drawPile.length}</b><small>draw</small></button>
      <div id="hand">${hand || '<div class="hand-empty">No cards in hand — end your turn.</div>'}</div>
      <div class="pile-stack">
        <button class="pile" data-act="pile" data-pile="discard" title="Discard pile">♻<b>${C.discard.length}</b><small>discard</small></button>
        <button class="pile" data-act="pile" data-pile="exhausted" title="Exhausted this fight">✕<b>${C.exhausted.length}</b><small>exhaust</small></button>
      </div>
      <button id="end-turn" data-act="end" ${busy ? "disabled" : ""}>End turn<small>E / Space</small></button>
    </section>
    ${targeting ? '<div id="target-hint">Choose a target — click an enemy (Esc to cancel)</div>' : ""}
  </main>${modalHTML()}`;
}

function renderReward() {
  $app.innerHTML = `${hud()}<main class="panel-screen">
    <h2>${R.elite ? "Elite felled — the stacks fall silent" : "The ink settles"}</h2>
    <div class="spoils">
      <span class="spoil">◐ <b>+${R.gold} gold</b></span>
      ${R.relic ? `<span class="spoil relic-spoil">${relicArt(RELICS[R.relic].art)} <b>${esc(RELICS[R.relic].name)}</b> — ${esc(RELICS[R.relic].text)}</span>` : ""}
      ${hasRelic("quiet_corner") ? '<span class="spoil">☾ Quiet Corner healed 4</span>' : ""}
    </div>
    <p class="panel-sub">Add one piece of marginalia to your deck (${S.deck.length} cards), or leave them all in the ashes.</p>
    <div class="choice-row">${R.choices.map((c, i) => cardHTML(c, { key: i + 1, attrs: `data-act="reward" data-i="${i}"` })).join("")}</div>
    <button class="ghost-btn" data-act="reward-skip">Take none — keep the deck lean</button>
  </main>${modalHTML()}`;
}

function renderRest() {
  const heal = Math.round(S.maxHp * 0.3);
  $app.innerHTML = `${hud()}<main class="panel-screen">
    <div class="room-art">☾</div>
    <h2>A Reading Nook</h2>
    <p class="panel-sub">A chair that survived, a candle that behaves. The fire waits politely outside.
    You are at <b>${S.hp} / ${S.maxHp} HP</b> with <b>${S.deck.length} cards</b>.</p>
    ${RESTED ? `<p class="resolved">${esc(RESTED)}</p><button class="big-btn" data-act="leave">Back to the stacks</button>` : `
    <div class="choice-cards">
      <button class="choice-card" data-act="rest-heal"><span class="choice-icon">♥</span><b>Rest</b><small>Heal ${heal} HP (30% of max)</small></button>
      <button class="choice-card" data-act="rest-upgrade"><span class="choice-icon">✎</span><b>Annotate</b><small>Upgrade a card in your deck, permanently</small></button>
    </div>`}
  </main>${modalHTML()}`;
}

function renderShop() {
  const cardRow = SHOP.cards.map((item, i) => `
    <div class="shop-item ${item.sold ? "sold" : ""}">${cardHTML(item.card, { small: true })}
      <button class="buy-btn" data-act="buy-card" data-i="${i}" ${item.sold || S.gold < item.price ? "disabled" : ""}>
      ${item.sold ? "Sold" : `◐ ${item.price} gold`}</button></div>`).join("");
  const relicRow = SHOP.relics.map((item, i) => `
    <div class="shop-relic ${item.sold ? "sold" : ""}">
      <span class="shop-relic-art">${relicArt(RELICS[item.id].art)}</span>
      <b>${esc(RELICS[item.id].name)}</b><small>${esc(RELICS[item.id].text)}</small>
      <button class="buy-btn" data-act="buy-relic" data-i="${i}" ${item.sold || S.gold < item.price ? "disabled" : ""}>
      ${item.sold ? "Sold" : `◐ ${item.price} gold`}</button></div>`).join("");
  $app.innerHTML = `${hud()}<main class="panel-screen shop-screen">
    <h2>⚖ The Clerk's Desk</h2>
    <p class="panel-sub">"Everything must go," says the clerk, who is mostly smoke. "The building is on fire."
    You carry <b>◐ ${S.gold} gold</b>${hasRelic("archivists_key") ? " · Archivist's Key: 25% off" : ""}.</p>
    <div class="choice-row">${cardRow}</div>
    <div class="shop-bottom">${relicRow}
      <div class="shop-relic">
        <span class="shop-relic-art">✂</span><b>Expunge a Card</b>
        <small>Remove one card from your deck (${S.deck.length} cards) forever.</small>
        <button class="buy-btn" data-act="buy-remove" ${SHOP.removed || S.gold < SHOP.removePrice ? "disabled" : ""}>
        ${SHOP.removed ? "Done" : `◐ ${SHOP.removePrice} gold`}</button></div>
    </div>
    <button class="ghost-btn" data-act="leave">Leave the desk</button>
  </main>${modalHTML()}`;
}

function renderEvent() {
  $app.innerHTML = `${hud()}<main class="panel-screen">
    <div class="room-art">?</div>
    <h2>${esc(EVENT.title)}</h2>
    <p class="event-body">${esc(EVENT.body)}</p>
    ${EVENT.resolved ? `<p class="resolved">${esc(EVENT.resolved)}</p>
      <button class="big-btn" data-act="leave">Press on</button>` : `
    <div class="choice-cards">${EVENT.choices.map((ch, i) => `
      <button class="choice-card" data-act="event" data-i="${i}" ${ch.needGold && S.gold < ch.needGold ? "disabled" : ""}>
        <b>${esc(ch.label)}</b><small>${esc(ch.hint)}${ch.needGold && S.gold < ch.needGold ? " (not enough gold)" : ""}</small>
      </button>`).join("")}</div>`}
  </main>${modalHTML()}`;
}

function renderEnd() {
  const mins = Math.max(1, Math.round((Date.now() - S.startedAt) / 60000));
  $app.innerHTML = `${hud()}<main class="panel-screen end-screen ${S.won ? "won" : "lost"}">
    <div class="room-art">${S.won ? "❦" : "✕"}</div>
    <h2>${S.won ? "The archive endures" : "Redacted"}</h2>
    <p class="event-body">${S.won
      ? "The Final Redaction folds in on itself, page by page, until only a bookmark remains. Dawn comes through the broken roof. Some of the books even survived."
      : "A black bar slides across your name in the great catalogue. Somewhere, a shelf sighs and settles. The fire reads on without you."}</p>
    <div class="end-stats">
      <span>Floors climbed<b>${S.floor} / 9</b></span>
      <span>Fights won<b>${S.fights}</b></span>
      <span>Errata dissolved<b>${S.kills}</b></span>
      <span>Cards played<b>${S.cardsPlayed}</b></span>
      <span>Final deck<b>${S.deck.length} cards</b></span>
      <span>Wax seals<b>${S.relics.length}</b></span>
      <span>Gold held<b>◐ ${S.gold}</b></span>
      <span>Seed<b>${S.seed}</b></span>
    </div>
    <button class="big-btn" data-act="begin">New run — new seed</button>
    <div class="title-foot">${mins} minute${mins > 1 ? "s" : ""} in the stacks · every run reshuffles the map, the ink and the marginalia</div>
  </main>${modalHTML()}`;
}

function modalHTML() {
  if (!modal) return "";
  let title = "", cards = [], hint = "";
  if (modal.kind === "deck") { title = `Your deck — ${S.deck.length} cards`; cards = S.deck; hint = "Click outside to close."; }
  if (modal.kind === "pile") {
    const names = { draw: "Draw pile", discard: "Discard pile", exhausted: "Exhausted" };
    title = `${names[modal.pile]} — ${C[modal.pile === "draw" ? "drawPile" : modal.pile].length} cards`;
    cards = C[modal.pile === "draw" ? "drawPile" : modal.pile];
    hint = modal.pile === "draw" ? "Shown unordered, as an archivist would insist." : "Click outside to close.";
  }
  if (modal.kind === "upgrade") { title = "Annotate which card?"; cards = S.deck; hint = "Upgraded cards gain stronger numbers, permanently."; }
  if (modal.kind === "remove") { title = "Expunge which card?"; cards = S.deck; hint = "It leaves your deck forever. Thin decks draw their best pages more often."; }
  const sorted = cards.slice().sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost || CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  return `<div id="modal-backdrop" data-act="close-modal"><div id="modal" >
    <h3>${title}</h3><p class="panel-sub">${hint}</p>
    <div class="modal-cards">${sorted.map((c) => {
      const clickable = (modal.kind === "upgrade" && !c.up) || modal.kind === "remove";
      return cardHTML(c, { small: true, disabled: modal.kind === "upgrade" && c.up,
        attrs: clickable ? `data-act="modal-card" data-uid="${c.uid}"` : "" });
    }).join("") || '<p class="panel-sub">Empty.</p>'}</div>
    <button class="ghost-btn" data-act="close-modal">Close</button>
  </div></div>`;
}

function render() {
  if (screen === "title") renderTitle();
  else if (screen === "map") renderMap();
  else if (screen === "combat") renderCombat();
  else if (screen === "reward") renderReward();
  else if (screen === "rest") renderRest();
  else if (screen === "shop") renderShop();
  else if (screen === "event") renderEvent();
  else if (screen === "end") renderEnd();
}

// ---------- input ----------
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "begin") { newRun(Math.floor(Math.random() * 900000) + 100000); sfx.power(); render(); }
  else if (act === "restart") { screen = "title"; modal = null; render(); }
  else if (act === "mute") { toggleMute(); render(); }
  else if (act === "deck") { modal = { kind: "deck" }; render(); }
  else if (act === "pile") { modal = { kind: "pile", pile: el.dataset.pile }; render(); }
  else if (act === "close-modal") { if (ev.target === el || el.tagName === "BUTTON") { modal = null; render(); } }
  else if (act === "node") enterNode(el.dataset.id);
  else if (act === "card") { const i = +el.dataset.i; if (i === selected) { selected = -1; render(); } else playCard(i); }
  else if (act === "target") { if (selected >= 0) playCard(selected, +el.dataset.i); }
  else if (act === "end") endTurn();
  else if (act === "reward") { const c = R.choices[+el.dataset.i]; S.deck.push(c); sfx.gold(); log(`Added ${CARDS[c.id].name} to your deck.`); finishNode(); }
  else if (act === "reward-skip") finishNode();
  else if (act === "leave") finishNode();
  else if (act === "rest-heal") { const heal = Math.round(S.maxHp * 0.3); S.hp = Math.min(S.maxHp, S.hp + heal); RESTED = `You rest. Healed ${heal} HP — now ${S.hp} / ${S.maxHp}.`; sfx.heal(); render(); }
  else if (act === "rest-upgrade") { modal = { kind: "upgrade", from: "rest" }; render(); }
  else if (act === "buy-card") { const item = SHOP.cards[+el.dataset.i]; if (!item.sold && S.gold >= item.price) { S.gold -= item.price; item.sold = true; S.deck.push(item.card); sfx.gold(); render(); } }
  else if (act === "buy-relic") { const item = SHOP.relics[+el.dataset.i]; if (!item.sold && S.gold >= item.price) { S.gold -= item.price; item.sold = true; gainRelic(item.id); sfx.power(); render(); } }
  else if (act === "buy-remove") { if (!SHOP.removed && S.gold >= SHOP.removePrice) modal = { kind: "remove", from: "shop" }; render(); }
  else if (act === "event") applyEventFx(EVENT.choices[+el.dataset.i].fx);
  else if (act === "modal-card") {
    const uid = +el.dataset.uid;
    const card = S.deck.find((c) => c.uid === uid);
    if (modal.kind === "upgrade" && card && !card.up) {
      card.up = true; modal = null; sfx.power();
      if (screen === "rest") RESTED = `You annotate ${CARDS[card.id].name} in the margins. It is stronger now, permanently.`;
      render();
    } else if (modal.kind === "remove" && card) {
      S.deck = S.deck.filter((c) => c.uid !== uid);
      S.gold -= SHOP.removePrice; SHOP.removed = true; modal = null; sfx.click(); render();
    }
  }
});
document.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === "m") { toggleMute(); render(); return; }
  if (k === "escape") { selected = -1; modal = null; render(); return; }
  if (screen === "title" && (k === "enter" || k === " ")) { newRun(Math.floor(Math.random() * 900000) + 100000); render(); return; }
  if (screen === "combat" && !modal) {
    if (k === "e" || k === " ") { ev.preventDefault(); endTurn(); }
    else if (/^[1-9]$/.test(k)) { const i = +k - 1; if (C.hand[i]) playCard(i); }
  } else if (screen === "reward" && /^[1-3]$/.test(k)) {
    const c = R.choices[+k - 1]; if (c) { S.deck.push(c); finishNode(); }
  }
});

// ---------- deterministic screenshot states (?shot=…) ----------
function setupShot(kind) {
  newRun(20261212);
  S.gold = 137; S.hp = 58; S.maxHp = 72;
  ["brass_bookmark", "red_thread", "reading_lamp"].forEach(gainRelic);
  S.deck.push(inst("red_pen"), inst("kindling"), inst("bound_spine", true), inst("ash_sweep"), inst("sharp_nib"));
  if (kind === "map") {
    // walk a plausible path three floors up
    let cur = S.map[0][1]; cur.done = true; S.at = cur.id; S.floor = 1;
    for (let r = 1; r <= 2; r++) { cur = nodeById(cur.next[0]); cur.done = true; S.at = cur.id; S.floor = r + 1; }
    S.kills = 7; S.fights = 3;
    screen = "map"; render();
  } else if (kind === "combat" || kind === "boss") {
    S.floor = kind === "boss" ? 9 : 4;
    startCombat(kind === "boss" ? "boss" : "battle");
    if (kind === "combat") {
      C.enemies = [makeEnemy("erratum"), makeEnemy("inkling")];
      C.enemies[0].hp = 31; C.enemies[0].burn = 4; C.enemies[0].exposed = 1;
      C.enemies[0].intent = { kind: "attack", dmg: 9, label: "Correction" };
      C.enemies[1].hp = 24; C.enemies[1].intent = { kind: "attack", dmg: 4, hits: 2, label: "Double Dab" };
      C.hand = [inst("red_pen"), inst("kindling"), inst("margin_guard", true), inst("quick_index"), inst("ember_dab")];
      C.energy = 2; C.block = 5; C.turn = 3;
      C.drawPile = C.drawPile.slice(0, 7); C.discard = [inst("quill_strike"), inst("margin_guard"), inst("footnote")];
      logLines = ["Kindling set the Erratum smouldering — Burn 4.", "The Inkling dabs at your margins."];
    } else {
      S.hp = 41; S.gold = 86;
      C.enemies[0].hp = 128; C.enemies[0].burn = 6; C.enemies[0].exposed = 2; C.enemies[0].might = 2;
      C.enemies[0].intent = { kind: "attack", dmg: 22, label: "Total Erasure" };
      C.hand = [inst("final_chapter"), inst("firestorm_margin"), inst("bound_spine", true), inst("stoke"), inst("footnote")];
      C.energy = 3; C.block = 9; C.ward = 4; C.might = 2; C.turn = 6;
      C.powers = { retainBlock: true, thorns: 3 };
      C.drawPile = C.drawPile.slice(0, 9); C.discard = [inst("quill_strike"), inst("ash_sweep"), inst("red_pen"), inst("margin_guard")];
      C.exhausted = [inst("proofread")];
      logLines = ["The Final Redaction gathers every black bar at once.", "Burn 6 ticks at the start of its turn. Finish it."];
    }
    render();
  } else if (kind === "reward") {
    S.floor = 4; gainRelic("ember_pocket");
    R = { gold: 47, relic: "ember_pocket", elite: true,
      choices: [inst("backdraft"), inst("living_index"), inst("colophon")] };
    screen = "reward"; render();
  } else if (kind === "shop") {
    S.floor = 5; openShop();
  } else {
    screen = "title"; render();
  }
}

if (SHOT) setupShot(SHOT);
else render();
