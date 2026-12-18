import { useEffect, useRef } from 'react';

interface VhsCanvasOverlayProps {
  mode?: 'subtle' | 'heavy' | 'crimson';
  className?: string;
}

/**
 * Lightweight procedural analog VHS noise, scanline drift, and horizontal tracking-tear
 * canvas so horror stages feel like living cursed footage rather than static dark frames.
 */
export function VhsCanvasOverlay({
  mode = 'subtle',
  className = '',
}: VhsCanvasOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 240;
    const height = 140;
    canvas.width = width;
    canvas.height = height;

    let rafId = 0;
    let lastDraw = 0;
    let isVisible = true;
    const frameInterval = mode === 'heavy' ? 75 : 115;

    const render = (now: number) => {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(render);
      if (now - lastDraw < frameInterval) return;
      lastDraw = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle drifting analog static snow speckles
      const speckleCount = mode === 'heavy' ? 160 : mode === 'crimson' ? 95 : 55;
      for (let i = 0; i < speckleCount; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const w = Math.random() > 0.85 ? Math.random() * 14 + 2 : 1.5;
        const alpha =
          mode === 'heavy'
            ? Math.random() * 0.24
            : mode === 'crimson'
              ? Math.random() * 0.16
              : Math.random() * 0.11;
        ctx.fillStyle =
          mode === 'crimson' && Math.random() > 0.5
            ? `rgba(220, 38, 38, ${alpha})`
            : `rgba(234, 230, 223, ${alpha})`;
        ctx.fillRect(x, y, w, 1);
      }

      // Occasional horizontal VHS tracking band
      if (Math.random() < (mode === 'heavy' ? 0.42 : 0.18)) {
        const bandY = Math.random() * height;
        const bandH = Math.random() * (mode === 'heavy' ? 10 : 4) + 1;
        ctx.fillStyle =
          mode === 'crimson'
            ? `rgba(185, 28, 28, ${Math.random() * 0.22 + 0.06})`
            : `rgba(255, 255, 255, ${Math.random() * 0.12 + 0.03})`;
        ctx.fillRect(0, bandY, width, bandH);
      }

      // Occasional vertical old-film hair scratch
      if (Math.random() < (mode === 'heavy' ? 0.28 : 0.09)) {
        const scratchX = Math.random() * width;
        ctx.fillStyle = `rgba(245, 242, 236, ${Math.random() * 0.12 + 0.03})`;
        ctx.fillRect(scratchX, 0, 0.8, height);
      }
    };

    const startLoop = () => {
      if (rafId === 0 && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isVisible = Boolean(entries[0]?.isIntersecting);
              if (isVisible) {
                startLoop();
              } else {
                stopLoop();
              }
            },
            { threshold: 0.01 }
          )
        : null;
    observer?.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    startLoop();

    return () => {
      stopLoop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
