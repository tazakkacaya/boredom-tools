import { PDFDocument, degrees } from './vendor/pdf-lib.esm.min.js';
import { zipSync } from './vendor/fflate.js';
import Sortable from './vendor/sortable.js';
import { setupQr } from './qr.js';
import { setupAquarium, TEST } from './aquarium.js';

const $ = s => document.querySelector(s);
const size = n => n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(2)} MB`;
const base = name => name.replace(/\.[^.]+$/, '');
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const isImage = f => /^image\/(jpeg|png|webp|bmp|gif)$/.test(f.type);

/* ---------- tabs ---------- */
const tabs = [...document.querySelectorAll('[role=tab]')];
function select(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  }
}
tabs.forEach((t, i) => {
  t.onclick = () => select(t);
  t.onkeydown = e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const next = tabs[(i + d + tabs.length) % tabs.length];
    select(next); next.focus();
  };
});

/* ---------- shared ---------- */
// Hands over the chosen files, plus a check that nothing newer was chosen since.
function dropzone(id, onFiles) {
  const zone = document.getElementById(id), input = zone.querySelector('input'), out = zone.closest('[role=tabpanel]').querySelector('.out');
  let picks = 0;
  const pick = files => {
    if (!files.length) return;
    const mine = ++picks;
    outdated(out);
    onFiles(files, () => mine === picks);
  };
  input.onchange = () => { pick([...input.files]); input.value = ''; };
  zone.ondragover = e => { e.preventDefault(); zone.classList.add('over'); };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = e => { e.preventDefault(); zone.classList.remove('over'); pick([...e.dataTransfer.files]); };
}
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => e.preventDefault());

const urls = new WeakMap();
function status(el, text, error = false) {
  const focused = el.contains(document.activeElement);
  URL.revokeObjectURL(urls.get(el));
  urls.delete(el);
  el.replaceChildren();
  el.classList.toggle('error', error);
  el.textContent = text;
  if (focused) keepFocus(el);
}
// Focus that would fall back to the page goes to the download link, else the action button, else the message.
function keepFocus(out) {
  let next = out.querySelector('a') ?? out.parentElement.querySelector('[id^=go-]');
  if (next.disabled) { out.tabIndex = -1; next = out; }
  next.focus({ preventScroll: true });
}

// A job belongs to the files and settings it started with. Changing those stops it and drops its result.
const runs = new WeakMap();
const check = out => runs.get(out)?.signal.throwIfAborted();
const step = (out, text) => { check(out); status(out, text); };
function outdated(out) {
  runs.get(out)?.abort();
  status(out, '');
}
document.querySelectorAll('[role=tabpanel]').forEach(panel => {
  const out = panel.querySelector('.out');
  // Files report through their dropzone, the name field in .out changes nothing, and placed signatures keep their ink.
  const changed = ({ target: t }) => { if (t.type !== 'file' && t.id !== 'pen' && !out.contains(t)) outdated(out); };
  for (const type of ['input', 'change']) panel.addEventListener(type, changed, true);
});

function result(el, blob, name, message) {
  check(el);
  URL.revokeObjectURL(urls.get(el));
  const url = URL.createObjectURL(blob);
  urls.set(el, url);
  el.classList.remove('error');
  const p = document.createElement('p');
  p.textContent = message;
  const a = document.createElement('a');
  a.className = 'button';
  a.href = url;
  a.textContent = 'Download';

  const ext = name.match(/\.[^.]+$/)?.[0] ?? '', original = name.slice(0, name.length - ext.length);
  const field = document.createElement('label'), input = document.createElement('input'), box = document.createElement('span'), end = document.createElement('span');
  field.className = 'save-as'; box.className = 'name-box';
  input.type = 'text'; input.value = original; input.spellcheck = false; input.autocomplete = 'off'; input.maxLength = 120;
  end.textContent = ext;
  box.append(input, end);
  field.append('Save as', box);
  const rename = () => { a.download = cleanName(input.value, ext) || original; a.download += ext; };
  input.oninput = rename;
  input.onblur = () => { input.value = a.download.slice(0, a.download.length - ext.length); };
  input.onkeydown = e => { if (e.key === 'Enter') a.click(); };
  rename();
  el.replaceChildren(p, field, a);
}

// Drops characters that Windows or macOS refuse, and an ending the person typed themselves.
function cleanName(text, ext) {
  let clean = text.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim();
  if (ext && clean.toLowerCase().endsWith(ext.toLowerCase())) clean = clean.slice(0, -ext.length);
  return clean.replace(/^\.+|[. ]+$/g, '');
}

const working = new Map(); // button of a running job → whether it can be pressed once the job ends
function enable(button, on) {
  if (working.has(button)) working.set(button, on); else button.disabled = !on;
}
async function busy(button, out, job) {
  const focused = document.activeElement === button, run = new AbortController();
  runs.set(out, run);
  working.set(button, true);
  button.disabled = true;
  try { await job(); }
  catch (e) { if (!run.signal.aborted) status(out, e.message || 'Something went wrong with this file.', true); }
  finally {
    button.disabled = !working.get(button);
    working.delete(button);
    // Disabling the button dropped its focus. Someone who moved on meanwhile is left alone.
    if (focused && [button, document.body].includes(document.activeElement)) keepFocus(out);
  }
}

function ghost(input, options, signal) {
  return new Promise((resolve, reject) => {
    const w = new Worker('./gs-worker.js', { type: 'module' });
    const fail = msg => { w.terminate(); reject(new Error(msg)); };
    signal.addEventListener('abort', () => fail('Stopped'));
    w.onmessage = ({ data }) => {
      if (!data.ok) return fail(data.error);
      w.terminate(); resolve(data.result);
    };
    w.onerror = () => fail('The PDF engine stopped. The file may be too large for this device.');
    w.postMessage({ input, options });
  });
}

async function loadPdfjs() {
  const pdfjs = await import('./vendor/pdf.min.js');
  pdfjs.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
  return pdfjs;
}
const openForDrawing = (pdfjs, data) => pdfjs.getDocument({ data, standardFontDataUrl: './vendor/standard_fonts/', cMapUrl: './vendor/cmaps/', cMapPacked: true, wasmUrl: './vendor/pdfjs-wasm/' });

// The file itself is at fault, unlike a preview that fails for another reason.
class Unreadable extends Error {}
async function openDrawing(file) {
  const task = openForDrawing(await loadPdfjs(), new Uint8Array(await file.arrayBuffer()));
  try { return { task, doc: await task.promise }; }
  catch (e) {
    task.destroy();
    throw /^(InvalidPDF|Password)Exception$/.test(e.name) ? new Unreadable('This file could not be opened. It may be damaged or password protected.') : e;
  }
}
async function openImage(file, name = 'This image') {
  try { return await createImageBitmap(file); }
  catch { throw new Unreadable(`${name} could not be opened. It may be damaged or too large for this browser.`); }
}

/* ---------- windows ---------- */
const desk = $('.desk'), app = $('#app'), colors = $('#colors'), appIcon = $('#open-app'), colorsIcon = $('#open-colors');
const floating = matchMedia('(min-width:62.01rem)');
let top = 1;
const raise = win => { win.style.zIndex = ++top; };

function draggable(win) {
  const bar = win.querySelector('.titlebar');
  let x = 0, y = 0;
  const move = (nx, ny) => {
    // Keep the title bar reachable: never above the desktop, never fully off a side.
    const area = desk.getBoundingClientRect(), box = win.getBoundingClientRect();
    const left = box.left - x - area.left, up = box.top - y - area.top, keep = 140;
    x = Math.min(area.width - keep - left, Math.max(keep - box.width - left, nx));
    y = Math.max(-up, Math.min(area.height - bar.offsetHeight - up, ny));
    win.style.translate = `${x}px ${y}px`;
  };
  win.addEventListener('pointerdown', () => raise(win));
  bar.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button') || win.classList.contains('full')) return;
    if (win !== colors && !floating.matches) return;
    e.preventDefault(); // otherwise the drag also selects text
    const sx = e.clientX - x, sy = e.clientY - y;
    bar.setPointerCapture(e.pointerId);
    win.classList.add('moving');
    const onMove = m => move(m.clientX - sx, m.clientY - sy);
    const stop = () => {
      win.classList.remove('moving');
      bar.removeEventListener('pointermove', onMove);
      bar.removeEventListener('lostpointercapture', stop);
    };
    bar.addEventListener('pointermove', onMove);
    bar.addEventListener('lostpointercapture', stop);
  });
  addEventListener('resize', () => { if (!win.hidden && (x || y)) move(x, y); });
}
draggable(app);
draggable(colors);
draggable($('#qr'));
draggable($('#aquarium'));

function show(win, icon, on) {
  win.hidden = !on;
  icon.setAttribute('aria-expanded', on);
  if (!on) return;
  raise(win);
  win.style.order = -top; // on a phone windows stack, so the one just opened goes first
}
const mini = $('#mini');
function updateMini() {
  const tab = tabs.find(t => t.getAttribute('aria-selected') === 'true');
  const out = document.getElementById(tab.getAttribute('aria-controls')).querySelector('.out');
  $('#mini-status').textContent = out.querySelector('p')?.textContent || out.textContent || tab.textContent;
}
// Work keeps running while minimized, so the box follows its progress.
const progress = new MutationObserver(updateMini);
document.querySelectorAll('.out').forEach(out => progress.observe(out, { childList: true }));

// The window visibly shrinks into the corner box, and grows back out of it.
const flights = new WeakMap();
function fly(win, box, toBox) {
  flights.get(win)?.cancel();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return Promise.resolve();
  const from = win.getBoundingClientRect(), to = box.getBoundingClientRect();
  const small = { transformOrigin: '0 0', transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${to.width / from.width}, ${to.height / from.height})` };
  const full = { transformOrigin: '0 0', transform: 'none' };
  const flight = win.animate(toBox ? [full, small] : [small, full], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' });
  flights.set(win, flight);
  return flight.finished;
}

