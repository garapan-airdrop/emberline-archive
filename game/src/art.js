// Procedural SVG art: every portrait and card emblem is drawn from shapes at runtime.
// No image files, no network — the archive paints itself.

const GLYPH = {
  quill: "✒", shield: "⛨", ember: "✦", note: "§", pen: "✎", cut: "✂", tome: "▤", cross: "✕",
  blot: "●", spine: "▥", candle: "♨", index: "☰", seal: "◉", sweep: "≋", kindling: "♣",
  stoke: "▲", draft: "≪", proof: "✓", binding: "▦", nib: "◆", thorn: "✜", draft2: "↻",
  coin: "◐", hands: "✋", chapter: "❦", storm: "✺", living: "☷", phoenix: "♆",
  unabridged: "∞", colophon: "✧",
  bookmark: "⚑", beeswax: "⬢", lamp: "☀", bookplate: "▣", pocket: "✦", initial: "A",
  corner: "☾", thread: "∿", key: "⚷", amulet: "◎",
};

export function cardArt(kind, tint) {
  const g = GLYPH[kind] || "✦";
  return `<svg viewBox="0 0 100 64" class="art-svg" aria-hidden="true">
    <defs><radialGradient id="cg-${kind}" cx="50%" cy="38%"><stop offset="0%" stop-color="${tint}" stop-opacity=".55"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <rect width="100" height="64" fill="url(#cg-${kind})"/>
    <path d="M6 54 Q30 44 50 52 T94 50" stroke="${tint}" stroke-width="1.4" fill="none" opacity=".5"/>
    <path d="M10 14 Q34 22 52 15 T90 18" stroke="${tint}" stroke-width="1" fill="none" opacity=".35"/>
    <text x="50" y="45" text-anchor="middle" font-size="34" fill="${tint}">${g}</text>
    <circle cx="18" cy="18" r="1.8" fill="#ffb35c" opacity=".8"/><circle cx="82" cy="26" r="1.4" fill="#ffb35c" opacity=".7"/>
    <circle cx="70" cy="10" r="1.1" fill="#ffd166" opacity=".8"/>
  </svg>`;
}

export function relicArt(kind) {
  const g = GLYPH[kind] || "✦";
  return `<span class="relic-glyph">${g}</span>`;
}

