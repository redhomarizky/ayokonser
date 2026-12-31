/**
 * Pro Dance Central-inspired ConcertSensorEngine:
 * - Throttled 12.5 FPS motion analysis on 64x48 grid (zero video stutter)
 * - Throttled 24 FPS PiP canvas draw with Dance Central neon silhouette & limb-zone glow
 * - Web Audio API vocal-band (180Hz-3200Hz) singing/fanchant detector
 * - Clean vector geometric equalizer & lightstick arc in Demo mode (zero cartoon raster clutter)
 */

const ANALYSIS_W = 64;
const ANALYSIS_H = 48;
const MOTION_INTERVAL_MS = 80;
const RENDER_INTERVAL_MS = 42;

export class ConcertSensorEngine {
  constructor() {
    this.stream = null;
    this.videoEl = null;
    this.audioCtx = null;
    this.analyser = null;
    this.freqData = null;

    this.hasCamera = false;
    this.hasMic = false;
    this.privacyMode = false;

    this.procCanvas = document.createElement('canvas');
    this.procCanvas.width = ANALYSIS_W;
    this.procCanvas.height = ANALYSIS_H;
    this.procCtx = this.procCanvas.getContext('2d', { willReadFrequently: true });
    this.prevLuma = null;
    this.motionMap = new Float32Array(ANALYSIS_W * ANALYSIS_H);

    this.metrics = {
      motionEnergy: 0,
      topZoneEnergy: 0,
      leftZoneEnergy: 0,
      rightZoneEnergy: 0,
      waveScore: 0,
      vocalLevel: 0,
      isHandsUp: false,
      isWaving: false,
      isSinging: false
    };

    this.swayHistory = [];
    this.noiseFloor = 10;

    this.simBoost = { motion: 0, top: 0, wave: 0, vocal: 0 };

    this.targetCanvas = null;
    this.targetMode = 'lobby';
    this.rafId = null;
    this.running = false;
    this.lastMotionMs = 0;
    this.lastRenderMs = 0;
  }

