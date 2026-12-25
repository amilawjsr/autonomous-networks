// Procedural Web Audio API sound effects (zero external assets required)
class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playShardCollect() {
    this.playTone(587.33, 0.14, 'triangle', 0.09, 0);
    this.playTone(880, 0.18, 'sine', 0.09, 0.07);
    this.playTone(1174.66, 0.25, 'sine', 0.07, 0.14);
  }

  playCorrect() {
    this.playTone(523.25, 0.14, 'sine', 0.09, 0);
    this.playTone(659.25, 0.14, 'sine', 0.09, 0.08);
    this.playTone(783.99, 0.24, 'triangle', 0.1, 0.16);
  }

  playWrong() {
    this.playTone(260, 0.18, 'sawtooth', 0.06, 0, 195);
    this.playTone(195, 0.24, 'sawtooth', 0.06, 0.12, 150);
  }

  playBeaconSync() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'triangle', 0.08, i * 0.07));
  }

  playPortalUnlock() {
    const notes = [329.63, 440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => this.playTone(n, 0.35, 'sine', 0.09, i * 0.08));
  }

  playJump() {
    this.playTone(220, 0.14, 'sine', 0.05, 0, 440);
  }

  playInteract() {
    this.playTone(620, 0.09, 'sine', 0.06, 0, 760);
  }

  playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, i) => this.playTone(n, 0.6, 'triangle', 0.09, i * 0.1));
  }
}

export const soundEngine = new SoundEngine();
