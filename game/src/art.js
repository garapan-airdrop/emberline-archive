// Emberline Archive — all art is procedural SVG drawn at runtime.
// Layered library backdrop, a hooded archivist, and a distinct creature
// portrait for every enemy kind. No image files, no network.

let uid = 0;
const gid = () => `g${++uid}`;

function shelfWall(x, w, flip) {
  // One towering bookcase: frame, 5 shelves of leaning book spines, a ladder.
  const rows = [];
  const spineCols = ['#7f1d1d', '#14532d', '#1e3a5f', '#713f12', '#4a044e', '#134e4a', '#831843', '#3f2d12'];
  let seed = flip ? 7 : 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let r = 0; r < 5; r++) {
    const y = 66 + r * 104;
    let bx = x + 12;
    while (bx < x + w - 26) {
      const bw = 13 + rnd() * 15, bh = 62 + rnd() * 26;
      const c = spineCols[Math.floor(rnd() * spineCols.length)];
      const lean = rnd() > .88 ? ` transform="rotate(${flip ? 9 : -9} ${bx} ${y + 88})"` : '';
      rows.push(`<g${lean}><rect x="${bx}" y="${y + 88 - bh}" width="${bw}" height="${bh}" rx="2.5" fill="${c}"/>` +
        `<rect x="${bx + 2.5}" y="${y + 94 - bh}" width="${bw - 5}" height="3" fill="rgba(240,182,79,.55)"/>` +
        `<rect x="${bx + 2.5}" y="${y + 80}" width="${bw - 5}" height="3" fill="rgba(240,182,79,.4)"/></g>`);
      bx += bw + 2.5;
    }
    rows.push(`<rect x="${x + 6}" y="${y + 88}" width="${w - 12}" height="9" fill="#2e1c0d"/>`);
  }
  return `<g>
    <rect x="${x}" y="38" width="${w}" height="560" fill="#1d1108"/>
    <rect x="${x}" y="38" width="${w}" height="560" fill="none" stroke="#4a2f16" stroke-width="7"/>
    <path d="M${x} 38 Q${x + w / 2} 2 ${x + w} 38" fill="none" stroke="#6b4420" stroke-width="8"/>
    ${rows.join('')}
    <g stroke="#5b3a1a" stroke-width="6" stroke-linecap="round">
      <line x1="${flip ? x + 26 : x + w - 26}" y1="120" x2="${flip ? x + 66 : x + w - 66}" y2="592"/>
      <line x1="${flip ? x + 58 : x + w - 58}" y1="120" x2="${flip ? x + 98 : x + w - 98}" y2="592"/>
    </g>
    ${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${(flip ? x + 31 : x + w - 31) + (flip ? 1 : -1) * i * 6.6}" y1="${196 + i * 78}" x2="${(flip ? x + 63 : x + w - 63) + (flip ? 1 : -1) * i * 6.6}" y2="${196 + i * 78}" stroke="#7a5024" stroke-width="5"/>`).join('')}
  </g>`;
}

export function backdropSVG() {
  const glow = gid(), win = gid(), floor = gid();
  const arches = [430, 565, 700].map((x, i) => `
    <g>
      <path d="M${x} 470 L${x} 170 Q${x + 52} 92 ${x + 104} 170 L${x + 104} 470 Z" fill="url(#${win})" opacity="${.85 - i * .08}"/>
      <path d="M${x} 470 L${x} 170 Q${x + 52} 92 ${x + 104} 170 L${x + 104} 470" fill="none" stroke="#54371a" stroke-width="9"/>
      <line x1="${x + 52}" y1="118" x2="${x + 52}" y2="470" stroke="#54371a" stroke-width="6"/>
      <line x1="${x}" y1="300" x2="${x + 104}" y2="300" stroke="#54371a" stroke-width="6"/>
      <path d="M${x + 8} 470 Q${x + 30} ${392 + i * 22} ${x + 52} 470 Q${x + 76} ${402 + i * 18} ${x + 96} 470 Z" fill="#ff7a3c" opacity=".5"/>
      <path d="M${x + 24} 470 Q${x + 42} ${424 + i * 14} ${x + 58} 470 Q${x + 72} ${432 + i * 10} ${x + 84} 470 Z" fill="#ffb347" opacity=".65"/>
    </g>`).join('');
  const lamps = [330, 640, 950].map(x => `
    <g>
      <line x1="${x}" y1="0" x2="${x}" y2="86" stroke="#3a2612" stroke-width="4"/>
      <circle cx="${x}" cy="112" r="58" fill="url(#${glow})"/>
      <path d="M${x - 26} 104 L${x} 78 L${x + 26} 104 L${x + 18} 132 L${x - 18} 132 Z" fill="#2a1a0c" stroke="#8a6428" stroke-width="3"/>
      <ellipse cx="${x}" cy="112" rx="11" ry="16" fill="#ffd9a0"/>
      <ellipse cx="${x}" cy="116" rx="5.5" ry="9" fill="#fff7d6"/>
    </g>`).join('');
  const planks = Array.from({ length: 9 }, (_, i) =>
    `<line x1="${640 + (i - 4) * 60}" y1="560" x2="${640 + (i - 4) * 230}" y2="720" stroke="rgba(0,0,0,.5)" stroke-width="4"/>`).join('');
  return `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="${glow}"><stop offset="0%" stop-color="#ffb347" stop-opacity=".55"/><stop offset="100%" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
      <linearGradient id="${win}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3b1d3f"/><stop offset="45%" stop-color="#7c2d3e"/><stop offset="78%" stop-color="#c2410c"/><stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
      <linearGradient id="${floor}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#33200f"/><stop offset="100%" stop-color="#170d05"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="720" fill="#140c07"/>
    <rect x="300" y="0" width="680" height="560" fill="#1c1009"/>
    ${arches}
    <g opacity=".16" fill="#ffb347">
      <path d="M470 150 L560 150 L760 560 L560 560Z"/>
      <path d="M640 130 L716 130 L900 560 L740 560Z" opacity=".7"/>
      <path d="M400 180 L452 180 L520 560 L400 560Z" opacity=".55"/>
    </g>
    <g fill="#ffd9a0">
      ${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 197) % 1240 + 20}" cy="${(i * 89) % 500 + 40}" r="${1.3 + (i % 3) * .8}" opacity="${.25 + (i % 4) * .14}"/>`).join('')}
    </g>
    ${shelfWall(-24, 300, false)}
    ${shelfWall(1004, 300, true)}
    <rect y="556" width="1280" height="164" fill="url(#${floor})"/>
    ${planks}
    <line x1="0" y1="556" x2="1280" y2="556" stroke="#54371a" stroke-width="5"/>
    <ellipse cx="640" cy="612" rx="430" ry="52" fill="#ffb347" opacity=".09"/>
    <ellipse cx="640" cy="600" rx="300" ry="36" fill="#ff7a3c" opacity=".08"/>
    ${lamps}
    <g fill="#0d0704" opacity=".85">
      <path d="M0 720 L0 640 Q120 606 210 648 L300 720 Z"/>
      <path d="M1280 720 L1280 636 Q1150 602 1064 650 L980 720 Z"/>
    </g>
  </svg>`;
}

export function archivistSVG(big = false) {
  const robe = gid(), skin = gid();
  return `<svg viewBox="0 0 220 260" aria-label="The Archivist">
    <defs>
      <linearGradient id="${robe}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#155e63"/><stop offset="60%" stop-color="#0d3f46"/><stop offset="100%" stop-color="#082a30"/>
      </linearGradient>
      <radialGradient id="${skin}" cx=".42" cy=".36" r=".8">
        <stop offset="0%" stop-color="#ffe3c2"/><stop offset="100%" stop-color="#e8b98a"/>
      </radialGradient>
    </defs>
    <path d="M110 18 C58 18 40 66 44 118 L30 246 Q110 262 190 246 L176 118 C180 66 162 18 110 18Z" fill="url(#${robe})"/>
    <path d="M110 18 C58 18 40 66 44 118 L38 210 Q70 150 74 84 Q78 34 110 18Z" fill="#ffffff" opacity=".07"/>
    <path d="M44 118 L30 246 Q64 254 92 256 L84 130 Q62 128 44 118Z" fill="#000" opacity=".22"/>
    <path d="M62 60 Q110 30 158 60 Q150 22 110 16 Q70 22 62 60Z" fill="#0a3238"/>
    <circle cx="110" cy="82" r="37" fill="url(#${skin})"/>
    <path d="M73 78 Q76 44 110 42 Q144 44 147 78 Q132 58 110 58 Q88 58 73 78Z" fill="#3b2412"/>
    <circle cx="96" cy="84" r="4.4" fill="#241408"/><circle cx="124" cy="84" r="4.4" fill="#241408"/>
    <circle cx="97.6" cy="82.4" r="1.5" fill="#fff"/><circle cx="125.6" cy="82.4" r="1.5" fill="#fff"/>
    <path d="M88 74 Q96 70 104 74 M116 74 Q124 70 132 74" stroke="#3b2412" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M100 102 Q110 108 120 102" stroke="#9a5b33" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <circle cx="84" cy="96" r="6" fill="#f0a868" opacity=".5"/><circle cx="136" cy="96" r="6" fill="#f0a868" opacity=".5"/>
    <path d="M84 122 L110 146 L136 122 L130 112 L110 128 L90 112Z" fill="#f0b64f"/>
    <circle cx="110" cy="140" r="7" fill="#e5484d" stroke="#f0b64f" stroke-width="2.5"/>
    <g transform="rotate(-8 92 196)">
      <rect x="58" y="166" width="72" height="58" rx="6" fill="#7f1d1d"/>
      <rect x="64" y="172" width="60" height="46" rx="4" fill="#fdf3d8"/>
      <line x1="72" y1="184" x2="116" y2="184" stroke="#b45309" stroke-width="3.4"/>
      <line x1="72" y1="195" x2="108" y2="195" stroke="#8a6428" stroke-width="3"/>
      <line x1="72" y1="206" x2="112" y2="206" stroke="#8a6428" stroke-width="3"/>
      <rect x="58" y="166" width="10" height="58" fill="#5b1214"/>
    </g>
    <path d="M150 150 Q196 128 204 84 L188 78 Q178 116 142 134Z" fill="#0d3f46"/>
    <g transform="rotate(24 196 66)">
      <path d="M196 8 Q222 44 204 96 Q192 60 188 34 Q190 16 196 8Z" fill="#fdf3d8"/>
      <path d="M196 8 Q210 44 202 92" stroke="#d97706" stroke-width="3" fill="none"/>
      <path d="M200 96 L206 116 L192 108Z" fill="#f59e0b"/>
    </g>
    <circle cx="196" cy="104" r="10" fill="url(#${skin})"/>
    <path d="M52 236 Q110 250 168 236" stroke="#f0b64f" stroke-width="4" fill="none" opacity=".8"/>
    ${big ? '<circle cx="34" cy="60" r="4" fill="#ffb347"/><circle cx="186" cy="180" r="3.4" fill="#ffb347"/><circle cx="52" cy="150" r="2.6" fill="#ffd9a0"/>' : ''}
  </svg>`;
}

const eyes = (x1, x2, y, r = 6, c = '#ff5a4e') =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${c}"/>
   <circle cx="${x1}" cy="${y}" r="${r * .45}" fill="#1a0505"/><circle cx="${x2}" cy="${y}" r="${r * .45}" fill="#1a0505"/>
   <circle cx="${x1 + r * .3}" cy="${y - r * .3}" r="${r * .22}" fill="#fff"/>`;

