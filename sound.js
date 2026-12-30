// Sounds and music for the aquarium. Every file is public domain (CC0); sound/SOURCES.md says who made it.
// Nothing is loaded or played before the first click or key, because browsers do not allow it and nobody likes a surprise.
const LEVELS = { drop: .7, feed: .7, pop: .5, tap: .35, water: .35, cut: .4, splash: .4, court: .9, eggs: .8, born: .9, visitor: .55, level: .9, trophy: .6, news: .4, bye: .7 };
const TRACKS = 3, GAP = 15000; // a quiet moment between two pieces of music

export function makeSound(get) { // get: { on, fx, music }, with both volumes from 0 to 10
  let ctx = null, fx = null, tune = null, player = null, at = Math.floor(Math.random() * TRACKS), live = false, pause = 0, last = {};
  const files = new Map(), loud = n => (n / 10) ** 1.6; // the ear hears small steps better at the quiet end
  const load = name => { if (!files.has(name)) files.set(name, fetch(`sound/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(name))).then(b => ctx.decodeAudioData(b)).catch(() => { files.delete(name); return null; })); return files.get(name); };
  function start() {
    if (ctx || !live || !get().on || !window.AudioContext) return;
    ctx = new AudioContext(); fx = ctx.createGain(); tune = ctx.createGain(); fx.connect(ctx.destination); tune.connect(ctx.destination); tune.gain.value = 0;
    for (const name of Object.keys(LEVELS)) load(name);
    set();
  }
  function next() { at = (at + 1) % TRACKS; player.src = `sound/music-${at + 1}.mp3`; set(); }
  // Brings everything in line with the settings: volumes, and whether music plays at all.
  function set() {
    const s = get(), sing = live && s.on && s.music > 0 && !document.hidden;
    if (!ctx) return;
    if (live && s.on && !document.hidden) ctx.resume().catch(() => {}); fx.gain.value = s.on && live ? loud(s.fx) : 0;
    tune.gain.cancelScheduledValues(ctx.currentTime); tune.gain.setTargetAtTime(sing ? loud(s.music) : 0, ctx.currentTime, sing ? .8 : .05);
    if (sing) {
      if (!player) { player = new Audio(`sound/music-${at + 1}.mp3`); player.onended = () => { pause = setTimeout(() => { pause = 0; next(); }, GAP); }; player.onerror = () => { clearTimeout(pause); pause = setTimeout(() => { pause = 0; next(); }, 60000); }; ctx.createMediaElementSource(player).connect(tune); }
      if (!pause) player.play().catch(() => {});
    } else if (player) { clearTimeout(pause); if (pause) { pause = 0; at = (at + 1) % TRACKS; player.src = `sound/music-${at + 1}.mp3`; } player.pause(); }
  }
  for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => { start(); if (ctx?.state === 'suspended' && live && get().on) set(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', set);
  return {
    set() { start(); set(); },
    // on: the window is open, large or small.
    live(on) { live = on; if (on && navigator.userActivation?.hasBeenActive) start(); set(); },
    // The same sound never plays twice within a moment.
    async play(name) {
      const s = get(), now = Date.now(); if (!ctx || !live || !s.on || !s.fx || document.hidden || now - (last[name] ?? 0) < 90) return;
      last[name] = now; const data = await load(name); if (!data) return;
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = data; g.gain.value = LEVELS[name]; src.connect(g).connect(fx); src.start();
    },
    get state() { return { ctx: ctx?.state, track: at + 1, playing: !!player && !player.paused, music: tune?.gain.value ?? 0, fx: fx?.gain.value ?? 0, last }; },
  };
}
