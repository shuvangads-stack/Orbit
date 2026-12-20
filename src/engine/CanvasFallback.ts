import {
  getEnvironmentById,
  getPaletteById,
  type AppMode,
  type SculptureConfig,
} from '../data/formaData';
import { generateFormation } from './formations';

interface FallbackOptions {
  container: HTMLElement;
  initialConfig: SculptureConfig;
  initialMode: AppMode;
  initialPaused: boolean;
}

/**
 * High-craft Canvas 2D fallback renderer used automatically if WebGL is
 * unavailable or loses context, preserving all 8 formations, 6 environments,
 * drag rotation, and controls.
 */
export class CanvasFallbackEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: SculptureConfig;
  private mode: AppMode;
  private paused: boolean;
  private disposed = false;
  private frameId = 0;
  private lastNow = 0;
  private elapsed = 0;
  private yaw = 0.35;
  private pitch = -0.32;
  private dragging = false;
  private lx = 0;
  private ly = 0;
  private zoom = 1.0;

  private positions: Float32Array;
  private targets: Float32Array;
  private phases: Float32Array;
  private seeds: Float32Array;
  private count = 9000;
  private cache = new Map<string, ReturnType<typeof generateFormation>>();
  private stars: Array<[number, number, number]> = [];
  private resizeObserver: ResizeObserver;

  constructor(opts: FallbackOptions) {
    this.container = opts.container;
    this.config = { ...opts.initialConfig };
    this.mode = opts.initialMode;
    this.paused = opts.initialPaused;

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.touchAction = 'none';
    this.canvas.style.cursor = 'grab';
    this.container.appendChild(this.canvas);
    this.container.setAttribute('data-engine', 'canvas2d-fallback');

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = ctx;

    const init = this.getFormation(this.config.formation);
    this.positions = new Float32Array(init.positions);
    this.targets = new Float32Array(init.positions);
    this.phases = new Float32Array(init.phases);
    this.seeds = new Float32Array(init.seeds);

    for (let i = 0; i < 240; i++) {
      this.stars.push([Math.random(), Math.random(), Math.random()]);
    }

    this.canvas.addEventListener('pointerdown', this.onDown);
    this.canvas.addEventListener('pointermove', this.onMove);
    this.canvas.addEventListener('lostpointercapture', this.onUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });

    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    this.lastNow = performance.now();
    this.tick();
  }

  private getFormation(id: SculptureConfig['formation']) {
    let data = this.cache.get(id);
    if (!data) {
      data = generateFormation(id, this.count);
      this.cache.set(id, data);
    }
    return data;
  }

  private onDown = (e: PointerEvent) => {
    this.dragging = true;
    this.lx = e.clientX;
    this.ly = e.clientY;
    this.canvas.setPointerCapture(e.pointerId);
  };

  private onMove = (e: PointerEvent) => {
    if (!this.dragging) return;
    this.yaw += (e.clientX - this.lx) * 0.008;
    this.pitch += (e.clientY - this.ly) * 0.008;
    this.lx = e.clientX;
    this.ly = e.clientY;
  };

  private onUp = () => {
    this.dragging = false;
  };

  private onWheel = (e: WheelEvent) => {
    this.zoom = Math.max(0.6, Math.min(1.65, this.zoom - e.deltaY * 0.0008));
  };

  private resize() {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setConfig(next: SculptureConfig) {
    if (next.formation !== this.config.formation) {
      const f = this.getFormation(next.formation);
      this.targets.set(f.positions);
      this.phases.set(f.phases);
    }
    this.config = { ...next };
  }

  public setMode(mode: AppMode) {
    this.mode = mode;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public resetCamera() {
    this.yaw = 0.35;
    this.pitch = -0.32;
    this.zoom = 1.0;
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
    this.lastNow = now;

    if (!this.paused && !this.dragging) {
      this.elapsed += dt * this.config.particleSpeed;
      this.yaw += dt * this.config.rotationSpeed;
    }

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const mobile = w < 768;
    const env = getEnvironmentById(this.config.environment);
    const palette = getPaletteById(this.config.palette);

    const cx =
      this.mode === 'gallery' && !mobile
        ? w * 0.66
        : this.mode === 'studio' && !mobile
          ? w * 0.38
          : w * 0.5;
    const cy = this.mode === 'studio' && mobile ? h * 0.34 : h * 0.5;
    const scale =
      (mobile ? Math.min(w * 0.3, h * 0.22) : Math.min(w * 0.19, h * 0.28)) *
      this.config.shapeScale *
      this.zoom;

    const g = this.ctx;
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    const bg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.8);
    bg.addColorStop(0, env.bgInner);
    bg.addColorStop(0.55, env.bgMid);
    bg.addColorStop(1, env.bgOuter);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.9);
    halo.addColorStop(0, env.haloPrimary + '38');
    halo.addColorStop(1, 'transparent');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);

    g.fillStyle = env.starTint;
    for (const [sx, sy, st] of this.stars) {
      g.globalAlpha = 0.28 * st;
      g.fillRect(sx * w, sy * h, 1.2, 1.2);
    }

    const A = Math.cos(this.yaw);
    const B = Math.sin(this.yaw);
    const C = Math.cos(this.pitch + 0.12 * Math.sin(this.elapsed * 0.5));
    const D = Math.sin(this.pitch + 0.12 * Math.sin(this.elapsed * 0.5));
    const mix = 1 - Math.exp(-dt * 4.5);
    const renderCount = Math.min(this.count, this.config.particleCount);

    for (let i = 0; i < renderCount; i++) {
      const i3 = i * 3;
      this.positions[i3] += (this.targets[i3] - this.positions[i3]) * mix;
      this.positions[i3 + 1] += (this.targets[i3 + 1] - this.positions[i3 + 1]) * mix;
      this.positions[i3 + 2] += (this.targets[i3 + 2] - this.positions[i3 + 2]) * mix;

      const px = this.positions[i3];
      const py = this.positions[i3 + 1] + 0.06 * this.config.waveIntensity * Math.sin(px * 2.2 + this.elapsed * 1.3);
      const pz = this.positions[i3 + 2];

      const x = A * px + B * pz;
      const b = A * pz - B * px;
      const y = C * py - D * b;
      const Z = D * py + C * b;
      const F = 4.9 / (4.9 - Z);
      const r = (0.55 + this.seeds[i] * 1.25) * F * this.config.particleSize;
      const X = cx + scale * x * F;
      const Y = cy + scale * y * F;

      const cIdx = Math.min(4, Math.floor(this.phases[i] * 4.99));
      g.fillStyle = palette.colors[cIdx];
      g.globalAlpha = Math.min(0.92, (0.16 + 0.28 * (Z + 1.05) + this.seeds[i] * 0.2) * this.config.glowIntensity);
      g.fillRect(X, Y, r, r);
    }

    this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('lostpointercapture', this.onUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
