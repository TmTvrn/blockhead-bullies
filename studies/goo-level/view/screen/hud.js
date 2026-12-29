// What stands on the glass: his beads of life, the beads he found, the name of a part, the veil after a fall, the pause sheet and the card at the end.
// Card and pause sheet show the same MAP: the six parts as stations along the way, and the chute that leads back to the start. At every station sit the little ones and the hidden places
// (stars) that belong there, as dark holes until they are found; behind two trapdoors in the middle live the bosses. So one sees where something is missing, and never what it is.
// Hidden places: L.hidden = [[part, id], ...] of the parts, PLACES for a part that tells none, plus whatever sends 'secret' (L.found). A place with a little one of its own is not in the list.
// Beads: a ring round the counter fills up to the next hundred; then a golden little one comes along (view/people/fellows.js) and stays beside the number.
// Small and round like a toy; everything goes away when nothing changes. Styles come from here, page.html stays as it is.
//   ctx.hud.speak('text', seconds)   a word now and then         event 'secret' { id } puts a star on the map         ctx.hud.secrets, ctx.hud.restore(list): found places, for saving
//   closing the last card sends the event 'lookaround'
const CSS = `
#ui,button{font-family:"Arial Rounded MT Bold","Trebuchet MS",ui-rounded,system-ui,sans-serif}
#hud{align-items:flex-start;top:calc(16px + env(safe-area-inset-top));left:18px;right:18px}
#hearts,#count{transition:opacity .45s,transform .45s;opacity:0;transform:translateY(-14px)}#hearts.on,#count.on{opacity:1;transform:none}
#hearts{display:flex;gap:5px;letter-spacing:0}
#hearts i{width:21px;height:21px;border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0 9%,#ff9ccc 14%,#ef2482 46%,#8e0b4c 92%);box-shadow:0 2px 5px #0c0616a0,inset 0 -2px 3px #ffffff30;transition:transform .3s,background .3s}
#hearts i.off{background:#1a1322a8;box-shadow:inset 0 2px 4px #000a,0 1px 0 #ffffff28;transform:scale(.72)}
#hearts i.pop{animation:pop .5s}@keyframes pop{35%{transform:scale(1.6)}}
#hearts.low{animation:low 1s infinite}@keyframes low{50%{filter:brightness(1.5)}}
#count{display:flex;align-items:center;gap:8px;font-size:25px;font-weight:800;text-shadow:0 2px 0 #2a1040,0 3px 9px #000a;font-variant-numeric:tabular-nums}
#count.gold{animation:gld .9s}@keyframes gld{20%{transform:scale(1.5) rotate(-6deg)}50%{transform:scale(1.2) rotate(5deg)}}#count i{position:relative;width:37px;height:37px;margin-right:-1px;border-radius:50%;background:conic-gradient(#ffc021 calc(var(--r,0)*1%),#120a1e99 0);-webkit-mask:radial-gradient(circle,#0000 14px,#000 15px);mask:radial-gradient(circle,#0000 14px,#000 15px);order:-1;margin-right:-45px}#count svg{width:27px;height:27px;margin-left:-3px}
#count:before{content:"";margin:0 6px;width:25px;height:25px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#fff 0 10%,#0000 13%),linear-gradient(118deg,#0000 40%,#fff 44% 53%,#0000 57%),radial-gradient(circle at 40% 80%,#9ff0ff,#1b86e8 55%,#0a3f9c);box-shadow:0 2px 6px #0008}
#count.pop{animation:cnt .22s}@keyframes cnt{45%{transform:scale(1.16)}}
#say{top:15%;font-weight:900;letter-spacing:.01em;color:#fff6e2;opacity:1;transition:none;text-shadow:none;filter:drop-shadow(0 4px 0 #35104fcc) drop-shadow(0 8px 14px #0007);white-space:nowrap}
#say span{display:inline-block;opacity:0;transform:translateY(24px) rotate(8deg) scale(.6);transition:transform .38s cubic-bezier(.2,1.7,.4,1),opacity .2s}#say.on span{opacity:1;transform:none}
#veil{background:radial-gradient(circle at 50% 55%,#0000 0,#1c0a2a 0)}#veil{opacity:1!important;background:none;overflow:hidden}#veil:before{content:"";position:absolute;left:50%;top:52%;width:0;height:0;border-radius:50%;box-shadow:0 0 0 250vmax #1c0a2a;transform:translate(-50%,-50%);width:260vmax;height:260vmax;transition:width .26s ease-in,height .26s ease-in}#veil.shut:before{width:0;height:0}
#menu{background:radial-gradient(circle at 50% 40%,#3a1a5caa,#120a1edc);gap:11px}#menu h1{font-weight:900;color:#fff6e2;text-shadow:0 5px 0 #7a3596,0 10px 24px #000a;transform:rotate(-2deg)}#menu p{opacity:.86;font-weight:600;font-size:15px;margin-bottom:8px}
#menu button{min-width:230px;font-weight:800;background:linear-gradient(#8f47ae,#5b2a72);box-shadow:inset 0 2px 0 #ffffff48,inset 0 -3px 0 #0003,0 4px 0 #2c1040,0 8px 16px #0006}#menu button:hover{filter:brightness(1.14)}#menu #go{background:linear-gradient(#ff5fa3,#d3127c);font-size:21px;min-height:58px;border-radius:29px;box-shadow:inset 0 2px 0 #ffffff58,inset 0 -3px 0 #0003,0 4px 0 #73093f,0 8px 16px #0006}#menu button:active{transform:translateY(3px)}
#card{position:absolute;left:50%;top:50%;width:min(470px,86vw);max-height:94vh;transform:translate(-50%,-50%) rotate(-1.5deg) scale(.6);opacity:0;pointer-events:none;transition:transform .5s cubic-bezier(.2,1.5,.4,1),opacity .3s;background:linear-gradient(#fff8e6,#f1e0bf);color:#3a1a4c;border-radius:26px;padding:18px 22px 22px;box-shadow:inset 0 0 0 4px #fff,0 0 0 5px #7a3596,0 14px 0 3px #35104f,0 26px 46px #000a;text-align:center;font-weight:800}
#card.on{opacity:1;transform:translate(-50%,-50%) rotate(-1.5deg)}.menu #card{opacity:0}#card h2{margin:0 0 4px;font-size:28px;color:#d3127c}#card div{display:flex;justify-content:center;align-items:center;font-size:21px;gap:26px;font-variant-numeric:tabular-nums}#card div span{display:flex;align-items:center;gap:7px}#card small{font-size:15px;opacity:.6}
.menu #say{visibility:hidden}.map{display:block;width:100%;height:auto;overflow:visible}.map .got{transform-box:fill-box;transform-origin:center}.map .hole{fill:#3a1a4c26;stroke:#3a1a4c80}#menu .map>g .hole{fill:#fff3;stroke:#fffc}#menu .map .cell .hole{fill:#3a1a4c26;stroke:#3a1a4c80}#card .got{opacity:0;transform:scale(0) rotate(-40deg);transition:all .4s cubic-bezier(.2,1.8,.4,1)}#card.on .got{opacity:1;transform:none}#menu .map{width:min(430px,84vw);max-height:43vh;margin:0 auto}#menu:has(.map){grid-template-columns:repeat(3,auto);gap:12px 10px}#menu:has(.map)>:is(h1,p,#where,#go){grid-column:1/-1;justify-self:center}#menu:has(.map) h1{font-size:clamp(24px,5vh,44px);margin:0}#menu:has(.map) button:not(#go){min-width:0;width:min(176px,28vw);padding:0 8px;font-size:15px}#card div svg{width:28px;height:28px}
#acts button{font-weight:800;background:#5b2a72d0}#nub{background:radial-gradient(circle at 35% 30%,#ff9ccc,#d3127c 60%)}
#card p{display:flex;gap:10px;margin:12px 0 0;opacity:0;transition:opacity .4s 1.1s}#card.on p{opacity:1}#card button{flex:1;pointer-events:none;min-height:52px;padding:0 10px;font-weight:800;font-size:18px;color:#fff;background:linear-gradient(#8f47ae,#5b2a72);box-shadow:inset 0 2px 0 #ffffff48,0 4px 0 #2c1040}#card.on button{pointer-events:auto}.menu #card button{pointer-events:none}#card #stay{background:linear-gradient(#ff5fa3,#d3127c);box-shadow:inset 0 2px 0 #ffffff58,0 4px 0 #73093f}#card button:focus-visible{outline:4px solid #ffc021;outline-offset:2px}.won #touch,.won #pause{display:none}
@media (min-width:900px){#card{left:max(26%,280px)}}
@media (max-width:480px),(max-height:480px){#card{width:min(420px,80vw);padding:10px 14px 14px;transform:translate(-50%,-50%) rotate(-.8deg) scale(.6)}#card.on{transform:translate(-50%,-50%) rotate(-.8deg)}#card h2{font-size:20px;margin-bottom:0}#card div{font-size:17px}#card p{margin-top:10px}#card button{min-height:46px;font-size:16px}}
@media (max-height:480px){#card{width:min(330px,60vw)}#card h2{display:none}#card .map{max-height:58vh}#card{padding:6px 14px 10px}#card p{margin-top:6px}#menu .map{display:none}}
@media (prefers-reduced-motion:reduce){#say span,#card,#card .got,#hearts i{transition:opacity .3s;animation:none!important;transform:none}#veil:before{transition:none}}`;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
// ---- the map. 400 x 292. Stations: [x, y, color, picture]; the pictures are what one remembers of the part.
const PLACES = [
    ['p1', 'behind the start'],
    ['p2', 'the round island'],
    ['p5', 'nook'],
    ['p5', 'gutter'],
    ['p6', 'balcony'],
  ],
  WITH = new Set([
    'where drops go',
    'the grotto',
    'wringer shelf',
    'wringer perch',
    'lift room',
    'snorkel',
    'sister',
    'throwing ledge',
    'niche',
  ]);
