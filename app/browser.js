// What a browser only lets JavaScript do: hand events to Blood, put its shapes on the canvas
// and its markup in the page, and reach files, the clipboard and the network. No graph rules.
'use strict';
const $ = s => document.querySelector(s);
const stage = $('#stage'), utf8 = new TextEncoder(), text = new TextDecoder();
const bytes64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
// The icons are drawn from the page, and the rest is on its way already (`main.blood`).
document.body.insertAdjacentHTML('afterbegin', ICONS);
const part = async name => { const r = await fetch(PARTS[name]); if (!r.ok) throw Error(name); return r; };
const arriving = [WebAssembly.compileStreaming(part('graph')), part('catalog').then(r => r.arrayBuffer())];
const none = new Uint8Array();

let program, types, wasm, desk, state = none, out, given;
function begin() {
  const bytes = (at, n) => new Uint8Array(wasm.memory.buffer, at >>> 0, n), copy = (at, n) => bytes(at, n).slice(), words = (at, n) => n ? text.decode(bytes(at, n)) : '';
  wasm = new WebAssembly.Instance(program, {env: {
    show(ops, n, a, an, b, bn, c, cn, d, dn) { out = {ops: new Float64Array(wasm.memory.buffer, ops >>> 0, n).slice(), words: words(a, an), parts: words(b, bn), acts: JSON.parse(words(c, cn)), cursor: words(d, dn)}; },
    kept(...at) { given = [copy(at[0], at[1]), copy(at[2], at[3])]; }
  }}).exports;
  wasm.__wasm_call_ctors();
  desk = call('start', crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, state, types);
}
// Lend Blood some bytes for one call.
function call(name, first, ...lent) {
  const put = lent.map(b => { const at = wasm.blood_alloc(Math.max(b.length, 1), 16) >>> 0; new Uint8Array(wasm.memory.buffer).set(b, at); return [at, b.length]; });
  const answer = wasm[name](first, ...put.flat());
  for (const [at, n] of put) wasm.blood_free(at, Math.max(n, 1));
  return answer;
}

let queue = [], waiting = 0, clip = null;
const send = (t, more) => { queue.push({t, now: Date.now(), ...more}); soon(); };
// Everything drawn is drawn once a screen frame, and Blood is told when that is.
const soon = () => { waiting ||= requestAnimationFrame(at => { queue.push({t: 'frame', x: at, now: Date.now()}); flush(); }); };
const now = (t, more, file) => { send(t, more); flush(file); };
function flush(file = none) {
  cancelAnimationFrame(waiting); waiting = 0;
  if (!queue.length) return;
  const quiet = queue.every(e => e.t === 'beat' || e.t === 'heard' || e.t === 'frame');
  const events = utf8.encode(JSON.stringify(queue)); queue = []; out = null;
  try { call('step', desk, events, file); } catch (error) {
    // Start again from what was kept last, without what broke it.
    console.error(error, events.length < 2000 ? text.decode(events) : ''); begin(); size(); return;
  }
  const {ops, words, parts, acts, cursor} = out;
  if (stage.style.cursor !== cursor) stage.style.cursor = cursor;
  picture = {ops, words: words.split('\n')};
  // The canvas first: a font set on it after the page changed makes the browser style all of it.
  draw();
  if (parts) for (const [name, html] of Object.entries(JSON.parse(parts))) fill(name, html);
  acts.forEach(act);
  if (!quiet) { clearTimeout(keeping); keeping = setTimeout(keep, 400); }
}
let keeping = 0;

