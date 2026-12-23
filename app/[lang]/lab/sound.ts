// Resume audio only from an explicit user gesture.
export function playSound(context: AudioContext, cue: "click" | "boot" | "eject" | "alarm" | "tape" | "print" | "pop" | "boing" | "lock" | "sip" | "disco" | "thud" | "crunch" | "clank") {
  const notes = {
    click: [870, 340],
    print: [460, 577, 640, 641, 638, 570, 464, 460, 380, 197],
    tape: [367, 145, 95, 122, 232, 165],
    boot: [392, 493.88, 587.33, 740],
    eject: [587.33, 392],
    pop: [980, 210],
    boing: [180, 300, 220, 260],
    lock: [660, 990],
    sip: [240, 380, 520, 610],
    disco: [392, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5],
    thud: [150, 64],
    crunch: [920, 610, 340, 210, 120],
    clank: [1480, 2210],
    alarm: [220, 164.81, 220, 164.81],
  };
  const click = cue === "click" || cue === "print" || cue === "tape" || cue === "pop" || cue === "sip" || cue === "thud" || cue === "crunch";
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

// One-based tuning numbers match the receiver display. Zero is standby.
export const stations = [
  { label: "Ash Catchup", name: "ASH FM", light: "#68ffce" },
  { label: "BassDZN", name: "BassDZN", light: "#ffad52" },
];
