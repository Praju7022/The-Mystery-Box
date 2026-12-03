/**
 * THE MYSTERY BOX CHALLENGE - Audio Manager
 * Complete offline Web Audio API sound system featuring:
 * - Cheerful, adventurous procedural background music (BGM)
 * - Distinct, rich sound effects (SFX) for all game events
 * - Master volume control (0% - 100%)
 * - Sound toggle (Mute / Unmute) with automatic state synchronization
 * - Browser autoplay policy compliance (resumes on genuine user interaction)
 * - 100% offline: zero external network or audio file dependencies
 */

class AudioManager {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.enabled = true;
    this.volume = 0.70; // Default master volume (70%)
    this.previousVolume = 0.70;

    // Master Gain Nodes
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    // BGM State & Scheduler
    this.isMusicPlaying = false;
    this.isMusicPaused = false;
    this.musicTimer = null;
    this.currentStep = 0;
    this.nextNoteTime = 0;
    this.tempo = 124; // Cheerful adventure walking tempo (124 BPM)
    this.secondsPerBeat = 60.0 / this.tempo;
    this.secondsPer16th = this.secondsPerBeat / 4.0;
    this.activeNodes = new Set();

    // Sound effect pitch presets for ball colors
    this.ballColorFreqs = {
      red: 220,
      blue: 330,
      green: 440
    };
  }

  /**
   * Lazily initializes the Web Audio AudioContext upon genuine user interaction.
   */
  initContext() {
    if (this.ctx && this.ctx.state !== 'closed') {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    try {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtxClass) {
        console.warn('[AudioManager] Web Audio API is not supported on this browser.');
        return false;
      }

      this.ctx = new AudioCtxClass();

      // Master Gain Node -> Destination
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Music Gain Node -> Master Gain
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.28, this.ctx.currentTime); // Comfortable BGM level
      this.musicGain.connect(this.masterGain);

      // SFX Gain Node -> Master Gain
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.75, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.initialized = true;
      return true;
    } catch (err) {
      console.warn('[AudioManager] Failed to initialize AudioContext:', err);
      return false;
    }
  }

  /**
   * Ensure the AudioContext is resumed before playing any sound.
   */
  ensureResumed() {
    if (!this.initContext()) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  // =========================================================================
  // VOLUME & MUTE CONTROLS
  // =========================================================================

  /**
   * Sets master volume from 0.0 (0%) to 1.0 (100%).
   */
  setMasterVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.volume > 0) {
      this.previousVolume = this.volume;
      this.enabled = true;
    } else {
      this.enabled = false;
    }

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
    }

    this.notifyStateChanged();
    return this.volume;
  }

  getMasterVolume() {
    return this.volume;
  }

  /**
   * Toggle mute on/off.
   */
  toggle() {
    this.ensureResumed();

    if (this.enabled) {
      // Mute
      this.enabled = false;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
      this.pauseMusic();
    } else {
      // Unmute
      this.enabled = true;
      if (this.volume <= 0) {
        this.volume = this.previousVolume > 0 ? this.previousVolume : 0.70;
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
      }
      this.playClick();
      if (this.isMusicPaused || window.gameUI?.currentScene === 'game') {
        this.resumeMusic();
      }
    }

    this.notifyStateChanged();
    return this.enabled;
  }

  isMuted() {
    return !this.enabled || this.volume === 0;
  }

  notifyStateChanged() {
    if (window.gameUI && typeof window.gameUI.syncAudioUI === 'function') {
      window.gameUI.syncAudioUI();
    }
  }

  // =========================================================================
  // 1. PROCEDURAL ADVENTUROUS BACKGROUND MUSIC (BGM)
  // Cheerful, looping fantasy adventure soundtrack generated via Web Audio API.
  // =========================================================================

  /**
   * Starts looping adventurous background music.
   * Can be safely called multiple times without duplicate audio streams.
   */
  startMusic() {
    if (!this.ensureResumed()) return;
    if (this.isMusicPlaying && !this.isMusicPaused) return;

    this.isMusicPlaying = true;
    this.isMusicPaused = false;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    if (this.musicTimer) {
      clearInterval(this.musicTimer);
    }

    // Lookahead scheduler runs every 25ms to schedule notes ahead in time
    this.musicTimer = setInterval(() => {
      this.scheduleMusic();
    }, 25);
  }

  pauseMusic() {
    if (!this.isMusicPlaying) return;
    this.isMusicPaused = true;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopActiveNodes();
  }

  resumeMusic() {
    if (!this.enabled || this.volume === 0) return;
    if (!this.isMusicPaused && this.isMusicPlaying) return;

    this.ensureResumed();
    this.isMusicPlaying = true;
    this.isMusicPaused = false;
    this.nextNoteTime = this.ctx.currentTime + 0.05;

    if (this.musicTimer) {
      clearInterval(this.musicTimer);
    }

    this.musicTimer = setInterval(() => {
      this.scheduleMusic();
    }, 25);
  }

  stopMusic() {
    this.isMusicPlaying = false;
    this.isMusicPaused = false;
    this.currentStep = 0;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopActiveNodes();
  }

  stopActiveNodes() {
    for (const node of this.activeNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch (e) {}
    }
    this.activeNodes.clear();
  }

  /**
   * Lookahead music note scheduler.
   */
  scheduleMusic() {
    if (!this.isMusicPlaying || this.isMusicPaused || !this.ctx) return;

    // Schedule all notes within the lookahead window (100ms)
    while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
      this.playMusicStep(this.currentStep, this.nextNoteTime);
      this.nextNoteTime += this.secondsPer16th;
      this.currentStep = (this.currentStep + 1) % 64; // 64 sixteenth-notes = 4 bars = 1 loop
    }
  }

  /**
   * Synthesize instrument layers for one 16th-note step of the adventurous theme.
   */
  playMusicStep(step, time) {
    if (!this.enabled || !this.musicGain || !this.ctx) return;

    // 4-Bar Chord Progression in C Major:
    // Bar 1 (steps 0-15):  C Major  (C4, E4, G4)
    // Bar 2 (steps 16-31): G Major  (G3, B3, D4)
    // Bar 3 (steps 32-47): A Minor  (A3, C4, E4)
    // Bar 4 (steps 48-63): F Major  (F3, A3, C4)
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    // --- 1. Warm Bouncy Bassline (Triangle Wave) ---
    // Plays root and fifth notes on beats 0, 4, 8, 12 with bouncy release
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 14) {
      const roots = [130.81, 98.00, 110.00, 87.31]; // C3, G2, A2, F2
      const fifths = [196.00, 146.83, 164.81, 130.81]; // G3, D3, E3, C3
      const freq = (stepInBar === 6 || stepInBar === 14) ? fifths[bar] : roots[bar];
      this.synthNote(freq, 'triangle', time, 0.18, 0.22, this.musicGain);
    }

    // --- 2. Cheerful Lead Melody (Flute / Marimba Hybrid) ---
    // Syncopated cheerful fantasy tune (C Major Pentatonic)
    const melodyMap = {
      // Bar 1: C Major
      0: 523.25, // C5
      3: 659.25, // E5
      6: 783.99, // G5
      8: 659.25, // E5
      10: 783.99, // G5
      12: 880.00, // A5
      14: 783.99, // G5
      // Bar 2: G Major
      16: 587.33, // D5
      19: 783.99, // G5
      22: 987.77, // B5
      24: 783.99, // G5
      26: 659.25, // E5
      28: 587.33, // D5
      30: 523.25, // C5
      // Bar 3: A Minor
      32: 440.00, // A4
      34: 523.25, // C5
      36: 659.25, // E5
      40: 880.00, // A5
      42: 783.99, // G5
      44: 659.25, // E5
      46: 523.25, // C5
      // Bar 4: F Major -> G Turnaround
      48: 698.46, // F5
      50: 659.25, // E5
      52: 587.33, // D5
      54: 523.25, // C5
      56: 587.33, // D5
      60: 783.99, // G5
      62: 659.25  // E5
    };

    if (melodyMap[step]) {
      this.synthNote(melodyMap[step], 'sine', time, 0.22, 0.24, this.musicGain, 0.015);
      // Subtle sparkle overtone
      this.synthNote(melodyMap[step] * 2, 'triangle', time, 0.12, 0.06, this.musicGain, 0.005);
    }

    // --- 3. Sparkling Plucked Arpeggios (Sine Wave) ---
    // Plays rolling arpeggiated chords on even sixteenth notes
    if (stepInBar % 2 === 0) {
      const chords = [
        [261.63, 329.63, 392.00, 523.25], // C Major
        [196.00, 246.94, 293.66, 392.00], // G Major
        [220.00, 261.63, 329.63, 440.00], // A Minor
        [174.61, 220.00, 261.63, 349.23]  // F Major
      ];
      const chord = chords[bar];
      const noteIdx = (stepInBar / 2) % chord.length;
      const arpFreq = chord[noteIdx] * 1.5;
      this.synthNote(arpFreq, 'sine', time, 0.10, 0.08, this.musicGain);
    }

    // --- 4. Rhythmic Percussion Shaker & Wood-block Ticks ---
    // Soft acoustic shaker on eighth notes
    if (step % 2 === 0) {
      this.synthNoiseShaker(time, stepInBar % 4 === 0 ? 0.045 : 0.025, this.musicGain);
    }
  }

  /**
   * Helper to synthesize a single clean envelope-shaped musical tone.
   */
  synthNote(freq, type, time, duration, gainAmount, outputNode, attack = 0.01) {
    if (!this.ctx || !this.enabled) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(gainAmount, time + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(gain);
      gain.connect(outputNode || this.musicGain);

      osc.start(time);
      osc.stop(time + duration);

      this.activeNodes.add(osc);
      osc.onended = () => {
        this.activeNodes.delete(osc);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (e) {}
      };
    } catch (e) {}
  }

  /**
   * Helper to synthesize a soft, filtered acoustic rhythm tick/shaker.
   */
  synthNoiseShaker(time, gainAmount, outputNode) {
    if (!this.ctx || !this.enabled) return;

    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.04);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(4500, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainAmount, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(outputNode || this.musicGain);

      noise.start(time);
      noise.stop(time + 0.04);
    } catch (e) {}
  }

  // =========================================================================
  // 2. SOUND EFFECTS (SFX)
  // Distinct Web Audio Synthesizers for every game interaction
  // =========================================================================

  /**
   * Crisp button click pop.
   */
  playClick() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.06);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Start Game adventure fanfare.
   */
  playStart() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25]; // C4, E4, G4, C5, E5

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.08;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  /**
   * Whoosh scene transition.
   */
  playTransition() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.45);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.45);
  }

  /**
   * Player jump whistle/bounce.
   */
  playJump() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.16);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  /**
   * Player footstep tap.
   */
  playFootstep() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.05);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  /**
   * Golden treasure chest gleam shimmer.
   */
  playChestGleam() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.06;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /**
   * Treasure chest opening with volumetric golden sparkle.
   */
  playChestOpen() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    // 1. Heavy wooden creak / open friction
    const oscCreak = this.ctx.createOscillator();
    const gainCreak = this.ctx.createGain();
    oscCreak.type = 'sawtooth';
    oscCreak.frequency.setValueAtTime(130, now);
    oscCreak.frequency.exponentialRampToValueAtTime(260, now + 0.28);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);

    gainCreak.gain.setValueAtTime(0.18, now);
    gainCreak.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    oscCreak.connect(filter);
    filter.connect(gainCreak);
    gainCreak.connect(this.sfxGain);

    oscCreak.start(now);
    oscCreak.stop(now + 0.28);

    // 2. Shimmering Golden Celestial Harmonics
    const gleamNotes = [440.00, 554.37, 659.25, 880.00, 1108.73, 1318.51];
    gleamNotes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + 0.08 + idx * 0.06;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  /**
   * Treasure chest closing with solid wooden snap.
   */
  playChestClose() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    // Resonant wooden thud
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.16);

    gain.gain.setValueAtTime(0.40, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.18);

    // Metallic lock snap
    const oscSnap = this.ctx.createOscillator();
    const gainSnap = this.ctx.createGain();
    oscSnap.type = 'triangle';
    oscSnap.frequency.setValueAtTime(1200, now + 0.04);
    oscSnap.frequency.exponentialRampToValueAtTime(400, now + 0.09);

    gainSnap.gain.setValueAtTime(0.22, now + 0.04);
    gainSnap.gain.exponentialRampToValueAtTime(0.001, now + 0.10);

    oscSnap.connect(gainSnap);
    gainSnap.connect(this.sfxGain);

    oscSnap.start(now + 0.04);
    oscSnap.stop(now + 0.10);
  }

  /**
   * Ball bouncing on platform with elastic pitch modulation based on color and impact speed.
   */
  playBallBounce(colorType = 'red', speed = 200) {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const baseFreq = this.ballColorFreqs[colorType] || 330;
    const intensity = Math.min(1.0, Math.max(0.2, speed / 500));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.7, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.12);

    gain.gain.setValueAtTime(0.28 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.14);
  }

  /**
   * Coin collection two-tone chime (B5 -> E6).
   */
  playCoinCollect() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    // Note 1: B5 (987.77 Hz)
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(987.77, now);
    gain1.gain.setValueAtTime(0.28, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc1.start(now);
    osc1.stop(now + 0.12);

    // Note 2: E6 (1318.51 Hz) with sparkle
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1318.51, now + 0.08);
    gain2.gain.setValueAtTime(0.35, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.40);
  }

  /**
   * Correct Answer celebration arpeggio.
   */
  playCorrect() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.07;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /**
   * Wrong Answer soft bonk / buzzer.
   */
  playWrong() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';

    osc1.frequency.setValueAtTime(180, now);
    osc1.frequency.linearRampToValueAtTime(130, now + 0.22);

    osc2.frequency.setValueAtTime(185, now);
    osc2.frequency.linearRampToValueAtTime(135, now + 0.22);

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.24);
    osc2.stop(now + 0.24);
  }

  /**
   * Level completion triumphant fanfare.
   */
  playLevelComplete() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;
    const chord = [392.00, 523.25, 659.25, 783.99]; // G4, C5, E5, G5

    chord.forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(now);
      osc.stop(now + 0.68);
    });

    // Ascending victory flourish
    const flourish = [783.99, 880.00, 987.77, 1046.50, 1318.51];
    flourish.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + 0.25 + idx * 0.08;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.30, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.40);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  /**
   * Grand Victory celebration sound with cascading bells.
   */
  playVictory() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    const fanfare = [
      { f: 523.25, t: 0.00, d: 0.25 }, // C5
      { f: 659.25, t: 0.12, d: 0.25 }, // E5
      { f: 783.99, t: 0.24, d: 0.25 }, // G5
      { f: 1046.50, t: 0.36, d: 0.65 }, // C6
      { f: 880.00, t: 0.65, d: 0.22 },  // A5
      { f: 987.77, t: 0.82, d: 0.22 },  // B5
      { f: 1046.50, t: 1.00, d: 1.10 }, // C6 high hold
      { f: 1318.51, t: 1.00, d: 1.10 }  // E6 high harmony
    ];

    fanfare.forEach(item => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const noteTime = now + item.t;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(item.f, noteTime);

      gain.gain.setValueAtTime(0.32, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + item.d);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(noteTime);
      osc.stop(noteTime + item.d + 0.05);
    });
  }

  /**
   * Pause game chime (descending).
   */
  playPause() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    [523.25, 392.00].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.09;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.20);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  /**
   * Resume game chime (ascending).
   */
  playResume() {
    if (!this.enabled || !this.ensureResumed()) return;
    const now = this.ctx.currentTime;

    [392.00, 523.25].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.09;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.20);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.22);
    });
  }
}

// Global Singleton Instance & Exports
window.AudioManager = AudioManager;
window.GameAudio = AudioManager; // Compatibility alias
window.gameAudio = new AudioManager();
