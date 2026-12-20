// Resume audio only from an explicit user gesture.
export function playSound(context: AudioContext, cue: "click" | "boot" | "eject" | "alarm" | "tape" | "print") {
  const notes = {
    click: [870, 340],
    print: [460, 577, 640, 641, 638, 570, 464, 460, 380, 197],
    tape: [367, 145, 95, 122, 232, 165],
    boot: [392, 493.88, 587.33, 740],
    eject: [587.33, 392],
    alarm: [220, 164.81, 220, 164.81],
  };
  const click = cue === "click" || cue === "print" || cue === "tape";
  const spacing = cue === "print" ? .033 : cue === "tape" ? .052 : click ? .012 : cue === "alarm" ? .17 : .075;
  notes[cue].forEach((hz, i) => {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const at = context.currentTime + i * spacing;
    const length = click ? .055 : .3;
    oscillator.type = click || cue === "alarm" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(hz, at);
    if (click) oscillator.frequency.exponentialRampToValueAtTime(80, at + length);
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(click ? .052 : .08, at + .005);
    volume.gain.exponentialRampToValueAtTime(.0001, at + length);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
  });
}

// The three stations share a short cue with the radio's bouncing meter.
// Use one gain envelope per note, with no looping or network audio.
export const stations = [
  { name: "ACE FM", light: "#68ffce", melody: [392, 493.88, 587.33, 783.99, 659.26, 587.33, 493.88, 587.33] },
  { name: "8 BIT", light: "#ffad52", melody: [329.63, 392, 493.88, 659.26, 587.33, 392, 246.94, 329.63] },
  { name: "LO-FI", light: "#ff82dc", melody: [440, 415.3, 329.63, 277.18, 329.63, 246.94, 220, 164.81] },
];
export const beat = .145;

export function tuneRadio(context: AudioContext, station: number) {
  const output = context.createGain();
  output.connect(context.destination);
  stations[station].melody.forEach((frequency, i) => {
    const at = context.currentTime + beat * i;
    const note = context.createOscillator();
    const gain = context.createGain();
    note.type = station === 1 ? "triangle" : "sine";
    note.frequency.value = frequency;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(.055, at + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, at + beat * 1.8);
    note.connect(gain).connect(output);
    note.start(at);
    note.stop(at + beat * 1.8);
  });
  return () => output.disconnect();
}