function openApp() {
  const wasMinimized = !mini.hidden;
  appIcon.classList.remove('minimized');
  if (location.hash) history.replaceState(null, '', location.pathname);
  show(app, appIcon, true);
  if (wasMinimized) fly(app, mini, false).catch(() => {});
  mini.hidden = true;
  tabs.find(t => t.getAttribute('aria-selected') === 'true').focus({ preventScroll: true });
  if (!floating.matches) scrollTo(0, 0);
}
appIcon.onclick = openApp;
mini.onclick = openApp;
$('#win-min').onclick = () => {
  appIcon.classList.add('minimized');
  updateMini();
  mini.hidden = false;
  mini.focus();
  // A cancelled flight means the window was reopened midway, so it stays visible.
  fly(app, mini, true).then(() => show(app, appIcon, false), () => {});
};
// Reloading is the surest way to drop private files and stop running work.
function closeApp() {
  // The reload would also wipe the QR window, so its content is carried over once.
  if (!qrWin.hidden || !qrMini.hidden) try { sessionStorage.setItem('qr', JSON.stringify({ open: !qrWin.hidden, ...qr.state() })); } catch { /* storage blocked: the QR window starts empty */ }
  history.replaceState(null, '', '#desktop');
  location.reload();
}
const hasFiles = () => Boolean(current || org || splitFile || merge.files.length || images.files.length || markFile || signFile || exportFile);
$('#win-close').onclick = () => hasFiles() ? $('#confirm').showModal() : closeApp();
$('#confirm-no').onclick = () => $('#confirm').close();
$('#confirm-yes').onclick = closeApp;
function toggleFull() {
  if (!floating.matches) return;
  const on = app.classList.toggle('full');
  $('#win-max').setAttribute('aria-pressed', on);
}
$('#win-max').onclick = toggleFull;
app.querySelector('.titlebar').ondblclick = e => { if (!e.target.closest('button')) toggleFull(); };
if (TEST || /^#(desktop|tank|link=.*)$/.test(location.hash)) show(app, appIcon, false);
document.documentElement.classList.remove('closed');

const qrWin = $('#qr'), qrMini = $('#qr-mini'), qrIcon = $('#open-qr');
const qr = setupQr({ cleanName, onChange: text => { $('#qr-mini-status').textContent = text; } });
function openQr() {
  const wasMinimized = !qrMini.hidden;
  qrIcon.classList.remove('minimized');
  show(qrWin, qrIcon, true);
  if (wasMinimized) fly(qrWin, qrMini, false).catch(() => {});
  qrMini.hidden = true;
  $('#qr-type-pick').focus({ preventScroll: true });
  if (!floating.matches) scrollTo(0, 0);
}
function minimizeQr() {
  qrIcon.classList.add('minimized');
  qrMini.hidden = false;
  qrMini.focus();
  fly(qrWin, qrMini, true).then(() => show(qrWin, qrIcon, false), () => {});
}
qrIcon.onclick = qrMini.onclick = openQr;
$('#qr-min').onclick = minimizeQr;
$('#qr-close').onclick = () => { show(qrWin, qrIcon, false); qr.clear(); qrIcon.focus(); };
// Escape first closes an open list, and holding the key down does not go on to the window.
// It minimizes instead of closing, so a stray press never wipes what was typed.
qrWin.tabIndex = -1; // clicking an empty part keeps the keyboard in this window
qrWin.onkeydown = e => { if (e.key === 'Escape' && !e.repeat && !e.isComposing && !document.querySelector(':popover-open')) minimizeQr(); };

// The aquarium saves itself, so it only needs Close. #tank in the address opens it directly.
const tankWin = $('#aquarium'), tankIcon = $('#open-aquarium'), aquarium = setupAquarium();
const keepTank = on => { try { on ? sessionStorage.setItem('tank', '1') : sessionStorage.removeItem('tank'); } catch { /* storage blocked: it stays closed after a reload */ } };
const tankMini = $('#tank-mini'), tankMax = $('#aqua-max');
function openTank() {
  const was = !tankMini.hidden; tankIcon.classList.remove('minimized');
  show(tankWin, tankIcon, true);
  if (was) { fly(tankWin, tankMini, false).catch(() => {}); aquarium.shrink(null); tankMini.hidden = true; }
  aquarium.open(); keepTank(true);
  if (!floating.matches) scrollTo(0, 0);
}
function closeTank() {
  aquarium.close(); keepTank(false);
  show(tankWin, tankIcon, false);
  tankIcon.focus();
}
tankIcon.onclick = $('#menu-aquarium').onclick = () => { openTank(); $('#aqua-main button').focus({ preventScroll: true }); };
$('#aqua-close').onclick = closeTank;
// Minimized, the living tank goes on in a small box in the corner.
$('#aqua-min').onclick = () => {
  tankIcon.classList.add('minimized'); aquarium.shrink($('#tank-pip')); tankMini.hidden = false; tankMini.focus({ preventScroll: true });
  fly(tankWin, tankMini, true).then(() => show(tankWin, tankIcon, false), () => {});
};
tankMini.onclick = () => { openTank(); $('#aqua-min').focus({ preventScroll: true }); };
tankMax.onclick = () => { const on = tankWin.classList.toggle('full'); tankMax.setAttribute('aria-pressed', on); tankMax.title = on ? 'Smaller size' : 'Full size'; tankMax.setAttribute('aria-label', tankMax.title); aquarium.fit(); };
tankWin.tabIndex = -1;
tankWin.onkeydown = e => { if (e.key === 'Escape' && !e.repeat && !aquarium.back()) closeTank(); };
let hadTank = false;
try { hadTank = sessionStorage.getItem('tank') === '1'; } catch { /* storage blocked */ }
// #link= carries the code of a tank from another device. It leaves the address at once, so it does not stay in the history.
function invited() { const code = location.hash.startsWith('#link=') && location.hash; if (!code) return false; history.replaceState(null, '', `${location.pathname}${location.search}#tank`); openTank(); aquarium.invite(code); return true; }
addEventListener('hashchange', invited);
if (!invited() && (hadTank || TEST || location.hash === '#tank')) openTank();

colorsIcon.onclick = () => {
  show(colors, colorsIcon, true);
  (colors.querySelector('[aria-pressed=true]') ?? $('#own-color')).focus();
};
const closeColors = () => { show(colors, colorsIcon, false); colorsIcon.focus(); };
$('#colors-close').onclick = closeColors;
colors.onkeydown = e => { if (e.key === 'Escape') closeColors(); };

/* ---------- menu bar ---------- */
const pdfMenu = $('#pdf-menu');
pdfMenu.append(...tabs.map(tab => {
  const item = document.createElement('button');
  item.type = 'button'; item.role = 'menuitem'; item.textContent = tab.textContent;
  item.onclick = () => { pdfMenu.hidePopover(); select(tab); openApp(); };
  return item;
}));
$('#menu-qr').onclick = openQr;
$('#menu-colors').onclick = () => colorsIcon.click();
document.querySelectorAll('.menu').forEach(menu => {
  const button = document.querySelector(`[popovertarget=${menu.id}]`);
  menu.addEventListener('toggle', e => {
    const open = e.newState === 'open', at = button.getBoundingClientRect();
    button.setAttribute('aria-expanded', open);
    if (!open) return;
    menu.style.top = `${at.bottom}px`;
    menu.style.left = `${Math.max(6, Math.min(at.left, innerWidth - menu.offsetWidth - 10))}px`;
    menu.querySelector('[role=menuitem]').focus();
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('[role=menuitem]')], i = items.indexOf(document.activeElement);
    const go = { ArrowDown: (i + 1) % items.length, ArrowUp: (i - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault(); items[go].focus();
  });
});
const clock = $('#clock');
function tick() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  const day = document.createElement('span');
  day.textContent = `${now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}  `;
  clock.replaceChildren(day, now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
  setTimeout(tick, 60000 - now % 60000);
}
tick();

/* ---------- dropdowns ---------- */
// Browsers draw the open list of a <select> in the system style, so this shows a matching one.
// The real <select> stays as the source of the value.
document.querySelectorAll('select').forEach(select => {
  const button = document.createElement('button'), list = document.createElement('ul');
  const label = document.querySelector(`label[for=${select.id}]`);
  button.type = 'button'; button.className = 'pick'; button.id = `${select.id}-pick`;
  button.setAttribute('aria-haspopup', 'listbox');
  list.className = 'options-list'; list.id = `${select.id}-list`; list.popover = 'auto';
  list.setAttribute('role', 'listbox');
  if (label) {
    label.htmlFor = button.id; label.id = `${select.id}-label`;
    button.setAttribute('aria-labelledby', `${label.id} ${button.id}`);
    list.setAttribute('aria-labelledby', label.id);
  } else list.setAttribute('aria-label', select.getAttribute('aria-label'));

  const items = [...select.options].map((option, i) => {
    const li = document.createElement('li');
    li.role = 'option'; li.tabIndex = -1; li.textContent = option.text;
    li.onclick = () => {
      if (select.selectedIndex !== i) { select.selectedIndex = i; select.dispatchEvent(new Event('change')); }
      list.hidePopover(); button.focus();
    };
    li.onpointermove = () => li.focus({ preventScroll: true });
    return li;
  });
  list.append(...items);
  const sync = () => {
    button.textContent = select.options[select.selectedIndex].text;
    if (!label) button.setAttribute('aria-label', `${select.getAttribute('aria-label')}: ${button.textContent}`);
    items.forEach((li, i) => li.setAttribute('aria-selected', i === select.selectedIndex));
  };
  select.addEventListener('change', sync);
  select.tabIndex = -1; select.setAttribute('aria-hidden', 'true'); select.classList.add('sr');

  button.popoverTargetElement = list;
  button.onkeydown = e => { if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); list.showPopover(); } };
  const place = () => {
    const at = button.getBoundingClientRect(), h = list.offsetHeight, below = at.bottom + 8;
    list.style.minWidth = `${at.width}px`;
    list.style.left = `${Math.max(8, Math.min(at.left, innerWidth - list.offsetWidth - 14))}px`;
    list.style.top = `${below + h > innerHeight - 8 && at.top - h - 8 > 0 ? at.top - h - 8 : below}px`;
  };
  const close = e => { if (e.target !== list) list.hidePopover(); };
  list.addEventListener('toggle', e => {
    const open = e.newState === 'open';
    button.classList.toggle('open', open);
    const listen = open ? addEventListener : removeEventListener;
    listen('scroll', close, true); listen('resize', close);
    if (open) { place(); items[select.selectedIndex].focus({ preventScroll: true }); }
  });
  list.onkeydown = e => {
    const i = items.indexOf(document.activeElement), last = items.length - 1;
    const go = { ArrowDown: Math.min(last, i + 1), ArrowUp: Math.max(0, i - 1), Home: 0, End: last }[e.key]
      ?? (e.key.length === 1 && e.key !== ' ' ? items.findIndex(li => li.textContent.toLowerCase().startsWith(e.key.toLowerCase())) : -1);
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); items[i]?.click(); }
    else if (e.key === 'Tab') { list.hidePopover(); button.focus(); }
    else if (go >= 0) { e.preventDefault(); items[go].focus(); }
  };
  select.after(button, list);
  sync();
});

