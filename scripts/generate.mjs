// Draws every SVG in assets/ for the profile README.
// Run: GITHUB_TOKEN=... node scripts/generate.mjs
import { writeFileSync } from "node:fs";

const LOGIN = "Leonfarhan";
const OUT = new URL("../assets/", import.meta.url);

const C = {
  card: "#161b22", line: "#2a313c", text: "#f0f6fc", body: "#c9d1d9", muted: "#8b949e",
  green: "#3fb950", heat: ["#20262f", "#0e4429", "#006d32", "#26a641", "#39d353"],
};
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";

// ---------- drawing helpers ----------

// 5x7 bitmap font, one hex byte per row.
const FONT = Object.fromEntries(`
A 0E11111F111111|B 1E11111E11111E|C 0E11101010110E|D 1E11111111111E|E 1F10101E10101F|F 1F10101E101010
G 0E11101711110F|H 1111111F111111|I 0E04040404040E|J 0702020202120C|K 11121418141211|L 1010101010101F
M 111B1515111111|N 11191513111111|O 0E11111111110E|P 1E11111E101010|Q 0E11111115120D|R 1E11111E141211
S 0F10100E01011E|T 1F040404040404|U 1111111111110E|V 11111111110A04|W 11111115151B11|X 11110A040A1111
Y 11110A04040404|Z 1F01020408101F|0 0E11131519110E|1 040C040404040E|2 0E11010204081F|3 1F02040201110E
4 02060A121F0202|5 1F101E0101110E|6 0608101E11110E|7 1F010204080808|8 0E11110E11110E|9 0E11110F01020C
> 10080402040810|, 00000000040408
`.trim().split(/[\n|]/).map((g) => [g[0], g.slice(2).match(/../g).map((h) => parseInt(h, 16))]));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const text = (x, y, s, size, fill, font = SANS, extra = "") =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;

const pixelWidth = (s, size) => (s.length * 6 - 1) * size;
function pixelText(s, x, y, size, fill) {
  let d = "";
  [...s].forEach((ch, i) => FONT[ch]?.forEach((row, r) => {
    for (let c = 0; c < 5; c++) {
      if (row & (16 >> c)) d += `M${x + (i * 6 + c) * size} ${y + r * size}h${size}v${size}h-${size}z`;
    }
  }));
  return `<path d="${d}" fill="${fill}" shape-rendering="crispEdges"/>`;
}

// Rows of characters become rects; "." is transparent, other characters index the palette.
// attrs(char, col, row) may return extra attributes for one rect, such as a class to animate.
function sprite(rows, palette, x, y, size = 1, attrs = () => "") {
  let out = "";
  rows.forEach((row, r) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      out += rect(x + run.index * size, y + r * size, run[0].length * size, size, palette[run[1]], attrs(run[1], run.index, r));
    }
  });
  return `<g shape-rendering="crispEdges">${out}</g>`;
}

