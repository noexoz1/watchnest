// The intro's sound, made in the browser with the Web Audio API: no audio file
// to download and no licence to worry about. It follows the picture:
//
//   0.0  the poster wall goes dark: a soft, low thud in a large hall
//   0.5  the light starts moving: strings swell and travel from left to right
//   1.75 the logo is complete: a deep piano note with an open chord ringing out
//   3.4  the curtain opens: a breath of air
//
// Times are seconds from the start of the intro (see intro-scene.ts).

const HIT = 1.75;
const CURTAIN = 3.4;
export const SOUND_LENGTH = 6.5;

/** Schedules the sound so that the intro's time zero is at `t0` on the context's clock. */
export function scheduleIntroSound(ctx: BaseAudioContext, output: AudioNode, t0: number) {
  const at = (seconds: number) => Math.max(ctx.currentTime, t0 + seconds);

  // Everything passes a gentle compressor, which glues the layers together.
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -16;
  glue.ratio.value = 2.5;
  glue.attack.value = 0.02;
  glue.release.value = 0.3;
  glue.connect(output);

  const hall = ctx.createConvolver();
  hall.buffer = hallEcho(ctx, 4);
  const hallLevel = ctx.createGain();
  hallLevel.gain.value = 0.9;
  hall.connect(hallLevel).connect(glue);

  /** Connects a layer to the dry mix and to the hall. */
  const mix = (node: AudioNode, dry: number, wet: number) => {
    for (const [level, target] of [
      [dry, glue],
      [wet, hall],
    ] as const) {
      const gain = ctx.createGain();
      gain.gain.value = level;
      node.connect(gain).connect(target);
    }
  };

  thud(ctx, at(0.04), 0.35, mix);
  strings(ctx, at, mix);

  // The logo: low piano notes an octave apart, softly doubled by an open chord
  // (D, A, D, E: neither happy nor sad), and a felt low end under it.
  thud(ctx, at(HIT), 0.8, mix);
  const notes: [frequency: number, level: number, pan: number, delay: number][] = [
    [73.42, 0.5, 0, 0],
    [146.83, 0.3, -0.15, 0.004],
    [220, 0.15, 0.25, 0.012],
    [293.66, 0.12, -0.35, 0.018],
    [659.26, 0.045, 0.45, 0.03],
  ];
  for (const [frequency, level, pan, delay] of notes) {
    pianoNote(ctx, frequency, level, pan, at(HIT + delay), mix);
  }

  // The curtain: filtered noise that opens up and falls away.
  const air = ctx.createBufferSource();
  air.buffer = noise(ctx, 2);
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.6;
  band.frequency.setValueAtTime(250, at(CURTAIN));
  band.frequency.exponentialRampToValueAtTime(1800, at(CURTAIN + 0.6));
  band.frequency.exponentialRampToValueAtTime(500, at(CURTAIN + 1.5));
  const airLevel = ctx.createGain();
  airLevel.gain.setValueAtTime(0, at(CURTAIN));
  airLevel.gain.linearRampToValueAtTime(0.07, at(CURTAIN + 0.45));
  airLevel.gain.linearRampToValueAtTime(0, at(CURTAIN + 1.5));
  air.connect(band).connect(airLevel);
  mix(airLevel, 0.5, 0.5);
  air.start(at(CURTAIN));
  air.stop(at(CURTAIN + 1.6));
}

type Mix = (node: AudioNode, dry: number, wet: number) => void;

// Felt more than heard. The click-free noise tap on top makes it audible on
// laptop speakers, which can't play the low note itself.
function thud(ctx: BaseAudioContext, start: number, level: number, mix: Mix) {
  const sub = ctx.createOscillator();
  sub.frequency.setValueAtTime(82, start);
  sub.frequency.exponentialRampToValueAtTime(36.71, start + 0.22);
  const subLevel = ctx.createGain();
  decay(subLevel.gain, start, 0.008, level * 0.75, 1.3);
  sub.connect(subLevel);
  mix(subLevel, 1, 0.12);
  sub.start(start);
  sub.stop(start + 1.4);

  const tap = ctx.createBufferSource();
  tap.buffer = noise(ctx, 0.3);
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 320;
  const tapLevel = ctx.createGain();
  decay(tapLevel.gain, start, 0.004, level * 0.7, 0.16);
  tap.connect(soft).connect(tapLevel);
  mix(tapLevel, 0.7, 0.5);
  tap.start(start);
}