try {
  const kept = JSON.parse(sessionStorage.getItem('qr'));
  sessionStorage.removeItem('qr');
  if (kept) {
    qr.restore(kept);
    if (kept.open) show(qrWin, qrIcon, true);
    else { qrMini.hidden = false; qrIcon.classList.add('minimized'); }
  }
} catch { /* storage blocked or empty: nothing to bring back */ }

/* ---------- wallpaper ---------- */
const swatches = [...document.querySelectorAll('.swatches button')];
function paint(color, save = true) {
  document.documentElement.style.setProperty('--desk', color);
  $('meta[name=theme-color]').content = color;
  $('#own-color').value = color;
  swatches.forEach(b => b.setAttribute('aria-pressed', b.dataset.color === color));
  try { if (save) localStorage.setItem('wallpaper', color); } catch { /* storage blocked: the choice lasts for this visit */ }
}
swatches.forEach(b => b.onclick = () => paint(b.dataset.color));
$('#own-color').oninput = e => paint(e.target.value);
let saved;
try { saved = localStorage.getItem('wallpaper'); } catch { /* storage blocked: use blue */ }
paint(/^#[0-9a-f]{6}$/.test(saved) ? saved : '#aedaf3', false);

/* ---------- preview ---------- */
// The first page of a PDF, or the image itself, ready to draw. `opened` runs once the file proves readable.
async function firstPicture(file, opened) {
  if (!isPdf(file)) { const image = await openImage(file); opened(); return image; }
  const { task, doc } = await openDrawing(file);
  try { opened(); return await drawPage(await doc.getPage(1), 108); }
  finally { await task.destroy(); }
}
// Browsers refuse very large canvases, so huge pages are drawn at a lower resolution.
async function drawPage(page, dpi) {
  const plain = page.getViewport({ scale: 1 });
  const scale = Math.min(dpi / 72, Math.sqrt(16e6 / (plain.width * plain.height)));
  const view = page.getViewport({ scale }), canvas = document.createElement('canvas');
  canvas.width = Math.ceil(view.width); canvas.height = Math.ceil(view.height);
  await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: view }).promise;
  return canvas;
}
function fitInto(canvas, source) {
  const scale = Math.min(1, 900 / source.width, 900 / source.height), g = canvas.getContext('2d');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, canvas.width, canvas.height);
  return g;
}