// The canvas. `pen.blood` lists the codes.
let picture = {ops: [], words: []}, flowing = 0, canvas, pen;
const colors = new Map(), icons = new Map(), widths = new Map(), still = matchMedia('(prefers-reduced-motion:reduce)');
const color = n => { let c = colors.get(n); if (!c) colors.set(n, c = '#' + n.toString(16).padStart(8, '0')); return c; };
const glyph = name => { if (!icons.has(name)) icons.set(name, new Path2D(document.getElementById('i-' + name)?.firstElementChild.getAttribute('d') ?? '')); return icons.get(name); };
// The game's icons are white; each is coloured once. Without the artwork there are dots.
const tints = new Map();
function tinted(name, c) {
  const key = name + c;
  if (tints.has(key)) return tints.get(key);
  tints.set(key, null);
  if (!name) return null;
  const pic = new Image();
  pic.onload = () => { const t = Object.assign(document.createElement('canvas'), {width: pic.width, height: pic.height}), g = t.getContext('2d'); g.drawImage(pic, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color(c); g.fillRect(0, 0, t.width, t.height); tints.set(key, t); draw(); };
  pic.src = `icons/${name}.png`;
  return null;
}
function width(s) {
  const key = pen.font + s; let w = widths.get(key);
  if (w === undefined) { if (widths.size > 20000) widths.clear(); widths.set(key, w = pen.measureText(s).width); }
  return w;
}
function shorten(s, room) {
  if (!room || width(s) <= room) return s;
  let a = 0, b = s.length;
  while (a < b) { const m = (a + b + 1) >> 1; if (width(s.slice(0, m) + '…') <= room) a = m; else b = m - 1; }
  return a ? s.slice(0, a).trimEnd() + '…' : '';
}
// A blur drawn for every node every frame is most of a frame, so each kind is blurred once,
// and its corners and sides are stretched to fit.
const shadows = new Map();
function shadow(x, y, w, h, r, blur, c) {
  const kind = c + '/' + Math.round(blur / r * 20), U = 32;
  let s = shadows.get(kind);
  if (!s) {
    const b = blur / r * U, edge = Math.ceil(b * 1.2), side = Math.ceil(edge + U + b), n = side * 2 + 2;
    s = {n, side, edge, pic: Object.assign(document.createElement('canvas'), {width: n, height: n})};
    const g = s.pic.getContext('2d'); g.shadowColor = color(c); g.shadowBlur = b; g.shadowOffsetX = n * 2; g.beginPath(); g.roundRect(edge - n * 2, edge, n - edge * 2, n - edge * 2, U); g.fill();
    shadows.set(kind, s);
  }
  const k = Math.min(r / U, w / 2 / (s.side - s.edge), h / 2 / (s.side - s.edge)), e = s.edge * k, d = s.side * k, {pic, side, n} = s;
  const X = [x - e, x - e + d, x + w + e - d], Y = [y - e, y - e + d, y + h + e - d], A = [d, w + 2 * e - 2 * d, d], B = [d, h + 2 * e - 2 * d, d], from = [0, side, n - side], size = [side, 2, side];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i !== 1 || j !== 1) && A[i] > 0 && B[j] > 0) pen.drawImage(pic, from[i], from[j], size[i], size[j], X[i], Y[j], A[i], B[j]);
}
// The grid's dots are the page's background, so only a move of the view repaints them.
function dots(x, y, gap, r, c) {
  const look = `${x - gap / 2}px ${y - gap / 2}px/${gap}px ${gap}px radial-gradient(circle,${color(c)} ${r - .35}px,transparent ${r + .35}px)`;
  if (dots.look !== look) stage.style.background = dots.look = look;
}
// Asking a browser its size makes it lay the page out, so it's asked only when it changes.
const view = {};
const measure = () => { view.dpr = devicePixelRatio || 1; view.W = innerWidth; view.H = innerHeight; };
measure();
function draw() {
  // A graphics driver that restarts takes the canvas with it, so make another.
  if (!pen || pen.isContextLost?.()) { canvas = document.createElement('canvas'); pen = canvas.getContext('2d'); stage.replaceChildren(canvas); canvas.addEventListener('contextlost', () => setTimeout(draw, 100)); }
  const {dpr, W, H} = view, {ops: o, words} = picture;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.clearRect(0, 0, W, H); pen.lineCap = pen.lineJoin = 'round'; pen.textBaseline = 'middle';
  let flow = false, dotted = false;
  const paint = (fill, line, w) => { if (fill & 255) { pen.fillStyle = color(fill); pen.fill(); } if (line & 255 && w) { pen.strokeStyle = color(line); pen.lineWidth = w; pen.stroke(); } };
  for (let i = 0; i < o.length;) switch (o[i++]) {
    case 1: { const [x, y, w, h, a, b, f, l, t] = o.slice(i, i += 9); pen.beginPath(); pen.roundRect(x, y, w, h, [a, a, b, b]); paint(f, l, t); break; }
    case 2: { const [x, y, w, h, r, blur, drop, c] = o.slice(i, i += 8); shadow(x, y + drop, w, h, r, blur, c); break; }
    case 3: pen.beginPath(); break;
    case 4: pen.moveTo(o[i++], o[i++]); break;
    case 5: pen.lineTo(o[i++], o[i++]); break;
    case 6: pen.bezierCurveTo(o[i++], o[i++], o[i++], o[i++], o[i++], o[i++]); break;
    case 7: pen.closePath(); break;
    case 8: { const c = o[i++], w = o[i++], d = o[i++], f = o[i++]; pen.strokeStyle = color(c); pen.lineWidth = w; if (d) { pen.setLineDash(d > 0 ? [d, d] : [.01, -d]); if (f) { flow = true; pen.lineDashOffset = -performance.now() / 28 % (d * 2); } } pen.stroke(); if (d) { pen.setLineDash([]); pen.lineDashOffset = 0; } break; }
    case 9: pen.fillStyle = color(o[i++]); pen.fill(); break;
    case 10: { const [n, x, y, size, weight, c, side, room] = o.slice(i, i += 8); pen.font = `${weight} ${size}px Inter`; pen.textAlign = ['left', 'center', 'right'][side]; pen.fillStyle = color(c); pen.fillText(shorten(words[n], room), x, y); break; }
    case 11: { const [x, y, r, f, l, w] = o.slice(i, i += 6); pen.beginPath(); pen.arc(x, y, r, 0, 7); paint(f, l, w); break; }
    case 12: { const [n, x, y, size, c] = o.slice(i, i += 5); pen.save(); pen.translate(x - size / 2, y - size / 2); pen.scale(size / 256, size / 256); pen.fillStyle = color(c); pen.fill(glyph(words[n])); pen.restore(); break; }
    case 13: { const [x, y, gap, r, c] = o.slice(i, i += 5); dots(x, y, gap, r, c); dotted = true; break; }
    case 14: pen.save(); pen.beginPath(); pen.rect(o[i++], o[i++], o[i++], o[i++]); pen.clip(); break;
    case 15: pen.restore(); break;
    case 16: { const [x, y, w, h, a, b, l, r] = o.slice(i, i += 8), g = pen.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, color(l)); g.addColorStop(1, color(r)); pen.beginPath(); pen.roundRect(x, y, w, h, [a, a, b, b]); pen.fillStyle = g; pen.fill(); break; }
    case 17: { const [n, x, y, size, c] = o.slice(i, i += 5), pic = tinted(words[n], c); if (pic) pen.drawImage(pic, x - size / 2, y - size / 2, size, size); else { pen.beginPath(); pen.arc(x, y, size * .32, 0, 7); pen.fillStyle = color(c); pen.fill(); } break; }
    default: throw Error('Unknown shape');
  }
  if (!dotted && dots.look) stage.style.background = dots.look = '';
  cancelAnimationFrame(flowing); flowing = flow && !still.matches ? requestAnimationFrame(draw) : 0;
}