  async enableDevices(videoElement) {
    this.videoEl = videoElement;
    this.stopDevices();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Browser tidak mendukung kamera/mikrofon atau halaman belum di HTTPS/localhost.');
    }

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          frameRate: { ideal: 24, max: 30 },
          facingMode: 'user'
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false
        }
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
          audio: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: { echoCancellation: true, noiseSuppression: true }
        });
      }
    }

    this.stream = stream;
    this.hasCamera = stream.getVideoTracks().length > 0;
    this.hasMic = stream.getAudioTracks().length > 0;

    if (this.hasCamera && this.videoEl) {
      this.videoEl.srcObject = stream;
      await this.videoEl.play().catch(() => {});
    }

    if (this.hasMic) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }
      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.72;
      source.connect(this.analyser);
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    }

    this.prevLuma = null;
    this.startLoop();

    return { hasCamera: this.hasCamera, hasMic: this.hasMic };
  }

  stopDevices() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
    this.hasCamera = false;
    this.hasMic = false;
    this.prevLuma = null;
  }

  setRenderTarget(canvasEl, mode = 'lobby') {
    this.targetCanvas = canvasEl;
    this.targetMode = mode;
    if (!this.running) {
      this.startLoop();
    }
  }

  setPrivacyMode(enabled) {
    this.privacyMode = Boolean(enabled);
  }

  async calibrateNoiseFloor(durationMs = 3000) {
    if (!this.hasMic || !this.analyser) return this.noiseFloor;
    const samples = [];
    const end = performance.now() + durationMs;

    return new Promise((resolve) => {
      const tick = () => {
        samples.push(this._readRawVocalEnergy());
        if (performance.now() < end) {
          setTimeout(tick, 60);
        } else {
          const avg = samples.reduce((a, b) => a + b, 0) / Math.max(1, samples.length);
          this.noiseFloor = Math.min(48, Math.max(6, avg + 5));
          resolve(this.noiseFloor);
        }
      };
      tick();
    });
  }

  injectSimulation(kind) {
    if (kind === 'dance') {
      this.simBoost.motion = 88;
    } else if (kind === 'wave') {
      this.simBoost.motion = 80;
      this.simBoost.wave = 96;
    } else if (kind === 'jump') {
      this.simBoost.motion = 94;
      this.simBoost.top = 96;
    } else if (kind === 'sing') {
      this.simBoost.vocal = 94;
      this.simBoost.motion = Math.max(this.simBoost.motion, 44);
    }
  }

  startLoop() {
    if (this.running) return;
    this.running = true;
    const loop = (now) => {
      if (!this.running) return;

      if (now - this.lastMotionMs >= MOTION_INTERVAL_MS) {
        this.lastMotionMs = now;
        this._stepMotion(now);
        this._stepAudio();
        this._decaySimulation();
      }

      if (now - this.lastRenderMs >= RENDER_INTERVAL_MS) {
        this.lastRenderMs = now;
        this._renderPreview(now);
      }

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  _stepMotion(now) {
    let rawMotion = 0;
    let rawTop = 0;
    let rawLeft = 0;
    let rawRight = 0;

    if (this.hasCamera && this.videoEl && this.videoEl.readyState >= 2) {
      this.procCtx.save();
      this.procCtx.scale(-1, 1);
      this.procCtx.drawImage(this.videoEl, -ANALYSIS_W, 0, ANALYSIS_W, ANALYSIS_H);
      this.procCtx.restore();

      const img = this.procCtx.getImageData(0, 0, ANALYSIS_W, ANALYSIS_H).data;
      const currLuma = new Uint8Array(ANALYSIS_W * ANALYSIS_H);

      let totalActive = 0;
      let topActive = 0;
      let leftActive = 0;
      let rightActive = 0;

      const topCutoff = Math.floor(ANALYSIS_H * 0.34);
      const leftCutoff = Math.floor(ANALYSIS_W * 0.36);
      const rightStart = Math.floor(ANALYSIS_W * 0.64);

      for (let y = 0; y < ANALYSIS_H; y++) {
        for (let x = 0; x < ANALYSIS_W; x++) {
          const idx = y * ANALYSIS_W + x;
          const p = idx * 4;
          const luma = (img[p] * 77 + img[p + 1] * 150 + img[p + 2] * 29) >> 8;
          currLuma[idx] = luma;

          if (this.prevLuma) {
            const diff = Math.abs(luma - this.prevLuma[idx]);
            const active = diff > 19 ? Math.min(1, (diff - 19) / 48) : 0;
            this.motionMap[idx] = this.motionMap[idx] * 0.52 + active * 0.48;

            if (active > 0) {
              totalActive += active;
              if (y < topCutoff) topActive += active;
              if (x < leftCutoff) leftActive += active;
              if (x >= rightStart) rightActive += active;
            }
          }
        }
      }

      this.prevLuma = currLuma;

      const totalPixels = ANALYSIS_W * ANALYSIS_H;
      const topPixels = ANALYSIS_W * topCutoff;
      const sidePixels = leftCutoff * ANALYSIS_H;

      rawMotion = Math.min(100, (totalActive / totalPixels) * 760);
      rawTop = Math.min(100, (topActive / topPixels) * 860);
      rawLeft = Math.min(100, (leftActive / sidePixels) * 820);
      rawRight = Math.min(100, (rightActive / sidePixels) * 820);

      if (rawLeft > 16 || rawRight > 16) {
        const diffSide = rawRight - rawLeft;
        if (Math.abs(diffSide) > 6) {
          const side = diffSide > 0 ? 1 : -1;
          const last = this.swayHistory[this.swayHistory.length - 1];
          if (!last || last.side !== side) {
            this.swayHistory.push({ t: now, side });
          }
        }
      }
      this.swayHistory = this.swayHistory.filter((item) => now - item.t < 2400);
    }

    const switches = Math.max(0, this.swayHistory.length - 1);
    const camWave = Math.min(100, switches * 32 + (rawLeft > 18 && rawRight > 18 ? 22 : 0));

    const targetMotion = Math.max(rawMotion, this.simBoost.motion);
    const targetTop = Math.max(rawTop, this.simBoost.top);
    const targetWave = Math.max(camWave, this.simBoost.wave);

    this.metrics.motionEnergy = this.metrics.motionEnergy * 0.54 + targetMotion * 0.46;
    this.metrics.topZoneEnergy = this.metrics.topZoneEnergy * 0.54 + targetTop * 0.46;
    this.metrics.leftZoneEnergy = this.metrics.leftZoneEnergy * 0.6 + rawLeft * 0.4;
    this.metrics.rightZoneEnergy = this.metrics.rightZoneEnergy * 0.6 + rawRight * 0.4;
    this.metrics.waveScore = this.metrics.waveScore * 0.6 + targetWave * 0.4;

    this.metrics.isHandsUp = this.metrics.topZoneEnergy >= 22;
    this.metrics.isWaving = this.metrics.waveScore >= 28;
  }

  _readRawVocalEnergy() {
    if (!this.analyser || !this.freqData || !this.audioCtx) return 0;
    this.analyser.getByteFrequencyData(this.freqData);

    const binHz = this.audioCtx.sampleRate / this.analyser.fftSize;
    const minBin = Math.max(1, Math.floor(180 / binHz));
    const maxBin = Math.min(this.freqData.length - 1, Math.ceil(3200 / binHz));

    let sum = 0;
    let count = 0;
    for (let i = minBin; i <= maxBin; i++) {
      sum += this.freqData[i];
      count++;
    }
    const avg = count > 0 ? sum / count : 0;
    return Math.min(100, (avg / 145) * 100);
  }

  _stepAudio() {
    let netVocal = 0;
    if (this.hasMic && this.analyser) {
      const raw = this._readRawVocalEnergy();
      const aboveFloor = Math.max(0, raw - this.noiseFloor);
      netVocal = Math.min(100, aboveFloor * 1.65);
    }

    const targetVocal = Math.max(netVocal, this.simBoost.vocal);
    this.metrics.vocalLevel = this.metrics.vocalLevel * 0.52 + targetVocal * 0.48;
    this.metrics.isSinging = this.metrics.vocalLevel >= 18;
  }

  _decaySimulation() {
    this.simBoost.motion = Math.max(0, this.simBoost.motion - 9.5);
    this.simBoost.top = Math.max(0, this.simBoost.top - 11.0);
    this.simBoost.wave = Math.max(0, this.simBoost.wave - 9.0);
    this.simBoost.vocal = Math.max(0, this.simBoost.vocal - 10.0);
  }

  _renderPreview(now) {
    const canvas = this.targetCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    if (this.targetMode === 'arena') {
      ctx.fillStyle = '#070B19';
      ctx.fillRect(0, 0, w, h);

      if (this.hasCamera && this.videoEl && this.videoEl.readyState >= 2 && !this.privacyMode) {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(this.videoEl, -w, 0, w, h);
        ctx.restore();
      } else if (this.hasCamera && this.privacyMode) {
        this._drawDanceCentralSilhouette(ctx, w, h);
      } else {
        this._drawVectorKineticRadar(ctx, w, h, now);
      }

      this._drawZoneTelemetry(ctx, w, h);
    } else if (this.hasCamera) {
      if (this.privacyMode) {
        ctx.fillStyle = '#070B19';
        ctx.fillRect(0, 0, w, h);
        this._drawDanceCentralSilhouette(ctx, w, h);
      }
      this._drawZoneTelemetry(ctx, w, h);
    }
  }

  /**
   * Dance Central 3-inspired electric cyan/magenta live body-motion silhouette.
   */
  _drawDanceCentralSilhouette(ctx, w, h) {
    const cellW = w / ANALYSIS_W;
    const cellH = h / ANALYSIS_H;

    ctx.fillStyle = '#070B19';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < ANALYSIS_H; y += 2) {
      for (let x = 0; x < ANALYSIS_W; x += 2) {
        const val = this.motionMap[y * ANALYSIS_W + x];
        if (val > 0.08) {
          ctx.fillStyle = y < ANALYSIS_H * 0.34
            ? `rgba(255, 45, 139, ${Math.min(0.95, val * 1.35)})`
            : `rgba(44, 232, 255, ${Math.min(0.95, val * 1.3)})`;
          ctx.fillRect(x * cellW, y * cellH, cellW * 1.85, cellH * 1.85);
        }
      }
    }
  }

  /**
   * Crisp geometric rhythm-game motion & audio telemetry visualizer for Demo/No-Camera mode.
   */
  _drawVectorKineticRadar(ctx, w, h, now) {
    const t = now * 0.004;
    const motion = this.metrics.motionEnergy / 100;
    const vocal = this.metrics.vocalLevel / 100;
    const cx = w * 0.5;
    const cy = h * 0.5;

    // Subtle geometric concentric rings
    ctx.strokeStyle = 'rgba(44, 232, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let r = 24; r <= 78; r += 26) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + motion * 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sweeping motion vector arc (Just Dance / Dance Central vibe)
    const swayAngle = Math.sin(t * (1.2 + motion * 2.2)) * (0.35 + (this.metrics.waveScore / 100) * 0.75);
    const liftY = cy + 12 - (this.metrics.topZoneEnergy / 100) * 32;

    ctx.save();
    ctx.translate(cx, liftY);
    ctx.rotate(swayAngle);

    // Clean neon lightstick vector silhouette
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 48);
    ctx.stroke();

    // Glowing orb
    const orbR = 16 + vocal * 7 + motion * 4;
    ctx.beginPath();
    ctx.arc(0, 0, orbR, 0, Math.PI * 2);
    ctx.fillStyle = vocal > 0.25 ? 'rgba(44, 232, 255, 0.35)' : 'rgba(255, 45, 139, 0.3)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = vocal > 0.25 ? '#2CE8FF' : '#FF2D8B';
    ctx.stroke();

    // Inner white core
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();
  }

  _drawZoneTelemetry(ctx, w, h) {
    // Subtle scanlines (Dance Central style)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }

    // Top Hands-Up / Jump active rail
    if (this.metrics.isHandsUp) {
      ctx.fillStyle = 'rgba(255, 45, 139, 0.22)';
      ctx.fillRect(0, 0, w, h * 0.28);
      ctx.fillStyle = '#FF2D8B';
      ctx.fillRect(0, 0, w, 3);
    }

    // Left / Right Wave active rails
    if (this.metrics.isWaving) {
      ctx.fillStyle = '#2CE8FF';
      ctx.fillRect(0, h * 0.28, 3, h * 0.72);
      ctx.fillRect(w - 3, h * 0.28, 3, h * 0.72);
    }

    // Razor-clean vocal spectrum at bottom
    if (this.metrics.vocalLevel > 8) {
      const bars = 12;
      const barW = (w - 20) / bars;
      for (let i = 0; i < bars; i++) {
        const wave = Math.abs(Math.sin(performance.now() * 0.011 + i * 0.65));
        const bh = Math.max(2, (this.metrics.vocalLevel / 100) * 20 * (0.45 + wave * 0.55));
        ctx.fillStyle = i % 2 === 0 ? '#2CE8FF' : '#FF2D8B';
        ctx.fillRect(10 + i * barW + 2, h - bh - 4, barW - 4, bh);
      }
    }
  }

  capturePolaroid(songTitle, timeLabel, biasLabel = 'OT7') {
    const out = document.createElement('canvas');
    out.width = 320;
    out.height = 240;
    const ctx = out.getContext('2d');

    if (this.targetCanvas) {
      ctx.drawImage(this.targetCanvas, 0, 0, 320, 240);
    } else {
      ctx.fillStyle = '#070B19';
      ctx.fillRect(0, 0, 320, 240);
    }

    // Pro broadcast viewfinder corners
    ctx.strokeStyle = '#2CE8FF';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 304, 224);

    ctx.fillStyle = 'rgba(7, 11, 25, 0.82)';
    ctx.fillRect(12, 12, 146, 22);
    ctx.fillStyle = '#2CE8FF';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText(`REC · JUMBOTRON · ${biasLabel}`, 18, 26);

    ctx.fillStyle = 'rgba(7, 11, 25, 0.82)';
    ctx.fillRect(12, 206, 296, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText(`${songTitle.toUpperCase().slice(0, 24)} · ${timeLabel}`, 18, 220);

    return out.toDataURL('image/png');
  }
}