async function showPreview(file) {
  const canvas = $('#picture'), out = $('#out-compress'), button = $('#go-compress');
  const opened = () => {
    if (file !== current) return;
    out.dataset.idle = 'Ready to compress';
    enable(button, true);
  };
  $('#preview').hidden = false;
  canvas.hidden = true;
  out.dataset.idle = 'Opening the file…';
  enable(button, false);
  try {
    const source = await firstPicture(file, opened);
    if (file === current) { fitInto(canvas, source); canvas.hidden = false; }
  } catch (e) {
    if (file !== current) return;
    if (!(e instanceof Unreadable)) return opened(); // no picture, but the file may well compress
    current = undefined;
    $('#preview').hidden = true;
    out.dataset.idle = 'Choose a file, then press Compress';
    syncOptions();
    status(out, e.message, true);
  }
}

/* ---------- compress ---------- */
const LEVELS = { light: { dpi: 200, q: 0.4 }, balanced: { dpi: 150, q: 0.76 }, strong: { dpi: 96, q: 1.3 } };
const LADDER = [LEVELS.light, LEVELS.balanced, { dpi: 120, q: 1 }, LEVELS.strong, { dpi: 72, q: 1.5 }, { dpi: 50, q: 2.4 }];
const RASTER = [{ dpi: 130, quality: 70 }, { dpi: 100, quality: 60 }, { dpi: 75, quality: 50 }, { dpi: 60, quality: 40 }];
const IMAGE_LEVELS = { light: { quality: 0.9, max: Infinity }, balanced: { quality: 0.75, max: 2560 }, strong: { quality: 0.55, max: 1600 } };

let current;
const mode = () => $('input[name=mode]:checked').value;
function syncOptions() {
  const target = mode() === 'target';
  $('#level-box').hidden = target;
  $('#target-box').hidden = !target;
  $('#format-box').hidden = !current || isPdf(current);
  $('#raster-box').hidden = !target || !current || !isPdf(current);
}
document.querySelectorAll('input[name=mode]').forEach(r => r.onchange = syncOptions);
syncOptions();

dropzone('drop-compress', ([file]) => {
  if (!isPdf(file) && !isImage(file)) return status($('#out-compress'), 'Use a PDF, JPG, PNG or WebP file.', true);
  current = file;
  $('#picked').textContent = file.name;
  $('#picked-size').textContent = size(file.size);
  showPreview(file);
  syncOptions();
});

async function flatten(bytes, { dpi, quality }, out, paint) {
  const pdfjs = await loadPdfjs();
  const task = openForDrawing(pdfjs, bytes.slice());
  try {
    const src = await task.promise, doc = await PDFDocument.create();
    for (let n = 1; n <= src.numPages; n++) {
      check(out);
      const page = await src.getPage(n), { width: w, height: h } = page.getViewport({ scale: 1 });
      const canvas = await drawPage(page, dpi);
      paint?.(canvas.getContext('2d'), canvas.width, canvas.height);
      const jpg = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', quality / 100));
      const img = await doc.embedJpg(await jpg.arrayBuffer());
      doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
    }
    return await doc.save();
  } finally { await task.destroy(); }
}

async function compressPdf(file, target, out) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const steps = target ? LADDER : [LEVELS[$('#level').value]];
  let best;
  for (const level of steps) {
    step(out, 'In progress…');
    const made = await ghost(bytes, level, runs.get(out).signal);
    if (!best || made.length < best.length) best = made;
    if (target && made.length <= target) break;
  }
  let flattened = false;
  if (target && best.length > target && file.size > target && $('#raster').checked) {
    for (const level of RASTER) {
      step(out, 'In progress…');
      const made = await flatten(bytes, level, out);
      if (made.length < best.length) { best = made; flattened = true; }
      if (made.length <= target) break;
    }
  }
  return { blob: new Blob([best], { type: 'application/pdf' }), ext: 'pdf', note: flattened ? 'Pages are now images, so text cannot be selected.' : '' };
}

function encode(bitmap, scale, type, quality) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bitmap.width * scale));
  c.height = Math.max(1, Math.round(bitmap.height * scale));
  const g = c.getContext('2d');
  if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(bitmap, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('This image is too large for the browser.')), type, quality));
}

function hasAlpha(bitmap) {
  const c = new OffscreenCanvas(256, 256), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bitmap, 0, 0, 256, 256);
  const d = g.getImageData(0, 0, 256, 256).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}

async function compressImage(file, target, out) {
  step(out, 'In progress…');
  const bitmap = await openImage(file);
  let type = $('#format').value;
  if (type === 'auto') type = file.type === 'image/jpeg' || !hasAlpha(bitmap) ? 'image/jpeg' : 'image/webp';
  let blob;
  if (!target) {
    const { quality, max } = IMAGE_LEVELS[$('#level').value];
    blob = await encode(bitmap, Math.min(1, max / Math.max(bitmap.width, bitmap.height)), type, quality);
  } else {
    // Highest quality that fits, shrinking dimensions only when quality alone is not enough.
    for (let scale = 1; scale > 0.05; scale *= 0.8) {
      let lo = 0.4, hi = 0.95, fit;
      for (let i = 0; i < (type === 'image/png' ? 1 : 6); i++) {
        check(out);
        const mid = (lo + hi) / 2;
        const b = await encode(bitmap, scale, type, mid);
        if (b.size <= target) { fit = b; lo = mid; } else hi = mid;
        if (!blob || b.size < blob.size) blob = b;
      }
      if (fit) { blob = fit; break; }
    }
  }
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[blob.type];
  return { blob, ext, note: '' };
}

