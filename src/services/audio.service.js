/**
 * BOOKFUN · AudioService
 * Sonido real para la lectura, sin archivos ni licencias: los ambientes se
 * sintetizan con Web Audio (ruido filtrado, osciladores, envolventes).
 *
 * - Cada pista de una playlist declara un `preset` (lluvia, viento, noche, fuego, pad…).
 * - Si una pista trae `src` (un .mp3 propio en assets/audio/), se usa ese archivo.
 * - Efecto de pasar página (opcional, se guarda la preferencia).
 * - La reproducción sigue al cerrar el panel: hay un mini reproductor en Mi lectura.
 */
(function (BookFun) {
  'use strict';

  const { StorageService } = BookFun.services;
  const SFX_KEY = 'bookfun.sfx';

  let ctx = null;
  let master = null;
  let current = null; // { stop(), nodes }
  let element = null; // HTMLAudioElement para pistas con src
  let state = { playing: false, bookId: null, index: 0, playlist: null, elapsed: 0 };
  let ticker = null;
  const listeners = new Set();

  const notify = () => listeners.forEach((fn) => fn(getState()));
  const getState = () => ({ ...state, track: state.playlist ? state.playlist.tracks[state.index] : null });

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* ------------------------------------------------------------------ */
  /* Generadores                                                         */
  /* ------------------------------------------------------------------ */

  /** Buffer de ruido rosa (más natural que el blanco) de `seconds` segundos. */
  function noiseBuffer(seconds = 4) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  const noiseSource = () => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(4);
    src.loop = true;
    return src;
  };

  const lfo = (target, frequency, depth, base) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.value = depth;
    osc.connect(gain).connect(target);
    if (base !== undefined) target.value = base;
    osc.start();
    return osc;
  };

  const fadeIn = (gain, to, seconds = 2) => {
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(to, ctx.currentTime + seconds);
  };

  /** Lluvia: ruido rosa con pasabajos que respira + gotas esporádicas. */
  function presetRain(out) {
    const nodes = [];
    const src = noiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    src.connect(filter).connect(gain).connect(out);
    nodes.push(lfo(filter.frequency, 0.07, 250, 1100), lfo(gain.gain, 0.11, 0.08, 0.8));
    src.start();
    fadeIn(gain, 0.8);

    const drops = setInterval(() => {
      if (Math.random() > 0.55) return;
      const d = ctx.createOscillator();
      const g = ctx.createGain();
      d.type = 'sine';
      d.frequency.value = 1800 + Math.random() * 1600;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      d.connect(g).connect(out);
      d.start();
      d.stop(ctx.currentTime + 0.15);
    }, 220);

    return { stop() { clearInterval(drops); src.stop(); nodes.forEach((n) => n.stop()); } };
  }

  /** Viento: ruido con pasabanda que barre lentamente. */
  function presetWind(out) {
    const nodes = [];
    const src = noiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    src.connect(filter).connect(gain).connect(out);
    nodes.push(lfo(filter.frequency, 0.05, 220, 420), lfo(gain.gain, 0.09, 0.25, 0.7), lfo(filter.Q, 0.03, 0.6, 1.4));
    src.start();
    fadeIn(gain, 0.7);
    return { stop() { src.stop(); nodes.forEach((n) => n.stop()); } };
  }

  /** Fuego: ruido grave + chasquidos aleatorios. */
  function presetFire(out) {
    const src = noiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    const gain = ctx.createGain();
    src.connect(filter).connect(gain).connect(out);
    const l = lfo(gain.gain, 0.3, 0.1, 0.55);
    src.start();
    fadeIn(gain, 0.55);

    const crackle = setInterval(() => {
      if (Math.random() > 0.6) return;
      const b = ctx.createBufferSource();
      b.buffer = noiseBuffer(0.08);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500 + Math.random() * 2500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.25 + Math.random() * 0.25, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
      b.connect(hp).connect(g).connect(out);
      b.start();
    }, 140);

    return { stop() { clearInterval(crackle); src.stop(); l.stop(); } };
  }

  /** Pad: acorde de osciladores desafinados con pasabajos; cambia de acorde cada 14 s. */
  function presetPad(out, { root = 110, chords = [[0, 7, 12, 16], [-2, 5, 12, 14], [3, 7, 10, 15]] } = {}) {
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.connect(filter).connect(out);
    const l1 = lfo(filter.frequency, 0.04, 300, 900);
    const l2 = lfo(gain.gain, 0.07, 0.05, 0.18);
    fadeIn(gain, 0.18, 3);

    const voices = chords[0].map(() => {
      const voice = { oscs: [], gain: ctx.createGain() };
      voice.gain.gain.value = 0.25;
      voice.gain.connect(gain);
      [-4, 0, 4].forEach((cents) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.detune.value = cents;
        o.connect(voice.gain);
        o.start();
        voice.oscs.push(o);
      });
      return voice;
    });

    let chordIndex = 0;
    const applyChord = () => {
      const chord = chords[chordIndex % chords.length];
      voices.forEach((voice, i) => {
        const freq = root * Math.pow(2, chord[i] / 12);
        voice.oscs.forEach((o) => o.frequency.setTargetAtTime(freq, ctx.currentTime, 1.5));
      });
      chordIndex += 1;
    };
    applyChord();
    const timer = setInterval(applyChord, 14000);

    return { stop() { clearInterval(timer); voices.forEach((v) => v.oscs.forEach((o) => o.stop())); l1.stop(); l2.stop(); } };
  }

  /** Noche: pad grave + grillos (tonos agudos pulsados). */
  function presetNight(out) {
    const pad = presetPad(out, { root: 82.4, chords: [[0, 7, 12, 19], [0, 5, 12, 17]] });
    const crickets = setInterval(() => {
      if (Math.random() > 0.7) return;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const am = ctx.createOscillator();
      const amGain = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 4200 + Math.random() * 600;
      am.frequency.value = 28;
      amGain.gain.value = 0.5;
      am.connect(amGain).connect(g.gain);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 0.05);
      g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
      o.connect(g).connect(out);
      o.start();
      am.start();
      o.stop(ctx.currentTime + 0.5);
      am.stop(ctx.currentTime + 0.5);
    }, 700);
    return { stop() { clearInterval(crickets); pad.stop(); } };
  }

  /** Piano lejano: notas aleatorias de una escala pentatónica con reverb simulada. */
  function presetPiano(out) {
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const root = 261.6;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.35;
    const wet = ctx.createGain();
    wet.gain.value = 0.4;
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(out);

    const note = () => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const semis = scale[Math.floor(Math.random() * scale.length)] - 12 * (Math.random() > 0.7 ? 1 : 0);
      o.type = 'sine';
      o.frequency.value = root * Math.pow(2, semis / 12);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);
      o.connect(g);
      g.connect(out);
      g.connect(delay);
      o.start();
      o.stop(ctx.currentTime + 2.5);
    };
    const pad = presetPad(out, { root: 130.8, chords: [[0, 7, 12, 16], [5, 12, 16, 19]] });
    const timer = setInterval(() => { if (Math.random() > 0.35) note(); }, 900);
    return { stop() { clearInterval(timer); pad.stop(); } };
  }

  const PRESETS = { rain: presetRain, wind: presetWind, fire: presetFire, pad: presetPad, night: presetNight, piano: presetPiano };

  /* ------------------------------------------------------------------ */
  /* Control                                                             */
  /* ------------------------------------------------------------------ */

  function stopCurrent() {
    if (current) {
      try { current.stop(); } catch (error) { /* nodos ya detenidos */ }
      current = null;
    }
    if (element) {
      element.pause();
      element.src = '';
      element = null;
    }
    clearInterval(ticker);
    ticker = null;
  }

  const parseDuration = (label) => {
    const [m, s] = String(label || '3:00').split(':').map(Number);
    return (m || 0) * 60 + (s || 0);
  };

  function startTrack() {
    const track = state.playlist.tracks[state.index];
    stopCurrent();
    state.elapsed = 0;

    if (track.src) {
      element = new Audio(track.src);
      element.volume = master ? master.gain.value : 0.55;
      element.addEventListener('ended', next);
      element.play().catch(() => {});
    } else {
      const audio = ensureContext();
      if (!audio) return;
      const make = PRESETS[track.preset] || PRESETS.pad;
      current = make(master);
    }

    const total = parseDuration(track.duration);
    ticker = setInterval(() => {
      state.elapsed += 1;
      if (state.elapsed >= total) next();
      else notify();
    }, 1000);
  }

  function play(playlist, bookId, index) {
    if (!playlist) return;
    const samePlaylist = state.playlist && state.bookId === bookId;
    const target = index === undefined || index === null ? (samePlaylist ? state.index : 0) : index;
    const alreadyPlaying = samePlaylist && state.playing && target === state.index;
    state.playlist = playlist;
    state.bookId = bookId;
    state.index = Math.max(0, Math.min(playlist.tracks.length - 1, target));
    if (!alreadyPlaying) startTrack();
    state.playing = true;
    notify();
  }

  function pause() {
    stopCurrent();
    state.playing = false;
    notify();
  }

  function toggle(playlist, bookId) {
    if (state.playing && (!bookId || state.bookId === bookId)) pause();
    else play(playlist || state.playlist, bookId || state.bookId, state.index);
  }

  function next() {
    if (!state.playlist) return;
    state.index = (state.index + 1) % state.playlist.tracks.length;
    if (state.playing) startTrack();
    notify();
  }

  function prev() {
    if (!state.playlist) return;
    state.index = (state.index - 1 + state.playlist.tracks.length) % state.playlist.tracks.length;
    if (state.playing) startTrack();
    notify();
  }

  function select(index, playlist, bookId) {
    state.playlist = playlist || state.playlist;
    state.bookId = bookId || state.bookId;
    state.index = index;
    state.playing = true;
    startTrack();
    notify();
  }

  function setVolume(value) {
    const v = Math.max(0, Math.min(1, Number(value)));
    if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    if (element) element.volume = v;
    notify();
  }
  const volume = () => (master ? master.gain.value : 0.55);

  /* ---------- Efecto de página ---------- */
  const sfxEnabled = () => StorageService.get(SFX_KEY, true) !== false;
  const setSfxEnabled = (on) => StorageService.set(SFX_KEY, Boolean(on));

  /**
   * Pasar de página: papel de verdad, en tres gestos muy cortos y con ligera variación
   * aleatoria para que dos páginas nunca suenen iguales.
   *   1. "despegue": roce agudo y breve (ruido con pasaaltos, 40 ms)
   *   2. "vuelo": la hoja barre el aire (ruido con pasabanda que baja de tono, 200 ms)
   *   3. "apoyo": la hoja se asienta (golpecito grave muy suave + roce final)
   * Todo pasa por un pasabajos para quitarle siseo y por una ganancia baja (-14 dB aprox.).
   */
  let paperBuffer = null;
  function pageTurn() {
    if (!sfxEnabled()) return;
    const audio = ensureContext();
    if (!audio) return;
    if (!paperBuffer) paperBuffer = noiseBuffer(1.2);
    const t0 = ctx.currentTime;
    const vary = 0.9 + Math.random() * 0.2;

    const out = ctx.createGain();
    out.gain.value = 0.2;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 5200;
    out.connect(tone).connect(master);

    const burst = (offset, duration, filterType, f0, f1, q, peak, attack, start) => {
      const src = ctx.createBufferSource();
      src.buffer = paperBuffer;
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.Q.value = q;
      f.frequency.setValueAtTime(f0 * vary, t0 + start);
      f.frequency.exponentialRampToValueAtTime(f1 * vary, t0 + start + duration);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(peak, t0 + start + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + duration);
      src.connect(f).connect(g).connect(out);
      src.start(t0 + start, offset, duration + 0.05);
    };

    const o1 = Math.random() * 0.6;
    // 1. despegue: agudo, cortísimo
    burst(o1, 0.045, 'highpass', 2600, 4200, 0.8, 0.5, 0.006, 0);
    // 2. vuelo: la hoja corta el aire, de más agudo a más grave
    burst(o1 + 0.2, 0.21, 'bandpass', 1500, 520, 0.9, 0.95, 0.07, 0.03);
    // 3. apoyo: roce final + golpecito grave
    burst(o1 + 0.5, 0.07, 'bandpass', 900, 1400, 1.2, 0.45, 0.01, 0.2);
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140 * vary, t0 + 0.21);
    thump.frequency.exponentialRampToValueAtTime(70, t0 + 0.27);
    tg.gain.setValueAtTime(0.0001, t0 + 0.21);
    tg.gain.exponentialRampToValueAtTime(0.18, t0 + 0.218);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    thump.connect(tg).connect(out);
    thump.start(t0 + 0.21);
    thump.stop(t0 + 0.32);
  }

  /** Pequeña fanfarria para el final del libro (tres notas ascendentes). */
  function chime() {
    const audio = ensureContext();
    if (!audio) return;
    [0, 4, 7, 12].forEach((semi, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = 523.25 * Math.pow(2, semi / 12);
      const t = ctx.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 1.3);
    });
  }

  const onChange = (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };

  BookFun.services.AudioService = { play, pause, toggle, next, prev, select, setVolume, volume, getState, onChange, pageTurn, chime, sfxEnabled, setSfxEnabled, PRESETS: Object.keys(PRESETS) };
})(window.BookFun);
