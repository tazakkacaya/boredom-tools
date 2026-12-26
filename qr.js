import qrcode from './vendor/qrcode.js';

qrcode.stringToBytes = s => [...new TextEncoder().encode(s)];
const $ = s => document.querySelector(s);
const QUIET = 4; // blank modules around the code that scanners need

const digits = s => s.replace(/\D/g, '');
// 0812… is how numbers are written in Indonesia; WhatsApp links need 62812…
const phone = s => { const d = digits(s); return d.startsWith('00') ? d.slice(2) : d.startsWith('0') ? `62${d.slice(1)}` : d; };
const wifiSafe = s => s.replace(/([\\;,:"])/g, '\\$1');

export function setupQr({ cleanName, onChange }) {
  const canvas = $('#qr-picture'), type = $('#qr-type'), logoFile = $('#qr-logo'), error = $('#qr-error');
  let code, logo;

  // What goes into the code, plus a short description people can check. Empty text means not ready.
  function content() {
    if (type.value === 'wifi') {
      const name = $('#qr-ssid').value, pass = $('#qr-pass').value;
      if (!name) return { text: '', wait: 'Type the network name' };
      if (pass && pass.length < 8) return { text: '', wait: 'A Wi-Fi password has at least 8 characters' };
      return { text: pass ? `WIFI:T:WPA;S:${wifiSafe(name)};P:${wifiSafe(pass)};;` : `WIFI:T:nopass;S:${wifiSafe(name)};;`, label: `Joins ${name}${pass ? '' : ' (no password)'}`, file: `wifi-${name}` };
    }
    if (type.value === 'wa') {
      const number = phone($('#qr-phone').value), message = $('#qr-message').value.trim();
      if (number.length < 8 || number.length > 15) return { text: '', wait: number ? 'Type the full phone number' : 'Type a WhatsApp number' };
      const link = `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
      return { text: link, label: `Opens a chat with +${number}`, link, file: `whatsapp-${number}` };
    }
    const typed = $('#qr-text').value.trim();
    if (!typed) return { text: '', wait: 'Type a link or some text' };
    // Phones only offer to open a link that starts with https://
    const bare = /^[\w-]+(\.[\w-]+)*\.[a-z]{2,}([/?#]\S*)?$/i.test(typed), text = bare ? `https://${typed}` : typed;
    const isLink = /^https?:\/\/\S+$/i.test(text);
    return { text, label: isLink ? `Opens ${text}` : 'Shows your text', file: isLink ? `qr-${text.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0]}` : 'qr-code' };
  }

  // Cleared area for the logo, shaped like the logo and kept near 5% of the code so it still scans.
  function hole(n) {
    const shape = Math.max(0.4, Math.min(2.6, logo.width / logo.height)), fit = v => { const w = Math.max(3, Math.round(v)); return w % 2 === n % 2 ? w : w + 1; };
    const w = fit(n * Math.sqrt(0.05 * shape)), h = fit(n * Math.sqrt(0.05 / shape));
    return { x: (n - w) / 2, y: (n - h) / 2, w, h };
  }
  const inHole = (n, r, c) => { if (!logo) return false; const { x, y, w, h } = hole(n); return r >= y && r < y + h && c >= x && c < x + w; };

  function draw() {
    const made = content(), color = $('#qr-color').value;
    code = undefined;
    error.textContent = '';
    if (made.text) {
      try {
        const qr = qrcode(0, logo ? 'H' : 'M');
        qr.addData(made.text);
        qr.make();
        code = { qr, n: qr.getModuleCount(), color, ...made };
      } catch { error.textContent = 'That is too much text for one code. Please shorten it.'; }
    }
    $('#qr-stage').classList.toggle('empty', !code);
    $('#qr-label').textContent = code ? code.label : error.textContent ? '' : made.wait;
    $('#qr-copy').hidden = !code?.link;
    $('#qr-copy').textContent = 'Copy chat link';
    $('#qr-png').disabled = $('#qr-svg').disabled = !code;
    $('#qr-name').placeholder = code ? cleanName(code.file, '') : 'qr-code';
    canvas.setAttribute('aria-label', code ? `QR code. ${code.label}` : 'No QR code yet');
    if (code) paint();
    onChange(code ? code.label : 'QR codes');
  }

  function paint() {
    const { qr, n, color: ink } = code, cell = Math.max(4, Math.floor(1200 / (n + QUIET * 2))), g = canvas.getContext('2d');
    canvas.width = canvas.height = cell * (n + QUIET * 2);
    g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = ink;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      if (qr.isDark(r, c) && !inHole(n, r, c)) g.fillRect((c + QUIET) * cell, (r + QUIET) * cell, cell, cell);
    if (logo) {
      const { x, y, w, h } = logoBox(n);
      g.imageSmoothingQuality = 'high';
      g.drawImage(logo, x * cell, y * cell, w * cell, h * cell);
    }
  }
  function logoBox(n) {
    const box = hole(n), s = Math.min((box.w - 0.8) / logo.width, (box.h - 0.8) / logo.height), w = logo.width * s, h = logo.height * s;
    return { x: QUIET + box.x + (box.w - w) / 2, y: QUIET + box.y + (box.h - h) / 2, w, h };
  }

  function svg() {
    const { qr, n, color: ink } = code, total = n + QUIET * 2;
    let path = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c) || inHole(n, r, c)) continue;
      let end = c;
      while (end + 1 < n && qr.isDark(r, end + 1) && !inHole(n, r, end + 1)) end++;
      path += `M${c + QUIET} ${r + QUIET}h${end - c + 1}v1h-${end - c + 1}z`;
      c = end;
    }
    const mark = logo ? (({ x, y, w, h }) => `<image x="${x}" y="${y}" width="${w}" height="${h}" href="${logo.toDataURL('image/png')}"/>`)(logoBox(n)) : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1200" height="1200" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${total}v${total}H0z"/><path fill="${ink}" d="${path}"/>${mark}</svg>`;
  }

  function save(blob, ext) {
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url;
    a.download = (cleanName($('#qr-name').value, ext) || cleanName(code.file, '') || 'qr-code') + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  $('#qr-png').onclick = () => canvas.toBlob(b => save(b, '.png'), 'image/png');
  $('#qr-svg').onclick = () => save(new Blob([svg()], { type: 'image/svg+xml' }), '.svg');
  $('#qr-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(code.link); $('#qr-copy').textContent = 'Copied'; }
    catch { error.textContent = `Copying was blocked. The link is ${code.link}`; }
  };

  const showFields = () => { for (const kind of ['text', 'wifi', 'wa']) $(`#qr-${kind}-fields`).hidden = type.value !== kind; };
  type.addEventListener('change', () => { showFields(); draw(); });
  $('#qr-color').addEventListener('change', draw);
  for (const id of ['text', 'ssid', 'pass', 'phone', 'message']) $(`#qr-${id}`).addEventListener('input', draw);

  function setLogo(source) {
    logo = undefined;
    if (source) {
      const s = Math.min(1, 320 / Math.max(source.width, source.height));
      logo = document.createElement('canvas');
      logo.width = Math.max(1, Math.round(source.width * s)); logo.height = Math.max(1, Math.round(source.height * s));
      logo.getContext('2d').drawImage(source, 0, 0, logo.width, logo.height);
    }
    $('#qr-logo-clear').hidden = !logo;
    draw();
  }
  async function readImage(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return { img, width: img.naturalWidth || 320, height: img.naturalHeight || 320 };
  }
  async function loadLogo(src) {
    const { img, width, height } = await readImage(src), c = document.createElement('canvas');
    const s = 640 / Math.max(width, height);
    c.width = Math.max(1, Math.round(width * s)); c.height = Math.max(1, Math.round(height * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    setLogo(c);
  }
  logoFile.onchange = async () => {
    const [file] = logoFile.files;
    logoFile.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    try { await loadLogo(url); } catch { error.textContent = 'That logo could not be read. Use a PNG, JPG, WebP or SVG.'; }
    finally { URL.revokeObjectURL(url); }
  };
  $('#qr-logo-clear').onclick = () => { setLogo(); $('#qr-logo').focus(); };

  const fields = ['type', 'text', 'ssid', 'pass', 'phone', 'message', 'color', 'name'];
  const setSelect = (el, value) => { el.value = value; el.dispatchEvent(new Event('change')); };
  function restore(values = {}) {
    for (const id of fields) {
      const el = $(`#qr-${id}`);
      if (el.tagName === 'SELECT') setSelect(el, values[id] ?? el.options[0].value); else el.value = values[id] ?? '';
    }
    if (values.logo) loadLogo(values.logo).catch(() => {}); else setLogo();
  }
  showFields();
  restore();
  return {
    clear: () => restore(),
    restore,
    state: () => ({ ...Object.fromEntries(fields.map(id => [id, $(`#qr-${id}`).value])), logo: logo?.toDataURL('image/png') }),
  };
}