function wrap(s, max) {
  const lines = [""];
  for (const word of s.split(" ")) {
    const last = lines.at(-1);
    if (last && last.length + 1 + word.length > max) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines;
}

const late = (seconds) => `style="animation-delay:${seconds.toFixed(2)}s"`;

// Shared by several images: the terminal cursor after a title, and eyelids that close for a moment.
const BASE_CSS = `
.cur{animation:cur 1.2s steps(1) infinite}@keyframes cur{50%{opacity:0}}
.lid{opacity:0;animation:lid 5s steps(1) infinite}@keyframes lid{94%{opacity:1}97%{opacity:0}}`;

const svg = (w, h, title, body, css = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(title)}</title>` +
  `<style>${(BASE_CSS + css).replace(/\n/g, "")}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`;
const card = (w, h) => `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="12" fill="${C.card}" stroke="${C.line}"/>`;
const cardTitle = (s) => pixelText(`> ${s}`, 32, 30, 2, C.green) + rect(36 + pixelWidth(`> ${s}`, 2), 30, 10, 14, C.green, `class="cur"`);

// ---------- hero room, drawn on a 210x110 grid of 4px pixels ----------

function room() {
  const g = [];
  g.push(rect(0, 0, 210, 110, "#1e2233"));
  for (let x = 0; x < 210; x += 16) g.push(rect(x, 0, 8, 85, "#212639"));
  g.push(rect(0, 85, 210, 2, "#5b3a26"), rect(0, 87, 210, 23, "#3b2a22"));
  [[92, 0], [98, 22], [104, 8]].forEach(([y, off]) => {
    for (let x = -off; x < 210; x += 46) g.push(rect(x, y, 44, 1, "#2f211b"));
  });

  // window: dusk behind a volcano
  g.push(rect(7, 9, 52, 42, "#11141b"));
  const sky = ["#3b3a75", "#5a4488", "#8a4f91", "#c0607f", "#e9826a", "#f6ab62"];
  sky.forEach((c, i) => g.push(rect(9, 11 + i * 6, 48, i === 5 ? 8 : 6, c)));
  g.push(sprite(["..yyyy..", ".yyyyyy.", "yyyyyyyy", "yyyyyyyy", "yyyyyyyy", "yyyyyyyy"], { y: "#ffe08a" }, 41, 31));
  g.push(`<clipPath id="win"><rect x="9" y="11" width="48" height="38"/></clipPath><g clip-path="url(#win)">`);
  g.push(`<g class="cloud">${sprite(["...wwwww....", ".wwwwwwwww..", "wwwwwwwwwwww"], { w: "#f3d9e4" }, 14, 17)}</g>`);
  for (let i = 0; i < 15; i++) g.push(rect(25 - i, 34 + i, 5 + i * 2, 1, "#2b2650"));
  g.push(rect(9, 45, 48, 4, "#1d1b3a"), "</g>");
  g.push(rect(32, 11, 2, 38, "#11141b"), rect(9, 29, 48, 2, "#11141b"), rect(5, 51, 56, 3, "#6d4a31"), rect(5, 53, 56, 1, "#543722"));

  // plant and floor lamp
  g.push(sprite([
    ".....gg.....", ".....ggggg..", ".gg..gggggg.", ".ggggGg.....", "..gggGg.....", ".....Ggggg..",
    ".....Gggggg.", "ggggggG.....", ".gggggG.....", ".....GG.....", ".....GG.....",
    ".rrrrrrrrrr.", ".RRRRRRRRRR.", "..rrrrrrrr..", "..rrrrrrrr..", "..rrrrrrrr..", "..rrrrrrrr..", "..rrrrrrrR..",
  ], { g: "#2ea043", G: "#1f7a33", r: "#a45a3c", R: "#7f4430" }, 18, 69));
  g.push(`<polygon points="61,41 73,41 80,87 54,87" fill="#ffd866" opacity=".07" class="glow"/>`);
  g.push(rect(66, 41, 2, 45, "#4a5160"), rect(62, 86, 10, 1, "#4a5160"), rect(61, 33, 12, 8, "#f2cc60"), rect(61, 39, 12, 2, "#d4a72c"));

  // name sign
  const signWidth = pixelWidth(LOGIN, 1);
  const signX = Math.round(119 - signWidth / 2);
  g.push(rect(signX - 5, 6, signWidth + 10, 15, "#11141b"), rect(signX - 4, 7, signWidth + 8, 13, "#f6ead7"));
  g.push(pixelText(LOGIN.toUpperCase(), signX, 10, 1, "#241a17"));

  // Indonesian flag in a frame
  g.push(rect(77, 28, 14, 10, "#11141b"), rect(78, 29, 12, 4, "#e5484d"), rect(78, 33, 12, 4, "#f0f6fc"));

  // desk
  g.push(rect(74, 68, 96, 4, "#7a5236"), rect(74, 72, 96, 2, "#543722"));
  g.push(rect(77, 74, 3, 13, "#543722"), rect(142, 74, 25, 13, "#65432c"));
  g.push(rect(144, 75, 21, 5, "#543722"), rect(144, 81, 21, 5, "#543722"), rect(153, 77, 3, 1, "#d4a72c"), rect(153, 83, 3, 1, "#d4a72c"));

  // monitor, keyboard, mug
  g.push(rect(98, 25, 62, 37, "#3b4252"), rect(100, 27, 58, 33, "#0b1622"));
  g.push(rect(125, 62, 8, 4, "#2c3240"), rect(118, 66, 22, 2, "#3b4252"));
  g.push(rect(92, 66, 20, 2, "#aab3c0"), rect(93, 66, 18, 1, "#d8dee9"));
  g.push(sprite(["mmmmm..", "mmmmmmm", "mmmmm.m", "mmmmmmm", "mmmmm.."], { m: "#e9dfcf" }, 162, 63));
  g.push(`<g class="steam">${rect(163, 58, 1, 3, "#8b949e")}${rect(165, 56, 1, 3, "#8b949e")}</g>`);

  // cat, typing
  const cat = { o: "#e8a04c", d: "#c47a2c", w: "#fbeedb", e: "#1b1f2a", p: "#e5707e" };
  g.push(`<g class="tail">${sprite(["oo...", "do...", ".oo..", ".ooo.", "..ooo"], cat, 72, 61)}</g>`);
  g.push(sprite([
    "......o....o..", "......oo..oo..", "......oooooo..", ".....oooooooo.", ".....ooeooeoo.", ".....ooooowpww",
    "......ooowwww.", "......oooooo..", "....oooooooo..", "...odooooooo..", "..oooooooowo..", "..oddooooowo..",
    ".ooooooooowo..", ".odddoooooo...", ".oooooooooo...", ".oooooooooo...", ".ooooooooooo..",
  ], cat, 75, 51));
  g.push(rect(82, 55, 1, 1, cat.o, `class="lid"`), rect(85, 55, 1, 1, cat.o, `class="lid"`));
  g.push(`<g class="paw">${rect(86, 62, 7, 2, cat.o)}${rect(93, 62, 2, 3, cat.w)}</g>`);
  g.push(`<g class="paw late">${rect(86, 63, 10, 2, cat.d)}${rect(96, 63, 2, 3, cat.w)}</g>`);

  // clock
  g.push(sprite([
    "....kkkkkk....", "..kkwwwwwwkk..", ".kwwwwwwwwwwk.", ".kwwwwwwwwwwk.", "kwwwwwkwwwwwwk", "kwwwwwkwwwwwwk", "kwwwwwkwwwwwwk",
    "kwwwwwkkkkwwwk", "kwwwwwwwwwwwwk", "kwwwwwwwwwwwwk", ".kwwwwwwwwwwk.", ".kwwwwwwwwwwk.", "..kkwwwwwwkk..", "....kkkkkk....",
  ], { k: "#11141b", w: "#f6ead7" }, 181, 5));
  g.push(rect(187.5, 7, 1, 2, "#e5484d", `class="second"`));

  // shelves: books for Go, TypeScript, JavaScript, React, NestJS, PostgreSQL, then a plush and a container ship
  g.push(rect(172, 38, 34, 2, "#6d4a31"), rect(172, 40, 34, 1, "#543722"), rect(172, 56, 34, 2, "#6d4a31"), rect(172, 58, 34, 1, "#543722"));
  [["#00add8", 5, 12], ["#3178c6", 5, 10], ["#f7df1e", 4, 13], ["#61dafb", 5, 11], ["#e0234e", 4, 12], ["#4169e1", 5, 10]].reduce((x, [c, w, h]) => {
    g.push(rect(x, 38 - h, w, h, c), rect(x, 40 - h, w, 1, "#00000055"));
    return x + w;
  }, 174);
  g.push(sprite([
    ".bb....bb.", ".bbbbbbbb.", "bbwwbbwwbb", "bbwkbbkwbb", "bbwwkkwwbb", "bbbbwwbbbb", "bbbbbbbbbb", "bbbbbbbbbb", ".bbbbbbbb.", ".nn....nn.",
  ], { b: "#5cc9e6", w: "#ffffff", k: "#11141b", n: "#e3c9a4" }, 176, 46));
  g.push(`<g class="lid" style="animation-delay:-2s">${rect(178, 48, 2, 3, "#5cc9e6")}${rect(182, 48, 2, 3, "#5cc9e6")}</g>`);
  g.push(`<g class="ship">`, sprite([
    "......aa.aa....", "...aa.aa.aa....", "...aa.aa.aa....", "bbbbbbbbbbbbb.b", ".bbbbbbbbbbbbbb", "..bbbbbbbbbbb..", "...bbbbbbbb....",
  ], { a: "#7cc4ff", b: "#2496ed" }, 189, 49), "</g>");

  // server rack
  g.push(rect(175, 61, 28, 26, "#11141b"));
  for (let i = 0; i < 4; i++) {
    const y = 63 + i * 6;
    g.push(rect(177, y, 24, 4, "#2c3240"), rect(184, y + 1, 10, 1, "#171b24"), rect(184, y + 3, 10, 1, "#171b24"));
    g.push(rect(178, y + 1, 1, 1, "#3fb950", `class="led" style="animation-delay:-${(i * 0.7) % 2}s"`));
    g.push(rect(180, y + 1, 1, 1, i === 2 ? "#f2cc60" : "#3fb950", `class="led" style="animation-delay:-${(i * 1.1 + 0.4) % 2}s"`));
    g.push(rect(198, y + 1, 2, 2, "#4a5160"));
  }

  // the README's `const farhan` snapshot, scrolling on the monitor
  const [key, str, sym] = ["#79c0ff", "#7ee787", "#c9d1d9"];
  const list = (name, items) => [[[`  ${name}`, key], [": [", sym]], ...items.map((s) => [[`    "${s}"`, str], [",", sym]]), [["  ],", sym]]];
  const code = [
    [["const ", "#ff7b72"], ["farhan", "#d2a8ff"], [" = {", sym]],
    [["  username", key], [": ", sym], [`"Leonfarhan"`, str], [",", sym]],
    [["  location", key], [": ", sym], [`"Indonesia"`, str], [",", sym]],
    [["  role", key], [": ", sym], [`"Backend-Focused`, str]],
    [[`    Full Stack Developer"`, str], [",", sym]],
    ...list("currentlyWorkingWith", ["Golang", "React TypeScript", "PostgreSQL", "DigitalOcean"]),
    ...list("interestedIn", ["Backend Engineering", "System Design", "Clean Architecture", "Cloud Deployment", "AI-powered Features"]),
    [["  mindset", key], [": ", sym], [`"Code with purpose.`, str]],
    [[`    Build with impact."`, str], [",", sym]],
    [["};", sym]],
    [],
  ];
  const LH = 15;
  const page = (top) => code.map((line, i) =>
    `<text x="408" y="${top + i * LH}" xml:space="preserve">${line.map(([s, c]) => `<tspan fill="${c}">${esc(s)}</tspan>`).join("")}</text>`).join("");
  const loop = code.length * LH;
  const screen = `<clipPath id="scr"><rect x="400" y="108" width="232" height="132"/></clipPath>` +
    `<g clip-path="url(#scr)"><g class="code" font-family="${MONO}" font-size="11.5">${page(124)}${page(124 + loop)}</g></g>`;

  const css = `
.code{animation:scroll ${code.length * 1.6}s linear infinite}@keyframes scroll{to{transform:translateY(-${loop}px)}}
.paw{animation:tap .5s steps(1) infinite}.late{animation-delay:-.25s}@keyframes tap{50%{transform:translateY(1px)}}
.tail{animation:tail 2.4s steps(1) infinite}@keyframes tail{50%{transform:translateY(1px)}}
.steam{animation:steam 3s steps(3) infinite}@keyframes steam{from{opacity:.7}to{opacity:0;transform:translateY(-3px)}}
.cloud{animation:cloud 60s steps(60) infinite alternate}@keyframes cloud{to{transform:translateX(30px)}}
.led{animation:led 2s steps(1) infinite}@keyframes led{60%{opacity:.25}80%{opacity:1}}
.ship{animation:ship 3s steps(1) infinite}@keyframes ship{50%{transform:translateY(-1px)}}
.second{transform-origin:188px 12px;animation:second 12s steps(12) infinite}@keyframes second{to{transform:rotate(360deg)}}
.glow{animation:glow 7s steps(1) infinite}@keyframes glow{40%{opacity:.11}46%{opacity:.05}50%{opacity:.11}}`;
  return svg(840, 440, "Pixel-art room: a cat types at Leonfarhan's desk",
    `<clipPath id="r"><rect width="840" height="440" rx="12"/></clipPath><g clip-path="url(#r)">` +
    `<g transform="scale(4)" shape-rendering="crispEdges">${g.join("")}</g>${screen}</g>`, css);
}

