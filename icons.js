// Picture icons for picklists. 48x48 line drawings, coloured by currentColor.
// Keys: field id -> option value -> SVG inner markup.
{
const leaf = d => `<path d="${d}" fill="var(--leaf)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>`;
const mid = (y1 = 6, y2 = 42) => `<path d="M24 ${y1}V${y2}" stroke="currentColor" stroke-width="1.5"/>`;
const stem = '<path d="M24 4V44" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>';
const sm = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r / 2.2}" fill="var(--leaf)" stroke="currentColor" stroke-width="1.6"/>`;
const smr = (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.2" transform="rotate(${a} ${x} ${y})" fill="var(--leaf)" stroke="currentColor" stroke-width="1.6"/>`;
const flower = (x, y, r = 4) => `<g fill="var(--petal)" stroke="currentColor" stroke-width="1.2">${[0, 72, 144, 216, 288].map(a => `<circle cx="${x + r * Math.cos(a * Math.PI / 180)}" cy="${y + r * Math.sin(a * Math.PI / 180)}" r="${r * 0.7}"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#e8b62a"/>`;
const ground = '<path d="M4 44H44" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e8b62a"/>` + [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `<path d="M${x + c * (r + 3)} ${y + s * (r + 3)}L${x + c * (r + 7)} ${y + s * (r + 7)}" stroke="#e8b62a" stroke-width="2.5" stroke-linecap="round"/>`; }).join('');
const tree = (x, y, s = 1) => `<path d="M${x} ${y}v${-10 * s}" stroke="currentColor" stroke-width="${2.5 * s}"/><circle cx="${x}" cy="${y - 16 * s}" r="${8 * s}" fill="var(--leaf)" stroke="currentColor" stroke-width="1.6"/>`;
const tuft = (x, y) => `<path d="M${x - 4} ${y}l2-8M${x} ${y}v-10M${x + 4} ${y}l-2-8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;

window.ICONS = {
  leafShape: {
    ovate: leaf('M24 44C10 40 9 22 16 13C19 8 22 5 24 4C26 5 29 8 32 13C39 22 38 40 24 44Z') + mid(),
    lanceolate: leaf('M24 4C31 14 32 32 24 44C16 32 17 14 24 4Z') + mid(),
    deltoid: leaf('M24 4L42 40Q24 46 6 40Z') + mid(),
    linear: leaf('M24 3C27 14 27 34 24 45C21 34 21 14 24 3Z') + mid(4, 44),
    elliptic: leaf('M24 4C36 10 36 38 24 44C12 38 12 10 24 4Z') + mid(),
    lobed: leaf('M24 44L20 36L10 36L16 28L7 22L17 19L13 9L22 14L24 4L26 14L35 9L31 19L41 22L32 28L38 36L28 36Z') + mid(),
    cordate: leaf('M24 44C14 36 4 24 8 14C11 7 20 7 24 14C28 7 37 7 40 14C44 24 34 36 24 44Z') + mid(14, 44)
  },
  leafMargin: {
    entire: leaf('M4 30C14 18 34 18 44 30Z'),
    serrate: leaf('M4 30L8 26L9 24L13 22L14 20L18 19L19 17L24 17L25 15L29 17L30 17L34 19L35 20L39 22L40 24L44 30Z'),
    crenate: leaf('M4 30Q6 24 10 24Q11 20 16 20Q18 16 22 17Q25 14 28 17Q32 16 33 20Q38 20 38 24Q42 24 44 30Z'),
    spiny: leaf('M4 30L9 23L6 21L14 20L13 15L20 17L24 10L28 17L35 15L34 20L42 21L39 23L44 30Z'),
    lobed: leaf('M4 30Q6 18 13 22Q14 12 22 17Q26 8 30 18Q38 13 37 23Q44 21 44 30Z')
  },
  leafArrangement: {
    alternate: stem + smr(31, 12, -25) + smr(17, 22, 25) + smr(31, 32, -25),
    opposite: stem + smr(16, 14, 20) + smr(32, 14, -20) + smr(16, 30, 20) + smr(32, 30, -20),
    whorled: stem + smr(15, 22, 15) + smr(33, 22, -15) + smr(24, 17, 90) + smr(19, 27, 40) + smr(29, 27, -40),
    rosette: ground + [0, 40, 80, 100, 140, 180].map(a => smr(24 + 11 * Math.cos(-a * Math.PI / 180), 38 - 9 * Math.sin(a * Math.PI / 180), -a)).join('')
  },
  leafType: {
    simple: leaf('M24 4C36 12 36 34 24 42C12 34 12 12 24 4Z') + mid(4, 46),
    pinnate: mid(4, 46).replace('1.5', '2') + [9, 17, 25, 33].map(y => smr(16, y, 15) + smr(32, y, -15)).join('') + smr(24, 4, 90),
    bipinnate: mid(4, 46).replace('1.5', '2') + [12, 26].map(y => `<path d="M24 ${y}L8 ${y - 4}M24 ${y}L40 ${y - 4}" stroke="currentColor" stroke-width="1.5"/>` + [10, 15, 20].map(x => `<circle cx="${x}" cy="${y - 4 + (x - 8) / 4 + 2}" r="2" fill="var(--leaf)" stroke="currentColor"/><circle cx="${48 - x}" cy="${y - 4 + (x - 8) / 4 + 2}" r="2" fill="var(--leaf)" stroke="currentColor"/>`).join('')).join(''),
    palmate: '<path d="M24 46V28" stroke="currentColor" stroke-width="2"/>' + [-60, -30, 0, 30, 60].map(a => `<ellipse cx="24" cy="15" rx="4" ry="11" transform="rotate(${a} 24 28)" fill="var(--leaf)" stroke="currentColor" stroke-width="1.5"/>`).join(''),
    trifoliate: '<path d="M24 46V26" stroke="currentColor" stroke-width="2"/>' + [-55, 0, 55].map(a => `<ellipse cx="24" cy="14" rx="6" ry="11" transform="rotate(${a} 24 26)" fill="var(--leaf)" stroke="currentColor" stroke-width="1.5"/>`).join('')
  },
  habit: {
    herb: ground + tuft(16, 44) + '<path d="M28 44V24" stroke="currentColor" stroke-width="2"/>' + smr(23, 32, 30) + smr(33, 28, -30) + flower(28, 20, 4),
    shrub: ground + '<path d="M24 44V34M24 38L16 30M24 38L32 30" stroke="currentColor" stroke-width="2.5"/><path d="M6 32C4 20 14 12 24 14C34 12 44 20 42 32Z" fill="var(--leaf)" stroke="currentColor" stroke-width="1.8"/>',
    climber: ground + '<path d="M12 44V6" stroke="currentColor" stroke-width="3"/><path d="M12 42C24 38 0 32 12 28C24 24 0 18 12 14C22 10 6 6 14 4" fill="none" stroke="var(--pri)" stroke-width="2.2"/>' + smr(20, 36, -20) + smr(20, 22, -20) + smr(4, 30, 20) + flower(32, 20, 3),
    tree: ground + tree(24, 44, 1.6)
  },
  lifeStage: {
    seedling: ground + '<path d="M24 44V30" stroke="currentColor" stroke-width="2"/>' + smr(18, 28, 20) + smr(30, 28, -20),
    vegetative: ground + '<path d="M24 44V12" stroke="currentColor" stroke-width="2"/>' + smr(17, 36, 20) + smr(31, 30, -20) + smr(17, 24, 20) + smr(31, 18, -20),
    flowering: ground + '<path d="M24 44V14" stroke="currentColor" stroke-width="2"/>' + smr(17, 36, 20) + smr(31, 28, -20) + flower(24, 11, 5),
    fruiting: ground + '<path d="M24 44V12M24 18L33 13M24 24L15 19" stroke="currentColor" stroke-width="2"/>' + smr(31, 32, -20) + '<g fill="#b3261e" stroke="currentColor" stroke-width="1.2"><circle cx="24" cy="9" r="4"/><circle cx="35" cy="12" r="3.5"/><circle cx="13" cy="18" r="3.5"/></g>',
    senescent: ground + '<path d="M24 44V16L30 10" fill="none" stroke="#8a6b3a" stroke-width="2"/><ellipse cx="17" cy="32" rx="7" ry="3" transform="rotate(50 17 32)" fill="#c9a25b" stroke="#8a6b3a"/><ellipse cx="32" cy="38" rx="7" ry="3" transform="rotate(-10 32 38)" fill="#c9a25b" stroke="#8a6b3a"/>'
  },
  habitat: {
    crop_field: '<path d="M4 44H44M4 36H44" stroke="currentColor" stroke-width="2"/>' + [8, 16, 24, 32, 40].map(x => tuft(x, 34) + tuft(x, 44)).join('') + sun(38, 10, 4),
    fallow: ground + '<path d="M4 38H44" stroke="#8a6b3a" stroke-width="2" stroke-dasharray="3 4"/>' + tuft(12, 44) + tuft(34, 38),
    orchard: ground + tree(12, 44, 0.9) + tree(26, 44, 0.9) + tree(40, 44, 0.9) + '<g fill="#b3261e"><circle cx="9" cy="28" r="1.8"/><circle cx="29" cy="30" r="1.8"/><circle cx="38" cy="27" r="1.8"/></g>',
    grassland: ground + [6, 13, 20, 27, 34, 41].map(x => tuft(x, 44)).join('') + '<path d="M4 26Q16 18 28 24T44 22" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    forest_edge: ground + tree(8, 44, 1.1) + tree(19, 44, 1.2) + tuft(32, 44) + tuft(40, 44),
    forest_interior: ground + tree(8, 44, 1) + tree(20, 44, 1.3) + tree(34, 44, 1.1) + tree(44, 44, 0.9),
    roadside: '<path d="M14 44L22 10H26L34 44Z" fill="#9a9a9a" stroke="currentColor" stroke-width="1.5"/><path d="M24 14V18M24 24V30M24 36V42" stroke="#fff" stroke-width="2"/>' + tuft(7, 44) + tuft(41, 44),
    riverbank: '<path d="M4 30Q14 26 24 30T44 30V44H4Z" fill="#7fb3e0" stroke="currentColor" stroke-width="1.5"/><path d="M8 36Q14 34 20 36M26 40Q32 38 38 40" stroke="#fff" stroke-width="1.5" fill="none"/>' + tuft(10, 28) + tuft(36, 28),
    wasteland: ground + '<g fill="#bdb6a6" stroke="currentColor" stroke-width="1.2"><path d="M8 44L12 36L18 44Z"/><path d="M28 44L33 34L40 44Z"/></g>' + tuft(22, 44),
    settlement: ground + '<path d="M8 44V28L18 20L28 28V44Z" fill="var(--card)" stroke="currentColor" stroke-width="2"/><path d="M15 44V35H21V44" stroke="currentColor" stroke-width="1.6" fill="none"/>' + tree(38, 44, 0.9)
  },
  light: {
    full_sun: sun(24, 24, 9),
    partial: sun(18, 18, 7) + '<path d="M14 40H38C44 40 44 30 37 30C36 22 24 22 23 30C15 29 12 40 14 40Z" fill="var(--card)" stroke="currentColor" stroke-width="2"/>',
    shade: tree(24, 46, 1.7) + '<path d="M8 44H40" stroke="currentColor" stroke-width="5" opacity=".35"/>'
  }
};
window.iconSvg = (field, value) => {
  const g = ICONS[field] && ICONS[field][value];
  return g ? `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${g}</svg>` : '';
};
}
