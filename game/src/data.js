// Emberline Archive — all content tables: marginalia (cards), errata (enemies), wax seals (relics), rooms.
// Effects are data, interpreted by engine.js. Status names are ours:
//   burn    — sears for its stacks at the start of the bearer's turn, then fades by 1
//   frayed  — the bearer deals 25% less attack damage
//   exposed — the bearer takes 50% more attack damage
//   might   — +1 attack damage per stack, permanent for the fight
//   ward    — block that does not fall away at turn start

export const CARD_TYPES = { attack: "Strike", skill: "Marginalia", power: "Standing Order" };
export const RARITY = { starter: "#b8a888", common: "#d8c9a3", uncommon: "#7fd4c1", rare: "#ffb35c" };

// fx keys: dmg, hits, all (hits every enemy), block, draw, energy, burn, frayed, exposed,
// might, ward, heal, gold, selfBurn, exhaustSelf, retainBlock, thorns, drawIfBurn, dmgPerBurn,
// blockPerCard, energyNext, cleanse
export const CARDS = {
  // ---- starting deck ----
  quill_strike: { name: "Quill Strike", cost: 1, type: "attack", rarity: "starter", art: "quill",
    text: "Deal {dmg} damage.", fx: { dmg: 6 }, up: { dmg: 9 } },
  margin_guard: { name: "Margin Guard", cost: 1, type: "skill", rarity: "starter", art: "shield",
    text: "Gain {block} Block.", fx: { block: 5 }, up: { block: 8 } },
  ember_dab: { name: "Ember Dab", cost: 0, type: "attack", rarity: "starter", art: "ember",
    text: "Deal {dmg} damage. Apply {burn} Burn.", fx: { dmg: 3, burn: 2 }, up: { dmg: 4, burn: 3 } },
  footnote: { name: "Footnote", cost: 0, type: "skill", rarity: "starter", art: "note",
    text: "Draw {draw} card. Gain {block} Block.", fx: { draw: 1, block: 2 }, up: { draw: 1, block: 5 } },

  // ---- commons ----
  red_pen: { name: "Red Pen Slash", cost: 1, type: "attack", rarity: "common", art: "pen",
    text: "Deal {dmg} damage. Apply {exposed} Exposed.", fx: { dmg: 7, exposed: 1 }, up: { dmg: 10, exposed: 2 } },
  paper_cut: { name: "Paper Cut", cost: 0, type: "attack", rarity: "common", art: "cut",
    text: "Deal {dmg} damage twice.", fx: { dmg: 3, hits: 2 }, up: { dmg: 4, hits: 2 } },
  heavy_tome: { name: "Heavy Tome", cost: 2, type: "attack", rarity: "common", art: "tome",
    text: "Deal {dmg} damage.", fx: { dmg: 14 }, up: { dmg: 19 } },
  cross_out: { name: "Cross Out", cost: 1, type: "attack", rarity: "common", art: "cross",
    text: "Deal {dmg} damage. Apply {frayed} Frayed.", fx: { dmg: 6, frayed: 2 }, up: { dmg: 8, frayed: 3 } },
  blot: { name: "Ink Blot", cost: 1, type: "skill", rarity: "common", art: "blot",
    text: "Apply {frayed} Frayed and {exposed} Exposed to ALL enemies.", fx: { frayed: 1, exposed: 1, all: true }, up: { frayed: 2, exposed: 2, all: true } },
  bound_spine: { name: "Bound Spine", cost: 1, type: "skill", rarity: "common", art: "spine",
    text: "Gain {block} Block. Draw {draw} card.", fx: { block: 6, draw: 1 }, up: { block: 9, draw: 1 } },
  candle_shield: { name: "Candle Shield", cost: 2, type: "skill", rarity: "common", art: "candle",
    text: "Gain {block} Block. Apply {burn} Burn to a random enemy.", fx: { block: 11, burn: 2, randomBurn: true }, up: { block: 15, burn: 3, randomBurn: true } },
  quick_index: { name: "Quick Index", cost: 0, type: "skill", rarity: "common", art: "index",
    text: "Draw {draw} cards.", fx: { draw: 2 }, up: { draw: 3 } },
  wax_seal: { name: "Wax Seal", cost: 1, type: "skill", rarity: "common", art: "seal",
    text: "Gain {ward} Ward. (Ward never falls away.)", fx: { ward: 4 }, up: { ward: 7 } },
  ash_sweep: { name: "Ash Sweep", cost: 1, type: "attack", rarity: "common", art: "sweep",
    text: "Deal {dmg} damage to ALL enemies.", fx: { dmg: 5, all: true }, up: { dmg: 8, all: true } },

  // ---- uncommons ----
  kindling: { name: "Kindling", cost: 1, type: "attack", rarity: "uncommon", art: "kindling",
    text: "Deal {dmg} damage. Apply {burn} Burn. Draw {draw} if the target is Burning.", fx: { dmg: 5, burn: 3, drawIfBurn: 1 }, up: { dmg: 7, burn: 4, drawIfBurn: 1 } },
  stoke: { name: "Stoke the Stacks", cost: 1, type: "skill", rarity: "uncommon", art: "stoke",
    text: "Double the Burn on ALL enemies.", fx: { doubleBurn: true, all: true }, up: { doubleBurn: true, all: true, draw: 1 }, upText: "Double the Burn on ALL enemies. Draw {draw} card." },
  backdraft: { name: "Backdraft", cost: 2, type: "attack", rarity: "uncommon", art: "draft",
    text: "Deal {dmg} damage to ALL enemies. Apply {burn} Burn to ALL.", fx: { dmg: 8, burn: 2, all: true }, up: { dmg: 11, burn: 3, all: true } },
  proofread: { name: "Proofread", cost: 1, type: "skill", rarity: "uncommon", art: "proof",
    text: "Gain {energy} Energy. Draw {draw} cards. Exhaust.", fx: { energy: 1, draw: 2, exhaustSelf: true }, up: { energy: 2, draw: 2, exhaustSelf: true } },
  iron_binding: { name: "Iron Binding", cost: 2, type: "power", rarity: "uncommon", art: "binding",
    text: "Your Block no longer falls away at turn start.", fx: { retainBlock: true }, up: { retainBlock: true, ward: 5 }, upText: "Your Block no longer falls away. Gain {ward} Ward." },
  sharp_nib: { name: "Sharpened Nib", cost: 1, type: "power", rarity: "uncommon", art: "nib",
    text: "Gain {might} Might. (Attacks deal +{might}.)", fx: { might: 2 }, up: { might: 3 } },
  margin_thorns: { name: "Thorned Margin", cost: 1, type: "power", rarity: "uncommon", art: "thorn",
    text: "Whenever you are attacked, the attacker takes {thorns} damage.", fx: { thorns: 3 }, up: { thorns: 5 } },
  second_draft: { name: "Second Draft", cost: 1, type: "skill", rarity: "uncommon", art: "draft2",
    text: "Gain {block} Block for each card in your hand.", fx: { blockPerCard: 3 }, up: { blockPerCard: 4 } },
  bribe_the_clerk: { name: "Bribe the Clerk", cost: 0, type: "skill", rarity: "uncommon", art: "coin",
    text: "Gain {gold} gold. Exhaust.", fx: { gold: 18, exhaustSelf: true }, up: { gold: 30, exhaustSelf: true } },
  cool_hands: { name: "Cool Hands", cost: 1, type: "skill", rarity: "uncommon", art: "hands",
    text: "Heal {heal} HP. Remove your Frayed and Exposed. Exhaust.", fx: { heal: 6, cleanse: true, exhaustSelf: true }, up: { heal: 10, cleanse: true, exhaustSelf: true } },

  // ---- rares ----
  final_chapter: { name: "Final Chapter", cost: 3, type: "attack", rarity: "rare", art: "chapter",
    text: "Deal {dmg} damage, plus {dmgPerBurn} per Burn on the target.", fx: { dmg: 12, dmgPerBurn: 4 }, up: { dmg: 16, dmgPerBurn: 6 } },
  firestorm_margin: { name: "Firestorm Margin", cost: 2, type: "attack", rarity: "rare", art: "storm",
    text: "Deal {dmg} damage to ALL enemies {hits} times.", fx: { dmg: 4, hits: 3, all: true }, up: { dmg: 5, hits: 3, all: true } },
  living_index: { name: "The Living Index", cost: 2, type: "power", rarity: "rare", art: "living",
    text: "At the start of your turn, draw {draw} extra card and gain {energy} Energy.", fx: { turnDraw: 1, turnEnergy: 1 }, up: { turnDraw: 2, turnEnergy: 1 } },
  phoenix_ink: { name: "Phoenix Ink", cost: 2, type: "power", rarity: "rare", art: "phoenix",
    text: "Whenever an enemy dies Burning, heal {heal} HP and gain {energy} Energy.", fx: { phoenix: true, heal: 4, energy: 1 }, up: { phoenix: true, heal: 7, energy: 1 } },
  unabridged: { name: "Unabridged", cost: 2, type: "skill", rarity: "rare", art: "unabridged",
    text: "Draw {draw} cards. Gain {energy} Energy next turn.", fx: { draw: 4, energyNext: 1 }, up: { draw: 5, energyNext: 2 } },
  colophon: { name: "Colophon", cost: 1, type: "attack", rarity: "rare", art: "colophon",
    text: "Deal {dmg} damage. If this kills, gain {gold} gold and draw {draw}.", fx: { dmg: 9, goldOnKill: 25, drawOnKill: 2 }, up: { dmg: 13, goldOnKill: 35, drawOnKill: 2 } },
};

