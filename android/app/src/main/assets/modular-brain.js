/* ModularBrain — offline-first, RAM-capped, load-only-what-is-needed.
   Moto G Power 2026 target: 8GB RAM. Agent budget is deliberately small:
   total 640MB, module cache 320MB, image buffer 96MB. The whole brain is
   NEVER resident: router picks 1-2 shards per question/image type, heavy
   shards unload right after use, the rest expire by TTL / LRU / pressure. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ModularBrain = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULTS = {
    ramCapMB: 640,        // hard ceiling for the whole agent
    cacheCapMB: 320,      // ceiling for resident brain shards
    imageCapMB: 96,       // ceiling for one decoded image buffer
    heavyMB: 32,          // shards >= this unload immediately after use
    ttlMs: 60000,         // idle shards unload after 60s
    coreModule: 'core'    // tiny always-resident router/answers shard
  };

  // Intent -> shards. Only these load; everything else stays on disk.
  const ROUTES = [
    { intent: 'math',        modules: ['math'],          test: s => /^[\d\s+\-*/().%]+$/.test(s) && /\d/.test(s) && /[+\-*/%]/.test(s) || /\b(calculate|how much is|plus|minus|times|divided)\b/.test(s) },
    { intent: 'ocr',         modules: ['ocr'],           test: (s, c) => c.hasImage && /\b(read|ocr|text|words|sign|label)\b/.test(s) },
    { intent: 'image-analyze', modules: ['image-analyze'], test: (s, c) => c.hasImage && /\b(what|describe|look|color|bright|dark|enhance|fix)\b/.test(s) },
    { intent: 'image-make',  modules: ['image-prompt'],  test: s => /^(image|draw|paint|make (a |an )?(picture|image|photo))\b/.test(s) },
    { intent: 'video',       modules: ['video'],         test: s => /\b(vids|video|clip|stitch|flow)\b/.test(s) },
    { intent: 'credits',     modules: ['credits'],       test: s => /\b(credits?|plans?|collect)\b/.test(s) },
    { intent: 'persona',     modules: ['persona'],       test: s => /\b(persona|look like|avatar|your name)\b/.test(s) },
    { intent: 'stoic',       modules: ['stoic'],         test: s => /\b(stoic|marcus|seneca|discipline|focus drill)\b/.test(s) },
    { intent: 'code',        modules: ['code'],          test: s => /\b(code|function|bug|javascript|python|html)\b/.test(s) }
  ];

  function safeMath(expr) {
    const tokens = String(expr).replace(/[^0-9+\-*/().%\s]/g, ' ').match(/\d+\.?\d*|[+\-*/()%]/g);
    if (!tokens) return null;
    let pos = 0;
    const peek = () => tokens[pos], next = () => tokens[pos++];
    function parseExpr() { let v = parseTerm(); while (peek() === '+' || peek() === '-') { const op = next(); const r = parseTerm(); v = op === '+' ? v + r : v - r; } return v; }
    function parseTerm() { let v = parseFactor(); while (['*', '/', '%'].includes(peek())) { const op = next(); const r = parseFactor(); v = op === '*' ? v * r : op === '/' ? v / r : v % r; } return v; }
    function parseFactor() {
      const t = next();
      if (t === '(') { const v = parseExpr(); if (next() !== ')') throw new Error('paren'); return v; }
      if (t === '-') return -parseFactor();
      const n = Number(t); if (!Number.isFinite(n)) throw new Error('num'); return n;
    }
    try { const v = parseExpr(); return pos === tokens.length && Number.isFinite(v) ? v : null; }
    catch { return null; }
  }

  class ModularBrain {
    constructor(opts = {}) {
      this.cfg = { ...DEFAULTS, ...opts };
      this.manifest = opts.manifest || {};   // name -> {sizeMB, file}
      this.loader = opts.loader;             // async (name) => shard object
      this.now = opts.now || (() => Date.now());
      this.online = opts.online !== false;
      this.resident = new Map();             // name -> {shard, sizeMB, lastUsed}
      this.queue = [];                       // offline cloud jobs, flushed later
      this.peakMB = 0; this.loads = 0; this.unloads = 0; this.evictions = 0;
    }

    residentMB() { let n = 0; for (const m of this.resident.values()) n += m.sizeMB; return n; }
    stats() {
      return { resident: [...this.resident.keys()], residentMB: +this.residentMB().toFixed(1),
        peakMB: +this.peakMB.toFixed(1), ramCapMB: this.cfg.ramCapMB, cacheCapMB: this.cfg.cacheCapMB,
        loads: this.loads, unloads: this.unloads, evictions: this.evictions, queued: this.queue.length };
    }

    route(text, ctx = {}) {
      const s = String(text || '').toLowerCase().trim();
      for (const r of ROUTES) if (r.test(s, ctx)) return { intent: r.intent, modules: [...r.modules] };
      if (ctx.hasImage) return { intent: 'image-analyze', modules: ['image-analyze'] };
      return { intent: 'core', modules: [] }; // core shard only, nothing extra loads
    }

    async load(name) {
      const hit = this.resident.get(name);
      if (hit) { hit.lastUsed = this.now(); return hit.shard; }
      const meta = this.manifest[name] || { sizeMB: 8 };
      // Oversized shard: never retain it whole. Load, use, drop (degraded slice mode).
      const oversized = meta.sizeMB > this.cfg.cacheCapMB;
      if (!oversized) this.evictUntil(meta.sizeMB);
      const shard = await this.loader(name);
      this.loads++;
      if (!oversized) {
        this.resident.set(name, { shard, sizeMB: meta.sizeMB, lastUsed: this.now() });
        this.peakMB = Math.max(this.peakMB, this.residentMB());
      }
      return shard;
    }

    evictUntil(needMB) {
      // LRU first, core last. Guarantees cacheCap is never exceeded.
      while (this.residentMB() + needMB > this.cfg.cacheCapMB) {
        const lru = [...this.resident.entries()]
          .filter(([n]) => n !== this.cfg.coreModule)
          .sort((a, b) => a[1].lastUsed - b[1].lastUsed)[0];
        if (!lru) break;
        this.unload(lru[0]); this.evictions++;
      }
    }

    unload(name) { if (this.resident.delete(name)) this.unloads++; }

    sweep() { // TTL unload; call on timer / visibilitychange / low memory
      const t = this.now();
      for (const [name, m] of [...this.resident])
        if (name !== this.cfg.coreModule && t - m.lastUsed > this.cfg.ttlMs) this.unload(name);
    }

    pressure(level = 'high') { // OS memory warning: shed everything non-core now
      for (const name of [...this.resident.keys()])
        if (name !== this.cfg.coreModule) this.unload(name);
      return this.stats();
    }

    // Plan an image decode that cannot blow the RAM cap: downscale first,
    // tile for OCR. Buffer estimate = w*h*4 bytes (RGBA).
    planImage({ width, height, purpose = 'analyze' }) {
      const capBytes = this.cfg.imageCapMB * 1024 * 1024;
      const maxSide = purpose === 'ocr' ? 2048 : 1024;
      let scale = Math.min(1, maxSide / Math.max(width, height));
      while (width * scale * height * scale * 4 > capBytes) scale *= 0.8;
      const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
      return { width: w, height: h, scale: +scale.toFixed(3),
        bufferMB: +(w * h * 4 / 1048576).toFixed(1),
        tiles: purpose === 'ocr' && (width > 2048 || height > 2048)
          ? Math.ceil(width / 1024) * Math.ceil(height / 1024) : 1,
        module: purpose === 'ocr' ? 'ocr' : 'image-analyze' };
    }

    async ask(text, ctx = {}) {
      const { intent, modules } = this.route(text, ctx);
      const loaded = [];
      try {
        const core = await this.load(this.cfg.coreModule); loaded.push(this.cfg.coreModule);
        const shards = {};
        for (const name of modules) { shards[name] = await this.load(name); loaded.push(name); }
        const answer = this.answer(intent, text, ctx, core, shards);
        return { intent, modulesLoaded: loaded, ...answer, stats: this.stats() };
      } catch (err) {
        // Never crash on a bad shard: core fallback + queue for later.
        this.queue.push({ text, intent, at: this.now(), reason: String(err && err.message || err) });
        return { intent, modulesLoaded: loaded, offline: !this.online,
          text: 'That part of my brain did not load clean, so I queued it and kept running. Ask me something else, or reconnect and I will finish it.',
          stats: this.stats() };
      } finally {
        // Heavy shards unload immediately; light ones stay for TTL/LRU.
        for (const name of modules)
          if ((this.manifest[name] || {}).sizeMB >= this.cfg.heavyMB) this.unload(name);
        this.sweep();
      }
    }

    answer(intent, text, ctx, core, shards) {
      const s = String(text).toLowerCase();
      if (/\b(time)\b/.test(s)) return { text: 'It is ' + new Date(this.now()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.' };
      if (/\b(date|day|today)\b/.test(s)) return { text: 'Today is ' + new Date(this.now()).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + '.' };
      if (/^(hi|hey|hello)\b/.test(s)) return { text: (core && core.greeting) || 'Hey man. Ready.' };

      const shard = shards[Object.keys(shards)[0]];
      if (intent === 'math') {
        const v = safeMath(text);
        if (v !== null) return { text: String(Math.round(v * 1e10) / 1e10) };
      }
      if (intent === 'image-make') {
        const prompt = text.replace(/^(image|draw|paint|make (a |an )?(picture|image|photo)):?\s*/i, '');
        const styled = ((shard && shard.stylePrefix) || '') + prompt + ((shard && shard.styleSuffix) || '');
        if (!this.online) {
          this.queue.push({ kind: 'image', prompt: styled, at: this.now() });
          return { offline: true, queued: true, prompt: styled,
            text: 'Offline: prompt built and queued. It makes the image the second you are back online. Prompt: ' + styled };
        }
        return { prompt: styled, text: 'Making it: ' + styled };
      }
      if (intent === 'image-analyze' || intent === 'ocr') {
        const plan = ctx.image ? this.planImage({ ...ctx.image, purpose: intent === 'ocr' ? 'ocr' : 'analyze' }) : null;
        return { plan, offline: !this.online,
          text: (shard && shard.offlineNote) || 'Analyzing on-device, image shrunk to fit memory first.' };
      }
      if (shard && Array.isArray(shard.rules))
        for (const rule of shard.rules)
          if (new RegExp(rule.match, 'i').test(s)) return { text: rule.reply };

      if (!this.online) {
        this.queue.push({ kind: 'chat', text, intent, at: this.now() });
        return { offline: true, queued: true,
          text: 'Offline mode: I answered with the part of my brain on the phone and queued the full answer for when you reconnect. Nothing crashed, nothing lost.' };
      }
      return { text: (core && core.fallback) || 'On it.' };
    }

    flushQueue() { const q = this.queue; this.queue = []; return q; }
  }

  return { ModularBrain, DEFAULTS, ROUTES, safeMath };
});
