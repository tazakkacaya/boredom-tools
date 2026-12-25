import { PDFDocument } from './vendor/pdf-lib.esm.min.js';
import { zipSync } from './vendor/fflate.js';
import Sortable from './vendor/sortable.js';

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
function dropzone(id, onFiles) {
  const zone = document.getElementById(id), input = zone.querySelector('input');
  input.onchange = () => { onFiles([...input.files]); input.value = ''; };
  zone.ondragover = e => { e.preventDefault(); zone.classList.add('over'); };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = e => { e.preventDefault(); zone.classList.remove('over'); onFiles([...e.dataTransfer.files]); };
}
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => e.preventDefault());

function status(el, text, error = false) {
  el.replaceChildren();
  el.classList.toggle('error', error);
  el.textContent = text;
}

const urls = new WeakMap();
function result(el, blob, name, message) {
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

async function busy(button, out, job) {
  button.disabled = true;
  try { await job(); }
  catch (e) { status(out, e.message || 'Something went wrong with this file.', true); }
  finally { button.disabled = false; }
}

function ghost(input, options) {
  return new Promise((resolve, reject) => {
    const w = new Worker('./gs-worker.js', { type: 'module' });
    const fail = msg => { w.terminate(); reject(new Error(msg)); };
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
    if (win === app && !floating.matches) return;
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

function show(win, icon, on) {
  win.hidden = !on;
  icon.setAttribute('aria-expanded', on);
  if (on) raise(win);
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
let flight;
function fly(toBox) {
  flight?.cancel();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return Promise.resolve();
  const from = app.getBoundingClientRect(), to = mini.getBoundingClientRect();
  const small = { transformOrigin: '0 0', transform: `translate(${to.x - from.x}px, ${to.y - from.y}px) scale(${to.width / from.width}, ${to.height / from.height})` };
  const full = { transformOrigin: '0 0', transform: 'none' };
  flight = app.animate(toBox ? [full, small] : [small, full], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' });
  return flight.finished;
}

function openApp() {
  const wasMinimized = !mini.hidden;
  appIcon.classList.remove('minimized');
  if (location.hash === '#desktop') history.replaceState(null, '', location.pathname);
  show(app, appIcon, true);
  if (wasMinimized) fly(false).catch(() => {});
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
  fly(true).then(() => show(app, appIcon, false), () => {});
};
// Reloading is the surest way to drop private files and stop running work.
function closeApp() {
  history.replaceState(null, '', '#desktop');
  location.reload();
}
const hasFiles = () => Boolean(current || org || splitFile || merge.files.length || images.files.length);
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
if (location.hash === '#desktop') show(app, appIcon, false);
document.documentElement.classList.remove('closed');

colorsIcon.onclick = () => {
  show(colors, colorsIcon, true);
  (colors.querySelector('[aria-pressed=true]') ?? $('#own-color')).focus();
};
const closeColors = () => { show(colors, colorsIcon, false); colorsIcon.focus(); };
$('#colors-close').onclick = closeColors;
colors.onkeydown = e => { if (e.key === 'Escape') closeColors(); };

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
    li.onclick = () => { select.selectedIndex = i; select.dispatchEvent(new Event('change')); list.hidePopover(); button.focus(); };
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
paint(/^#[0-9a-f]{6}$/.test(saved) ? saved : '#7fb2ff', false);

/* ---------- preview ---------- */
async function showPreview(file) {
  const canvas = $('#picture'), g = canvas.getContext('2d');
  $('#preview').hidden = false;
  canvas.hidden = true;
  try {
    let source, task;
    if (isPdf(file)) {
      task = openForDrawing(await loadPdfjs(), new Uint8Array(await file.arrayBuffer()));
      const page = await (await task.promise).getPage(1), view = page.getViewport({ scale: 1.5 });
      source = document.createElement('canvas');
      source.width = Math.ceil(view.width); source.height = Math.ceil(view.height);
      await page.render({ canvas: source, canvasContext: source.getContext('2d'), viewport: view }).promise;
    } else source = await createImageBitmap(file);
    if (file === current) {
      const scale = Math.min(1, 900 / source.width, 900 / source.height);
      canvas.width = Math.max(1, Math.round(source.width * scale));
      canvas.height = Math.max(1, Math.round(source.height * scale));
      g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, canvas.width, canvas.height);
      canvas.hidden = false;
    }
    await task?.destroy();
  } catch { /* no picture: name and size still show, and Compress reports unreadable files */ }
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
  if (!file) return;
  if (!isPdf(file) && !isImage(file)) return status($('#out-compress'), 'Use a PDF, JPG, PNG or WebP file.', true);
  current = file;
  $('#picked').textContent = file.name;
  $('#picked-size').textContent = size(file.size);
  showPreview(file);
  $('#go-compress').disabled = false;
  $('#out-compress').dataset.idle = 'Ready to compress';
  status($('#out-compress'), '');
  syncOptions();
});

async function flatten(bytes, { dpi, quality }) {
  const pdfjs = await loadPdfjs();
  const task = openForDrawing(pdfjs, bytes.slice());
  const src = await task.promise, doc = await PDFDocument.create();
  for (let n = 1; n <= src.numPages; n++) {
    const page = await src.getPage(n), view = page.getViewport({ scale: dpi / 72 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(view.width); canvas.height = Math.ceil(view.height);
    await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: view }).promise;
    const jpg = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', quality / 100));
    const img = await doc.embedJpg(await jpg.arrayBuffer());
    const w = view.width * 72 / dpi, h = view.height * 72 / dpi;
    doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
  }
  await task.destroy();
  return doc.save();
}

async function compressPdf(file, target, out) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const steps = target ? LADDER : [LEVELS[$('#level').value]];
  let best;
  for (const [i, step] of steps.entries()) {
    status(out, target ? `Trying setting ${i + 1} of ${steps.length}…` : 'Compressing…');
    const made = await ghost(bytes, step);
    if (!best || made.length < best.length) best = made;
    if (target && made.length <= target) break;
  }
  let flattened = false;
  if (target && best.length > target && file.size > target && $('#raster').checked) {
    for (const [i, step] of RASTER.entries()) {
      status(out, `Turning pages into images, attempt ${i + 1} of ${RASTER.length}…`);
      const made = await flatten(bytes, step);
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
  status(out, 'Compressing…');
  const bitmap = await createImageBitmap(file);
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
    if (made.blob.size >= file.size) return status(out, 'This file is already well compressed. These settings would not make it smaller, so keep the original.');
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
        b.onclick = () => { act(); render(); };
        li.append(b);
      }
      return li;
    }));
    button.disabled = files.length < min;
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
  try { return await PDFDocument.load(await file.arrayBuffer()); }
  catch (e) {
    throw new Error(/encrypt/i.test(e.message) ? `${file.name} is password protected or restricted. Remove that first.` : `${file.name} is not a readable PDF.`);
  }
}
const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });

