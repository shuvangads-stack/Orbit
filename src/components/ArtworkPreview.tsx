import { useEffect, useRef } from 'react';
import { getEnvironmentById, getPaletteById, type SculptureSpec } from '../data/formaData';
import { generateFormation } from '../engine/formations';

interface ArtworkPreviewProps {
  sculpture: SculptureSpec;
  large?: boolean;
  className?: string;
}

/**
 * Renders a crisp high-DPI procedural thumbnail of the exact mathematical
 * sculpture formation so exhibition cards match the live 3D gallery identically.
 */
export function ArtworkPreview({ sculpture, large = false, className = '' }: ArtworkPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = large ? 760 : 480;
    const h = large ? 480 : 320;
    canvas.width = w;
    canvas.height = h;

    const env = getEnvironmentById(sculpture.defaultEnvironment);
    const palette = getPaletteById(sculpture.defaultPalette);
    const count = large ? 4800 : 2800;
    const data = generateFormation(sculpture.id, count);

    // Atmospheric backdrop
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const bg = ctx.createRadialGradient(w * 0.52, h * 0.48, 0, w * 0.52, h * 0.48, w * 0.72);
    bg.addColorStop(0, env.bgInner);
    bg.addColorStop(0.55, env.bgMid);
    bg.addColorStop(1, env.bgOuter);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Soft halo behind sculpture
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.min(w, h) * 0.58);
    halo.addColorStop(0, `${env.haloPrimary}44`);
    halo.addColorStop(0.6, `${env.haloSecondary}16`);
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    const yaw =
      sculpture.id === 'crystal' ? 0.52 : sculpture.id === 'wave' ? 0.65 : sculpture.id === 'nebula' ? 0.35 : 0.42;
    const pitch =
      sculpture.id === 'nebula' ? -0.78 : sculpture.id === 'vortex' ? -0.42 : sculpture.id === 'wave' ? -0.54 : -0.3;

    const A = Math.cos(yaw);
    const B = Math.sin(yaw);
    const C = Math.cos(pitch);
    const D = Math.sin(pitch);
    const scale = Math.min(w, h) * (sculpture.id === 'wave' ? 0.27 : sculpture.id === 'nebula' ? 0.29 : 0.31);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const px = data.positions[i3];
      const py = data.positions[i3 + 1];
      const pz = data.positions[i3 + 2];

      const x = A * px + B * pz;
      const b = A * pz - B * px;
      const y = C * py - D * b;
      const Z = D * py + C * b;
      const F = 4.6 / (4.6 - Z);

      const X = w * 0.5 + x * scale * F;
      const Y = h * 0.5 - y * scale * F;
      const size = (0.9 + data.seeds[i] * (large ? 2.1 : 1.7)) * F;

      const cIdx = Math.min(4, Math.floor(data.phases[i] * 4.99));
      ctx.fillStyle = palette.colors[cIdx];
      ctx.globalAlpha = Math.min(0.92, 0.22 + (Z + 1.4) * 0.2 + data.seeds[i] * 0.24);
      ctx.fillRect(X, Y, size, size);
    }
  }, [sculpture, large]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`${sculpture.name} generative particle sculpture preview`}
      className={`block w-full h-full object-cover ${className}`}
    />
  );
}