$('#go-compress').onclick = e => {
  const out = $('#out-compress'), file = current;
  busy(e.currentTarget, out, async () => {
    let target = 0;
    if (mode() === 'target') {
      target = Number($('#target').value) * Number($('#unit').value);
      if (!(target > 0)) throw new Error('Enter a target size above zero.');
      if (file.size <= target) return result(out, file, file.name, `Already under the target at ${size(file.size)}.`);
    }
    const made = await (isPdf(file) ? compressPdf : compressImage)(file, target, out);
    if (made.blob.size >= file.size) return step(out, 'This file is already well compressed. These settings would not make it smaller, so keep the original.');
    const saved = Math.round((1 - made.blob.size / file.size) * 100);
    const missed = target && made.blob.size > target ? ' Could not reach the target; this is the smallest result.' : '';
    result(out, made.blob, `${base(file.name)}-compressed.${made.ext}`, `${size(file.size)} → ${size(made.blob.size)} (${saved}% smaller).${missed} ${made.note}`.trim());
  });
};

/* ---------- ordered file lists ---------- */
function fileList(listId, button, accept, min, out) {
  const files = [], el = document.getElementById(listId);
  const render = () => {
    el.replaceChildren(...files.map((f, i) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = `${f.name} (${size(f.size)})`;
      li.append(name);
      for (const [label, title, off, act] of [
        ['↑', 'Move up', i === 0, () => files.splice(i - 1, 0, ...files.splice(i, 1))],
        ['↓', 'Move down', i === files.length - 1, () => files.splice(i + 1, 0, ...files.splice(i, 1))],
        ['✕', 'Remove', false, () => files.splice(i, 1)],
      ]) {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = label; b.disabled = off;
        b.setAttribute('aria-label', `${title} ${f.name}`);
        b.onclick = e => {
          act(); render(); outdated(out);
          if (e.detail) return; // a mouse or finger; a key press gets its place back in the redrawn list
          const row = el.children[files.indexOf(f)] ?? el.children[i] ?? el.lastElementChild;
          (row?.querySelector(`button[aria-label^="${title}"]:enabled`) ?? row?.querySelector('button:enabled') ?? el.closest('[role=tabpanel]').querySelector('.drop input')).focus();
        };
        li.append(b);
      }
      return li;
    }));
    enable(button, files.length >= min);
  };
  return {
    files,
    add(picked) {
      const good = picked.filter(accept);
      files.push(...good);
      status(out, good.length < picked.length ? 'Some files were skipped because the type is not supported.' : '', good.length < picked.length);
      render();
    },
  };
}

async function openPdf(file) {
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer());
    doc.getPageCount(); // damaged files can load and only fail here
    return doc;
  } catch (e) {
    throw new Error(/encrypt/i.test(e.message) ? `${file.name} is password protected or restricted. Remove that first.` : `${file.name} is not a readable PDF.`);
  }
}
const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });

/* ---------- merge ---------- */
const merge = fileList('list-merge', $('#go-merge'), isPdf, 2, $('#out-merge'));
dropzone('drop-merge', merge.add);
$('#go-merge').onclick = e => busy(e.currentTarget, $('#out-merge'), async () => {
  const doc = await PDFDocument.create();
  for (const f of merge.files) {
    step($('#out-merge'), 'Merging…');
    const src = await openPdf(f);
    (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p));
  }
  const blob = pdfBlob(await doc.save());
  result($('#out-merge'), blob, 'merged.pdf', `${doc.getPageCount()} pages, ${size(blob.size)}.`);
});

/* ---------- split ---------- */
let splitFile, pageCount;
dropzone('drop-split', async ([file], latest) => {
  const out = $('#out-split');
  enable($('#go-split'), false);
  splitFile = undefined;
  $('#picked-split').textContent = 'PDF';
  out.dataset.idle = 'Choose a PDF, then pick pages';
  try {
    if (!isPdf(file)) throw new Error('Use a PDF file.');
    const count = (await openPdf(file)).getPageCount();
    if (!latest()) return;
    pageCount = count; splitFile = file;
    $('#picked-split').textContent = `${file.name}: ${pageCount} pages`;
    enable($('#go-split'), true);
    out.dataset.idle = 'Ready to split';
    status(out, '');
  } catch (e) { if (latest()) status(out, e.message, true); }
});

function parseRanges(text, max) {
  const pages = [];
  for (const part of text.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    const a = m && +m[1], b = m && +(m[2] ?? m[1]);
    if (!m || a < 1 || b > max || a > b) throw new Error(`"${part}" is not a valid page or range. This PDF has ${max} pages.`);
    for (let p = a; p <= b; p++) pages.push(p - 1);
  }
  if (!pages.length) throw new Error('Enter pages, for example 1-3, 5.');
  return pages;
}
async function extract(src, indices, turns = []) {
  const doc = await PDFDocument.create();
  (await doc.copyPages(src, indices)).forEach((p, i) => {
    if (turns[i]) p.setRotation(degrees((p.getRotation().angle + turns[i]) % 360));
    doc.addPage(p);
  });
  return doc.save();
}
$('#go-split').onclick = e => busy(e.currentTarget, $('#out-split'), async () => {
  const out = $('#out-split'), each = $('#each').checked;
  const src = await openPdf(splitFile), name = base(splitFile.name);
  if (each) {
    const entries = {};
    const pad = String(pageCount).length;
    for (let i = 0; i < pageCount; i++) {
      step(out, `Splitting page ${i + 1} of ${pageCount}…`);
      entries[`${name}-page-${String(i + 1).padStart(pad, '0')}.pdf`] = await extract(src, [i]);
    }
    const blob = new Blob([zipSync(entries, { level: 0 })], { type: 'application/zip' });
    result(out, blob, `${name}-pages.zip`, `${pageCount} separate PDFs, ${size(blob.size)}.`);
  } else {
    const pages = parseRanges($('#ranges').value, pageCount);
    const blob = pdfBlob(await extract(src, pages));
    result(out, blob, `${name}-extract.pdf`, `${pages.length} pages, ${size(blob.size)}.`);
  }
});
$('#each').onchange = e => $('#ranges').disabled = e.target.checked;
$('#ranges').disabled = $('#each').checked;