/* ---------- merge ---------- */
const merge = fileList('list-merge', $('#go-merge'), isPdf, 2, $('#out-merge'));
dropzone('drop-merge', merge.add);
$('#go-merge').onclick = e => busy(e.currentTarget, $('#out-merge'), async () => {
  status($('#out-merge'), 'Merging…');
  const doc = await PDFDocument.create();
  for (const f of merge.files) {
    const src = await openPdf(f);
    (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p));
  }
  const blob = pdfBlob(await doc.save());
  result($('#out-merge'), blob, 'merged.pdf', `${doc.getPageCount()} pages, ${size(blob.size)}.`);
});

/* ---------- split ---------- */
let splitFile, pageCount;
dropzone('drop-split', async ([file]) => {
  if (!file) return;
  const out = $('#out-split');
  $('#go-split').disabled = true;
  $('#picked-split').textContent = 'PDF';
  try {
    if (!isPdf(file)) throw new Error('Use a PDF file.');
    pageCount = (await openPdf(file)).getPageCount();
    splitFile = file;
    $('#picked-split').textContent = `${file.name}: ${pageCount} pages`;
    $('#go-split').disabled = false;
    out.dataset.idle = 'Ready to split';
    status(out, '');
  } catch (e) { status(out, e.message, true); }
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
async function extract(src, indices) {
  const doc = await PDFDocument.create();
  (await doc.copyPages(src, indices)).forEach(p => doc.addPage(p));
  return doc.save();
}
$('#go-split').onclick = e => busy(e.currentTarget, $('#out-split'), async () => {
  const out = $('#out-split'), each = $('#each').checked;
  const src = await openPdf(splitFile), name = base(splitFile.name);
  if (each) {
    const entries = {};
    const pad = String(pageCount).length;
    for (let i = 0; i < pageCount; i++) {
      status(out, `Splitting page ${i + 1} of ${pageCount}…`);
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
    status(out, `Adding image ${i + 1} of ${images.files.length}…`);
    // Redrawing applies the photo's rotation and drops its location metadata.
    const bitmap = await createImageBitmap(f);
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

Sortable.create(grid, { animation: 150, delay: 200, delayOnTouchOnly: true, filter: 'button', preventOnFilter: false, onEnd: () => refresh() });

function refresh() {
  const cards = [...grid.children];
  cards.forEach((card, i) => {
    const page = +card.dataset.page + 1;
    card.querySelector('figcaption').textContent = page === i + 1 ? `Page ${page}` : `Page ${i + 1} (was ${page})`;
    const [left, right, remove] = card.querySelectorAll('button');
    left.disabled = i === 0;
    right.disabled = i === cards.length - 1;
    left.setAttribute('aria-label', `Move page ${page} earlier`);
    right.setAttribute('aria-label', `Move page ${page} later`);
    remove.setAttribute('aria-label', `Delete page ${page}`);
  });
  saveOrg.disabled = !cards.length;
  status(orgOut, org && !cards.length ? 'All pages are deleted. Use Start over to bring them back.' : '');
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
    ['✕', () => card.remove()],
  ]) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.onclick = () => { act(); refresh(); if (b.isConnected && !b.disabled) b.focus(); };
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
    const view = page.getViewport({ scale: 300 / Math.max(natural.width, natural.height) });
    const canvas = card.querySelector('canvas');
    canvas.width = Math.ceil(view.width); canvas.height = Math.ceil(view.height);
    await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: view }).promise;
    page.cleanup();
  }
  await task.destroy();
}

function showPages() {
  const load = ++loads;
  const cards = Array.from({ length: org.doc.getPageCount() }, (_, i) => pageCard(i));
  grid.replaceChildren(...cards);
  resetOrg.hidden = false;
  refresh();
  thumbnails(org.bytes.slice(), cards, load).catch(() => status(orgOut, 'Some page previews could not be drawn. You can still arrange and save.', true));
}

dropzone('drop-organize', async ([file]) => {
  if (!file) return;
  try {
    if (!isPdf(file)) throw new Error('Use a PDF file.');
    const doc = await openPdf(file);
    org = { file, doc, bytes: new Uint8Array(await file.arrayBuffer()) };
    $('#picked-organize').textContent = `${file.name}: ${doc.getPageCount()} pages`;
    showPages();
  } catch (e) { status(orgOut, e.message, true); }
});
resetOrg.onclick = showPages;

saveOrg.onclick = e => busy(e.currentTarget, orgOut, async () => {
  status(orgOut, 'Saving…');
  const order = [...grid.children].map(c => +c.dataset.page);
  const blob = pdfBlob(await extract(org.doc, order));
  result(orgOut, blob, `${base(org.file.name)}-organized.pdf`, `${order.length} pages, ${size(blob.size)}.`);
});
