/**
 * ORBITA — Calm Space Ambient Generative Synthesizer (Web Audio API)
 * Inspired by "Calm Space Ambient - Synth Background White Noise for Mystic Mind Voyage"
 * (Space Music Orchestra):
 *   - Stereo filtered cosmic white/pink nebula noise with slow breathing LFO
 *   - Warm analog detuned polyphonic synth pads evolving through deep maj9/#11 space chords
 *   - Lush 4.8-second stereo algorithmic hall convolution reverb (ConvolverNode)
 */
(function () {
  "use strict";

  // Deep meditative cosmic chord voicings (Hz)
  const CHORDS = [
    [65.41, 130.81, 164.81, 196.00, 246.94, 293.66], // Cmaj9
    [51.91, 103.83, 155.56, 196.00, 261.63, 293.66], // Abmaj9(#11)
    [43.65, 130.81, 174.61, 220.00, 261.63, 329.63], // Fmaj9
    [49.00,  98.00, 146.83, 196.00, 261.63, 293.66], // G6sus4
    [55.00, 110.00, 164.81, 196.00, 246.94, 329.63]  // Amin9
  ];

  // Delicate high-register celestial piano / celesta-xylophone note palettes per chord (Hz, C5..G6)
  const STAR_SCALES = [
    [523.25, 587.33, 659.25, 783.99, 987.77, 1046.50, 1174.66, 1318.51, 1567.98], // Cmaj9
    [523.25, 587.33, 622.25, 783.99, 830.61, 1046.50, 1174.66, 1244.51, 1567.98], // Abmaj9(#11)
    [523.25, 659.25, 698.46, 880.00, 987.77, 1046.50, 1318.51, 1396.91, 1567.98], // Fmaj9
    [523.25, 587.33, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98],          // G6sus4
    [523.25, 587.33, 659.25, 783.99, 880.00, 987.77, 1174.66, 1318.51, 1567.98]   // Amin9
  ];

  class SpaceAmbientEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.reverbNode = null;
      this.noiseSource = null;
      this.chordTimer = null;
      this.chordIdx = 0;

      this.enabled = true;
      this.volume = 0.22; // Soft, unobtrusive background level
      this.started = false;
      this._unlockBound = this._tryUnlock.bind(this);

      window.addEventListener("pointerdown", this._unlockBound, { passive: true });
      window.addEventListener("wheel", this._unlockBound, { passive: true });
      window.addEventListener("keydown", this._unlockBound, { passive: true });

      // Attempt gentle auto-start on load (succeeds immediately in OrbitTracker.app / permitted webviews;
      // otherwise stays quietly suspended until first user interaction).
      if (typeof document !== "undefined") {
        document.addEventListener("DOMContentLoaded", () => {
          if (this.enabled && !this.ctx) this._tryUnlock();
        });
      }
    }

    _removeUnlockListeners() {
      window.removeEventListener("pointerdown", this._unlockBound);
      window.removeEventListener("wheel", this._unlockBound);
      window.removeEventListener("keydown", this._unlockBound);
    }

    _tryUnlock() {
      if (!this.enabled) return;
      if (!this.ctx) {
        this._initAudioGraph();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().then(() => {
          if (this.ctx && this.ctx.state === "running") this._removeUnlockListeners();
        }).catch(() => {});
      } else if (this.ctx && this.ctx.state === "running") {
        this._removeUnlockListeners();
      }
    }

    _buildSpaceReverbIR(ctx, durationSec = 4.6) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * durationSec);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1.0 - t, 2.8) * Math.min(1.0, i / (rate * 0.04));
          const white = Math.random() * 2.0 - 1.0;
          lp = lp * 0.78 + white * 0.22;
          data[i] = lp * env * 0.55;
        }
      }
      return buf;
    }

    _buildStereoPinkWhiteNoise(ctx, durationSec = 8.0) {
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * durationSec);
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const out = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2.0 - 1.0;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
          // Seamless crossfade near loop boundary
          const fade = Math.sin((i / len) * Math.PI);
          out[i] = pink * (0.65 + 0.35 * fade);
        }
      }
      return buf;
    }

    _initAudioGraph() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (_) {
        return;
      }

      const ctx = this.ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(
        this.enabled ? this.volume : 0.0001,
        ctx.currentTime + 3.2
      );
      this.masterGain.connect(ctx.destination);

      // Lush Cosmic Hall Reverb
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this._buildSpaceReverbIR(ctx, 4.6);
      const revGain = ctx.createGain();
      revGain.gain.value = 0.78;
      this.reverbNode.connect(revGain);
      revGain.connect(this.masterGain);

      // Layer 1: Synth Background Cosmic White/Pink Noise with slow breathing LFO
      const noiseBuf = this._buildStereoPinkWhiteNoise(ctx, 8.0);
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.value = 260;
      noiseFilter.Q.value = 1.4;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.042; // 24-second deep cosmic breath
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 135;
      lfo.connect(lfoDepth);
      lfoDepth.connect(noiseFilter.frequency);

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.24;

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      noiseGain.connect(this.reverbNode);

      noiseSrc.start();
      lfo.start();
      this.noiseSource = noiseSrc;

      // Layer 2: Evolving Polyphonic Analog Space Pads
      this.started = true;
      this.currentScaleIdx = 0;
      this._triggerNextChord();
      this.chordTimer = setInterval(() => {
        if (this.enabled && this.ctx && this.ctx.state === "running") {
          this._triggerNextChord();
        }
      }, 13500);

      // Layer 3: Rare Delicate Starry Piano / Celesta-Xylophone Notes + Soft Cosmic Echo
      this.starDelay = ctx.createDelay(2.0);
      this.starDelay.delayTime.value = 0.62;
      const delayFb = ctx.createGain();
      delayFb.gain.value = 0.34;
      const delayLp = ctx.createBiquadFilter();
      delayLp.type = "lowpass";
      delayLp.frequency.value = 2600;
      this.starDelay.connect(delayLp);
      delayLp.connect(delayFb);
      delayFb.connect(this.starDelay);
      delayLp.connect(this.reverbNode);
      delayLp.connect(this.masterGain);

      this.lastStarNoteIdx = 4;
      this._scheduleNextStarPhrase(2200);
    }

    _scheduleNextStarPhrase(delayMs) {
      this.starTimer = setTimeout(() => {
        if (!this.enabled) {
          this.starTimer = null;
          return;
        }
        if (this.ctx && this.ctx.state === "running") {
          this._playStarPhrase();
        }
        const nextDelay = 2600 + Math.random() * 3800; // Sparse, unhurried starry phrasing
        this._scheduleNextStarPhrase(nextDelay);
      }, delayMs);
    }

    _playStarPhrase() {
      const ctx = this.ctx;
      if (!ctx) return;
      const scale = STAR_SCALES[this.currentScaleIdx % STAR_SCALES.length];
      // 1, 2, or 3 gentle high notes — like slowly touching upper piano/celesta keys
      const countRoll = Math.random();
      const noteCount = countRoll < 0.45 ? 1 : (countRoll < 0.82 ? 2 : 3);
      let offsetSec = 0.05;

      for (let n = 0; n < noteCount; n++) {
        // Gentle melodic step or airy leap within the starry upper register
        const step = Math.floor(Math.random() * 5) - 2;
        let idx = this.lastStarNoteIdx + (step === 0 ? 1 : step);
        if (idx < 0 || idx >= scale.length) {
          idx = Math.floor(Math.random() * scale.length);
        }
        this.lastStarNoteIdx = idx;

        const freq = scale[idx];
        const vel = 0.055 + Math.random() * 0.038;
        const pan = (Math.random() - 0.5) * 1.15;
        this._playCelestaPianoNote(freq, ctx.currentTime + offsetSec, vel, pan);

        // Slow, delicate arpeggio spacing (0.42s .. 0.95s between keys)
        offsetSec += 0.42 + Math.random() * 0.55;
      }
    }

    _playCelestaPianoNote(freq, startTime, peakGain, panVal) {
      const ctx = this.ctx;
      if (!ctx) return;

      const noteOut = ctx.createGain();
      noteOut.gain.value = 1.0;

      // Optional StereoPannerNode (supported in Safari/WKWebView & Chromium)
      let dest = noteOut;
      let panner = null;
      if (typeof ctx.createStereoPanner === "function") {
        panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, panVal)), startTime);
        noteOut.connect(panner);
        dest = panner;
      }

      const dryGain = ctx.createGain();
      dryGain.gain.value = 0.48;
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.85;
      dest.connect(dryGain);
      dryGain.connect(this.masterGain);
      dest.connect(wetGain);
      wetGain.connect(this.reverbNode);
      if (this.starDelay) wetGain.connect(this.starDelay);

      // 1. Fundamental soft piano/celesta sine body (long dreamy decay)
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, startTime);
      const env1 = ctx.createGain();
      env1.gain.setValueAtTime(0.0001, startTime);
      env1.gain.linearRampToValueAtTime(peakGain, startTime + 0.016);
      env1.gain.exponentialRampToValueAtTime(peakGain * 0.28, startTime + 0.85);
      env1.gain.exponentialRampToValueAtTime(0.0001, startTime + 4.4);
      osc1.connect(env1);
      env1.connect(noteOut);
      osc1.start(startTime);
      osc1.stop(startTime + 4.55);

      // 2. Warm 2nd harmonic (soft felt piano string resonance)
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2.0, startTime);
      const env2 = ctx.createGain();
      env2.gain.setValueAtTime(0.0001, startTime);
      env2.gain.linearRampToValueAtTime(peakGain * 0.26, startTime + 0.012);
      env2.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.85);
      osc2.connect(env2);
      env2.connect(noteOut);
      osc2.start(startTime);
      osc2.stop(startTime + 1.95);

      // 3. Delicate crystalline xylophone/celesta overtone bell ping (3.003x)
      const osc3 = ctx.createOscillator();
      osc3.type = "triangle";
      osc3.frequency.setValueAtTime(freq * 3.003, startTime);
      const env3 = ctx.createGain();
      env3.gain.setValueAtTime(0.0001, startTime);
      env3.gain.linearRampToValueAtTime(peakGain * 0.085, startTime + 0.008);
      env3.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.46);
      osc3.connect(env3);
      env3.connect(noteOut);
      osc3.start(startTime);
      osc3.stop(startTime + 0.52);

      // Clean disconnect when note finishes (zero Web Audio node leaks!)
      osc1.onended = () => {
        try {
          env1.disconnect();
          env2.disconnect();
          env3.disconnect();
          noteOut.disconnect();
          if (panner) panner.disconnect();
          dryGain.disconnect();
          wetGain.disconnect();
        } catch (_) {}
      };
    }

    _triggerNextChord() {
      const ctx = this.ctx;
      if (!ctx) return;
      const now = ctx.currentTime;
      this.currentScaleIdx = this.chordIdx % CHORDS.length;
      const chord = CHORDS[this.currentScaleIdx];
      this.chordIdx++;

      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.setValueAtTime(520, now);
      padFilter.frequency.linearRampToValueAtTime(940, now + 6.5);
      padFilter.frequency.linearRampToValueAtTime(440, now + 15.5);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.16, now + 5.8);
      env.gain.setValueAtTime(0.16, now + 9.2);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 16.5);

      padFilter.connect(env);
      env.connect(this.reverbNode);
      env.connect(this.masterGain);

      for (let i = 0; i < chord.length; i++) {
        const freq = chord[i];
        // Dual detuned warm oscillators per voice
        for (const detune of [-5.5, 5.5]) {
          const osc = ctx.createOscillator();
          osc.type = i < 2 ? "sine" : "triangle";
          osc.frequency.value = freq;
          osc.detune.value = detune;

          const vGain = ctx.createGain();
          vGain.gain.value = i === 0 ? 0.28 : 0.14;
          osc.connect(vGain);
          vGain.connect(padFilter);

          osc.start(now);
          osc.stop(now + 16.8);
          if (i === 0 && detune > 0) {
            osc.onended = () => {
              try {
                padFilter.disconnect();
                env.disconnect();
              } catch (_) {}
            };
          }
        }
      }

      // Subtle high celestial harmonic chime
      const shimmerFreq = chord[chord.length - 1] * 2.0;
      const shimOsc = ctx.createOscillator();
      shimOsc.type = "sine";
      shimOsc.frequency.value = shimmerFreq;
      const shimEnv = ctx.createGain();
      shimEnv.gain.setValueAtTime(0.0001, now + 2.0);
      shimEnv.gain.linearRampToValueAtTime(0.028, now + 5.5);
      shimEnv.gain.exponentialRampToValueAtTime(0.0001, now + 13.0);
      shimOsc.connect(shimEnv);
      shimEnv.connect(this.reverbNode);
      shimOsc.start(now + 2.0);
      shimOsc.stop(now + 13.2);
      shimOsc.onended = () => {
        try { shimEnv.disconnect(); } catch (_) {}
      };
    }

    _startTimers() {
      if (!this.chordTimer) {
        this.chordTimer = setInterval(() => {
          if (this.enabled && this.ctx && this.ctx.state === "running") {
            this._triggerNextChord();
          }
        }, 13500);
      }
      if (!this.starTimer) {
        this._scheduleNextStarPhrase(2200);
      }
    }

    _stopTimers() {
      if (this.chordTimer) {
        clearInterval(this.chordTimer);
        this.chordTimer = null;
      }
      if (this.starTimer) {
        clearTimeout(this.starTimer);
        this.starTimer = null;
      }
    }

    setEnabled(flag) {
      this.enabled = !!flag;
      if (this._suspendTimer) {
        clearTimeout(this._suspendTimer);
        this._suspendTimer = null;
      }
      if (this.enabled) {
        if (!this.ctx) {
          this._initAudioGraph();
        } else {
          if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
          this._startTimers();
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
          this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 1.2);
        }
      } else if (this.ctx && this.masterGain) {
        this._stopTimers();
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
        // Suspend AudioContext after fade-out so ConvolverNode consumes 0% CPU while muted!
        this._suspendTimer = setTimeout(() => {
          this._suspendTimer = null;
          if (!this.enabled && this.ctx && this.ctx.state === "running") {
            this.ctx.suspend().catch(() => {});
          }
        }, 680);
      }
    }

    setVolume(val) {
      this.volume = Math.max(0.0, Math.min(0.8, val));
      if (this.enabled && this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume), now + 0.22);
      }
    }
  }

  window.SpaceAudio = new SpaceAmbientEngine();
})();
