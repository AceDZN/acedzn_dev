// Resume audio only from an explicit user gesture.
export function playSound(context: AudioContext, cue: "click" | "boot" | "eject" | "alarm") {
  const notes = {
    click: [870, 340],
    boot: [392, 493.88, 587.33, 740],
    eject: [587.33, 392],
    alarm: [220, 164.81, 220, 164.81],
  };
  const click = cue === "click";
  notes[cue].forEach((hz, i) => {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const at = context.currentTime + i * (click ? .012 : cue === "alarm" ? .17 : .075);
    const length = click ? .055 : .3;
    oscillator.type = click || cue === "alarm" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(hz, at);
    if (click) oscillator.frequency.exponentialRampToValueAtTime(80, at + length);
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(.08, at + .005);
    volume.gain.exponentialRampToValueAtTime(.0001, at + length);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
  });
}