// Enemy portraits: one silhouette family per foe, tinted, with eyes that track intent mood.
export function enemyArt(kind, tint, mood = "calm") {
  const eye = mood === "attack" ? "#ff4757" : mood === "buff" ? "#ffd166" : "#fff3d6";
  const bodies = {
    inkling: `<path d="M50 18 C74 18 86 40 82 62 C78 84 64 92 50 92 C36 92 22 84 18 62 C14 40 26 18 50 18Z" fill="${tint}" opacity=".9"/>
      <path d="M30 88 q4 10 -2 14 M50 92 q0 10 -4 13 M70 88 q-2 10 3 13" stroke="${tint}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    erratum: `<rect x="24" y="16" width="52" height="76" rx="4" fill="#f3e5c3"/><path d="M32 32h36M32 44h36M32 56h24" stroke="#8a6d3b" stroke-width="3"/>
      <path d="M28 38 L72 30 M28 62 L72 54" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>`,
    moth: `<ellipse cx="26" cy="46" rx="24" ry="34" fill="${tint}" opacity=".65" transform="rotate(-24 26 46)"/>
      <ellipse cx="74" cy="46" rx="24" ry="34" fill="${tint}" opacity=".65" transform="rotate(24 74 46)"/>
      <ellipse cx="50" cy="56" rx="13" ry="34" fill="#3a2c4a"/><path d="M44 26 q-10-16-20-18 M56 26 q10-16 20-18" stroke="${tint}" stroke-width="3" fill="none"/>`,
    wraith: `<path d="M50 10 C72 10 82 30 80 58 L74 96 L62 82 L50 96 L38 82 L26 96 L20 58 C18 30 28 10 50 10Z" fill="${tint}" opacity=".55"/>
      <path d="M34 44 q16 10 32 0" stroke="#123" stroke-width="3" fill="none" opacity=".6"/>`,
    golem: `<rect x="22" y="22" width="56" height="66" rx="5" fill="#8a6d3b"/><rect x="28" y="30" width="44" height="12" fill="#f3e5c3"/><rect x="28" y="48" width="44" height="12" fill="#e8d5a8"/><rect x="28" y="66" width="44" height="12" fill="#f3e5c3"/>
      <circle cx="50" cy="36" r="3" fill="#5c451f"/><circle cx="50" cy="54" r="3" fill="#5c451f"/><circle cx="50" cy="72" r="3" fill="#5c451f"/>`,
    imp: `<path d="M50 22 C68 22 78 38 76 58 C74 80 62 92 50 92 C38 92 26 80 24 58 C22 38 32 22 50 22Z" fill="${tint}"/>
      <path d="M32 28 L24 8 L42 20 M68 28 L76 8 L58 20" fill="#7a2c14"/><path d="M50 6 q6 10 0 16 q-6-6 0-16" fill="#ffd166"/>`,
    palimpsest: `<rect x="26" y="14" width="48" height="78" rx="3" fill="#d9c9a0" transform="rotate(-4 50 53)"/>
      <rect x="26" y="14" width="48" height="78" rx="3" fill="#f3e5c3" opacity=".85" transform="rotate(3 50 53)"/>
      <path d="M34 34h32M34 46h32M34 58h20" stroke="#6b7a5a" stroke-width="3"/>`,
    librarian: `<path d="M50 12 C68 12 78 26 78 44 L82 96 L18 96 L22 44 C22 26 32 12 50 12Z" fill="#2c2440"/>
      <circle cx="50" cy="38" r="17" fill="#e8c39a"/><circle cx="43" cy="38" r="7" fill="none" stroke="#ffd166" stroke-width="2.4"/><circle cx="57" cy="38" r="7" fill="none" stroke="#ffd166" stroke-width="2.4"/>
      <path d="M66 60 L92 34" stroke="#c9a86a" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="18" r="9" fill="#d8d3c8"/>`,
    choir: `<path d="M28 96 L34 40 a16 16 0 0 1 32 0 L72 96Z" fill="#4a1f24" transform="translate(-14 0)"/>
      <path d="M28 96 L34 40 a16 16 0 0 1 32 0 L72 96Z" fill="#5c2730" transform="translate(14 0)"/>
      <path d="M28 96 L34 34 a16 16 0 0 1 32 0 L72 96Z" fill="#3a1a20"/>
      <path d="M50 2 q8 12 0 20 q-8-8 0-20" fill="#ffb35c"/>`,
    redaction: `<rect x="14" y="12" width="72" height="84" rx="4" fill="#f3e5c3"/>
      <rect x="20" y="24" width="60" height="13" fill="#0a0a0c"/><rect x="20" y="44" width="60" height="13" fill="#0a0a0c"/>
      <rect x="20" y="64" width="42" height="13" fill="#0a0a0c"/>
      <path d="M14 12 L86 96 M86 12 L14 96" stroke="#ff4757" stroke-width="2" opacity=".35"/>`,
  };
  const eyes = kind === "redaction" || kind === "golem" || kind === "librarian" ? "" :
    `<circle cx="41" cy="48" r="4.4" fill="${eye}"/><circle cx="59" cy="48" r="4.4" fill="${eye}"/>
     <circle cx="41" cy="48" r="1.9" fill="#14100c"/><circle cx="59" cy="48" r="1.9" fill="#14100c"/>`;
  return `<svg viewBox="0 0 100 108" class="enemy-svg" aria-hidden="true">
    <ellipse cx="50" cy="102" rx="34" ry="5" fill="#000" opacity=".45"/>
    ${bodies[kind] || bodies.inkling}${eyes}
  </svg>`;
}

// The archivist, seen from behind at the reading desk.
export function heroArt() {
  return `<svg viewBox="0 0 100 108" class="enemy-svg" aria-hidden="true">
    <ellipse cx="50" cy="102" rx="32" ry="5" fill="#000" opacity=".45"/>
    <path d="M50 14 C66 14 74 28 74 46 L78 96 L22 96 L26 46 C26 28 34 14 50 14Z" fill="#274b4f"/>
    <path d="M26 46 L74 46 L76 66 L24 66Z" fill="#1d3a3e"/>
    <circle cx="50" cy="32" r="14" fill="#e8c39a"/>
    <path d="M36 30 a14 14 0 0 1 28 0 l0 -4 a14 10 0 0 0 -28 0Z" fill="#3a2a1c"/>
    <path d="M70 58 L88 40" stroke="#e8c39a" stroke-width="6" stroke-linecap="round"/>
    <path d="M88 40 l8 -12 l-3 14Z" fill="#ffb35c"/>
    <rect x="34" y="70" width="32" height="22" rx="2" fill="#f3e5c3" transform="rotate(-4 50 81)"/>
    <path d="M40 78h20M40 84h14" stroke="#8a6d3b" stroke-width="2.4"/>
  </svg>`;
}
