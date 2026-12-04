const MASTER_VOLUME = 0.12;

let audioCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockOwlAudio(): void {
  ensureAudioContext();
}

function createLowpassMaster(ctx: AudioContext, cutoff = 1500): BiquadFilterNode {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;

  const gain = ctx.createGain();
  gain.gain.value = MASTER_VOLUME;

  filter.connect(gain);
  gain.connect(ctx.destination);
  return filter;
}

export function playGreetSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const dest = createLowpassMaster(ctx, 1400);

  const notes = [
    { start: 0.0, dur: 0.16, f1: 520, f2: 440, vol: 0.9 },
    { start: 0.19, dur: 0.22, f1: 580, f2: 480, vol: 1.0 },
  ];

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.f1, now + n.start);
    osc.frequency.exponentialRampToValueAtTime(n.f2, now + n.start + n.dur);

    env.gain.setValueAtTime(0.001, now + n.start);
    env.gain.linearRampToValueAtTime(n.vol, now + n.start + 0.03);
    env.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

    osc.connect(env);
    env.connect(dest);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.02);
  }
}

export function playKiteSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const dest = createLowpassMaster(ctx, 1600);

  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(460, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.22);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.32);

  env.gain.setValueAtTime(0.001, now);
  env.gain.linearRampToValueAtTime(0.85, now + 0.04);
  env.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

  osc.connect(env);
  env.connect(dest);
  osc.start(now);
  osc.stop(now + 0.36);

  const bufferSize = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.5;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(500, now);
  bandpass.frequency.linearRampToValueAtTime(900, now + 0.25);
  bandpass.Q.value = 2.2;

  const windEnv = ctx.createGain();
  windEnv.gain.setValueAtTime(0.001, now);
  windEnv.gain.linearRampToValueAtTime(0.28, now + 0.15);
  windEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

  noise.connect(bandpass);
  bandpass.connect(windEnv);
  windEnv.connect(dest);
  noise.start(now);
  noise.stop(now + 0.45);
}

export function playNotebookSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const dest = createLowpassMaster(ctx, 1500);

  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(300, now + 0.14);

  env.gain.setValueAtTime(0.001, now);
  env.gain.linearRampToValueAtTime(0.65, now + 0.025);
  env.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

  osc.connect(env);
  env.connect(dest);
  osc.start(now);
  osc.stop(now + 0.17);

  for (const offset of [0.14, 0.25, 0.36]) {
    const len = Math.floor(ctx.sampleRate * 0.045);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * 0.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 1.5;

    const sEnv = ctx.createGain();
    sEnv.gain.setValueAtTime(0.001, now + offset);
    sEnv.gain.linearRampToValueAtTime(0.32, now + offset + 0.01);
    sEnv.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.042);

    src.connect(bp);
    bp.connect(sEnv);
    sEnv.connect(dest);
    src.start(now + offset);
    src.stop(now + offset + 0.045);
  }
}

export function playHopSound(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const dest = createLowpassMaster(ctx, 1800);

  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(500, now);
  osc.frequency.exponentialRampToValueAtTime(780, now + 0.11);

  env.gain.setValueAtTime(0.001, now);
  env.gain.linearRampToValueAtTime(0.85, now + 0.018);
  env.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

  osc.connect(env);
  env.connect(dest);
  osc.start(now);
  osc.stop(now + 0.14);
}