export function enemySVG(kind, hue) {
  const b = gid(), aura = gid();
  const body = (inner) => `<svg viewBox="0 0 220 240" aria-hidden="true">
    <defs><radialGradient id="${b}" cx=".4" cy=".3" r=".95">
      <stop offset="0%" stop-color="hsl(${hue} 62% 62%)"/><stop offset="58%" stop-color="hsl(${hue} 55% 40%)"/><stop offset="100%" stop-color="hsl(${hue} 60% 24%)"/>
    </radialGradient>
    <radialGradient id="${aura}"><stop offset="0%" stop-color="hsl(${hue} 85% 62%)" stop-opacity=".34"/><stop offset="70%" stop-color="hsl(${hue} 85% 55%)" stop-opacity=".1"/><stop offset="100%" stop-color="hsl(${hue} 85% 55%)" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="110" cy="128" rx="104" ry="112" fill="url(#${aura})"/>
    ${inner}</svg>`;
  switch (kind) {
    case 'blot': return body(`
      <path d="M110 26 Q168 30 176 96 Q196 128 172 168 Q186 206 140 214 Q128 236 104 220 Q74 238 62 212 Q18 206 36 166 Q12 122 42 94 Q48 32 110 26Z" fill="url(#${b})"/>
      <path d="M62 200 Q58 232 74 234 Q88 232 84 204 M132 208 Q132 238 148 236 Q160 232 152 204" fill="hsl(${hue} 55% 32%)"/>
      <ellipse cx="80" cy="74" rx="26" ry="16" fill="#fff" opacity=".22" transform="rotate(-24 80 74)"/>
      ${eyes(84, 136, 112, 10)}
      <path d="M82 152 Q110 136 138 152 Q124 172 110 170 Q96 172 82 152Z" fill="#160a12"/>
      <path d="M92 150 L98 162 L104 150 M116 150 L122 162 L128 150" fill="#fdf3d8"/>
      <circle cx="56" cy="140" r="7" fill="hsl(${hue} 70% 66%)" opacity=".7"/><circle cx="164" cy="132" r="5" fill="hsl(${hue} 70% 66%)" opacity=".7"/>`);
    case 'moth': return body(`
      <path d="M104 92 Q30 30 16 92 Q10 148 78 142 Q40 168 62 202 Q88 228 106 168Z" fill="hsl(${hue} 68% 52%)" opacity=".92"/>
      <path d="M116 92 Q190 30 204 92 Q210 148 142 142 Q180 168 158 202 Q132 228 114 168Z" fill="hsl(${hue} 68% 46%)" opacity=".92"/>
      <circle cx="58" cy="102" r="17" fill="hsl(${hue} 80% 72%)"/><circle cx="58" cy="102" r="8" fill="#3b2412"/>
      <circle cx="162" cy="102" r="17" fill="hsl(${hue} 80% 72%)"/><circle cx="162" cy="102" r="8" fill="#3b2412"/>
      <ellipse cx="110" cy="140" rx="27" ry="66" fill="url(#${b})"/>
      <path d="M86 118 Q110 128 134 118 M84 146 Q110 156 136 146 M88 174 Q110 184 132 174" stroke="hsl(${hue} 60% 24%)" stroke-width="5" fill="none"/>
      <circle cx="110" cy="72" r="27" fill="url(#${b})"/>
      <path d="M94 52 Q70 16 48 22 M126 52 Q150 16 172 22" stroke="hsl(${hue} 70% 66%)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="48" cy="22" r="6" fill="#ffd9a0"/><circle cx="172" cy="22" r="6" fill="#ffd9a0"/>
      ${eyes(99, 121, 72, 6.5, '#2b1608')}
      <path d="M100 92 Q110 98 120 92" stroke="#2b1608" stroke-width="3.4" fill="none" stroke-linecap="round"/>`);
    case 'folio': return body(`
      <g transform="rotate(-4 110 125)">
      <rect x="52" y="26" width="116" height="196" rx="9" fill="url(#${b})"/>
      <rect x="64" y="38" width="94" height="172" rx="6" fill="#fdf3d8"/>
      <rect x="52" y="26" width="17" height="196" rx="8" fill="hsl(${hue} 55% 26%)"/>
      ${[62, 82, 102, 156, 176, 194].map(y => `<line x1="80" y1="${y}" x2="146" y2="${y}" stroke="#a98a54" stroke-width="4" stroke-linecap="round"/>`).join('')}
      <path d="M72 118 L152 138 M72 140 L140 122" stroke="#dc2626" stroke-width="7" stroke-linecap="round"/>
      ${eyes(96, 128, 126, 7)}
      <path d="M168 60 L196 44 L188 78Z" fill="#f3dfae"/>
      </g>
      <path d="M52 190 Q22 204 16 228 M168 196 Q198 208 204 230" stroke="hsl(${hue} 50% 30%)" stroke-width="11" fill="none" stroke-linecap="round"/>`);
    case 'scribe': return body(`
      <path d="M110 30 C66 30 52 78 58 126 L44 224 Q110 238 176 224 L162 126 C168 78 154 30 110 30Z" fill="url(#${b})"/>
      <path d="M110 30 C66 30 52 78 58 126 L50 196 Q76 140 80 84 Q84 44 110 30Z" fill="#fff" opacity=".1"/>
      <ellipse cx="110" cy="92" rx="34" ry="40" fill="#101820"/>
      ${eyes(96, 124, 88, 6, '#7dd3fc')}
      <path d="M96 116 Q110 110 124 116" stroke="#7dd3fc" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M74 150 Q110 138 146 150 L142 196 Q110 186 78 196Z" fill="#fdf3d8" opacity=".92"/>
      <line x1="86" y1="162" x2="134" y2="158" stroke="#8a6428" stroke-width="3.6"/>
      <line x1="86" y1="176" x2="126" y2="172" stroke="#8a6428" stroke-width="3.6"/>
      <path d="M158 140 Q192 116 196 76 L182 72 Q176 108 148 126Z" fill="hsl(${hue} 55% 32%)"/>
      <path d="M194 30 Q212 62 198 102 Q188 68 186 44Z" fill="#e0f2fe"/>
      <path d="M60 226 Q110 214 160 226" stroke="hsl(${hue} 80% 72%)" stroke-width="4" fill="none" opacity=".8"/>`);
    case 'serpent': return body(`
      <path d="M44 216 Q30 160 84 150 Q150 138 138 96 Q128 58 82 66 Q44 74 58 40" fill="none" stroke="url(#${b})" stroke-width="34" stroke-linecap="round"/>
      <path d="M44 216 Q30 160 84 150 Q150 138 138 96 Q128 58 82 66 Q44 74 58 40" fill="none" stroke="hsl(${hue} 75% 70%)" stroke-width="7" stroke-dasharray="3 17" stroke-linecap="round" opacity=".8"/>
      <path d="M44 216 L66 238 L40 236 L26 240Z" fill="hsl(${hue} 60% 34%)"/>
      <ellipse cx="66" cy="38" rx="34" ry="27" fill="url(#${b})" transform="rotate(-18 66 38)"/>
      ${eyes(54, 82, 32, 6.5, '#fde68a')}
      <path d="M38 52 Q56 62 78 54" stroke="#0c2418" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M34 58 L14 66 M34 58 L16 50" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/>
      <path d="M120 132 Q168 128 186 168 Q150 176 126 156Z" fill="#dc2626"/>
      <circle cx="150" cy="146" r="6" fill="#f0b64f"/>`);
    case 'nun': return body(`
      <path d="M110 44 C64 44 50 92 56 140 L42 226 Q110 240 178 226 L164 140 C170 92 156 44 110 44Z" fill="url(#${b})"/>
      <path d="M66 66 Q110 34 154 66 Q146 30 110 28 Q74 30 66 66Z" fill="#fdf3d8"/>
      <ellipse cx="110" cy="96" rx="32" ry="38" fill="#f7e3c8"/>
      ${eyes(97, 123, 92, 5.5, '#7c2d12')}
      <path d="M98 120 Q110 126 122 120" stroke="#9a5b33" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <g><rect x="92" y="150" width="36" height="58" rx="6" fill="#fdf3d8"/>
      <path d="M92 162 Q104 174 110 160 Q118 176 128 162 L128 150 L92 150Z" fill="#f3dfae"/>
      <ellipse cx="110" cy="132" rx="13" ry="21" fill="#ffb347"/>
      <ellipse cx="110" cy="138" rx="6.5" ry="12" fill="#fff7d6"/>
      <circle cx="110" cy="134" r="34" fill="#ffb347" opacity=".18"/></g>
      <path d="M58 226 Q110 214 162 226" stroke="#f0b64f" stroke-width="4" fill="none" opacity=".85"/>`);
    case 'hound': return body(`
      <path d="M56 150 Q44 96 92 82 L150 74 Q190 78 192 116 Q192 148 158 156 L140 208 L112 208 L104 168 L76 172 L64 208 L40 206Z" fill="url(#${b})"/>
      <path d="M70 88 L48 34 L96 66Z" fill="hsl(${hue} 55% 30%)"/>
      <path d="M128 76 L128 22 L162 64Z" fill="hsl(${hue} 55% 34%)"/>
      <path d="M150 96 Q196 96 204 122 Q196 146 156 140Z" fill="hsl(${hue} 50% 36%)"/>
      <circle cx="198" cy="120" r="9" fill="#160a12"/>
      ${eyes(112, 146, 104, 7, '#c4b5fd')}
      <path d="M158 140 L164 156 L172 140 M180 138 L186 152 L192 136" fill="#fdf3d8"/>
      <path d="M52 140 Q18 128 12 92" stroke="url(#${b})" stroke-width="15" fill="none" stroke-linecap="round"/>
      <rect x="84" y="118" width="52" height="15" rx="7" fill="#7f1d1d" transform="rotate(-5 110 125)"/>
      <circle cx="112" cy="140" r="8" fill="#f0b64f"/>
      <path d="M76 150 L142 142" stroke="#fdf3d8" stroke-width="4" stroke-dasharray="2 9" opacity=".75"/>`);
    case 'golem': return body(`
      <path d="M58 84 Q58 44 110 42 Q162 44 162 84 L170 196 Q170 224 140 226 L80 226 Q50 224 50 196Z" fill="url(#${b})"/>
      <path d="M50 120 Q14 132 20 176 Q24 206 52 200 L58 150Z M170 120 Q206 132 200 176 Q196 206 168 200 L162 150Z" fill="hsl(${hue} 55% 32%)"/>
      <path d="M70 66 Q92 88 84 116 Q96 140 82 168 M146 60 Q132 92 146 122" stroke="#fdf3d8" stroke-width="6" fill="none" opacity=".55" stroke-linecap="round"/>
      <circle cx="110" cy="150" r="30" fill="#7f1d1d"/>
      <circle cx="110" cy="150" r="30" fill="none" stroke="#f0b64f" stroke-width="3.4" stroke-dasharray="4 6"/>
      <path d="M96 150 L110 134 L124 150 L110 166Z" fill="#f0b64f"/>
      ${eyes(88, 132, 92, 7, '#ffb347')}
      <path d="M88 116 Q110 108 132 116" stroke="#431407" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="110" cy="38" rx="13" ry="20" fill="#ffb347"/><ellipse cx="110" cy="44" rx="6" ry="11" fill="#fff7d6"/>`);
    case 'revenant': return body(`
      <path d="M110 22 C64 22 48 74 56 128 L40 214 L66 196 L84 222 L102 198 L120 224 L138 198 L156 220 L180 212 L164 128 C172 74 156 22 110 22Z" fill="url(#${b})" opacity=".94"/>
      <ellipse cx="110" cy="86" rx="35" ry="42" fill="#1b0f24"/>
      ${eyes(95, 125, 82, 7, '#f0abfc')}
      <ellipse cx="110" cy="114" rx="10" ry="15" fill="#f0abfc" opacity=".85"/>
      <path d="M70 150 Q110 138 150 150 M74 172 Q110 161 146 172" stroke="#f0abfc" stroke-width="4" fill="none" opacity=".65"/>
      <path d="M160 128 Q198 104 202 58 L188 54 Q182 94 150 114Z" fill="hsl(${hue} 50% 34%)"/>
      <path d="M200 14 Q220 50 204 94 Q194 56 192 30Z" fill="#fdf3d8"/>
      <path d="M204 94 L210 114 L196 106Z" fill="#e5484d"/>`);
    case 'brute': return body(`
      <path d="M110 36 Q170 40 178 104 L186 210 Q110 230 34 210 L42 104 Q50 40 110 36Z" fill="url(#${b})"/>
      <path d="M42 116 Q8 128 14 172 Q18 202 46 196 L52 146Z M178 116 Q212 128 206 172 Q202 202 174 196 L168 146Z" fill="hsl(${hue} 55% 30%)"/>
      <ellipse cx="110" cy="164" rx="44" ry="42" fill="#ffffff" opacity=".13"/>
      <path d="M64 74 L102 88 M156 74 L118 88" stroke="#0b1520" stroke-width="8" stroke-linecap="round"/>
      ${eyes(84, 136, 100, 8)}
      <path d="M78 140 Q110 126 142 140 Q132 162 110 160 Q88 162 78 140Z" fill="#0b1520"/>
      <path d="M90 138 L96 152 L103 138 M117 138 L124 152 L130 138" fill="#fdf3d8"/>
      <circle cx="66" cy="196" r="9" fill="hsl(${hue} 70% 64%)" opacity=".75"/><circle cx="156" cy="202" r="7" fill="hsl(${hue} 70% 64%)" opacity=".75"/>`);
    case 'titan': return body(`
      <rect x="48" y="58" width="124" height="168" rx="10" fill="url(#${b})"/>
      <rect x="48" y="58" width="124" height="26" fill="hsl(${hue} 55% 26%)"/>
      ${[96, 140, 184].map(y => `<rect x="58" y="${y}" width="104" height="7" fill="#2e1c0d"/>`).join('')}
      ${[66, 88, 110, 132].map((x, i) => `<rect x="${x}" y="${68 + (i % 2) * 44}" width="16" height="26" rx="2" fill="${['#7f1d1d', '#14532d', '#713f12', '#4a044e'][i]}"/>`).join('')}
      ${[72, 98, 124].map((x, i) => `<rect x="${x}" y="${152 + (i % 2) * 44}" width="17" height="28" rx="2" fill="${['#134e4a', '#831843', '#1e3a5f'][i]}"/>`).join('')}
      <path d="M48 96 Q10 108 16 156 Q20 188 48 182Z M172 96 Q210 108 204 156 Q200 188 172 182Z" fill="hsl(${hue} 50% 30%)"/>
      ${eyes(90, 130, 128, 8, '#fde68a')}
      <path d="M84 158 Q110 148 136 158" stroke="#0b1520" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M72 58 L110 22 L148 58Z" fill="#f0b64f"/>
      <circle cx="110" cy="44" r="8" fill="#e5484d"/>`);
    case 'annotator': return body(`
      <path d="M110 28 C62 28 46 80 54 132 L38 228 Q110 242 182 228 L166 132 C174 80 158 28 110 28Z" fill="url(#${b})"/>
      <ellipse cx="110" cy="90" rx="36" ry="43" fill="#f7e3c8"/>
      <path d="M72 78 Q78 42 110 40 Q142 42 148 78 Q130 56 110 56 Q90 56 72 78Z" fill="#3b0a14"/>
      <circle cx="95" cy="90" r="15" fill="none" stroke="#f0b64f" stroke-width="3.6"/>
      <circle cx="126" cy="90" r="15" fill="none" stroke="#f0b64f" stroke-width="3.6"/>
      <line x1="110" y1="90" x2="111" y2="90" stroke="#f0b64f" stroke-width="3.6"/>
      ${eyes(95, 126, 90, 5, '#7f1d1d')}
      <path d="M96 122 Q112 116 126 124" stroke="#9a5b33" stroke-width="3.6" fill="none" stroke-linecap="round"/>
      <path d="M158 132 Q200 110 206 62 L190 56 Q184 98 148 118Z" fill="hsl(${hue} 55% 32%)"/>
      <g transform="rotate(18 200 52)"><rect x="193" y="6" width="13" height="74" rx="6" fill="#dc2626"/><path d="M193 80 L199 100 L206 80Z" fill="#f7e3c8"/><path d="M197 92 L199 100 L202 92Z" fill="#7f1d1d"/></g>
      <rect x="66" y="152" width="88" height="56" rx="6" fill="#fdf3d8" transform="rotate(-4 110 180)"/>
      <path d="M76 168 L144 162 M76 184 L128 179" stroke="#dc2626" stroke-width="4.4" stroke-linecap="round"/>`);
    case 'wraith': return body(`
      <path d="M110 18 C60 18 42 72 52 128 L34 222 L62 202 L82 230 L100 204 L118 232 L136 204 L156 228 L186 220 L168 128 C178 72 160 18 110 18Z" fill="url(#${b})" opacity=".95"/>
      <path d="M110 18 C60 18 42 72 52 128 L44 196 Q70 132 76 76 Q82 34 110 18Z" fill="#fff" opacity=".1"/>
      <ellipse cx="110" cy="84" rx="36" ry="44" fill="#140b24"/>
      ${eyes(94, 126, 80, 7.5, '#c4b5fd')}
      <path d="M92 116 Q110 106 128 116 Q118 130 110 128 Q102 130 92 116Z" fill="#c4b5fd" opacity=".9"/>
      <path d="M66 156 Q110 142 154 156 M72 180 Q110 167 148 180" stroke="#c4b5fd" stroke-width="4" fill="none" opacity=".6"/>
      <g transform="rotate(-7 110 196)"><rect x="72" y="176" width="76" height="40" rx="5" fill="#fdf3d8"/>
      <line x1="82" y1="190" x2="138" y2="190" stroke="#7c3aed" stroke-width="4"/>
      <line x1="82" y1="202" x2="124" y2="202" stroke="#a98a54" stroke-width="3.6"/></g>
      <path d="M52 128 Q18 142 14 180 M168 128 Q202 142 206 180" stroke="hsl(${hue} 55% 36%)" stroke-width="12" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="56" r="4" fill="#c4b5fd"/><circle cx="182" cy="70" r="3.2" fill="#c4b5fd"/><circle cx="164" cy="34" r="2.6" fill="#e9d5ff"/>`);
    case 'dragon': return body(`
      <path d="M96 108 Q28 44 8 96 Q34 104 30 132 Q58 124 66 150 Q84 132 96 138Z" fill="hsl(${hue} 72% 46%)"/>
      <path d="M124 108 Q192 44 212 96 Q186 104 190 132 Q162 124 154 150 Q136 132 124 138Z" fill="hsl(${hue} 72% 40%)"/>
      <path d="M96 108 Q44 66 24 96 M124 108 Q176 66 196 96" stroke="hsl(${hue} 80% 68%)" stroke-width="4" fill="none" opacity=".8"/>
      <path d="M110 84 Q142 88 146 140 Q150 196 128 226 L92 226 Q70 196 74 140 Q78 88 110 84Z" fill="url(#${b})"/>
      <path d="M88 140 Q110 150 132 140 M86 168 Q110 178 134 168 M90 196 Q110 205 130 196" stroke="#fdf3d8" stroke-width="5" fill="none" opacity=".65"/>
      <path d="M110 84 L88 34 Q110 18 132 34Z" fill="url(#${b})"/>
      <path d="M88 40 L66 12 L96 26 M132 40 L154 12 L124 26" fill="#fdf3d8"/>
      ${eyes(97, 123, 58, 6.5, '#ffb347')}
      <path d="M92 76 Q110 68 128 76 Q120 88 110 86 Q100 88 92 76Z" fill="#2b0d06"/>
      <path d="M98 75 L103 84 L108 75 M114 75 L119 84 L124 75" fill="#fdf3d8"/>
      <ellipse cx="110" cy="98" rx="17" ry="11" fill="#ffb347" opacity=".5"/>
      <path d="M74 150 Q44 164 40 196 M146 150 Q176 164 180 196" stroke="hsl(${hue} 60% 32%)" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M128 220 Q176 228 196 206 L182 238 Q150 240 128 230Z" fill="hsl(${hue} 65% 38%)"/>
      <circle cx="58" cy="70" r="3.4" fill="#ffb347"/><circle cx="168" cy="58" r="2.8" fill="#ffd9a0"/>`);
    case 'spider': return body(`
      <g stroke="hsl(${hue} 45% 26%)" stroke-width="10" fill="none" stroke-linecap="round">
        <path d="M72 108 Q28 84 14 36"/><path d="M66 132 Q16 124 4 84"/>
        <path d="M66 158 Q18 168 8 208"/><path d="M76 182 Q44 214 48 238"/>
        <path d="M148 108 Q192 84 206 36"/><path d="M154 132 Q204 124 216 84"/>
        <path d="M154 158 Q202 168 212 208"/><path d="M144 182 Q176 214 172 238"/>
      </g>
      <ellipse cx="110" cy="162" rx="56" ry="62" fill="url(#${b})"/>
      <path d="M74 132 Q110 148 146 132 M70 166 Q110 182 150 166" stroke="#fdf3d8" stroke-width="4.4" fill="none" opacity=".5"/>
      <circle cx="110" cy="160" r="17" fill="#fdf3d8" opacity=".92"/>
      <path d="M98 160 L110 148 L122 160 L110 172Z" fill="hsl(${hue} 65% 40%)"/>
      <circle cx="110" cy="96" r="34" fill="url(#${b})"/>
      ${eyes(96, 124, 92, 7, '#f0abfc')}
      <circle cx="84" cy="106" r="4.4" fill="#f0abfc"/><circle cx="136" cy="106" r="4.4" fill="#f0abfc"/>
      <path d="M94 118 L100 134 L108 120 M112 120 L120 134 L126 118" fill="#fdf3d8"/>
      <path d="M84 66 Q110 52 136 66" stroke="#f0b64f" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="110" cy="56" r="6" fill="#e5484d" stroke="#f0b64f" stroke-width="2.4"/>`);
    case 'redaction': return body(`
      <g opacity=".9">
        <rect x="8" y="52" width="46" height="60" rx="4" fill="#f3e7cf" transform="rotate(-18 31 82)"/>
        <rect x="168" y="40" width="42" height="56" rx="4" fill="#e7d9ba" transform="rotate(15 189 68)"/>
        <rect x="16" y="150" width="38" height="50" rx="4" fill="#d9c9a3" transform="rotate(12 35 175)"/>
        <rect x="172" y="142" width="40" height="52" rx="4" fill="#f3e7cf" transform="rotate(-11 192 168)"/>
        <rect x="14" y="74" width="34" height="9" fill="#050508" transform="rotate(-18 31 78)"/>
        <rect x="174" y="62" width="30" height="8" fill="#050508" transform="rotate(15 189 66)"/>
      </g>
      <path d="M110 14 C52 14 34 74 44 134 L26 232 Q110 248 194 232 L176 134 C186 74 168 14 110 14Z" fill="#0d0d12"/>
      <path d="M110 14 C52 14 34 74 44 134 L34 204 Q64 140 70 80 Q76 30 110 14Z" fill="#ffffff" opacity=".08"/>
      <ellipse cx="110" cy="88" rx="40" ry="48" fill="#f3e7cf"/>
      <rect x="64" y="66" width="92" height="17" rx="3" fill="#050508" transform="rotate(-3 110 74)"/>
      <rect x="74" y="104" width="72" height="14" rx="3" fill="#050508" transform="rotate(2 110 111)"/>
      <circle cx="92" cy="74" r="4.6" fill="#ff3b30"/><circle cx="128" cy="72" r="4.6" fill="#ff3b30"/>
      <circle cx="92" cy="74" r="10" fill="#ff3b30" opacity=".25"/><circle cx="128" cy="72" r="10" fill="#ff3b30" opacity=".25"/>
      <path d="M58 160 L162 148 L164 168 L60 180Z" fill="#050508"/>
      <path d="M66 196 L154 188 L156 204 L68 212Z" fill="#050508" opacity=".9"/>
      <path d="M44 134 Q6 150 12 196 Q16 224 42 216Z M176 134 Q214 150 208 196 Q204 224 178 216Z" fill="#12121a"/>
      <path d="M84 34 Q110 18 136 34 L128 12 L110 26 L92 12Z" fill="#1c1c28"/>
      <circle cx="110" cy="138" r="9" fill="#e5484d"/><circle cx="110" cy="138" r="17" fill="#e5484d" opacity=".22"/>
      <path d="M40 232 Q110 218 180 232" stroke="#e5484d" stroke-width="4" fill="none" opacity=".8"/>`);
    default: return body(`<circle cx="110" cy="120" r="80" fill="url(#${b})"/>${eyes(84, 136, 112, 9)}`);
  }
}