// ---------- cards ----------

function about(user) {
  const facts = [
    ["Working with", "Golang, React TypeScript, PostgreSQL, DigitalOcean"],
    ["Learning", "System Design, Clean Architecture, Scalable APIs"],
    ["Interested in", "backend engineering, fullstack development, AI-powered features"],
    ["Open to", "collaboration, freelance projects, interesting product ideas"],
    ["I like", "turning complex problems into clean and maintainable solutions"],
  ];
  const bio = wrap("Backend-focused full stack developer from Indonesia who enjoys building scalable backend systems, clean web interfaces, and useful digital products.", 66);
  const taglines = ["Backend-Focused Full Stack Developer", "Golang | React | TypeScript", "Building scalable web applications", "Clean code. Reliable systems.", "Code with purpose. Build with impact."];
  const slot = 4;
  const cycle = taglines.length * slot;
  // Each line is typed by sliding a card-coloured cover off it, one character per step.
  const typed = taglines.map((line, i) => {
    const w = line.length * 10;
    const timing = `animation-delay:${i * slot - cycle}s`;
    return `<g class="line" opacity="${i ? 0 : 1}" style="${timing}">` +
      text(32, 126, line, 16.5, C.green, MONO, `textLength="${w}"`) +
      `<g class="cover" style="${timing};--w:${w}px;animation-timing-function:steps(${line.length});transform:translateX(${w}px)">` +
      rect(32, 108, 390, 26, C.card) + rect(34, 111, 9, 18, C.green) + `</g></g>`;
  }).join("");
  const css = `
.line{animation:line ${cycle}s steps(1) infinite}@keyframes line{0%{opacity:1}20%,to{opacity:0}}
.cover{animation:type ${cycle}s infinite}@keyframes type{0%{transform:none}8%,16%{transform:translateX(var(--w))}19%,to{transform:none}}
.key{animation:key ${facts.length * 1.6}s steps(1) infinite}@keyframes key{0%{fill:${C.text}}20%{fill:${C.green}}}
.scan{animation:scan 5s steps(31) infinite}@keyframes scan{60%,to{transform:translateY(124px)}}`;
  const h = 372;
  return svg(840, h, "About Farhan Alwahid", card(840, h) + cardTitle("ABOUT") +
    text(32, 94, "Farhan Alwahid", 30, C.text, SANS, `font-weight="700"`) + typed +
    bio.map((l, i) => text(32, 160 + i * 25, l, 17, C.body)).join("") +
    facts.map(([k, v], i) => text(32, 247 + i * 25, k, 14, C.green, MONO, `class="key" ${late(i * 1.6)}`) + text(168, 247 + i * 25, v, 16, C.body)).join("") +
    `<clipPath id="pic"><rect x="680" y="36" width="124" height="124"/></clipPath>` + rect(676, 32, 132, 132, C.text) +
    `<image x="680" y="36" width="124" height="124" href="${user.avatar}" style="image-rendering:pixelated"/>` +
    `<g clip-path="url(#pic)">${rect(680, 28, 124, 8, C.green, `opacity=".45" class="scan"`)}</g>`, css);
}

