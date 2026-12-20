// Procedural audio: electric motor hum, wind, thermal chime, medal fanfare.
// No audio files. Starts on first user gesture.
'use strict';
const AudioSys = {
  ctx: null, master: null, motor: null, motorGain: null, muted: false,
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.motor = this.ctx.createOscillator(); this.motor.type = 'sawtooth';
      this.motor.frequency.value = 70;
      const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      this.motorGain = this.ctx.createGain(); this.motorGain.gain.value = 0.05;
      this.motor.connect(filter); filter.connect(this.motorGain); this.motorGain.connect(this.master);
      this.motor.start();
    } catch (e) { /* audio is optional */ }
  },
  update(plane) {
    if (!this.ctx || !this.motor) return;
    this.motor.frequency.value = 55 + plane.throttle * 95 + plane.speed * 0.22;
    this.motorGain.gain.value = this.muted ? 0 : 0.028 + plane.throttle * 0.05;
  },
  blip(freq, dur) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.22, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(this.ctx.currentTime + dur);
  },
  chime() { this.blip(880, 0.35); setTimeout(() => this.blip(1320, 0.4), 110); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.5), i * 130)); },
  toggleMute() { this.muted = !this.muted; return this.muted; },
};