const AT = {
    p1: [
      62,
      44,
      '#5b8ccc',
      '<rect x="-13" y="-9" width="6" height="18" rx="2"/><rect x="-3" y="-9" width="6" height="18" rx="2" transform="rotate(14)"/><rect x="7" y="-7" width="6" height="18" rx="2" transform="rotate(38 10 2)"/>',
    ], // dominoes
    p2: [
      200,
      44,
      '#33509f',
      '<path d="M0-12V11M-13-6L13-10M-7 12H7" fill="none" stroke="#fff6e2" stroke-width="3" stroke-linecap="round"/><path d="M-19 0h12a6 6 0 0 1-12 0zM7-4h12a6 6 0 0 1-12 0z"/>',
    ], // the scale
    p3: [
      338,
      44,
      '#b0542c',
      '<circle cx="-7" cy="-5" r="7.5"/><circle cx="7" cy="6" r="7.5"/><path d="M-15 8L13-13" stroke="#fff6e2" stroke-width="3.5" stroke-linecap="round"/>',
    ], // the wringer
    p4: [
      338,
      218,
      '#7f90aa',
      '<path d="M0-14l10 10H4V4h-8v-8h-6z"/><rect x="-13" y="8" width="26" height="5" rx="2.5"/>',
    ], // the lift
    p5: [
      200,
      218,
      '#257a72',
      '<path d="M-1.500-13v14c-1 9-13 12-13 3 0-7 5-14 9-14 2 0 3 2 3 4M1.500-13v14c1 9 13 12 13 3 0-7-5-14-9-14-2 0-3 2-3 4"/>',
    ], // the lungs
    p6: [
      62,
      218,
      '#7c46a4',
      '<path d="M-11-10a11 5 0 0 1 22 0V9a11 5 0 0 1-22 0z"/><circle cy="1" r="4.500" fill="#7c46a4"/>',
    ], // the tank
  },
  CELLAR = { pit: [269, 131, 'guzzler'], pump: [128, 131, 'squeezer'] },
  HOME = [24, 131];