function stats(user) {
  const items = [[user.total.toLocaleString("en-US"), "CONTRIBUTIONS"], [`${user.best}D`, "BEST STREAK"], [user.repos, "REPOSITORIES"], [user.followers, "FOLLOWERS"]];
  return svg(840, 104, "GitHub numbers", card(840, 104) +
    items.map(([n, label], i) => [...String(n)].map((ch, k) =>
      `<g class="hop" ${late(i * 0.7 + k * 0.12)}>${pixelText(ch, 32 + i * 202 + k * 30, 24, 5, "currentColor")}</g>`).join("") +
      pixelText(label, 32 + i * 202, 70, 2, C.muted)).join(""),
  `.hop{color:${C.text};animation:hop 5s steps(1) infinite}@keyframes hop{0%{transform:translateY(-5px);color:${C.green}}2%{transform:translateY(-10px)}4%{transform:translateY(-5px)}6%{transform:none;color:${C.text}}}`);
}

function stack() {
  const light = "#e6edf3";
  const groups = [
    ["LANGUAGES", [["Golang", "#00add8"], ["TypeScript", "#3178c6"], ["JavaScript", "#f7df1e"]]],
    ["BACKEND", [["Fiber", "#00add8"], ["Chi", "#00add8"], ["NestJS", "#e0234e"], ["Express.js", light]]],
    ["FRONTEND", [["React.js", "#61dafb"], ["Next.js", light], ["Tailwind CSS", "#38bdf8"], ["Material UI", "#007fff"], ["shadcn/ui", light], ["Redux", "#764abc"]]],
    ["DATA, CLOUD", [["PostgreSQL", "#4169e1"], ["MySQL", "#4479a1"], ["MongoDB", "#4ea94b"], ["Supabase", "#3fcf8e"], ["AWS", "#ff9900"], ["DigitalOcean", "#0080ff"]]],
    ["TOOLS", [["Docker", "#2496ed"], ["NGINX", "#009639"], ["CI/CD", C.muted], ["Git", "#f05032"], ["GitHub", light], ["GitLab", "#fc6d26"]]],
  ];
  const step = 0.3;
  let count = 0;
  let y = 68;
  let body = "";
  for (const [label, items] of groups) {
    body += pixelText(label, 32, y + 9, 2, C.muted);
    let x = 190;
    for (const [name, color] of items) {
      const w = 40 + name.length * 8.5;
      if (x + w > 812) { x = 190; y += 40; }
      body += `<g class="chip" style="--c:${color};animation-delay:${(count++ * step).toFixed(1)}s" stroke="${C.line}">${rect(x, y, w, 32, "#0d1117")}</g>` +
        rect(x + 10, y + 11, 10, 10, color, `class="dot" ${late((count - 1) * step)}`) + text(x + 28, y + 21, name, 14, C.text, MONO);
      x += w + 8;
    }
    y += 48;
  }
  return svg(840, y + 14, "Tech stack", card(840, y + 14) + cardTitle("TECH STACK") + body, `
.chip{animation:chip ${count * step}s infinite}@keyframes chip{0%{stroke:var(--c)}8%{stroke:var(--c)}16%,to{stroke:${C.line}}}
.dot{animation:dot ${count * step}s steps(1) infinite}@keyframes dot{0%{transform:translateY(-4px)}3%{transform:translateY(-2px)}6%{transform:none}}`);
}

