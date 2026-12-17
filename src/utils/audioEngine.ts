import type { AmbientSoundId } from '../types/breathe';

let audioCtx: AudioContext | null = null;
let activeAmbient: AmbientSoundId | null = null;
let ambientMasterGain: GainNode | null = null;
let ambientStopFns: (() => void)[] = [];

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function playSoftChime(freq = 528, dur = 0.7): void {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.11, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio playback may be blocked until user interaction
  }
}

export function stopAmbientSound(): void {
  ambientStopFns.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore cleanup errors
    }
  });
  ambientStopFns = [];
  if (ambientMasterGain) {
    try {
      ambientMasterGain.disconnect();
    } catch {
      // Ignore
    }
    ambientMasterGain = null;
  }
  activeAmbient = null;
}

export function setAmbientVolume(volume: number): void {
  if (ambientMasterGain && audioCtx) {
    ambientMasterGain.gain.setTargetAtTime(
      volume * 0.35,
      audioCtx.currentTime,
      0.1
    );
  }
}

export function startAmbientSound(
  type: AmbientSoundId,
  volume: number
): AmbientSoundId | null {
  if (activeAmbient === type) {
    stopAmbientSound();
    return null;
  }
  stopAmbientSound();

  const ctx = getAudioCtx();
  if (!ctx) return null;

  activeAmbient = type;
  const master = ctx.createGain();
  master.gain.value = volume * 0.35;
  master.connect(ctx.destination);
  ambientMasterGain = master;

  if (type === 'tone432') {
    [216, 432].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.value = idx === 0 ? 0.35 : 0.25;
      osc.connect(g);
      g.connect(master);
      osc.start();
      ambientStopFns.push(() => {
        osc.stop();
        osc.disconnect();
      });
    });
  } else {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = type === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value =
      type === 'rain' ? 1100 : type === 'ocean' ? 380 : 520;
    filter.Q.value = type === 'rain' ? 0.6 : 1.1;

    if (type === 'ocean') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      ambientStopFns.push(() => {
        lfo.stop();
        lfo.disconnect();
      });
    }

    noise.connect(filter);
    filter.connect(master);
    noise.start();
    ambientStopFns.push(() => {
      noise.stop();
      noise.disconnect();
    });
  }

  return type;
}

export function burstConfetti(
  x = typeof window !== 'undefined' ? window.innerWidth / 2 : 400,
  y = typeof window !== 'undefined' ? window.innerHeight / 2 : 300
): void {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  const colors = ['#10b981', '#a3e635', '#22d3ee', '#fbbf24', '#ff6b35'];
  for (let i = 0; i < 24; i++) {
    const dot = document.createElement('div');
    const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.3;
    const speed = 60 + Math.random() * 110;
    Object.assign(dot.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      width: '8px',
      height: '8px',
      borderRadius: '50%',
      background: colors[i % colors.length],
      zIndex: '9999',
      pointerEvents: 'none',
      transition:
        'transform 0.8s cubic-bezier(0.22,1,0.36,1), opacity 0.8s',
    });
    document.body.appendChild(dot);
    requestAnimationFrame(() => {
      dot.style.transform = `translate(${Math.cos(angle) * speed}px, ${
        Math.sin(angle) * speed - 30
      }px) scale(0.3)`;
      dot.style.opacity = '0';
    });
    setTimeout(() => dot.remove(), 850);
  }
}