/* ---------- images to PDF ---------- */
const images = fileList('list-images', $('#go-images'), isImage, 1, $('#out-images'));
dropzone('drop-images', images.add);
$('#go-images').onclick = e => busy(e.currentTarget, $('#out-images'), async () => {
  const out = $('#out-images'), paper = $('#paper').value;
  const doc = await PDFDocument.create();
  for (const [i, f] of images.files.entries()) {
    step(out, `Adding image ${i + 1} of ${images.files.length}…`);
    // Redrawing applies the photo's rotation and drops its location metadata.
    const bitmap = await openImage(f, f.name);
    const png = f.type === 'image/png';
    const data = await (await encode(bitmap, 1, png ? 'image/png' : 'image/jpeg', 0.92)).arrayBuffer();
    const img = png ? await doc.embedPng(data) : await doc.embedJpg(data);
    if (paper === 'fit') {
      const w = img.width * 0.75, h = img.height * 0.75;
      doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
    } else {
      const [pw, ph] = img.width > img.height ? [841.89, 595.28] : [595.28, 841.89];
      const s = Math.min((pw - 48) / img.width, (ph - 48) / img.height);
      const w = img.width * s, h = img.height * s;
      doc.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
  }
  const blob = pdfBlob(await doc.save());
  result(out, blob, 'images.pdf', `${doc.getPageCount()} pages, ${size(blob.size)}.`);
});

/* ---------- organize pages ---------- */
const grid = $('#pages'), orgOut = $('#out-organize'), saveOrg = $('#go-organize'), resetOrg = $('#reset-organize');
let org, loads = 0;

Sortable.create(grid, { animation: 150, delay: 200, delayOnTouchOnly: true, filter: 'button', preventOnFilter: false, onUpdate: () => refresh() });

function refresh() {
  const cards = [...grid.children];
  cards.forEach((card, i) => {
    const page = +card.dataset.page + 1;
    card.querySelector('figcaption').textContent = page === i + 1 ? `Page ${page}` : `Page ${i + 1} (was ${page})`;
    const [left, right, turn, remove] = card.querySelectorAll('button');
    left.disabled = i === 0;
    right.disabled = i === cards.length - 1;
    left.setAttribute('aria-label', `Move page ${page} earlier`);
    right.setAttribute('aria-label', `Move page ${page} later`);
    turn.setAttribute('aria-label', `Rotate page ${page}`);
    remove.setAttribute('aria-label', `Delete page ${page}`);
  });
  enable(saveOrg, cards.length > 0);
  $('#turn-all').disabled = !cards.length;
  outdated(orgOut);
  if (!cards.length) status(orgOut, 'All pages are deleted. Use Start over to bring them back.');
}

function turnCard(card) {
  card.dataset.turn = (+(card.dataset.turn ?? 0) + 90) % 360;
  drawThumb(card);
}
const thumbs = new WeakMap();
function drawThumb(card) {
  const source = thumbs.get(card), turn = +(card.dataset.turn ?? 0), canvas = card.querySelector('canvas');
  if (!source) return; // still rendering: it is drawn with this rotation when it arrives
  const side = turn % 180;
  canvas.width = side ? source.height : source.width;
  canvas.height = side ? source.width : source.height;
  const g = canvas.getContext('2d');
  g.translate(canvas.width / 2, canvas.height / 2);
  g.rotate(turn * Math.PI / 180);
  g.drawImage(source, -source.width / 2, -source.height / 2);
}

function pageCard(index) {
  const card = document.createElement('li');
  card.dataset.page = index;
  const figure = document.createElement('figure');
  const canvas = document.createElement('canvas');
  canvas.width = 150; canvas.height = 212;
  figure.append(canvas, document.createElement('figcaption'));
  const bar = document.createElement('div');
  for (const [label, act] of [
    ['←', () => card.previousElementSibling.before(card)],
    ['→', () => card.nextElementSibling.after(card)],
    ['↻', () => turnCard(card)],
    ['✕', () => card.remove()],
  ]) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.onclick = e => {
      const near = card.nextElementSibling ?? card.previousElementSibling;
      act(); refresh();
      if (b.isConnected) (b.disabled ? bar.querySelector('button:enabled') : b).focus();
      else if (!e.detail) (near?.querySelector('button:last-child') ?? resetOrg).focus();
    };
    bar.append(b);
  }
  card.append(figure, bar);
  return card;
}

async function thumbnails(bytes, cards, load) {
  const pdfjs = await loadPdfjs();
  const task = openForDrawing(pdfjs, bytes);
  const src = await task.promise;
  for (const [i, card] of cards.entries()) {
    if (load !== loads) break;
    const page = await src.getPage(i + 1);
    const natural = page.getViewport({ scale: 1 });
    thumbs.set(card, await drawPage(page, 72 * 300 / Math.max(natural.width, natural.height)));
    drawThumb(card);
    page.cleanup();
  }
  await task.destroy();
}

function showPages() {
  const load = ++loads;
  const cards = Array.from({ length: org.doc.getPageCount() }, (_, i) => pageCard(i));
  grid.replaceChildren(...cards);
  resetOrg.hidden = $('#turn-all').hidden = false;
  refresh();
  thumbnails(org.bytes.slice(), cards, load).catch(() => load === loads && !working.has(saveOrg) && !urls.has(orgOut) && status(orgOut, 'Some page previews could not be drawn. You can still arrange and save.', true));
}

dropzone('drop-organize', async ([file], latest) => {
  try {
    if (!isPdf(file)) throw new Error('Use a PDF file.');
    const doc = await openPdf(file), bytes = new Uint8Array(await file.arrayBuffer());
    if (!latest()) return;
    org = { file, doc, bytes };
    $('#picked-organize').textContent = `${file.name}: ${doc.getPageCount()} pages`;
    showPages();
  } catch (e) { if (latest()) status(orgOut, e.message, true); }
});
resetOrg.onclick = showPages;
$('#turn-all').onclick = () => { [...grid.children].forEach(turnCard); refresh(); };

saveOrg.onclick = e => busy(e.currentTarget, orgOut, async () => {
  status(orgOut, 'Saving…');
  const cards = [...grid.children], order = cards.map(c => +c.dataset.page);
  const blob = pdfBlob(await extract(org.doc, order, cards.map(c => +(c.dataset.turn ?? 0))));
  result(orgOut, blob, `${base(org.file.name)}-organized.pdf`, `${order.length} pages, ${size(blob.size)}.`);
});

/* ---------- placing pictures on PDF pages ---------- */
// Page size as people see it, with the page's own rotation applied.
function seenSize(page) {
  const { width, height } = page.getCropBox(), side = page.getRotation().angle % 180;
  return side ? { w: height, h: width } : { w: width, h: height };
}
// Draws an image at x, y from the top left of the page as seen, whatever rotation the page has.
function overlay(page, img, x, y, w, h) {
  const box = page.getCropBox(), turn = ((page.getRotation().angle % 360) + 360) % 360, low = y + h;
  const [px, py] = {
    0: [x, box.height - low],
    90: [low, x],
    180: [box.width - x, low],
    270: [box.width - low, box.height - x],
  }[turn];
  page.drawImage(img, { x: box.x + px, y: box.y + py, width: w, height: h, rotate: degrees(turn) });
}
const toPng = canvas => new Promise((ok, no) => canvas.toBlob(async b => b ? ok(await b.arrayBuffer()) : no(new Error('This page is too large for the browser.')), 'image/png'));

/* ---------- watermark ---------- */
let markFile, markSource, markOpened = false;
const markOut = $('#out-mark'), markText = () => $('#mark-text').value.trim();

function drawMark(g, w, h) {
  const text = markText();
  if (!text) return;
  g.save();
  g.globalAlpha = +$('#mark-strength').value;
  g.fillStyle = $('#mark-color').value;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.translate(w / 2, h / 2);
  const font = px => { g.font = `800 ${px}px Nunito, sans-serif`; };
  if ($('#mark-layout').value === 'once') {
    font(100);
    const angle = Math.atan2(h, w), px = Math.min(75 * Math.hypot(w, h) / g.measureText(text).width, Math.min(w, h) / 5);
    font(px); g.rotate(-angle); g.fillText(text, 0, 0);
  } else {
    const px = Math.sqrt(w * h) / 24, reach = Math.hypot(w, h) / 2 + px;
    font(px); g.rotate(-Math.PI / 6);
    const step = g.measureText(text).width + px * 2.5, line = px * 3.6;
    for (let row = 0, y = -Math.ceil(reach / line) * line; y <= reach; y += line, row++)
      for (let x = -Math.ceil(reach / step) * step - (row % 2 ? step / 2 : 0); x <= reach + step; x += step) g.fillText(text, x, y);
  }
  g.restore();
}

function previewMark() {
  enable($('#go-mark'), markOpened && Boolean(markText()));
  markOut.dataset.idle = !markFile ? 'Choose a file and type the text' : !markOpened ? 'Opening the file…' : markText() ? 'Ready to add' : 'Type the watermark text';
  if (!markSource) return;
  const canvas = $('#mark-picture');
  drawMark(fitInto(canvas, markSource), canvas.width, canvas.height);
}
$('#mark-text').oninput = previewMark;
for (const id of ['layout', 'strength', 'color']) $(`#mark-${id}`).addEventListener('change', previewMark);

