// High-performance Web Audio API Sound Synthesizer for Mechanical Keyboard Feedback
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.soundType = localStorage.getItem('typing_sound_type') || 'mechanical'; // mechanical, thock, soft, off
    this.volume = parseFloat(localStorage.getItem('typing_sound_volume') || '0.35');
    this.initialized = false;
  }

  init() {
    if (!this.initialized) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
        this.initialized = true;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setSoundType(type) {
    this.soundType = type;
    localStorage.setItem('typing_sound_type', type);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    localStorage.setItem('typing_sound_volume', this.volume);
  }

  playKeySound(isSpace = false) {
    if (this.soundType === 'off' || this.volume <= 0) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;

    switch (this.soundType) {
      case 'mechanical':
        this.synthesizeClicky(t, isSpace);
        break;
      case 'thock':
        this.synthesizeThock(t, isSpace);
        break;
      case 'soft':
        this.synthesizeSoft(t, isSpace);
        break;
      default:
        break;
    }
  }

  playErrorSound() {
    if (this.soundType === 'off' || this.volume <= 0) return;
    this.init();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.12);

    gain.gain.setValueAtTime(this.volume * 0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.12);
  }

  // Blue switch clicky sound synthesis
  synthesizeClicky(t, isSpace) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    const baseFreq = isSpace ? 320 : 500 + Math.random() * 80;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.04);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(800, t);

    // Add high frequency pop/noise burst
    const noise = this.createNoiseBuffer(0.015);
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noise;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(this.volume * 0.5, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
    noiseSource.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);

    gain.gain.setValueAtTime(this.volume * 0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    noiseSource.start(t);
    osc.stop(t + 0.045);
    noiseSource.stop(t + 0.015);
  }

  // Deep Thock (Lubed Holy Panda / Topre vibe)
  synthesizeThock(t, isSpace) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    const baseFreq = isSpace ? 140 : 220 + Math.random() * 40;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.06);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, t);

    gain.gain.setValueAtTime(this.volume * 0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.06);
  }

  // Soft low-profile linear sound
  synthesizeSoft(t, isSpace) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const baseFreq = isSpace ? 200 : 350 + Math.random() * 30;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.035);

    gain.gain.setValueAtTime(this.volume * 0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.035);
  }

  createNoiseBuffer(duration) {
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }
}

const soundEngine = new SoundEngine();