// The page. Markup is matched to what's there, so focus, scrolling and typing survive.
const shown = {};
let heard = null;
function fill(name, html) {
  if (shown[name] === html) return;
  const picked = name === 'edit' && !$('.choices') && html.includes('choices');
  if (name === 'edit') hush();
  shown[name] = html;
  const next = document.createElement('template'); next.innerHTML = html;
  match($('#' + name), next.content);
  if (picked) $('.choices [aria-current]')?.scrollIntoView({block: 'center'});
}
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || a.dataset.in === b.dataset.in && a.dataset.key === b.dataset.key);
function match(old, next) {
  let a = old.firstChild;
  for (const b of [...next.childNodes]) {
    if (a && same(a, b)) {
      if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; }
      else {
        const was = [a.getAttribute('value'), a.nodeName === 'TEXTAREA' && a.defaultValue], is = [b.getAttribute('value'), b.nodeName === 'TEXTAREA' && b.defaultValue];
        for (const {name} of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
        for (const {name, value} of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
        match(a, b);
        if (is[0] !== was[0] && a.value !== is[0]) a.value = is[0] ?? '';
        if (is[1] !== was[1] && a.value !== is[1]) a.value = is[1];
      }
      a = a.nextSibling;
    } else {
      old.insertBefore(b, a);
      const field = b.nodeType === 1 && (b.matches('[data-focus],.pop input') ? b : b.querySelector('[data-focus],.pop input,.dialog input,.dialog textarea'));
      if (field) { field.focus({preventScroll: true}); field.select(); }
    }
  }
  while (a) { const gone = a; a = a.nextSibling; gone.remove(); }
  const row = old.querySelector?.('.finder [aria-current=true],.names [aria-current=true]'); row?.scrollIntoView({block: 'nearest'});
}

// What Blood asks for.
function act(a) {
  switch (a.do) {
    case 'open': $('#file').click(); break;
    case 'example': part('example').then(async r => now('load', {k: 'Example'}, new Uint8Array(await r.arrayBuffer()))).catch(fail); break;
    case 'waypoint': post({op: 'waypoint', link: a.link}, 'work').then(async r => { now('load', {k: r.name}, await unzip(r.bytes)); if (r.kept) post({op: 'waypoint', link: a.link, have: r.version}, 'work').then(n => n.bytes && now('newer', {v: a.link}), () => {}); }).catch(fail); break;
    case 'copy': copy(a.text); break;
    case 'save': { const link = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([a.text], {type: 'application/json'})), download: a.name.replace(/[^\w -]+/g, '') + '.json'}); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 9999); break; }
    case 'focus': { const f = $(`[data-in="${a.field}"]`); f?.focus(); f?.select(); break; }
    case 'toast': clearTimeout(act.toast); act.toast = setTimeout(() => now('quiet'), 2800); break;
    case 'remember': for (const k of ['name', 'far', 'colors', 'visited', 'apart']) if (k in a) localStorage[k] = a[k]; break;
    case 'visit': open(a.url, '_blank', 'noopener'); break;
    case 'create': post({op: 'create', doc: a.doc}).then(r => { history.replaceState(null, '', base + 'p/' + r.room); room = r.room; now('entered', {v: room}); listen(); }).catch(fail); break;
    case 'join': location.href = base + 'p/' + a.room; break;
    case 'left': goodbye(); room = ''; history.replaceState(null, '', base); clearTimeout(beating); beating = 0; listen(); break;
    case 'sync': me = a.body.me.id; post(a.body).then(r => now('heard', {v: JSON.stringify(r)}), () => now('lost')); break;
    case 'answer': post({op: 'ask', room, comment: a.comment}, 'work').catch(fail); break;
    case 'look': look().catch(fail); break;
    case 'public': post({op: 'public', on: a.on, lasting: a.lasting}).then(follow).catch(fail); break;
    case 'frame': soon(); break;
    case 'beat': beatIn(a.after); break;
  }
}
const unzip = async s => new Uint8Array(await new Response(new Blob([bytes64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const fail = error => now('fail', {v: error.message});
async function post(body, to = 'api') {
  const r = await fetch(base + to, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}).catch(() => { throw Error('Can’t reach the server'); });
  const data = await r.json().catch(() => ({error: 'The server gave no answer'}));
  if (data.error) throw Error(data.error);
  return data;
}
function copy(s) {
  if (clip) { clip.setData('text/plain', s); return; }
  const from = document.activeElement, box = document.body.appendChild(Object.assign(document.createElement('textarea'), {value: s}));
  box.style = 'position:fixed;opacity:0'; box.select(); document.execCommand('copy'); box.remove(); from?.focus?.();
}
const store = new Promise(done => { const r = indexedDB.open('forge-graph', 1); r.onupgradeneeded = () => r.result.createObjectStore('kept'); r.onsuccess = () => done(r.result); r.onerror = () => done(null); });
// Where this is served from, and the project in the address: `p/<project>`.
const base = document.baseURI.replace(/[^/]*$/, '');
let room = location.pathname.match(/\/p\/([a-z0-9]{16})$/)?.[1] ?? '';
const slot = () => room || 'last';
let beating = 0, me = '';
// Asked for on every frame while wires settle, so the first asking stands.
const beatIn = ms => { beating ||= setTimeout(() => { beating = 0; now('beat'); }, ms); };
// The project is stored apart from where its reader is, so looking about doesn't store it again.
async function keep() {
  if (!desk) return;
  clearTimeout(keeping);
  wasm.pack(desk); state = given[0]; wasm.save(desk);
  const [place, project] = given, to = slot(), db = await store;
  if (db) await new Promise(done => { const t = db.transaction('kept', 'readwrite'), all = t.objectStore('kept'); all.put(place, to); if (project.length) all.put(project, to + '/project'); t.oncomplete = t.onerror = done; });
}
async function kept() {
  const db = await store; if (!db) return null;
  const get = key => new Promise(done => { const r = db.transaction('kept').objectStore('kept').get(key); r.onsuccess = () => done(r.result); r.onerror = () => done(null); });
  const [place, project] = await Promise.all([get(slot()), room ? null : get(slot() + '/project')]);
  if (typeof place === 'string') return utf8.encode(place);
  if (!place || !project) return place;
  const start = place.subarray(0, place.length - 1), between = utf8.encode(',"project":'), whole = new Uint8Array(start.length + between.length + project.length + 1);
  whole.set(start); whole.set(between, start.length); whole.set(project, start.length + between.length); whole[whole.length - 1] = 125;
  return whole;
}

// Events.
let last = {t: 0, n: 0}, spaced = 0;
const at = e => ({x: e.clientX, y: e.clientY, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey, alt: e.altKey});
stage.onpointerdown = e => {
  document.activeElement?.blur(); stage.setPointerCapture(e.pointerId);
  const near = e.timeStamp - last.t < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 5 && e.button === last.b;
  last = {t: e.timeStamp, x: e.clientX, y: e.clientY, b: e.button, n: near ? last.n + 1 : 1}; spaced = 0;
  now('down', {...at(e), b: e.button, n: last.n}); e.preventDefault();
};
stage.onpointermove = e => { for (const m of e.buttons && e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) send('move', at(m)); };
stage.onpointerup = e => now('up', {...at(e), b: e.button});
stage.onpointercancel = () => now('cancel');
stage.onpointerleave = () => send('leave');
// A trackpad scrolls in small or sideways steps and pans; a wheel jumps and zooms.
let pad = false, rolled = 0;
stage.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.timeStamp - rolled > 250) pad = !e.deltaMode && (e.deltaX !== 0 || Math.abs(e.deltaY) < 50);
  rolled = e.timeStamp;
  const unit = e.deltaMode ? 33 : 1;
  send('wheel', {...at(e), dx: e.deltaX * unit, dy: e.deltaY * unit, b: +pad});
}, {passive: false});
// Safari says a pinch its own way.
let spread = 1;
for (const kind of ['gesturestart', 'gesturechange', 'gestureend']) stage.addEventListener(kind, e => {
  e.preventDefault();
  if (kind === 'gesturechange') send('wheel', {x: e.clientX, y: e.clientY, ctrl: true, dx: 0, dy: -100 * Math.log(e.scale / spread), b: 1});
  spread = e.scale;
}, {passive: false});
addEventListener('contextmenu', e => {
  if (!e.target.closest('input,textarea,pre')) e.preventDefault();
  const row = e.target.closest('[data-menu]'); if (row) command('list-menu:' + row.dataset.menu, {x: e.clientX, y: e.clientY});
});
// A panel's edge, and a row carried out of its list onto the canvas.
let carried = null;
addEventListener('pointerdown', e => {
  carried = null;
  const grip = e.target.closest('[data-grip]'), row = !e.button && e.target.closest('[data-carry]');
  if (!grip && !row) return;
  const stop = new AbortController(), on = (kind, f) => addEventListener(kind, f, {signal: stop.signal});
  let ghost;
  on('pointermove', m => {
    if (grip) { grip.classList.add('held'); send('grip', {x: m.clientX}); return; }
    if (!ghost && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 6) return;
    ghost ??= document.body.appendChild(Object.assign(document.createElement('div'), {className: 'ghost', textContent: row.querySelector('span').firstChild.textContent}));
    ghost.style.left = m.clientX + 'px'; ghost.style.top = m.clientY + 'px'; carried = row;
  });
  const end = u => { stop.abort(); grip?.classList.remove('held'); if (ghost) { ghost.remove(); if (u.type === 'pointerup') now('carry', {k: row.dataset.carry, ...at(u)}); setTimeout(() => { carried = null; }); } };
  on('pointerup', end); on('pointercancel', end);
});
addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (!b || b.nodeName === 'FORM') return; if (b.closest('form')) { b.closest('form').requestSubmit(); return; } if (carried) { carried = null; return; } const r = b.getBoundingClientRect(); command(b.dataset.cmd, {x: r.left, y: r.bottom + 4}); });
// One sound at a time, and none once its list is gone.
function hush() { if (!heard) return; heard.pause(); heard.from.setAttribute('aria-pressed', 'false'); heard = null; }
addEventListener('click', e => {
  const b = e.target.closest('[data-play]'); if (!b) return;
  const again = heard?.from === b; hush(); if (again) return;
  heard = Object.assign(new Audio(b.dataset.play), {loop: !!b.dataset.loop, from: b, onended: hush, onerror: hush});
  b.setAttribute('aria-pressed', 'true'); heard.play().catch(hush);
});
addEventListener('dblclick', e => { const b = e.target.closest('[data-twice]'); if (b) command(b.dataset.twice); });
addEventListener('submit', e => { e.preventDefault(); now('cmd', {k: e.target.dataset.cmd, v: e.target.querySelector('input').value}); });
function command(k, more) {
  if (k === 'refresh') { keep().then(() => location.reload()); return; }
  if (k === 'later') { $('#update').hidden = true; return; }
  if (k === 'update-later') { $('#fresh').hidden = true; watch.later = true; return; }
  if (k === 'update-now') { update(); return; }
  const talk = $('[data-in=talk]');
  now('cmd', {...more, k, v: k === 'post' && talk ? talk.value : ''});
}
// A color is one change once it's chosen, not one for every shade on the way.
addEventListener('change', e => { if (e.target.type === 'color') now('in', {k: e.target.dataset.in, v: e.target.value}); });
addEventListener('input', e => { if (e.target.dataset.in && e.target.type !== 'color') now('in', {k: e.target.dataset.in, v: e.target.value}); });
const TAKEN = new Set('abdfgsozy'.split(''));
addEventListener('keydown', e => {
  if (e.isComposing) return;
  const field = e.target.dataset?.in ?? '', ctrl = e.ctrlKey || e.metaKey, more = {k: e.key, v: field, shift: e.shiftKey, ctrl, alt: e.altKey};
  if (field) {
    if (e.target.type === 'range' && e.key !== 'Escape') return;
    if (!['Enter', 'Escape', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    if (field === 'talk' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const v = e.target.value; e.target.value = ''; if (v.trim()) now('cmd', {k: 'post', v}); return; }
    if (e.target.nodeName === 'TEXTAREA' && !(e.key === 'Escape' || ctrl)) return;
    if (field === 'link' && e.key === 'Enter') return;
    if (e.key !== 'Tab' || field === 'edit') e.preventDefault();
    if (e.key === 'Escape') e.target.blur();
    now('key', more); return;
  }
  if (e.target.nodeName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
  if (ctrl ? !TAKEN.has(e.key.toLowerCase()) : /^F([1-7]|9|1\d)$/.test(e.key)) return;
  if (e.key === ' ') { e.preventDefault(); if (e.repeat) return; spaced = e.timeStamp; }
  if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); now('key', more); }
});
addEventListener('keyup', e => { if (e.key === ' ' && !e.target.dataset?.in) now('keyup', {k: ' ', v: spaced && e.timeStamp - spaced < 220 ? 'tap' : ''}); });
for (const kind of ['copy', 'cut']) addEventListener(kind, e => { if (e.target.dataset?.in || String(getSelection())) return; e.preventDefault(); clip = e.clipboardData; now('cmd', {k: kind}); clip = null; });
addEventListener('paste', e => { if (e.target.dataset?.in) return; e.preventDefault(); const f = e.clipboardData.files[0]; if (f) read(f); else now('paste', {v: e.clipboardData.getData('text/plain')}); });
const read = async f => now('load', {k: f.name.replace(/\.\w+$/, '')}, new Uint8Array(await f.arrayBuffer()));
$('#file').onchange = e => { if (e.target.files[0]) read(e.target.files[0]); e.target.value = ''; };
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) read(e.dataTransfer.files[0]); });
const size = () => { measure(); now('size', {x: view.W, y: view.H, b: +still.matches, v: base}); };
addEventListener('resize', size);
addEventListener('pagehide', () => { keep(); if (room) goodbye(); });
const goodbye = () => navigator.sendBeacon(base + 'api', new Blob([JSON.stringify({op: 'leave', room, id: me})], {type: 'application/json'}));

