/**
 * Optional ambient bed, synthesised in the browser.
 *
 * No audio files, no autoplay, no third-party audio engine: the visitor presses the sound control,
 * which is both the only way to start it and the browser gesture that permits it. Everything is a
 * slow sine drone plus filtered noise, so it can run for forty-five seconds without looping.
 */

type Bed = {
  stop: () => void;
};

export function createAmbience(): Bed {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) throw new Error("Web Audio is not available in this browser.");

  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Two detuned low voices: a planetary hum, deliberately below speech frequencies.
  const voices = [55, 82.5].map((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? "sine" : "triangle";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = i === 0 ? 0.5 : 0.16;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = i === 0 ? 180 : 420;
    osc.connect(filter).connect(g).connect(master);
    osc.start();
    return { osc, g };
  });

  // Filtered noise for air.
  const seconds = 6;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 620;
  noiseFilter.Q.value = 0.6;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.12;
  noise.connect(noiseFilter).connect(noiseGain).connect(master);
  noise.start();

  // Very slow amplitude drift so the bed never sits perfectly still.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.045;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.16;
  lfo.connect(lfoGain).connect(master.gain);
  lfo.start();

  master.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 3.5);

  return {
    stop: () => {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.9);
        window.setTimeout(() => {
          voices.forEach(({ osc }) => osc.stop());
          noise.stop();
          lfo.stop();
          void ctx.close();
        }, 1000);
      } catch {
        void ctx.close();
      }
    },
  };
}
