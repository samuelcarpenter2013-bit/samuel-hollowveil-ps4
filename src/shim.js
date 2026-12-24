// Browser API shim for running Hollowveil outside a browser.
// `N` is the native module provided by the host (canvas, audio, pads, storage, time).
'use strict';
(function () {
  const G = globalThis;
  G.window = G; G.self = G;

  // ---------- console ----------
  const fmt = a => a.map(x => (typeof x == 'object' && x !== null) ? (x instanceof Error ? String(x) + '\n' + (x.stack || '') : (() => { try { return JSON.stringify(x) } catch (e) { return String(x) } })()) : String(x)).join(' ');
  G.console = { log: (...a) => N.log(fmt(a)), info: (...a) => N.log(fmt(a)), warn: (...a) => N.log('[warn] ' + fmt(a)), error: (...a) => N.log('[error] ' + fmt(a)), debug: () => { } };

  // ---------- time / frames / timers ----------
  let nowMs = 0;
  G.performance = { now: () => nowMs };
  let rafQ = [], rafId = 0;
  G.requestAnimationFrame = f => { rafQ.push(f); return ++rafId };
  G.cancelAnimationFrame = () => { };
  let timers = [], timerId = 0;
  G.setTimeout = (f, ms, ...a) => { const id = ++timerId; timers.push({ id, t: nowMs + (+ms || 0), f, a }); return id };
  G.clearTimeout = id => { timers = timers.filter(t => t.id != id) };
  G.setInterval = (f, ms, ...a) => { const id = ++timerId; const ti = { id, t: nowMs + (+ms || 0), f, a, every: Math.max(1, +ms || 1) }; timers.push(ti); return id };
  G.clearInterval = G.clearTimeout;
  G.queueMicrotask = f => Promise.resolve().then(f);

  // ---------- events ----------
  const listeners = {};
  G.addEventListener = (type, f, opt) => { (listeners[type] = listeners[type] || []).push({ f, once: !!(opt && opt.once) }) };
  G.removeEventListener = (type, f) => { if (listeners[type]) listeners[type] = listeners[type].filter(l => l.f !== f) };
  function dispatch(type, ev) {
    const ls = listeners[type]; if (!ls) return;
    listeners[type] = ls.filter(l => !l.once);
    for (const l of ls) { try { l.f(ev) } catch (e) { console.error(e) } }
  }
  G.__dispatch = dispatch;

  // ---------- canvas ----------
  class HTMLCanvasElement {
    constructor(w = 300, h = 150) { this._w = w; this._h = h; this._ctx = N.newContext(w, h); N.setCanvasEl(this._ctx, this); this.style = {} }
    get width() { return this._w } set width(v) { this._w = Math.max(1, v | 0); N.resize(this._ctx, this._w, this._h) }
    get height() { return this._h } set height(v) { this._h = Math.max(1, v | 0); N.resize(this._ctx, this._w, this._h) }
    getContext(kind) { return kind == '2d' ? this._ctx : null }
    addEventListener() { } removeEventListener() { }
    getBoundingClientRect() { return { left: 0, top: 0, width: this._w, height: this._h, x: 0, y: 0, right: this._w, bottom: this._h } }
    focus() { }
  }
  G.HTMLCanvasElement = HTMLCanvasElement;
  G.ImageData = function ImageData(data, w, h) {
    if (typeof data == 'number') { h = w; w = data; data = new Uint8ClampedArray(w * h * 4) }
    this.data = data; this.width = w; this.height = h;
  };
  const mainCanvas = new HTMLCanvasElement(N.width, N.height);
  N.setMain(mainCanvas._ctx);
  const body = { style: {}, appendChild() { }, addEventListener() { } };
  G.document = {
    getElementById: id => id == 'c' ? mainCanvas : null,
    createElement: t => t == 'canvas' ? new HTMLCanvasElement() : { style: {}, appendChild() { }, addEventListener() { } },
    querySelector: () => null, body, documentElement: body, addEventListener: G.addEventListener, hidden: false, visibilityState: 'visible',
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]) },
  };
  G.location = { href: 'app://hollowveil/', search: '', hash: '', reload() { } };

  // ---------- storage ----------
  const store = new Map();
  try { const s = N.storeLoad(); if (s) for (const [k, v] of Object.entries(JSON.parse(s))) store.set(k, String(v)) } catch (e) { console.warn('storage load failed', e) }
  let dirty = false;
  function Storage() { }
  Storage.prototype.getItem = function (k) { k = String(k); return store.has(k) ? store.get(k) : null };
  Storage.prototype.setItem = function (k, v) { store.set(String(k), String(v)); dirty = true };
  Storage.prototype.removeItem = function (k) { if (store.delete(String(k))) dirty = true };
  Storage.prototype.clear = function () { store.clear(); dirty = true };
  Storage.prototype.key = function (i) { return [...store.keys()][i] ?? null };
  Object.defineProperty(Storage.prototype, 'length', { get() { return store.size } });
  G.Storage = Storage;
  G.localStorage = new Storage();
  G.sessionStorage = new Storage();
  function flushStorage() { if (!dirty) return; dirty = false; N.storeSave(JSON.stringify(Object.fromEntries(store))) }
  G.__flushStorage = flushStorage;

  // ---------- gamepads ----------
  // N.pads is a Float32Array: per pad [connected, 18 buttons, 4 axes]
  const PSTRIDE = 23, pads = [0, 1, 2, 3].map(i => ({ id: 'DUALSHOCK 4 (PS4)', index: i, mapping: 'standard', connected: false, timestamp: 0, buttons: Array.from({ length: 18 }, () => ({ pressed: false, touched: false, value: 0 })), axes: [0, 0, 0, 0] }));
  for (const p of pads) p.vibrationActuator = { type: 'dual-rumble', effects: ['dual-rumble'],
    playEffect(type, o = {}) { if (N.rumble) N.rumble(p.index, +o.strongMagnitude || 0, +o.weakMagnitude || 0, +o.duration || 100); return Promise.resolve('complete') },
    reset() { if (N.rumble) N.rumble(p.index, 0, 0, 0); return Promise.resolve('complete') } };
  let padList = [null, null, null, null];
  function updatePads() {
    const a = N.pads;
    for (let i = 0; i < 4; i++) {
      const o = i * PSTRIDE, p = pads[i];
      p.connected = a[o] > 0;
      for (let b = 0; b < 18; b++) { const v = a[o + 1 + b]; p.buttons[b].value = v; p.buttons[b].pressed = p.buttons[b].touched = v > 0.5 }
      for (let x = 0; x < 4; x++) p.axes[x] = a[o + 19 + x];
      p.timestamp = nowMs;
      padList[i] = p.connected ? p : null;
    }
  }
  G.navigator = { getGamepads: () => padList, userAgent: 'Hollowveil/PS4', platform: 'PS4', language: 'en-US', languages: ['en-US'], maxTouchPoints: 0, vibrate() { return false } };

  // ---------- Web Audio ----------
  const T_DEST = 0, T_GAIN = 1, T_OSC = 2, T_BUF = 3, T_BIQ = 4, T_CONV = 5, T_COMP = 6;
  class AudioParam {
    constructor(h, i, def) { this._h = h; this._i = i; this.defaultValue = def }
    get value() { return N.aParamGet(this._h, this._i) }
    set value(v) { N.aParam(this._h, this._i, 0, +v) }
    setValueAtTime(v, t) { N.aParam(this._h, this._i, 1, +v, +t); return this }
    linearRampToValueAtTime(v, t) { N.aParam(this._h, this._i, 2, +v, +t); return this }
    exponentialRampToValueAtTime(v, t) { N.aParam(this._h, this._i, 3, +v, +t); return this }
    setTargetAtTime(v, t, c) { N.aParam(this._h, this._i, 4, +v, +t, +c); return this }
    cancelScheduledValues(t) { N.aParam(this._h, this._i, 5, 0, +t); return this }
    cancelAndHoldAtTime(t) { return this.cancelScheduledValues(t) }
  }
  class AudioNode {
    constructor(ctx, type) { this.context = ctx; this._h = N.aNew(type) }
    connect(dst) { if (dst instanceof AudioParam) N.aConnect(this._h, dst._h, dst._i); else N.aConnect(this._h, dst._h, -1); return dst }
    disconnect() { N.aDisconnect(this._h) }
  }
  class GainNode extends AudioNode { constructor(c) { super(c, T_GAIN); this.gain = new AudioParam(this._h, 0, 1) } }
  class OscillatorNode extends AudioNode {
    constructor(c) { super(c, T_OSC); this.frequency = new AudioParam(this._h, 0, 440); this.detune = new AudioParam(this._h, 1, 0); this._type = 'sine'; this.onended = null }
    get type() { return this._type } set type(v) { this._type = v; N.aSet(this._h, 'type', String(v)) }
    start(t = 0) { N.aSet(this._h, 'start', +t || 0) }
    stop(t = 0) { N.aSet(this._h, 'stop', +t || 0) }
    setPeriodicWave() { }
  }
  class AudioBufferSourceNode extends AudioNode {
    constructor(c) { super(c, T_BUF); this.playbackRate = new AudioParam(this._h, 0, 1); this.detune = new AudioParam(this._h, 1, 0); this._buf = null; this._loop = false; this.onended = null }
    get buffer() { return this._buf } set buffer(b) { this._buf = b; if (b) N.aSet(this._h, 'buffer', b._native()) }
    get loop() { return this._loop } set loop(v) { this._loop = !!v; N.aSet(this._h, 'loop', !!v) }
    start(t = 0, off = 0) { N.aSet(this._h, 'start', +t || 0, +off || 0) }
    stop(t = 0) { N.aSet(this._h, 'stop', +t || 0) }
  }
  class BiquadFilterNode extends AudioNode {
    constructor(c) { super(c, T_BIQ); this.frequency = new AudioParam(this._h, 0, 350); this.Q = new AudioParam(this._h, 1, 1); this.gain = new AudioParam(this._h, 2, 0); this.detune = new AudioParam(this._h, 3, 0); this._type = 'lowpass' }
    get type() { return this._type } set type(v) { this._type = v; N.aSet(this._h, 'type', String(v)) }
  }
  class ConvolverNode extends AudioNode {
    constructor(c) { super(c, T_CONV); this._buf = null; this.normalize = true }
    get buffer() { return this._buf } set buffer(b) { this._buf = b; if (b) N.aSet(this._h, 'buffer', b._native()) }
  }
  class DynamicsCompressorNode extends AudioNode {
    constructor(c) { super(c, T_COMP); this.threshold = new AudioParam(this._h, 0, -24); this.knee = new AudioParam(this._h, 1, 30); this.ratio = new AudioParam(this._h, 2, 12); this.attack = new AudioParam(this._h, 3, .003); this.release = new AudioParam(this._h, 4, .25); this.reduction = 0 }
  }
  class AudioBuffer {
    constructor(nch, len, rate) { this.numberOfChannels = nch; this.length = len; this.sampleRate = rate; this.duration = len / rate; this._ch = Array.from({ length: nch }, () => new Float32Array(len)); this._nb = null }
    getChannelData(c) { this._nb = null; return this._ch[c] }
    _native() { return this._nb || (this._nb = N.aBuffer(this._ch, this.sampleRate)) }
  }
  class AudioContext {
    constructor() { this.sampleRate = N.sampleRate; this.destination = new AudioNode(this, T_DEST); this.destination.maxChannelCount = 2; this.state = 'running'; N.aResume(); this.listener = {} }
    get currentTime() { return N.aTime() }
    resume() { this.state = 'running'; N.aResume(); return Promise.resolve() }
    suspend() { return Promise.resolve() }
    close() { return Promise.resolve() }
    createGain() { return new GainNode(this) }
    createOscillator() { return new OscillatorNode(this) }
    createBufferSource() { return new AudioBufferSourceNode(this) }
    createBiquadFilter() { return new BiquadFilterNode(this) }
    createConvolver() { return new ConvolverNode(this) }
    createDynamicsCompressor() { return new DynamicsCompressorNode(this) }
    createBuffer(nch, len, rate) { return new AudioBuffer(nch, len | 0, rate) }
  }
  G.AudioContext = AudioContext;
  G.AudioParam = AudioParam;

  // ---------- frame driver (called by the host once per display frame) ----------
  let frameNo = 0;
  G.__frame = function (ms) {
    nowMs = ms;
    if (G.__testFrame) { try { G.__testFrame(frameNo) } catch (e) { console.error(e) } }
    updatePads();
    // timers
    if (timers.length) {
      const due = timers.filter(t => t.t <= nowMs);
      if (due.length) {
        timers = timers.filter(t => t.t > nowMs || t.every);
        for (const t of due) { if (t.every) t.t += t.every; try { t.f(...t.a) } catch (e) { console.error(e) } }
      }
    }
    const q = rafQ; rafQ = [];
    for (const f of q) { try { f(nowMs) } catch (e) { console.error(e) } }
    if (frameNo % 90 == 0) flushStorage();
    frameNo++;
  };
})();