const HAT = [
  '<path d="M-7-7a7 7 0 0 1 14 0z" fill="#2fb9a8"/>',
  '<path d="M-6-9h12v4H-6z" fill="#b9b7c8"/>',
  '<path d="M0-19L5-7H-5z" fill="#f0357e"/>',
  '<path d="M-6-7a6 5 0 0 1 12 0h4v2H-6z" fill="#c22018"/>',
  '<path d="M-8-6a8 7 0 0 1 16 0z" fill="#ffc021"/>',
  '<path d="M4-9l6-4v8zM4-9l-6-4v8z" fill="#2d62c9"/>',
  '',
];
const SHAPE = [
  '<rect x="-10" y="-8" width="20" height="17" rx="5"',
  '<circle r="9.500"',
  '<path d="M-6-6a6 6 0 0 1 12 0c4 4 6 15-6 15S-10-2-6-6z"',
  '<rect x="-7" y="-10" width="14" height="20" rx="5"',
  '<rect x="-11" y="-6" width="22" height="15" rx="6"',
  '<circle r="10"',
];
const EYES =
  '<circle cx="-3.600" cy="-1" r="2.900" fill="#fff"/><circle cx="3.600" cy="-1" r="2.900" fill="#fff"/><circle cx="-3.200" cy="-.6" r="1.500" fill="#2a1020"/><circle cx="3.200" cy="-.6" r="1.500" fill="#2a1020"/><path d="M-3 3.500q3 3.500 6 0z" fill="#5a1030"/>';
