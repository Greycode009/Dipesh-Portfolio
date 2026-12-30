/** A small two-stroke engine and a horn, made in the browser: no files. */
export function createSound() {
  let context: AudioContext | null = null;
  let engine: { tone: OscillatorNode; chug: OscillatorNode; level: GainNode } | null = null;

  const wake = () => {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    return context;
  };

  return {
    setEngine(on: boolean) {
      if (!on) {
        engine?.level.gain.setTargetAtTime(0, context!.currentTime, 0.08);
        return;
      }
      const audio = wake();
      if (engine) return;
      const tone = new OscillatorNode(audio, { type: 'sawtooth', frequency: 46 });
      const chug = new OscillatorNode(audio, { type: 'square', frequency: 13 });
      const pulse = new GainNode(audio, { gain: 0.5 });
      const depth = new GainNode(audio, { gain: 0.5 });
      const soften = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 420 });
      const level = new GainNode(audio, { gain: 0 });
      chug.connect(depth).connect(pulse.gain);
      tone.connect(pulse).connect(soften).connect(level).connect(audio.destination);
      tone.start();
      chug.start();
      engine = { tone, chug, level };
    },
    drive(speed: number, on: boolean) {
      if (!engine || !context || !on) return;
      const now = context.currentTime;
      engine.tone.frequency.setTargetAtTime(44 + speed * 4.5, now, 0.1);
      engine.chug.frequency.setTargetAtTime(12 + speed * 1.6, now, 0.1);
      engine.level.gain.setTargetAtTime(0.035 + speed * 0.0022, now, 0.1);
    },
    horn() {
      const audio = wake();
      const start = audio.currentTime;
      [0, 0.17].forEach((delay) => {
        const level = new GainNode(audio, { gain: 0 });
        const at = start + delay;
        level.gain.setValueAtTime(0, at);
        level.gain.linearRampToValueAtTime(0.09, at + 0.015);
        level.gain.setValueAtTime(0.09, at + 0.1);
        level.gain.linearRampToValueAtTime(0, at + 0.14);
        level.connect(audio.destination);
        for (const frequency of [415, 523]) {
          const tone = new OscillatorNode(audio, { type: 'square', frequency });
          tone.connect(new BiquadFilterNode(audio, { type: 'bandpass', frequency: 900, Q: 0.8 })).connect(level);
          tone.start(at);
          tone.stop(at + 0.16);
        }
      });
    },
    close() {
      void context?.close();
      context = null;
      engine = null;
    },
  };
}