const PROJECTS = {
  shopmate: {
    name: "Shopmate", tile: "#3a2a12", colors: { g: "#f2cc60", w: "#f6ead7", d: "#8b949e" },
    desc: "Full stack e-commerce app with authentication, role-based access, payment integration, and cloud deployment.",
    tech: "Next.js, NestJS, TypeScript, Stripe, AWS, Docker",
    css: ".art{animation:drive 7s steps(28) infinite}@keyframes drive{0%,55%{transform:none}75%{transform:translateX(98px)}75.01%{transform:translateX(-98px)}95%,to{transform:none}}",
    art: ["............", "ww..........", ".ww.........", "..wggggggggg", "..wgwgwgwgw.", "..wggggggggg", "..wgwgwgwgw.", "...wggggggg.", "...w........", "...wwwwwwww.", "....dd..dd..", "....dd..dd.."],
  },
  "clean-architecture": {
    name: "Go Clean Architecture", tile: "#06313d", colors: { a: "#0b6f8a", b: "#00add8", c: "#f0f6fc" },
    desc: "Backend project built with Go and clean architecture principles.",
    tech: "Go, Gin, PostgreSQL, JWT",
    // the rings light up from the core outwards
    attrs: (ch) => `class="ring" ${late("cba".indexOf(ch) * 0.35)}`,
    css: ".ring{animation:ring 2.8s steps(4) infinite}@keyframes ring{0%{opacity:1}50%{opacity:.4}to{opacity:1}}",
    art: ["....aaaa....", "..aaaaaaaa..", ".aaabbbbaaa.", ".aabbbbbbaa.", "aabbbccbbbaa", "aabbccccbbaa", "aabbccccbbaa", "aabbbccbbbaa", ".aabbbbbbaa.", ".aaabbbbaaa.", "..aaaaaaaa..", "....aaaa...."],
  },
  "simple-social": {
    name: "Simple Social", tile: "#2c1f45", colors: { a: "#d2a8ff", b: "#8957e5", k: "#2c1f45", w: "#f0f6fc" },
    desc: "Minimal Go HTTP API starter for social application development.",
    tech: "Go, Chi, Air, godotenv",
    attrs: (ch, col) => (ch === "k" || ch === "w" ? `class="typing" ${late(col * 0.12 + (ch === "w" ? 1 : 0))}` : ""),
    css: ".typing{animation:typing 2.4s steps(1) infinite}@keyframes typing{0%{transform:translateY(-7px)}12%{transform:none}}",
    art: ["aaaaaaaaa...", "aaaaaaaaa...", "aakakakaa...", "aaaaaaaaa...", "aaaaaaaaa...", ".aa.........", ".a.bbbbbbbbb", "...bbbbbbbbb", "...bbwbwbwbb", "...bbbbbbbbb", "...bbbbbbbbb", ".........bb."],
  },
  "current-work": {
    name: "Current work", tile: "#14361f", colors: { w: "#f0f6fc", d: "#8b949e", g: "#3fb950", r: "#f85149", y: "#f2cc60" },
    desc: "Computer-Based Test platform with AI-driven answer analysis. Focus: scalable backend, clean API design, AI-powered evaluation, reliable deployment.",
    tech: "Golang Fiber, React TypeScript, PostgreSQL, Supabase, Groq API, DigitalOcean",
    attrs: (ch, col, row) => (ch === "g" || ch === "r" ? `class="mark" ${late(row * 0.3)}` : ch === "y" ? `class="spark"` : ""),
    css: ".mark{animation:mark 6s steps(1) infinite backwards}@keyframes mark{0%{opacity:1}85%,to{opacity:0}}.spark{animation:spark 1.2s steps(2) infinite}@keyframes spark{50%{opacity:.15}}",
    art: [".wwwwwwwww..", ".wwwwwwwww..", ".wgwddddww..", ".wwwwwwwww..", ".wgwddddww..", ".wwwwwwwww..", ".wrwdddww.y.", ".wwwwwww.yyy", ".wgwddddw.y.", ".wwwwwwwww..", ".wwwwwwwww..", "............"],
  },
};