dropzone('drop-mark', async ([file]) => {
  if (!isPdf(file) && !isImage(file)) return status(markOut, 'Use a PDF, JPG, PNG or WebP file.', true);
  markFile = file; markSource = undefined; markOpened = false;
  $('#picked-mark').textContent = file.name;
  $('#picked-mark-size').textContent = size(file.size);
  $('#burn-box').hidden = !isPdf(file);
  $('#mark-preview').hidden = false;
  $('#mark-picture').hidden = true;
  previewMark();
  const opened = () => { if (file === markFile) { markOpened = true; previewMark(); } };
  try {
    await document.fonts.load('800 20px Nunito').catch(() => {}); // the browser's own font still works
    const source = await firstPicture(file, opened);
    if (file !== markFile) return;
    markSource = source;
    $('#mark-picture').hidden = false;
    previewMark();
  } catch (e) {
    if (file !== markFile) return;
    if (!(e instanceof Unreadable)) return opened(); // no picture, but the watermark may well work
    markFile = undefined;
    $('#mark-preview').hidden = $('#burn-box').hidden = true;
    previewMark();
    status(markOut, e.message, true);
  }
});

$('#go-mark').onclick = e => busy(e.currentTarget, markOut, async () => {
  const file = markFile, name = base(file.name);
  status(markOut, 'In progress…');
  if (!isPdf(file)) {
    const type = /png|webp/.test(file.type) ? file.type : 'image/jpeg', bitmap = await openImage(file);
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    g.drawImage(bitmap, 0, 0);
    drawMark(g, canvas.width, canvas.height);
    const blob = await encode(canvas, 1, type, 0.92);
    return result(markOut, blob, `${name}-watermark.${{ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[blob.type]}`, `Watermark added, ${size(blob.size)}.`);
  }
  let bytes, pages;
  const doc = await openPdf(file);
  pages = doc.getPageCount();
  if ($('#burn').checked) bytes = await flatten(new Uint8Array(await file.arrayBuffer()), { dpi: 150, quality: 85 }, markOut, drawMark);
  else {
    const made = new Map(); // pages of the same size share one watermark picture
    for (const page of doc.getPages()) {
      check(markOut);
      const { w, h } = seenSize(page), key = `${Math.round(w)}x${Math.round(h)}`;
      if (!made.has(key)) {
        const canvas = document.createElement('canvas'), scale = Math.min(2, 2400 / Math.max(w, h));
        canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
        drawMark(canvas.getContext('2d'), canvas.width, canvas.height);
        made.set(key, await doc.embedPng(await toPng(canvas)));
      }
      overlay(page, made.get(key), 0, 0, w, h);
    }
    bytes = await doc.save();
  }
  const blob = pdfBlob(bytes);
  result(markOut, blob, `${name}-watermark.pdf`, `Watermark added to ${pages} ${pages === 1 ? 'page' : 'pages'}, ${size(blob.size)}.`);
});

/* ---------- sign ---------- */
const pad = $('#pad'), ink = pad.getContext('2d', { willReadFrequently: true }), sheet = $('#sheet'), signOut = $('#out-sign');
let signFile, signTask, signDoc, sheetPage = 1, sheetLoad = 0, strokes = [], photo, stamps = [];

function drawPad() {
  ink.clearRect(0, 0, pad.width, pad.height);
  if (photo) {
    const s = Math.min(pad.width / photo.width, pad.height / photo.height, 1) * 0.94;
    ink.drawImage(photo, (pad.width - photo.width * s) / 2, (pad.height - photo.height * s) / 2, photo.width * s, photo.height * s);
  }
  ink.strokeStyle = ink.fillStyle = $('#pen').value;
  ink.lineWidth = 9; ink.lineCap = ink.lineJoin = 'round';
  for (const line of strokes) {
    ink.beginPath();
    if (line.length === 1) { ink.arc(...line[0], 5, 0, 7); ink.fill(); continue; }
    ink.moveTo(...line[0]);
    for (let i = 1; i < line.length - 1; i++) ink.quadraticCurveTo(...line[i], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2);
    ink.lineTo(...line.at(-1));
    ink.stroke();
  }
  $('#place').disabled = !strokes.length && !photo;
}
const padPoint = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left - pad.clientLeft) * pad.width / pad.clientWidth, (e.clientY - r.top - pad.clientTop) * pad.height / pad.clientHeight]; };
pad.onpointerdown = e => {
  if (e.button) return;
  e.preventDefault();
  pad.setPointerCapture(e.pointerId);
  if (photo) { photo = undefined; strokes = []; }
  strokes.push([padPoint(e)]);
  drawPad();
};
pad.onpointermove = e => {
  if (!pad.hasPointerCapture(e.pointerId)) return;
  for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) strokes.at(-1).push(padPoint(p));
  drawPad();
};
$('#pad-clear').onclick = () => { strokes = []; photo = undefined; drawPad(); };
$('#pen').addEventListener('change', drawPad);

// Turns a photo of a signature on paper into ink on a transparent background.
$('#pad-file').onchange = async e => {
  const [file] = e.target.files;
  e.target.value = '';
  if (!file) return;
  try {
    const bitmap = await openImage(file), c = document.createElement('canvas'), s = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    c.width = Math.max(1, Math.round(bitmap.width * s)); c.height = Math.max(1, Math.round(bitmap.height * s));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bitmap, 0, 0, c.width, c.height);
    if (!hasAlpha(bitmap)) {
      const img = g.getImageData(0, 0, c.width, c.height), d = img.data, count = new Uint32Array(256);
      const light = i => Math.round(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]);
      for (let i = 0; i < d.length; i += 4) count[light(i)]++;
      let paper = 255, seen = 0;
      while (paper > 1 && (seen += count[paper]) < d.length / 4 * 0.4) paper--;
      for (let i = 0; i < d.length; i += 4) d[i + 3] = Math.max(0, Math.min(255, (paper * 0.82 - light(i)) / (paper * 0.3) * 255));
      g.putImageData(img, 0, 0);
    }
    const cut = trim(c);
    if (!cut) throw new Error();
    photo = cut; strokes = [];
    drawPad();
  } catch (e) { status(signOut, e instanceof Unreadable ? e.message : 'No signature was found in that picture. Try a clearer photo on plain paper.', true); }
};

function trim(canvas) {
  const { width: w, height: h } = canvas, d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) {
    if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y;
  }
  if (r < 0) return;
  const out = document.createElement('canvas');
  out.width = r - l + 1; out.height = b - t + 1;
  out.getContext('2d').drawImage(canvas, -l, -t);
  return out;
}