// One icon: found in color, else the hole it leaves.
const HOLE = 'class="hole" stroke-width="1.600" stroke-dasharray="3 2.400"',
  wrap = (x, y, k, inner, wait) =>
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})">${wait < 0 ? inner : `<g class="got" style="transition-delay:${wait.toFixed(2)}s">${inner}</g>`}</g>`;
const fellow = (x, y, k, look, got, wait, gold) =>
  wrap(
    x,
    y,
    k,
    got
      ? `${SHAPE[look.body]} fill="${gold ? '#ffc021' : '#ff8a2a'}" stroke="#8a3c0c" stroke-width="1.600"/>${EYES}${HAT[look.hat] ?? ''}`
      : `${SHAPE[look.body]} ${HOLE}/>`,
    got ? wait : -1,
  );
const STAR = '<path d="M0-10l3 6.500 7 .8-5.200 4.700 1.500 7L0 5.500-6.300 9l1.500-7L-10-2.700l7-.8z"',
  star_ = (x, y, k, got, wait) =>
    wrap(
      x,
      y,
      k,
      got
        ? `${STAR} fill="#ffc021" stroke="#9a5a08" stroke-width="1.600" stroke-linejoin="round"/>`
        : `${STAR} ${HOLE}/>`,
      got ? wait : -1,
    );
