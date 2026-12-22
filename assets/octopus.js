const OL = "#0B0F24"; // outline ink

// sunburst rays around a point
function burst(cx, cy, n, r, c1, c2, rot = 0) {
  let s = `<rect width="800" height="800" fill="${c1}"/>`;
  for (let i = 0; i < n; i++) {
    const a1 = (i / n) * Math.PI * 2 + rot, a2 = ((i + 0.5) / n) * Math.PI * 2 + rot;
    s += `<path d="M${cx} ${cy} L${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r} L${cx + Math.cos(a2) * r} ${cy + Math.sin(a2) * r} Z" fill="${c2}"/>`;
  }
  return s;
}
// a thick tentacle: outline then fill, suction cups along it
function tentacle(d, w, fill, cups = []) {
  let s = `<path d="${d}" fill="none" stroke="${OL}" stroke-width="${w + 16}" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const [x, y, r] of cups) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#C9A8F0" stroke="${OL}" stroke-width="4"/>`;
  return s;
}
function coin(cx, cy, r, label = "S", rot = 0) {
  return `<g transform="translate(${cx} ${cy}) rotate(${rot})">
    <ellipse cx="10" cy="12" rx="${r}" ry="${r}" fill="${OL}"/>
    <circle r="${r}" fill="#B9852A" stroke="${OL}" stroke-width="12"/>
    <circle r="${r * 0.86}" fill="#F7CF55"/>
    <circle r="${r * 0.68}" fill="none" stroke="#C9962E" stroke-width="${r * 0.07}"/>
    <path d="M${-r * 0.62} ${-r * 0.3} A${r * 0.68} ${r * 0.68} 0 0 1 ${-r * 0.1} ${-r * 0.68}" fill="none" stroke="#FFF6D6" stroke-width="${r * 0.08}" stroke-linecap="round"/>
    <text y="${r * 0.36}" text-anchor="middle" font-family="Marcellus" font-size="${r * 1.05}" fill="${OL}" stroke="${OL}" stroke-width="${r * 0.04}">${label}</text>
  </g>`;
}
const bubbles = (list) => list.map(([x, y, r]) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#E8FFFC" fill-opacity=".25" stroke="${OL}" stroke-width="5"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.25}" fill="#fff"/>`).join("");
const splat = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}">
  <path d="M0 -60 C30 -62 40 -30 62 -34 C90 -38 88 0 64 10 C48 18 70 48 40 58 C14 66 8 40 -14 50 C-44 64 -66 40 -54 16 C-46 0 -78 -14 -60 -36 C-44 -56 -24 -58 0 -60 Z"/>
  <circle cx="86" cy="-50" r="10"/><circle cx="-80" cy="44" r="13"/><circle cx="70" cy="62" r="7"/></g>`;



function octopus(blink = false) {
  let svg = "";
  // ---------------------------------------------------------------- A: octopus mascot
  const P = "#7A45C2", PD = "#55308F", PL = "#9C6BE0";
  // back tentacles
  svg += tentacle("M360 470 C345 560 360 650 410 720 C430 748 470 740 462 712", 62, PD);
  svg += tentacle("M445 470 C470 550 500 620 560 650 C590 664 612 640 594 622", 62, PD);
  // outer tentacles
  svg += tentacle("M250 420 C165 455 112 548 150 615 C175 660 236 650 230 610 C226 585 196 590 200 605", 66, P,
    [[150, 560, 10], [158, 600, 9], [118, 520, 9]]);
  svg += tentacle("M552 420 C640 455 690 548 652 615 C627 660 566 650 572 610 C576 585 606 590 602 605", 66, P,
    [[652, 560, 10], [645, 600, 9], [684, 520, 9]]);
  // coin held low
  svg += coin(400, 606, 118, "S", -6);
  // front tentacles wrapping the coin
  svg += tentacle("M300 452 C246 520 244 604 282 664 C300 694 340 712 366 696", 56, P, [[262, 560, 9], [266, 612, 9], [300, 680, 8]]);
  svg += tentacle("M500 452 C554 520 556 604 518 664 C500 694 460 712 434 696", 56, P, [[538, 560, 9], [534, 612, 9], [500, 680, 8]]);
  // mantle
  svg += `<path d="M400 108 C548 108 622 226 612 344 C604 432 528 484 400 484 C272 484 196 432 188 344 C178 226 252 108 400 108 Z" fill="${P}" stroke="${OL}" stroke-width="16"/>`;
  svg += `<path d="M560 200 C600 260 606 330 590 380 C570 430 520 460 470 470 C540 430 575 330 560 200 Z" fill="${PD}" opacity=".7"/>`;
  svg += `<ellipse cx="318" cy="200" rx="58" ry="30" fill="${PL}" transform="rotate(-28 318 200)"/><ellipse cx="290" cy="234" rx="14" ry="9" fill="#E8D6FF" transform="rotate(-28 290 234)"/>`;
  // spots
  svg += `<circle cx="452" cy="170" r="14" fill="${PD}"/><circle cx="492" cy="204" r="9" fill="${PD}"/><circle cx="246" cy="300" r="10" fill="${PD}"/>`;
  // eyes, looking at you with a smirk
  for (const [ex, px] of (blink ? [] : [[330, 340], [470, 480]])) {
    svg += `<ellipse cx="${ex}" cy="352" rx="54" ry="58" fill="#fff" stroke="${OL}" stroke-width="12"/>`;
    svg += `<circle cx="${px}" cy="362" r="30" fill="${OL}"/><circle cx="${px - 10}" cy="350" r="10" fill="#fff"/><circle cx="${px + 10}" cy="374" r="4" fill="#fff"/>`;
  }
  if (blink) for (const ex of [330, 470]) svg += `<path d="M${ex - 50} 360 Q${ex} 392 ${ex + 50} 360" fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"/>`;
  // lids at a cocky angle
  svg += `<path d="M272 318 Q330 286 388 312 L388 296 Q330 268 272 300 Z" fill="${P}" stroke="${OL}" stroke-width="10" stroke-linejoin="round"/>`;
  svg += `<path d="M412 312 Q470 286 528 318 L528 300 Q470 268 412 296 Z" fill="${P}" stroke="${OL}" stroke-width="10" stroke-linejoin="round"/>`;
  svg += `<path d="M268 296 L384 318" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M416 318 L532 290" stroke="${OL}" stroke-width="14" stroke-linecap="round"/>`;
  // smirk and blush
  svg += `<path d="M358 432 Q404 460 452 424" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M446 418 L458 432" stroke="${OL}" stroke-width="10" stroke-linecap="round"/>`;
  svg += `<ellipse cx="266" cy="420" rx="26" ry="14" fill="#F28AB4" opacity=".8"/><ellipse cx="534" cy="420" rx="26" ry="14" fill="#F28AB4" opacity=".8"/>`;

  return svg;
}