const sheetCanvas = sheet.querySelector('canvas');
const stampHeight = s => s.w * (s.img.height / s.img.width) * (sheetCanvas.width / sheetCanvas.height);
function moveStamp(s, x = s.x, y = s.y, w = s.w) {
  const ratio = (s.img.height / s.img.width) * (sheetCanvas.width / sheetCanvas.height);
  s.w = Math.max(0.05, Math.min(w, 1, 1 / ratio));
  s.x = Math.max(0, Math.min(1 - s.w, x));
  s.y = Math.max(0, Math.min(1 - stampHeight(s), y));
  Object.assign(s.el.style, { left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%` });
}
function changed() {
  enable($('#go-sign'), stamps.length > 0);
  signOut.dataset.idle = stamps.length ? `${stamps.length} ${stamps.length === 1 ? 'signature' : 'signatures'} placed` : 'Draw your signature, then add it to a page';
  outdated(signOut);
}
function removeStamp(s) { s.el.remove(); stamps = stamps.filter(o => o !== s); changed(); $('#place').focus(); }

$('#place').onclick = () => {
  const img = trim(pad);
  if (!img) return;
  const el = document.createElement('div'), shown = document.createElement('canvas'), x = document.createElement('button'), corner = document.createElement('i');
  shown.width = img.width; shown.height = img.height;
  shown.getContext('2d').drawImage(img, 0, 0);
  el.className = 'stamp'; el.tabIndex = 0;
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Signature. Arrow keys move it, plus and minus resize it, Delete removes it.');
  x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Remove this signature');
  el.append(shown, x, corner);
  const s = { page: sheetPage, x: 0, y: 0, w: 0, img, el };
  stamps.push(s);
  sheet.append(el);
  const w = Math.min(0.32, 0.25 * (img.width / img.height) * (sheetCanvas.height / sheetCanvas.width));
  moveStamp(s, (1 - w) / 2, 0.42, w);
  x.onclick = () => removeStamp(s);
  el.onpointerdown = e => {
    if (e.button || e.target === x) return;
    e.preventDefault(); el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    const from = { x: s.x, y: s.y, w: s.w }, resize = e.target === corner, r = sheetCanvas.getBoundingClientRect();
    el.onpointermove = m => {
      const dx = (m.clientX - e.clientX) / r.width, dy = (m.clientY - e.clientY) / r.height;
      if (resize) moveStamp(s, from.x, from.y, Math.min(from.w + dx, 1 - from.x)); else moveStamp(s, from.x + dx, from.y + dy);
    };
    el.onlostpointercapture = () => { el.onpointermove = null; if (s.x !== from.x || s.y !== from.y || s.w !== from.w) changed(); };
  };
  el.onkeydown = e => {
    if (e.target !== el) return;
    const step = e.shiftKey ? 0.05 : 0.01;
    const act = { ArrowLeft: () => moveStamp(s, s.x - step), ArrowRight: () => moveStamp(s, s.x + step), ArrowUp: () => moveStamp(s, s.x, s.y - step), ArrowDown: () => moveStamp(s, s.x, s.y + step),
      '+': () => moveStamp(s, s.x, s.y, s.w + 0.02), '=': () => moveStamp(s, s.x, s.y, s.w + 0.02), '-': () => moveStamp(s, s.x, s.y, s.w - 0.02), Delete: () => removeStamp(s), Backspace: () => removeStamp(s) }[e.key];
    if (!act) return;
    e.preventDefault(); act();
    if (stamps.includes(s)) changed();
  };
  changed();
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: floating.matches ? 'nearest' : 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
};

async function showSheet(n) {
  const load = ++sheetLoad;
  sheetPage = n;
  $('#sheet-page').textContent = `Page ${n} of ${signDoc.numPages}`;
  $('#sheet-prev').disabled = n === 1;
  $('#sheet-next').disabled = n === signDoc.numPages;
  const page = await signDoc.getPage(n), picture = await drawPage(page, 72 * 1200 / page.getViewport({ scale: 1 }).width);
  if (load !== sheetLoad) return;
  sheetCanvas.width = picture.width; sheetCanvas.height = picture.height;
  sheetCanvas.getContext('2d').drawImage(picture, 0, 0);
  stamps.forEach(s => { s.el.hidden = s.page !== n; });
}
const sheetError = () => status(signOut, 'This page could not be drawn.', true);
$('#sheet-prev').onclick = () => showSheet(sheetPage - 1).catch(sheetError);
$('#sheet-next').onclick = () => showSheet(sheetPage + 1).catch(sheetError);

dropzone('drop-sign', async ([file], latest) => {
  try {
    if (!isPdf(file)) throw new Error('Use a PDF file.');
    await openPdf(file); // reports locked or broken files in plain words
    const { task, doc } = await openDrawing(file);
    if (!latest()) return void task.destroy();
    signTask?.destroy();
    signFile = file; signTask = task; signDoc = doc;
    stamps.forEach(s => s.el.remove()); stamps = [];
    $('#picked-sign').textContent = `${file.name}: ${doc.numPages} ${doc.numPages === 1 ? 'page' : 'pages'}`;
    $('#sign').hidden = false;
    drawPad(); changed();
    showSheet(1).catch(sheetError);
  } catch (e) { if (latest()) status(signOut, e.message, true); }
});

$('#go-sign').onclick = e => busy(e.currentTarget, signOut, async () => {
  status(signOut, 'Saving…');
  const doc = await openPdf(signFile);
  for (const s of stamps) {
    check(signOut);
    const page = doc.getPage(s.page - 1), { w, h } = seenSize(page), width = s.w * w;
    overlay(page, await doc.embedPng(await toPng(s.img)), s.x * w, s.y * h, width, width * s.img.height / s.img.width);
  }
  const blob = pdfBlob(await doc.save());
  result(signOut, blob, `${base(signFile.name)}-signed.pdf`, `${stamps.length} ${stamps.length === 1 ? 'signature' : 'signatures'} added, ${size(blob.size)}.`);
});

/* ---------- PDF to images ---------- */
let exportFile, exportCount;
const exportOut = $('#out-export');
dropzone('drop-export', async ([file], latest) => {
  try {
    if (!isPdf(file)) throw new Error('Use a PDF file.');
    const count = (await openPdf(file)).getPageCount();
    if (!latest()) return;
    exportCount = count; exportFile = file;
    $('#picked-export').textContent = `${file.name}: ${exportCount} ${exportCount === 1 ? 'page' : 'pages'}`;
    enable($('#go-export'), true);
    exportOut.dataset.idle = 'Ready to create images';
    outdated(exportOut);
  } catch (e) { if (latest()) status(exportOut, e.message, true); }
});
$('#go-export').onclick = e => busy(e.currentTarget, exportOut, async () => {
  const type = $('#export-format').value, ext = type === 'image/png' ? 'png' : 'jpg', dpi = +$('#export-dpi').value, name = base(exportFile.name);
  const typed = $('#export-pages').value.trim();
  const pages = typed && !/^all$/i.test(typed) ? [...new Set(parseRanges(typed, exportCount))] : Array.from({ length: exportCount }, (_, i) => i);
  const { task, doc: src } = await openDrawing(exportFile);
  const entries = {}, digits = String(exportCount).length;
  let single;
  try {
    for (const [i, p] of pages.entries()) {
      step(exportOut, `Page ${i + 1} of ${pages.length}…`);
      const canvas = await drawPage(await src.getPage(p + 1), dpi);
      single = await encode(canvas, 1, type, 0.9);
      canvas.width = 0; // frees the memory before the next page
      entries[`${name}-page-${String(p + 1).padStart(digits, '0')}.${ext}`] = new Uint8Array(await single.arrayBuffer());
    }
  } finally { await task.destroy(); }
  if (pages.length === 1) return result(exportOut, single, Object.keys(entries)[0], `1 image, ${size(single.size)}.`);
  const blob = new Blob([zipSync(entries, { level: 0 })], { type: 'application/zip' });
  result(exportOut, blob, `${name}-images.zip`, `${pages.length} images in a ZIP, ${size(blob.size)}.`);
});