function project({ name, tile, colors, desc, tech, art, attrs, css }) {
  const [w, h] = [412, 202];
  const lines = wrap(desc, 38);
  return svg(w, h + 10, name, card(w, h) + rect(18, 22, 96, 96, tile, `rx="8"`) +
    `<clipPath id="tile"><rect x="18" y="22" width="96" height="96" rx="8"/></clipPath><g clip-path="url(#tile)"><g class="art">${sprite(art, colors, 24, 28, 7, attrs)}</g></g>` +
    text(132, 40, name, 17, C.text, MONO, `font-weight="700"`) +
    lines.map((l, i) => text(132, 64 + i * 19, l, 14, C.body)).join("") +
    wrap(tech, 48).map((l, i, all) => text(18, h - 20 - (all.length - 1 - i) * 17, l, 12, C.green, MONO)).join(""), css);
}

function exploring() {
  const columns = [
    ["Backend engineering", ["Golang backend development", "REST API architecture", "Clean architecture", "Authentication and authorization", "Database modeling", "Service-layer design"]],
    ["Cloud and deployment", ["Dockerized deployment", "DigitalOcean App Platform", "AWS Elastic Beanstalk", "NGINX configuration", "CI/CD workflow", "Production-ready infrastructure"]],
    ["Fullstack products", ["React TypeScript applications", "Next.js frontend architecture", "API integration", "UI consistency", "Performance optimization", "Maintainable project structure"]],
  ];
  return svg(840, 262, "Currently exploring", card(840, 262) + cardTitle("CURRENTLY EXPLORING") + columns.map(([head, items], c) => {
    const x = 32 + c * 264;
    return rect(x - 8, 97, 252, 22, C.green, `opacity=".18" class="pick" ${late(c * -2.4)}`) + text(x, 86, head, 17, C.text, SANS, `font-weight="700"`) +
      items.map((s, i) => rect(x, 104 + i * 24, 6, 6, C.green) + text(x + 16, 112 + i * 24, s, 15, C.body)).join("");
  }).join(""), ".pick{animation:pick 7.2s steps(6) infinite}@keyframes pick{to{transform:translateY(144px)}}");
}