// Two faces of the family: yellow plate, black cut eyes, zigzag mouth. How it ended shows: a friend smiles, a beaten one has crosses for eyes.
const boss = (x, y, who, how, wait) => {
  const body = who === 'guzzler' ? '<path d="M-25-14q25-20 50 0v24q-25 20-50 0z"' : '<path d="M-23-21h46l5 40h-56z"',
    eye =
      how && how !== 'friend'
        ? '<path d="M-11-8l6 6m0-6l-6 6M5-8l6 6m0-6l-6 6" stroke="#1b0d14" stroke-width="2.800" stroke-linecap="round"/>'
        : how
          ? '<path d="M-13-2q4.500-8 9 0M4-2q4.500-8 9 0" fill="none" stroke="#1b0d14" stroke-width="3.200" stroke-linecap="round"/>'
          : '<path d="M-13-9l9 4v4h-9zM13-9l-9 4v4h9z" fill="#1b0d14"/>',
    mouth =
      how === 'friend'
        ? '<path d="M-11 5q11 11 22 0" fill="none" stroke="#1b0d14" stroke-width="3" stroke-linecap="round"/>'
        : '<path d="M-12 7l4-3 4 4 4-4 4 4 4-4 4 3" fill="none" stroke="#1b0d14" stroke-width="2.800" stroke-linejoin="round"/>';
  return wrap(
    x,
    y,
    0.92,
    how
      ? `${body} fill="#d3271c" stroke="#6b0f10" stroke-width="2.500"/><rect x="-17" y="-13" width="34" height="25" rx="4" fill="#ffc821" stroke="#9a5a08" stroke-width="2"/>${eye}${mouth}`
      : `${body} fill="#3a1a4c30" stroke="#3a1a4c80" stroke-width="2.200" stroke-dasharray="4 3"/>`,
    how ? wait : -1,
  );
};
// Asking for a measure makes the browser take in the change of class now, so the animation starts anew.
const restyle = (o) => o.getBoundingClientRect();
export default function (ctx) {
  const { L } = ctx,
    $ = (id) => document.getElementById(id),
    style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const card = document.createElement('div');
  card.id = 'card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'What you found');
  $('ui').insertBefore(card, $('menu'));
  const sheet = document.createElement('div');
  sheet.id = 'where';
  $('go').before(sheet);
  const golden = document.createElement('b'),
    ring_ = document.createElement('i'),
    num = document.createElement('span');
  const say = $('say'),
    hearts = $('hearts'),
    count = $('count'),
    found = [],
    dots = [];
  let left = 0,
    hp = -1,
    most = -1,
    beads = -1,
    showH = 3,
    showC = 0,
    wait = -1,
    title = null,
    held = 0;
  const speak = (text, time = 2.6) => {
    say.setAttribute('aria-label', text);
    say.innerHTML = text
      .split(' ')
      .map(
        (w) =>
          `<b style="display:inline-block">${[...w].map((c) => `<span aria-hidden="true">${esc(c)}</span>`).join('')}</b>`,
      )
      .join(' ');
    [...say.querySelectorAll('span')].forEach((s, i) => (s.style.transitionDelay = `${i * 0.028}s`));
    restyle(say);
    say.classList.add('on');
    left = time;
  };
  const parts = {};
  for (const p of L.parts) parts[p.id] = p.title;
  const star = (id) => {
    if (!found.includes(id)) found.push(id);
  };
  ctx.on('check', (e) => {
    const n = e.i === 0 || L.checks[e.i - 1]?.part !== e.part ? (parts[e.part] ?? e.name) : null;
    if (n && n !== title) {
      title = n;
      speak(n);
    }
    showH = 3;
  });
  ctx.on('drain', () => speak(parts.slide ?? 'All of it runs out', 3));
  ctx.on('secret', (e) => {
    const id = e.id ?? 'x' + found.length;
    star(id);
    if (!known(id)) extra.push([L.s.hero.floor?.partId ?? 'p1', id]);
  });
  const extra = [],
    all_ = () => {
      for (const id of L.found ?? []) star(id);
      return found;
    },
    known = (id) => WITH.has(id) || places().some((p) => p[1] === id),
    places = () => {
      const told = new Set((L.hidden ?? []).map((p) => p[0])),
        all = PLACES.filter((p) => !told.has(p[0])),
        seen = new Set(all.map((p) => p[1]));
      for (const p of [...(L.hidden ?? []), ...extra])
        if (!seen.has(p[1]) && !WITH.has(p[1])) {
          seen.add(p[1]);
          all.push(p);
        }
      return all;
    };
  ctx.on('fall', () => {
    $('veil').classList.add('shut');
    held = 0.55;
  });
  ctx.on('respawn', () => {
    held = min(held, 0.12);
  });
  ctx.on('restart', () => {
    showH = 3;
    held = min(held, 0.12);
  });
  ctx.on('won', () => {
    wait = 3.4;
    showC = 0;
  });
  const min = Math.min,
    looks = (i) => ctx.finds?.folk.looks(i) ?? { body: i % 5, hat: 6 };
  // The map as a drawing. delay: seconds until the first icon pops up, -1 = all there at once.
  const map = (delay) => {
    all_();
    let n = 0;
    const w = () => (delay < 0 ? -1 : delay + 0.07 * n++),
      groups = {};
    L.friends.forEach((f, i) => (groups[f.partId] ??= []).push([1, i]));
    for (const [p, id] of places()) (groups[p] ??= []).push([0, id]);
    const icon = (o, x, y, k) =>
      o[0] ? fellow(x, y, k, looks(o[1]), L.friends[o[1]].free, w()) : star_(x, y, k * 0.95, found.includes(o[1]), w());
    // The way: stations left to right, down, back, and the green chute home.
    let s = `<svg class="map" viewBox="0 0 400 292" role="img" aria-label="${L.friends.filter((f) => f.free).length} of ${L.friends.length} friends, ${found.length} hidden places"><path d="M62 44H338Q392 44 392 131T338 218H62" fill="none" stroke="#7a3596" stroke-width="9" stroke-linecap="round"/><path d="M62 44H338Q392 44 392 131T338 218H62" fill="none" stroke="#d9b8ea" stroke-width="3" stroke-dasharray="1 11" stroke-linecap="round"/><path d="M62 218Q10 200 14 131T62 44" fill="none" stroke="#5d9a00" stroke-width="13" stroke-linecap="round"/><path d="M62 218Q10 200 14 131T62 44" fill="none" stroke="#b4ee1c" stroke-width="7" stroke-linecap="round"/>`;
    for (const [id, [x, y, who]] of Object.entries(CELLAR)) {
      const [sx, sy] = AT[id === 'pit' ? 'p3' : 'p5'];
      s += `<path d="M${sx} ${sy}Q${x} ${(sy + y) / 2} ${x} ${y}" fill="none" stroke="#3a1a4c" stroke-width="6" stroke-dasharray="2 9" stroke-linecap="round" opacity=".55"/>`;
      const how = id === 'pit' ? L.flags.guzzler : (L.flags.squeezer ?? (L.flags.press === 'off' ? 'burst' : null)),
        list = [...(groups[id] ?? []), ...(id === 'pit' ? (groups.drain ?? []) : [])];
      s +=
        `<g class="cell"><rect x="${x - 52}" y="${y - 32}" width="104" height="66" rx="18" fill="#efd9b0" stroke="#3a1a4c" stroke-width="3"/>` +
        boss(x - (list.length > 3 ? 20 : 14), y, who, how, w());
      list.forEach((o, i) => {
        const c = i % 2,
          r = i >> 1,
          rows = Math.ceil(list.length / 2);
        s += icon(
          o,
          x + (list.length > 3 ? 17 : 30) + (list.length > 3 ? c * 22 : 0),
          y + (list.length > 3 ? (r - (rows - 1) / 2) * 19 : (i - (list.length - 1) / 2) * 25),
          0.92,
        );
      });
      s += '</g>';
    }
    const here = L.won ? null : L.s.hero.floor?.partId;
    for (const [id, [x, y, color, art]] of Object.entries(AT)) {
      const list = groups[id] ?? [],
        step = min(25, 104 / Math.max(1, list.length));
      s += `<circle cx="${x}" cy="${y}" r="25" fill="${color}" stroke="${here === id ? '#ff2f92' : '#fff'}" stroke-width="${here === id ? 6 : 4}"/><g transform="translate(${x} ${y})" fill="#fff6e2">${art}</g>`;
      list.forEach((o, i) => {
        s += icon(o, x + (i - (list.length - 1) / 2) * step, y + 41, 1.02);
      });
    }
    (groups.slide ?? []).forEach((o, i) => {
      s +=
        `<g class="cell"><circle cx="${HOME[0]}" cy="${HOME[1] + i * 27}" r="15" fill="#f1e0bf"/>` +
        icon(o, HOME[0], HOME[1] + i * 27, 1.02) +
        '</g>';
    });
    return s + '</svg>';
  };
  const bead =
      '<svg viewBox="-12 -12 24 24"><circle r="10" fill="#1b86e8" stroke="#0a3f9c" stroke-width="1.500"/><path d="M-9 4Q0-6 9-5" stroke="#fff" stroke-width="3.500" fill="none"/><circle cx="-3.500" cy="-4.500" r="2.200" fill="#fff"/></svg>',
    clock_ =
      '<svg viewBox="-12 -12 24 24"><circle r="10" fill="#fff" stroke="#7a3596" stroke-width="3"/><path d="M0-5.500V0L4 3" stroke="#d3127c" stroke-width="2.600" fill="none" stroke-linecap="round"/></svg>',
    gold_ = '<svg viewBox="-13 -13 26 26">' + fellow(0, 0, 1, { body: 5, hat: 2 }, true, -1, true) + '</svg>';
  const finish = () => {
    const t = Math.round(L.clock),
      g = ctx.finds?.gold ?? 0;
    card.innerHTML = `<h2>The Slime Lab</h2>${map(0.7)}<div><span>${clock_}${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}</span><span>${bead}${L.beads}<small>/ ${L.gems.length}</small></span>${g ? `<span style="gap:0">${gold_.repeat(g)}</span>` : ''}</div><p><button id="stay">Look around</button><button id="anew">Again</button></p>`;
    restyle(card);
    card.classList.add('on');
    document.body.classList.add('won');
    const go = card.querySelector('#stay');
    go.onclick = close;
    card.querySelector('#anew').onclick = () => location.reload();
    if (!ctx.still) go.focus({ preventScroll: true });
  };
  const close = () => {
    card.classList.remove('on');
    document.body.classList.remove('won');
    document.activeElement?.blur?.();
    L.emit('lookaround', {});
  };
  let menu_ = false,
    golds = 0;
  return {
    speak,
    map,
    finish,
    get secrets() {
      return found;
    },
    restore(list) {
      for (const id of list ?? []) star(id);
    },
    tick(dt) {
      if (left > 0 && (left -= dt) <= 0) say.classList.remove('on');
      if (held > 0 && (held -= dt) <= 0) $('veil').classList.remove('shut');
      if (wait > 0 && (wait -= dt) <= 0) finish();
      const h = L.s.hero;
      if (h.hp !== hp || h.max !== most) {
        while (dots.length < h.max) {
          const i = document.createElement('i');
          hearts.append(i);
          dots.push(i);
        }
        while (dots.length > h.max) dots.pop().remove();
        dots.forEach((d, i) => {
          d.className = i < h.hp ? (i >= hp && hp >= 0 ? 'pop' : '') : 'off';
        });
        hp = h.hp;
        most = h.max;
        hearts.setAttribute('aria-label', `${hp} beads of life left`);
        hearts.classList.toggle('low', hp === 1);
        showH = 3.2;
      }
      if (L.beads !== beads) {
        if (beads >= 0) {
          showC = 2.6;
          count.classList.remove('pop');
          restyle(count);
          count.classList.add('pop');
        }
        beads = L.beads;
        num.textContent = beads;
        ring_.style.setProperty('--r', beads % 100);
        if (!num.parentNode) count.append(num, ring_, golden);
      }
      {
        const g = ctx.finds?.gold ?? 0;
        if (g !== golds) {
          if (g > golds && L.time > 1) {
            showC = 4;
            count.classList.remove('gold');
            restyle(count);
            count.classList.add('gold');
          }
          golds = g;
          golden.innerHTML = gold_.repeat(g);
        }
      }
      showH -= dt;
      showC -= dt;
      const menu = document.body.classList.contains('menu');
      if (menu !== menu_) {
        menu_ = menu;
        sheet.innerHTML = menu && L.clock > 1 ? map(-1) : '';
      }
      hearts.classList.toggle('on', !L.won && (showH > 0 || hp <= 2 || menu));
      count.classList.toggle('on', !L.won && (showC > 0 || (menu && beads > 0)));
    },
  };
}
