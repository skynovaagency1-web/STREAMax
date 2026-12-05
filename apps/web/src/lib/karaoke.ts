/**
 * Karaoke audio helpers (browser only): reverb impulse, offline mixdown and WAV encoding.
 * The voice is recorded on its own, so the mix can be rebalanced after the take.
 */

export interface MixSettings {
  voice: number; // 0..1.5
  music: number; // 0..1.5
  reverb: number; // 0..1
  /** Seconds cut from the start of the voice to undo mic + speaker latency. */
  sync: number;
}

export const DEFAULT_MIX: MixSettings = { voice: 1, music: 0.7, reverb: 0.25, sync: 0.12 };

/** Stereo noise burst with an exponential tail: a small-hall reverb, no file to download. */
export function makeImpulse(ctx: BaseAudioContext, seconds = 2.2, decay = 3): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

/**
 * Wire voice + music into `dest` with the given settings and start them at `when`.
 * Used both for live preview (AudioContext) and export (OfflineAudioContext).
 */
export function wireMix(
  ctx: BaseAudioContext,
  dest: AudioNode,
  voice: AudioBuffer,
  music: AudioBuffer | null,
  m: MixSettings,
  when: number,
  from = 0,
) {
  const sources: AudioBufferSourceNode[] = [];
  const v = ctx.createBufferSource();
  v.buffer = voice;
  const vGain = ctx.createGain();
  vGain.gain.value = m.voice;
  // Gentle presence: cut rumble, lift clarity.
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 90;
  const pres = ctx.createBiquadFilter();
  pres.type = "peaking";
  pres.frequency.value = 3200;
  pres.gain.value = 2.5;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -22;
  comp.ratio.value = 3;
  v.connect(hp).connect(pres).connect(comp).connect(vGain);
  vGain.connect(dest);
  if (m.reverb > 0) {
    const conv = ctx.createConvolver();
    conv.buffer = makeImpulse(ctx);
    const wet = ctx.createGain();
    wet.gain.value = m.reverb * 0.9;
    vGain.connect(conv).connect(wet).connect(dest);
  }
  const vOffset = Math.min(voice.duration, Math.max(0, m.sync) + from);
  v.start(when, vOffset);
  sources.push(v);

  if (music) {
    const s = ctx.createBufferSource();
    s.buffer = music;
    const g = ctx.createGain();
    g.gain.value = m.music;
    s.connect(g).connect(dest);
    if (from < music.duration) s.start(when, from);
    sources.push(s);
  }
  return sources;
}

/** Length of the finished song: the voice take (minus sync), capped by the backing track. */
export function mixLength(voice: AudioBuffer, music: AudioBuffer | null, m: MixSettings) {
  const v = Math.max(0.5, voice.duration - Math.max(0, m.sync));
  return music ? Math.min(v + 1.5, music.duration) : v + 1.5;
}

export async function renderMix(voice: AudioBuffer, music: AudioBuffer | null, m: MixSettings): Promise<AudioBuffer> {
  const rate = 44100;
  const len = Math.ceil(mixLength(voice, music, m) * rate);
  const ctx = new OfflineAudioContext(2, len, rate);
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -6;
  master.ratio.value = 8;
  master.connect(ctx.destination);
  wireMix(ctx, master, voice, music, m, 0);
  return ctx.startRendering();
}

/** 16-bit PCM WAV. */
export function toWav(buf: AudioBuffer): Blob {
  const ch = buf.numberOfChannels;
  const len = buf.length * ch * 2 + 44;
  const out = new DataView(new ArrayBuffer(len));
  let p = 0;
  const str = (s: string) => {
    for (let i = 0; i < s.length; i++) out.setUint8(p++, s.charCodeAt(i));
  };
  const u32 = (v: number) => {
    out.setUint32(p, v, true);
    p += 4;
  };
  const u16 = (v: number) => {
    out.setUint16(p, v, true);
    p += 2;
  };
  str("RIFF");
  u32(len - 8);
  str("WAVE");
  str("fmt ");
  u32(16);
  u16(1);
  u16(ch);
  u32(buf.sampleRate);
  u32(buf.sampleRate * ch * 2);
  u16(ch * 2);
  u16(16);
  str("data");
  u32(buf.length * ch * 2);
  const data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
  for (let i = 0; i < buf.length; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, data[c][i]));
      out.setInt16(p, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      p += 2;
    }
  }
  return new Blob([out], { type: "audio/wav" });
}

export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
