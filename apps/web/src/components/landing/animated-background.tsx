'use client';

import { useEffect, useRef } from 'react';

/**
 * Layered animated backdrop:
 *  - three drifting gradient orbs (CSS animation)
 *  - a subtle particle field drawn on canvas, DPR-aware, paused off-screen.
 */
export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let running = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.8 + 0.4,
      vx: (Math.random() - 0.5) * 0.0004,
      vy: (Math.random() - 0.5) * 0.0004,
      hue: [270, 320, 220][Math.floor(Math.random() * 3)],
      a: Math.random() * 0.5 + 0.2,
    }));

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      if (!running) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r * dpr, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();

    // Pause work when the tab is hidden.
    const onVis = () => {
      running = !document.hidden;
      if (running) draw();
      else cancelAnimationFrame(raf);
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Gradient orbs */}
      <div className="absolute -left-40 -top-40 h-[38rem] w-[38rem] animate-float rounded-full bg-primary/25 blur-[120px]" />
      <div
        className="absolute -right-32 top-1/4 h-[32rem] w-[32rem] animate-float rounded-full bg-secondary/20 blur-[120px]"
        style={{ animationDelay: '3s' }}
      />
      <div
        className="absolute bottom-0 left-1/3 h-[30rem] w-[30rem] animate-float rounded-full bg-accent/20 blur-[120px]"
        style={{ animationDelay: '6s' }}
      />
      {/* Grid overlay */}
      <div className="absolute inset-0 bg-grid-fade bg-[size:64px_64px] opacity-[0.35] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      {/* Particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-70" />
    </div>
  );
}