// A string section: many slightly out-of-tune voices spread across the stereo
// field. The swell follows the light and is cut short by the logo's note.
function strings(ctx: BaseAudioContext, at: (seconds: number) => number, mix: Mix) {
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.Q.value = 0.3;
  tone.frequency.setValueAtTime(180, at(0.4));
  tone.frequency.exponentialRampToValueAtTime(1500, at(HIT));
  tone.frequency.exponentialRampToValueAtTime(420, at(HIT + 0.9));

  const level = ctx.createGain();
  level.gain.setValueAtTime(0.0005, at(0.4));
  level.gain.exponentialRampToValueAtTime(0.055, at(HIT - 0.02));
  level.gain.exponentialRampToValueAtTime(0.022, at(HIT + 0.5));
  level.gain.setValueAtTime(0.022, at(2.8));
  level.gain.linearRampToValueAtTime(0, at(4.4));

  const travel = ctx.createStereoPanner();
  travel.pan.setValueAtTime(-0.65, at(0.5));
  travel.pan.linearRampToValueAtTime(0.5, at(HIT));
  travel.pan.linearRampToValueAtTime(0, at(HIT + 0.8));
  tone.connect(level).connect(travel);
  mix(travel, 0.6, 0.7);

  for (const frequency of [73.42, 110, 146.83, 220, 293.66]) {
    [-9, -4, 3, 8].forEach((detune, voice) => {
      const player = ctx.createOscillator();
      player.type = "sawtooth";
      player.frequency.value = frequency;
      // Players never hold a note perfectly still.
      player.detune.setValueAtTime(detune, at(0.4));
      player.detune.linearRampToValueAtTime(-detune * 0.7, at(2.4));
      player.detune.linearRampToValueAtTime(detune, at(4.4));
      const seat = ctx.createStereoPanner();
      seat.pan.value = (voice - 1.5) * 0.3;
      player.connect(seat).connect(tone);
      player.start(at(0.4));
      player.stop(at(4.5));
    });
  }
}

// A struck string is a stack of partials: the higher ones are quieter, die
// sooner, and sit slightly sharp. That is what makes it a piano, not a beep.
function pianoNote(ctx: BaseAudioContext, frequency: number, level: number, pan: number, start: number, mix: Mix) {
  const place = ctx.createStereoPanner();
  place.pan.value = pan;
  mix(place, 0.75, 0.55);
  for (let n = 1; n <= 9; n++) {
    const partial = ctx.createOscillator();
    partial.frequency.value = frequency * n * Math.sqrt(1 + 0.0004 * n * n);
    const partialLevel = ctx.createGain();
    const length = 4.2 / (1 + 0.45 * (n - 1));
    decay(partialLevel.gain, start, 0.006, level / n ** 1.45, length);
    partial.connect(partialLevel).connect(place);
    partial.start(start);
    partial.stop(start + length + 0.1);
  }
}

function decay(gain: AudioParam, start: number, attack: number, peak: number, length: number) {
  gain.setValueAtTime(0.0001, start);
  gain.linearRampToValueAtTime(peak, start + attack);
  gain.exponentialRampToValueAtTime(0.0001, start + attack + length);
}

function noise(ctx: BaseAudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// The echo of a large hall: noise that fades and, like real air and walls,
// swallows the high notes first. Left and right differ, which makes it wide.
function hallEcho(ctx: BaseAudioContext, seconds: number) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const predelay = Math.floor(ctx.sampleRate * 0.025);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = predelay; i < length; i++) {
      const progress = i / length;
      const openness = 0.5 * (1 - progress) ** 2 + 0.03;
      smooth += openness * (Math.random() * 2 - 1 - smooth);
      data[i] = smooth * Math.exp(-5.5 * progress);
    }
  }
  return buffer;
}