export const STARTER_DECK = [
  "quill_strike", "quill_strike", "quill_strike", "quill_strike",
  "margin_guard", "margin_guard", "margin_guard", "margin_guard",
  "ember_dab", "footnote",
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");

// move: {kind:'attack', dmg, hits} | {kind:'defend', block} | {kind:'buff', might} |
//       {kind:'debuff', frayed/exposed/burn} | {kind:'summon', id} | {kind:'attackDebuff',...}
// pattern: array cycled with a seeded offset; 'weighted' picks by weight, no repeat of big moves.
export const ENEMIES = {
  inkling: { name: "Inkling", hp: [24, 30], art: "inkling", tint: "#7fd4c1",
    blurb: "A smudge that learned to bite.",
    moves: [
      { kind: "attack", dmg: 6, label: "Nibble" },
      { kind: "attack", dmg: 4, hits: 2, label: "Double Dab" },
      { kind: "debuff", frayed: 1, label: "Smear" },
    ] },
  erratum: { name: "Erratum", hp: [34, 42], art: "erratum", tint: "#ffb35c",
    blurb: "It insists the text was always wrong.",
    moves: [
      { kind: "attack", dmg: 9, label: "Correction" },
      { kind: "defend", block: 8, label: "Errata Slip" },
      { kind: "attack", dmg: 7, exposed: 1, label: "Underline" },
    ] },
  dust_moth: { name: "Dust Moth", hp: [20, 26], art: "moth", tint: "#c9b8e8",
    blurb: "Eats bindings. And fingers.",
    moves: [
      { kind: "attack", dmg: 5, label: "Gnaw" },
      { kind: "buff", might: 2, label: "Shed Dust" },
      { kind: "attack", dmg: 4, hits: 3, label: "Flutter" },
    ] },
  margin_wraith: { name: "Margin Wraith", hp: [38, 46], art: "wraith", tint: "#8fd0ff",
    blurb: "Someone annotated too hard, once.",
    moves: [
      { kind: "attack", dmg: 11, label: "Cold Hand" },
      { kind: "debuff", exposed: 2, label: "Asterisk" },
      { kind: "attack", dmg: 6, frayed: 1, label: "Faint Pencil" },
    ] },
  catalogue_golem: { name: "Catalogue Golem", hp: [55, 65], art: "golem", tint: "#d8c9a3",
    blurb: "Ten thousand cards, one grudge.",
    moves: [
      { kind: "defend", block: 12, label: "Refile" },
      { kind: "attack", dmg: 13, label: "Drawer Slam" },
      { kind: "attack", dmg: 8, label: "Card Edge" },
    ] },
  cinder_imp: { name: "Cinder Imp", hp: [26, 32], art: "imp", tint: "#ff8a5c",
    blurb: "It lives in the stove and pays no rent.",
    moves: [
      { kind: "attack", dmg: 7, burn: 1, label: "Spark Spit" },
      { kind: "attack", dmg: 5, hits: 2, label: "Ember Toss" },
      { kind: "buff", might: 1, label: "Stoke Self" },
    ] },
  palimpsest: { name: "Palimpsest", hp: [44, 52], art: "palimpsest", tint: "#a8e6a1",
    blurb: "Every layer underneath is angrier.",
    moves: [
      { kind: "attack", dmg: 8, label: "Scrape" },
      { kind: "summon", id: "inkling", label: "Old Text Rises" },
      { kind: "attack", dmg: 10, label: "Underwriting" },
    ] },
  // elites
  head_librarian: { name: "The Head Librarian", hp: [95, 105], art: "librarian", tint: "#ffd166", elite: true,
    blurb: "Silence. Then the ruler.",
    moves: [
      { kind: "attack", dmg: 14, label: "Ruler Crack" },
      { kind: "debuff", frayed: 2, exposed: 1, label: "Shhh" },
      { kind: "attack", dmg: 7, hits: 3, label: "Overdue! Overdue!" },
      { kind: "defend", block: 16, label: "Locked Stacks" },
    ] },
  pyre_choir: { name: "Pyre Choir", hp: [85, 95], art: "choir", tint: "#ff6b6b", elite: true,
    blurb: "They sing the catalogue backwards.",
    moves: [
      { kind: "attack", dmg: 9, burn: 2, label: "Cinder Hymn" },
      { kind: "buff", might: 2, label: "Harmonise" },
      { kind: "attack", dmg: 16, label: "Final Verse" },
      { kind: "summon", id: "cinder_imp", label: "Call the Sparks" },
    ] },
  // boss
  final_redaction: { name: "The Final Redaction", hp: [185, 185], art: "redaction", tint: "#ff4757", boss: true,
    blurb: "It does not burn books. It unwrites them.",
    moves: [
      { kind: "attack", dmg: 15, label: "Black Bar" },
      { kind: "debuff", frayed: 2, exposed: 2, label: "Censor" },
      { kind: "attack", dmg: 8, hits: 3, label: "Strike Through" },
      { kind: "defend", block: 20, might: 1, label: "Sealed Record" },
      { kind: "attack", dmg: 22, label: "Total Erasure" },
    ] },
};

export const ENCOUNTERS = {
  early: [["inkling"], ["inkling", "dust_moth"], ["erratum"], ["cinder_imp"], ["dust_moth", "dust_moth"]],
  mid: [["erratum", "inkling"], ["margin_wraith"], ["catalogue_golem"], ["cinder_imp", "inkling"], ["palimpsest"]],
  late: [["margin_wraith", "erratum"], ["catalogue_golem", "dust_moth"], ["palimpsest", "cinder_imp"], ["margin_wraith", "margin_wraith"]],
  elite: [["head_librarian"], ["pyre_choir"]],
  boss: [["final_redaction"]],
};

export const RELICS = {
  brass_bookmark: { name: "Brass Bookmark", art: "bookmark", text: "Start each fight with 6 Block." },
  beeswax_seal: { name: "Beeswax Seal", art: "beeswax", text: "Gain 1 extra Energy on turn 1 of each fight." },
  reading_lamp: { name: "Reading Lamp", art: "lamp", text: "Draw 1 extra card on turn 1 of each fight." },
  iron_bookplate: { name: "Iron Bookplate", art: "bookplate", text: "Raise max HP by 12 and heal 12." },
  ember_pocket: { name: "Ember Pocket", art: "pocket", text: "Apply 2 Burn to a random enemy at fight start." },
  gilded_initial: { name: "Gilded Initial", art: "initial", text: "Earn 40% more gold from fights." },
  quiet_corner: { name: "Quiet Corner", art: "corner", text: "Heal 4 HP after every fight." },
  red_thread: { name: "Red Thread", art: "thread", text: "Your first attack each turn deals +4 damage." },
  archivists_key: { name: "Archivist's Key", art: "key", text: "Shop prices are 25% lower." },
  ash_amulet: { name: "Ash Amulet", art: "amulet", text: "Burn you apply lasts 1 extra turn before fading." },
};
export const RELIC_POOL = Object.keys(RELICS);

export const EVENTS = [
  { id: "flooded_vault", title: "The Flooded Vault",
    body: "Black water laps at a shelf of drowned ledgers. Something gold glints below the surface, and something else moves.",
    choices: [
      { label: "Wade in", hint: "Gain 45 gold, lose 6 HP", fx: { gold: 45, hp: -6 } },
      { label: "Fish with a bookmark", hint: "Gain 15 gold", fx: { gold: 15 } },
      { label: "Leave it sealed", hint: "Heal 5 HP", fx: { heal: 5 } },
    ] },
  { id: "last_reader", title: "The Last Reader",
    body: "An old woman reads by ember-light, unbothered by the fire. \"Trade you a page for a page, archivist.\"",
    choices: [
      { label: "Trade a page", hint: "Remove a random starter card, gain a rare card", fx: { tradePage: true } },
      { label: "Ask for directions", hint: "Upgrade a random card", fx: { upgradeRandom: true } },
      { label: "Sit and rest a while", hint: "Heal 10 HP", fx: { heal: 10 } },
    ] },
  { id: "speaking_index", title: "The Speaking Index",
    body: "The great index clears its throat. \"I can teach you the word that ends arguments. It will cost you a memory.\"",
    choices: [
      { label: "Learn the word", hint: "Gain a rare card, lose 8 max HP", fx: { rareCard: true, maxHp: -8 } },
      { label: "Ask about the fire", hint: "Gain a relic, lose 5 HP", fx: { relic: true, hp: -5 } },
      { label: "Close the index", hint: "Nothing happens", fx: {} },
    ] },
  { id: "ember_shrine", title: "Ember Shrine",
    body: "A shrine of stacked, smouldering first editions. The flame leans toward you, expectant.",
    choices: [
      { label: "Offer 30 gold", hint: "Heal to full", fx: { gold: -30, healFull: true }, needGold: 30 },
      { label: "Offer a card", hint: "Remove a random card, gain a relic", fx: { removeRandom: true, relic: true } },
      { label: "Warm your hands", hint: "Heal 8 HP", fx: { heal: 8 } },
    ] },
];

export const ROOM_META = {
  battle: { icon: "⚔", label: "Errata", color: "#ffb35c" },
  elite: { icon: "♜", label: "Elite", color: "#ff6b6b" },
  rest: { icon: "☾", label: "Reading Nook", color: "#7fd4c1" },
  shop: { icon: "⚖", label: "Clerk's Desk", color: "#ffd166" },
  event: { icon: "?", label: "Odd Shelf", color: "#c9b8e8" },
  boss: { icon: "✕", label: "The Final Redaction", color: "#ff4757" },
};
