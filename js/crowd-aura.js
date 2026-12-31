/**
 * ConcertAuraEngine — Ultra-lightweight Web Audio API stadium crowd ambience,
 * excited fan screaming/cheering bursts, and concert hype swells (0 external audio files).
 */

export class ConcertAuraEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.bedSource = null;
    this.bedGain = null;
    this.bedLfo = null;
    this.autoTimer = null;
    this.enabled = true;
    this.running = false;
    this.onRoarVisual = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.52 : 0;
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 3-second pink-ish stadium noise buffer once (zero runtime allocation)
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 3;
    const buf = this.ctx.createBuffer(2, len, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
        b6 = white * 0.115926;
      }
    }
    this.noiseBuffer = buf;
    return this.ctx;
  }

  start() {
    this.running = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    this.stopBed();

    // Continuous subtle stadium crowd murmur bed
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 920;
    bandpass.Q.value = 0.65;

    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.001, ctx.currentTime);
    bedGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 1.1);

    // Gentle stadium breathing swell
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = 0.045;
    lfo.connect(lfoGain);
    lfoGain.connect(bedGain.gain);
    lfo.start();

    src.connect(bandpass);
    bandpass.connect(bedGain);
    bedGain.connect(this.masterGain);
    src.start();

    this.bedSource = src;
    this.bedGain = bedGain;
    this.bedLfo = lfo;

    // Opening stadium roar as lights come up!
    setTimeout(() => {
      if (this.running) this.triggerRoar('mega');
    }, 180);

    // Periodic ambient fan screams & crowd swells every 11-17s so the concert stays alive
    this.scheduleNextAutoCheer();
  }

  scheduleNextAutoCheer() {
    if (this.autoTimer) clearTimeout(this.autoTimer);
    if (!this.running) return;
    const delayMs = 11000 + Math.round(Math.random() * 6500);
    this.autoTimer = setTimeout(() => {
      if (!this.running) return;
      if (this.enabled) {
        this.triggerRoar(Math.random() > 0.45 ? 'hype' : 'soft');
      }
      this.scheduleNextAutoCheer();
    }, delayMs);
  }

  stopBed() {
    try { this.bedSource?.stop(); } catch {}
    try { this.bedLfo?.stop(); } catch {}
    this.bedSource = null;
    this.bedGain = null;
    this.bedLfo = null;
  }

  stop() {
    this.running = false;
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
    this.stopBed();
  }

  setEnabled(next) {
    this.enabled = Boolean(next);
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.52 : 0, now, 0.08);
    }
    return this.enabled;
  }

  toggle() {
    const next = this.setEnabled(!this.enabled);
    if (next && this.running) {
      this.triggerRoar('hype');
    }
    return next;
  }

  /**
   * Synthesize a layered concert crowd roar + excited fan scream burst ("WOOO / KYAAA!").
   * @param {'soft'|'hype'|'mega'} level
   */
  triggerRoar(level = 'hype') {
    if (!this.enabled || !this.running) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = level === 'mega' ? 2.6 : level === 'hype' ? 1.85 : 1.25;
    const peak = level === 'mega' ? 0.42 : level === 'hype' ? 0.28 : 0.17;

    if (typeof this.onRoarVisual === 'function') {
      this.onRoarVisual(level);
    }

    // Layer 1: Warm stadium roar body (bandpass 850Hz -> 1350Hz swell)
    const bodySrc = ctx.createBufferSource();
    bodySrc.buffer = this.noiseBuffer;
    bodySrc.loop = true;
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'bandpass';
    bodyFilter.Q.value = 1.1;
    bodyFilter.frequency.setValueAtTime(760, now);
    bodyFilter.frequency.exponentialRampToValueAtTime(1420, now + dur * 0.32);
    bodyFilter.frequency.exponentialRampToValueAtTime(840, now + dur);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(peak, now + dur * 0.2);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    bodySrc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    bodySrc.start(now, Math.random() * 1.2);
    bodySrc.stop(now + dur + 0.06);

    // Layer 2: High excited fan screams ("KYAAA! / WOOO!") using 3 narrow vocal formant bands
    const screamCount = level === 'mega' ? 4 : level === 'hype' ? 3 : 2;
    for (let i = 0; i < screamCount; i++) {
      const offset = 0.04 + i * (0.14 + Math.random() * 0.12);
      const sDur = 0.62 + Math.random() * 0.58;
      const startFreq = 1650 + Math.random() * 1100;
      const endFreq = startFreq * (0.78 + Math.random() * 0.35);

      const sSrc = ctx.createBufferSource();
      sSrc.buffer = this.noiseBuffer;
      sSrc.loop = true;

      const sFilter = ctx.createBiquadFilter();
      sFilter.type = 'bandpass';
      sFilter.Q.value = 6.5 + Math.random() * 4.5;
      sFilter.frequency.setValueAtTime(startFreq, now + offset);
      sFilter.frequency.exponentialRampToValueAtTime(endFreq, now + offset + sDur);

      const sGain = ctx.createGain();
      const sPeak = peak * (0.34 + Math.random() * 0.24);
      sGain.gain.setValueAtTime(0.001, now + offset);
      sGain.gain.linearRampToValueAtTime(sPeak, now + offset + sDur * 0.22);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + offset + sDur);

      sSrc.connect(sFilter);
      sFilter.connect(sGain);
      sGain.connect(this.masterGain);
      sSrc.start(now + offset, Math.random() * 1.4);
      sSrc.stop(now + offset + sDur + 0.05);
    }

    // Layer 3: Rhythmic crowd applause bursts on mega/hype roars
    if (level !== 'soft') {
      const claps = level === 'mega' ? 6 : 4;
      for (let c = 0; c < claps; c++) {
        const t = now + 0.12 + c * 0.24 + (Math.random() * 0.04);
        const cSrc = ctx.createBufferSource();
        cSrc.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 2100 + Math.random() * 700;
        hp.Q.value = 1.4;
        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.001, t);
        cGain.gain.linearRampToValueAtTime(peak * 0.24, t + 0.015);
        cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        cSrc.connect(hp);
        hp.connect(cGain);
        cGain.connect(this.masterGain);
        cSrc.start(t, Math.random());
        cSrc.stop(t + 0.13);
      }
    }
  }
}