function codingMode() {
  const bars = [["COFFEE", 20, "#a45a3c"], ["BACKEND", 23, "#00add8"], ["FRONTEND", 16, "#61dafb"], ["DEBUGGING", 24, "#f2cc60"], ["LEARNING", 25, "#3fb950"]];
  const duck = [
    ".....yyyy.......", "....yyyyyy......", "....yyykyyoo....", "....yyyyyyooo...", "....yyyyyy......", "y....yyyy.......",
    "yy..yyyyyyyy....", "yyyyyyyyyyyyy...", "yyyyddddyyyyy...", "yyyyydddyyyyy...", ".yyyyyyyyyyy....", "..yyyyyyyyy.....",
  ];
  return svg(840, 236, "Coding mode", card(840, 236) + cardTitle("CODING MODE") + bars.map(([label, n, color], r) => {
    const y = 72 + r * 28;
    let cells = pixelText(label, 32, y + 1, 2, C.muted);
    for (let i = 0; i < 25; i++) cells += rect(160 + i * 17, y, 14, 16, C.heat[0]) +
      (i < n ? rect(160 + i * 17, y, 14, 16, color, `class="fill" ${late(i * 0.06 + r * 0.25)}`) : "");
    return cells;
  }).join("") + `<g class="bob">${sprite(duck, { y: "#f2cc60", d: "#d4a72c", k: "#11141b", o: "#f0883e" }, 652, 80, 9)}${rect(715, 98, 9, 9, "#f2cc60", `class="lid"`)}</g>` +
    [0, 1, 2].map((i) => rect(640 + i * 52, 190 + (i % 2) * 6, 36, 4, "#1f6feb", `class="wave" ${late(i * -0.8)}`)).join(""), `
.fill{animation:fill 14s steps(1) infinite backwards}@keyframes fill{0%{opacity:1}86%,to{opacity:0}}
.bob{animation:bob 2.4s steps(1) infinite}@keyframes bob{25%{transform:translateY(3px)}50%{transform:translateY(6px)}75%{transform:translateY(3px)}}
.wave{animation:wave 2.4s steps(4) infinite}@keyframes wave{50%{transform:translateX(14px)}}`);
}

function activity(user) {
  const [x0, y0, pitch] = [32, 72, 11.4];
  const at = (w, d) => [w * pitch, d * pitch * 1.55];
  const cell = (w, d, fill, extra) => rect((x0 + at(w, d)[0]).toFixed(1), (y0 + at(w, d)[1]).toFixed(1), 9.4, 15, fill, extra);

  // A snake runs down one week and up the next; what it eats grows back a few seconds later.
  const tick = 0.07;
  const total = user.weeks.length * 7;
  const order = (w, d) => w * 7 + (w % 2 ? 6 - d : d);
  const cells = user.weeks.map((week, w) => week.map(({ weekday: d, level }) =>
    cell(w, d, C.heat[0]) + (level ? cell(w, d, C.heat[level], `class="day" ${late(order(w, d) * tick)}`) : "")).join("")).join("");
  const turns = user.weeks.map((_, w) => (w % 2 ? [6, 0] : [0, 6]).map((d) =>
    `${((order(w, d) / total) * 100).toFixed(2)}%{transform:translate(${at(w, d).map((n) => `${n.toFixed(1)}px`).join(",")})}`).join("")).join("");
  const snake = [4, 3, 2, 1, 0].map((i) => cell(0, 0, i ? "#a371f7" : "#e2c5ff", `class="snake" ${late((i - total) * tick)}`)).join("");
  const time = (total * tick).toFixed(2);
  const css = `
.day{animation:day ${time}s infinite}@keyframes day{0%,10%{opacity:0}14%,to{opacity:1}}
.snake{animation:snake ${time}s linear infinite}@keyframes snake{${turns}}
@media (prefers-reduced-motion:reduce){.snake{display:none}}`;
  const side = [["Current streak", `${user.current} days`], ["Best streak", `${user.best} days`], ["Last 12 months", user.total.toLocaleString("en-US")]];
  return svg(840, 222, "Contribution activity over the last 12 months", card(840, 222) + cardTitle("ACTIVITY") + cells + snake +
    side.map(([k, v], i) => text(672, 58 + i * 54, k, 14, C.muted) + text(672, 82 + i * 54, v, 22, C.text, SANS, `font-weight="700"`)).join(""), css);
}

