import { useEffect, useRef } from 'react';

interface Canvas3DBackgroundProps {
  breathPulseEnergy: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  r: number;
}

export function Canvas3DBackground({
  breathPulseEnergy,
}: Canvas3DBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pulseRef = useRef(breathPulseEnergy);

  useEffect(() => {
    pulseRef.current = breathPulseEnergy;
  }, [breathPulseEnergy]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let mouseX = 0;
    let mouseY = 0;
    let rafId = 0;
    const pts: Particle3D[] = [];
    const COUNT = 85;

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();

    const onMove = (e: PointerEvent) => {
      mouseX = (e.clientX / (W || 1) - 0.5) * 2;
      mouseY = (e.clientY / (H || 1) - 0.5) * 2;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });

    for (let i = 0; i < COUNT; i++) {
      pts.push({
        x: (Math.random() - 0.5) * 1800,
        y: (Math.random() - 0.5) * 1200,
        z: Math.random() * 1000 + 100,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 2.4 + 1.1,
      });
    }

    let t = 0;
    const loop = () => {
      t += 0.012;
      ctx.clearRect(0, 0, W, H);
      const energy = pulseRef.current;
      const cx = W * 0.5 + mouseX * 45;
      const cy = H * 0.5 + mouseY * 35;
      const fov = 420 + energy * 110;
      const rgb =
        getComputedStyle(document.documentElement)
          .getPropertyValue('--particle-rgb')
          .trim() || '163, 230, 53';

      const projected: { sx: number; sy: number; rad: number; alpha: number }[] =
        [];

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        p.x += p.vx;
        p.y += p.vy + Math.sin(t + i) * 0.15;
        p.z -= 0.75 + energy * 1.4;
        if (p.z < 50) {
          p.z = 1050;
          p.x = (Math.random() - 0.5) * 1800;
          p.y = (Math.random() - 0.5) * 1200;
        }
        const scale = fov / p.z;
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        if (sx > -50 && sx < W + 50 && sy > -50 && sy < H + 50) {
          const alpha = Math.min(
            0.85,
            (1 - p.z / 1100) * (0.75 + energy * 0.3)
          );
          const rad = Math.max(0.8, p.r * scale * (1 + energy * 0.45));
          projected.push({ sx, sy, rad, alpha });
        }
      }

      ctx.lineWidth = 0.7;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 14000) {
            const lineAlpha = (1 - dist2 / 14000) * 0.18;
            ctx.strokeStyle = `rgba(${rgb}, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      for (const item of projected) {
        ctx.fillStyle = `rgba(${rgb}, ${item.alpha})`;
        ctx.beginPath();
        ctx.arc(item.sx, item.sy, item.rad, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none -z-20"
      />
      <div className="aurora-layer" aria-hidden="true" />
    </>
  );
}