// The server says what happens in the project as it happens. A page nobody looks at lets go,
// so it costs nothing, and catches up when it's looked at.
// Some proxies open the stream and hold back what's in it, so it counts once something came.
let stream = null, resting = 0, proven = false;
function listen() {
  stream?.close();
  proven = false;
  stream = new EventSource(base + 'events' + (room ? `?room=${room}&id=${me}` : ''));
  stream.onmessage = e => { proven = true; now('told', {v: e.data}); };
  stream.onopen = () => { watch(); if (room) now('beat'); };
}
const listening = () => proven && stream?.readyState === EventSource.OPEN;
document.addEventListener('visibilitychange', () => {
  clearTimeout(resting);
  if (document.hidden) resting = setTimeout(() => { stream?.close(); stream = null; }, 60000);
  else if (!stream) listen();
});
// Without a stream, as behind a proxy that holds it back, it asks.
setInterval(() => { if (room && !document.hidden && !listening()) now('beat'); }, 1500);
setInterval(() => { if (!document.hidden) watch(); }, 600000);
setInterval(() => { if (stream?.readyState === EventSource.CLOSED) listen(); }, 5000);

async function watch() {
  const v = await fetch(base + 'version', {cache: 'no-store'}).then(r => r.json()).catch(() => null);
  if (!v) return null;
  now('door', {k: v.url, v: v.state + '\n' + (v.go ?? ''), b: +!!v.own, shift: !!v.lasting});
  if (v.version !== VERSION && watch.seen !== v.version) { watch.seen = v.version; $('#update').hidden = false; }
  if (v.next && !watch.later && !updating) {
    const bar = $('#fresh'), [, , go] = bar.children;
    bar.firstChild.textContent = `Version ${v.next} is out`; go.lastChild.textContent = v.can ? 'Update' : 'See it'; go.dataset.can = v.can ? 1 : ''; bar.hidden = false;
  }
  if (v.model) now('in', {k: 'model', v: '1'});
  return v;
}
async function look() {
  watch.later = false; await post({op: 'look'});
  for (let i = 0; i < 40; i++) {
    const v = await watch();
    if (v?.next) return;
    if (v && !v.looking) { fail(Error(`Version ${v.release} is the newest`)); return; }
    await new Promise(done => setTimeout(done, 500));
  }
}
// The server puts a new version in its place and starts again, and the page after it.
let updating = false;
async function update() {
  const bar = $('#fresh'), [say, later, go] = bar.children;
  if (!go.dataset.can) { open('https://github.com/artificeslab/forge-graph/releases/latest', '_blank', 'noopener'); return; }
  const was = await fetch(base + 'version', {cache: 'no-store'}).then(r => r.json()).catch(() => null);
  if (!was) return;
  updating = true; later.hidden = go.hidden = true; say.textContent = 'Starting…';
  const stop = why => { updating = false; say.textContent = why; later.hidden = go.hidden = false; };
  try { await post({op: 'update'}); } catch (e) { stop(e.message); return; }
  for (let gone = 0; gone < 90;) {
    await new Promise(done => setTimeout(done, 700));
    const v = await fetch(base + 'version', {cache: 'no-store'}).then(r => r.json()).catch(() => null);
    if (!v) { gone++; say.textContent = 'Starting again…'; continue; }
    if (v.release !== was.release) { await keep(); location.reload(); return; }
    if (v.update) say.textContent = v.update;
    if (v.update && !v.update.endsWith('…')) { stop(v.update); return; }
  }
  stop('It didn’t start again. Look at its window.');
}
// While a public link is being made, what the server says of it.
let following = 0;
async function follow() {
  // One at a time: the newest wish.
  for (const mine = ++following; mine === following;) { const v = await watch(); if (v && !v.state.endsWith('…')) return; await new Promise(done => setTimeout(done, 700)); }
}