const heading = (s) => {
  const end = pixelWidth(`> ${s}`, 3) + 6;
  return svg(840, 33, s, pixelText(`> ${s}`, 0, 6, 3, C.green) + rect(end, 6, 15, 21, C.green, `class="cur"`) +
    `<path class="march" d="M${end + 32} 16.5H840" stroke="#6e7681" stroke-opacity=".5" stroke-dasharray="6 6"/>`,
  ".march{animation:march 1.2s steps(6) infinite}@keyframes march{to{stroke-dashoffset:-12px}}");
};

const button = (label, color, delay) => svg(272, 56, label, `<g shape-rendering="crispEdges">` +
  rect(4, 0, 264, 56, color) + rect(0, 4, 272, 48, color) + rect(4, 4, 264, 44, C.card) + "</g>" +
  `<clipPath id="face"><rect x="4" y="4" width="264" height="44"/></clipPath><g clip-path="url(#face)">` +
  `<path class="shine" ${late(delay)} d="M-60 4h28l-16 44h-28z" fill="${color}" opacity=".55"/></g>` +
  `<g class="press" ${late(delay)}>${pixelText(label, (272 - pixelWidth(label, 2)) / 2, 20, 2, C.text)}</g>`, `
.shine{animation:shine 4.5s steps(24) infinite}@keyframes shine{45%,to{transform:translateX(360px)}}
.press{animation:press 4.5s steps(1) infinite}@keyframes press{18%{transform:translateY(2px)}26%{transform:none}}`);

// ---------- data ----------

async function loadUser() {
  const query = `{ user(login: "${LOGIN}") {
    avatarUrl(size: 24)
    followers { totalCount }
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount }
    contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { weekday contributionCount contributionLevel } } } }
  } }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "user-agent": "profile-readme" },
    body: JSON.stringify({ query }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(json.errors ?? json.message)}`);

  const { user } = json.data;
  const image = await fetch(user.avatarUrl);
  if (!image.ok) throw new Error(`Avatar ${image.status}`);

  const levels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];
  const calendar = user.contributionsCollection.contributionCalendar;
  const weeks = calendar.weeks.map((w) => w.contributionDays.map((d) => ({ weekday: d.weekday, count: d.contributionCount, level: levels.indexOf(d.contributionLevel) })));

  const counts = weeks.flat().map((d) => d.count);
  let best = 0;
  let run = 0;
  for (const n of counts) best = Math.max(best, (run = n ? run + 1 : 0));
  if (counts.at(-1) === 0) counts.pop(); // today is not over yet
  const lastGap = counts.lastIndexOf(0);

  return {
    avatar: `data:${image.headers.get("content-type")};base64,${Buffer.from(await image.arrayBuffer()).toString("base64")}`,
    followers: user.followers.totalCount,
    repos: user.repositories.totalCount,
    total: calendar.totalContributions,
    current: counts.length - 1 - lastGap,
    best,
    weeks,
  };
}

const user = await loadUser();
const files = {
  room: room(),
  about: about(user),
  stats: stats(user),
  stack: stack(),
  "heading-projects": heading("PROJECTS"),
  ...Object.fromEntries(Object.entries(PROJECTS).map(([k, p]) => [`project-${k}`, project(p)])),
  exploring: exploring(),
  "coding-mode": codingMode(),
  activity: activity(user),
  "button-email": button("EMAIL", "#ea4335", 0),
  "button-linkedin": button("LINKEDIN", "#0a66c2", 0.5),
  "button-github": button("REPOSITORIES", "#8b949e", 1),
};
for (const [name, content] of Object.entries(files)) writeFileSync(new URL(`${name}.svg`, OUT), content);
console.log(`Wrote ${Object.keys(files).length} files: ${user.total} contributions, streak ${user.current}/${user.best}`);