// Small line-art glyphs for card art panels.
export function glyphSVG(icon, hue) {
  const c = `hsl(${hue} 78% 72%)`, d = `hsl(${hue} 65% 42%)`;
  const paths = {
    quill: `<path d="M52 8 Q78 34 58 78 Q44 44 44 22Z" fill="${c}"/><path d="M52 12 Q62 44 54 76" stroke="${d}" stroke-width="3.4" fill="none"/><path d="M56 78 L62 92 L46 84Z" fill="#f59e0b"/>`,
    flame: `<path d="M50 6 Q66 30 62 52 Q78 40 76 62 Q74 88 50 90 Q26 88 24 62 Q22 40 38 52 Q34 28 50 6Z" fill="${c}"/><path d="M50 44 Q60 58 56 72 Q50 82 42 72 Q38 56 50 44Z" fill="#fff7d6"/>`,
    shield: `<path d="M50 8 L82 20 L82 50 Q82 78 50 92 Q18 78 18 50 L18 20Z" fill="${c}"/><path d="M50 18 L72 26 L72 50 Q72 70 50 82 Q28 70 28 50 L28 26Z" fill="${d}"/><path d="M50 30 L58 48 L50 66 L42 48Z" fill="#fdf3d8"/>`,
    book: `<path d="M50 24 Q34 12 16 16 L16 80 Q34 76 50 88 Q66 76 84 80 L84 16 Q66 12 50 24Z" fill="${c}"/><path d="M50 24 L50 88" stroke="${d}" stroke-width="4"/><path d="M24 30 Q36 27 44 33 M24 44 Q36 41 44 47 M56 33 Q64 27 76 30 M56 47 Q64 41 76 44" stroke="${d}" stroke-width="3.4" fill="none"/>`,
    eye: `<path d="M8 50 Q50 12 92 50 Q50 88 8 50Z" fill="${c}"/><circle cx="50" cy="50" r="17" fill="${d}"/><circle cx="50" cy="50" r="7" fill="#160a12"/><circle cx="56" cy="44" r="3" fill="#fff"/>`,
    star: `<path d="M50 6 L60 38 L94 38 L66 58 L76 92 L50 71 L24 92 L34 58 L6 38 L40 38Z" fill="${c}"/>`,
    moon: `<path d="M66 8 Q30 26 30 52 Q30 80 66 92 Q40 92 24 70 Q10 50 22 28 Q36 8 66 8Z" fill="${c}"/><circle cx="74" cy="30" r="5" fill="#fdf3d8"/><circle cx="84" cy="52" r="3.6" fill="#fdf3d8"/>`,
    sun: `<circle cx="50" cy="50" r="22" fill="${c}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="${50 + 30 * Math.cos(a * Math.PI / 180)}" y1="${50 + 30 * Math.sin(a * Math.PI / 180)}" x2="${50 + 42 * Math.cos(a * Math.PI / 180)}" y2="${50 + 42 * Math.sin(a * Math.PI / 180)}" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`).join('')}`,
    key: `<circle cx="34" cy="34" r="19" fill="none" stroke="${c}" stroke-width="9"/><path d="M48 48 L84 84 M70 70 L84 58 M80 80 L92 68" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`,
    scroll: `<rect x="24" y="16" width="52" height="68" rx="7" fill="${c}"/><ellipse cx="24" cy="50" rx="9" ry="34" fill="${d}"/><ellipse cx="76" cy="50" rx="9" ry="34" fill="${d}"/><path d="M36 34 L64 34 M36 48 L64 48 M36 62 L56 62" stroke="#431407" stroke-width="4" stroke-linecap="round"/>`,
    ink: `<path d="M32 38 L68 38 L76 88 Q50 96 24 88Z" fill="${c}"/><rect x="38" y="24" width="24" height="14" rx="4" fill="${d}"/><ellipse cx="50" cy="64" rx="13" ry="10" fill="#160a12" opacity=".65"/>`,
    feather: `<path d="M72 8 Q84 46 40 82 Q30 44 72 8Z" fill="${c}"/><path d="M72 12 Q52 48 30 88" stroke="${d}" stroke-width="3.6" fill="none"/>`,
    candle: `<rect x="36" y="42" width="28" height="48" rx="5" fill="#fdf3d8"/><path d="M36 54 Q46 64 50 52 Q56 66 64 54 L64 42 L36 42Z" fill="#f3dfae"/><ellipse cx="50" cy="26" rx="10" ry="17" fill="${c}"/><ellipse cx="50" cy="31" rx="4.6" ry="9" fill="#fff7d6"/>`,
    chain: `<rect x="12" y="34" width="42" height="30" rx="15" fill="none" stroke="${c}" stroke-width="8"/><rect x="46" y="34" width="42" height="30" rx="15" fill="none" stroke="${d}" stroke-width="8"/>`,
    gem: `<path d="M28 18 L72 18 L88 42 L50 88 L12 42Z" fill="${c}"/><path d="M12 42 L88 42 M28 18 L40 42 L50 88 L60 42 L72 18" stroke="${d}" stroke-width="3.4" fill="none"/>`,
    sword: `<path d="M72 8 L86 8 L86 22 L44 64 L34 54Z" fill="${c}"/><path d="M28 52 L48 72" stroke="#f0b64f" stroke-width="8" stroke-linecap="round"/><path d="M34 66 L16 84" stroke="${d}" stroke-width="9" stroke-linecap="round"/><circle cx="14" cy="86" r="6" fill="#f0b64f"/>`,
    heart: `<path d="M50 88 Q12 60 14 32 Q16 12 34 12 Q46 12 50 24 Q54 12 66 12 Q84 12 86 32 Q88 60 50 88Z" fill="${c}"/><path d="M28 34 Q34 24 44 26" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`,
    wind: `<path d="M12 34 Q52 26 66 36 Q78 44 68 54 Q58 62 50 52 M8 58 Q44 50 78 60 Q92 66 84 78 Q76 88 66 78" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    clock: `<circle cx="50" cy="54" r="36" fill="${c}"/><circle cx="50" cy="54" r="29" fill="#fdf3d8"/><path d="M50 54 L50 34 M50 54 L66 62" stroke="#431407" stroke-width="5" stroke-linecap="round"/><path d="M36 12 L64 12" stroke="${d}" stroke-width="8" stroke-linecap="round"/>`,
    leaf: `<path d="M84 14 Q84 70 34 84 Q16 40 84 14Z" fill="${c}"/><path d="M78 22 Q50 52 22 90" stroke="${d}" stroke-width="4" fill="none"/>`,
    bell: `<path d="M50 14 Q74 22 74 52 L82 72 L18 72 L26 52 Q26 22 50 14Z" fill="${c}"/><circle cx="50" cy="82" r="8" fill="${d}"/><circle cx="50" cy="10" r="6" fill="${d}"/>`,
    coin: `<circle cx="50" cy="50" r="38" fill="${c}"/><circle cx="50" cy="50" r="29" fill="none" stroke="${d}" stroke-width="4" stroke-dasharray="4 6"/><text x="50" y="63" text-anchor="middle" font-size="34" font-weight="900" fill="${d}" font-family="Georgia,serif">G</text>`,
    page: `<path d="M26 10 L62 10 L80 30 L80 90 L26 90Z" fill="${c}"/><path d="M62 10 L62 30 L80 30" fill="${d}"/><path d="M36 46 L70 46 M36 60 L70 60 M36 74 L58 74" stroke="#431407" stroke-width="4" stroke-linecap="round"/>`,
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${paths[icon] || paths.star}</svg>`;
}

export function cardArtPanel(card) {
  const h = card.hue;
  // Layered mini-scene behind the glyph: sunburst rays, a shelf silhouette
  // along the bottom, and drifting sparks — every card reads as a place.
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 + (h % 30)) * Math.PI / 180;
    return `<line x1="50" y1="56" x2="${50 + 72 * Math.cos(a)}" y2="${56 + 72 * Math.sin(a)}" stroke="hsl(${h} 90% 74%)" stroke-width="5" opacity=".16"/>`;
  }).join('');
  const sparks = [[16, 20], [84, 16], [24, 74], [78, 80], [50, 10]].map(([x, y], i) =>
    `<circle cx="${x}" cy="${y}" r="${1.8 + (i % 3)}" fill="#ffd9a0" opacity=".85"/>`).join('');
  return `<div class="art-panel" style="background:
    radial-gradient(circle at 50% 118%, hsl(${h} 85% 58% / .85), transparent 62%),
    radial-gradient(circle at 18% 8%, hsl(${(h + 40) % 360} 80% 66% / .5), transparent 55%),
    linear-gradient(160deg, hsl(${h} 52% 30%), hsl(${(h + 24) % 360} 58% 15%))">
    <svg class="art-scene" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${rays}
      <path d="M0 100 L0 88 L14 88 L14 78 L26 78 L26 90 L40 90 L40 82 L54 82 L54 92 L68 92 L68 80 L82 80 L82 90 L100 90 L100 100Z" fill="rgba(10,5,2,.55)"/>
      ${sparks}
    </svg>
    ${glyphSVG(card.icon, h)}
  </div>`;
}