async function join() {
  const r = await opening;
  if (!r?.ok) { room = ''; history.replaceState(null, '', base); fail(Error(r ? 'That project is gone' : 'Can’t reach the server')); return; }
  now('load', {v: room}, new Uint8Array(await r.arrayBuffer()));
}
const visit = () => { const at = decodeURIComponent(location.hash.slice(1)); if (at) command('at:' + at); };
addEventListener('hashchange', visit);
const who = localStorage.who ??= crypto.getRandomValues(new Uint32Array(4)).join('-');
const opening = room && fetch(base + `p/${room}/doc`).catch(() => null);
Promise.all([...arriving, document.fonts.load('400 12px Inter'), document.fonts.load('600 12px Inter')]).then(async ([code, bytes]) => {
  program = code; types = new Uint8Array(bytes); begin();
  size();
  for (const [k, name] of [['who', 'who'], ['me', 'name'], ['far', 'far'], ['colors', 'colors'], ['visited', 'visited'], ['apart', 'apart']]) if (localStorage[name]) now('in', {k, v: localStorage[name]});
  if (room) await join();
  const doc = await kept();
  if (doc) now('load', {v: 'kept'}, doc);
  visit(); listen(); watch();
}).catch(e => { document.body.append('This page couldn’t start. Refresh to try again.'); throw e; });
