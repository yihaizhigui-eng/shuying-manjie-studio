"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

type Particle = { x: number; y: number; vx: number; vy: number; r: number; a: number };

export function ParticleCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasElement = ref.current;
    if (!canvasElement) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = canvasElement.getContext("2d");
    if (!context) return;
    const parentElement = canvasElement.parentElement;
    if (!parentElement) return;

    const canvas: HTMLCanvasElement = canvasElement;
    const ctx: CanvasRenderingContext2D = context;
    const container: HTMLElement = parentElement;

    const pointer = { x: -9999, y: -9999 };
    const particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;
    let running = true;

    function spawn() {
      particles.length = 0;
      const count = Math.round(Math.min(140, Math.max(80, (width * height) / 14000)));
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.8 + 0.7,
          a: Math.random() * 0.38 + 0.18,
        });
      }
    }

    function resize() {
      const rect = container.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) return false;
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!particles.length) spawn();
      return true;
    }

    function tick() {
      if (!running || !ctx) return;
      ctx.clearRect(0, 0, width, height);
      for (const particle of particles) {
        const dx = pointer.x - particle.x;
        const dy = pointer.y - particle.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 140) {
          particle.vx += (dx / dist) * 0.012;
          particle.vy += (dy / dist) * 0.012;
        }
        particle.vx *= 0.99;
        particle.vy *= 0.99;
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < -8) particle.x = width + 8;
        if (particle.x > width + 8) particle.x = -8;
        if (particle.y < -8) particle.y = height + 8;
        if (particle.y > height + 8) particle.y = -8;
        ctx.beginPath();
        ctx.fillStyle = particle.r > 1.6 ? `rgba(36, 255, 233, ${particle.a})` : `rgba(255, 255, 255, ${particle.a * 0.85})`;
        ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = window.requestAnimationFrame(tick);
    }

    const onMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    resize();
    const retry = window.setInterval(() => {
      if (resize()) window.clearInterval(retry);
    }, 160);
    const observer = new ResizeObserver(() => {
      const ok = resize();
      if (ok && !particles.length) spawn();
    });
    observer.observe(container);
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    raf = window.requestAnimationFrame(tick);
    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.clearInterval(retry);
      observer.disconnect();
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} aria-hidden />;
}
