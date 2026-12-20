import { useEffect, useRef } from 'react';
import type { AppMode, SculptureConfig } from '../data/formaData';
import { CanvasFallbackEngine } from '../engine/CanvasFallback';
import { FormaEngine, detectSoftwareWebGL } from '../engine/FormaEngine';

interface SculptureCanvasProps {
  config: SculptureConfig;
  mode: AppMode;
  paused: boolean;
  resetSignal: number;
}

type AnyEngine = FormaEngine | CanvasFallbackEngine;

export function SculptureCanvas({ config, mode, paused, resetSignal }: SculptureCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AnyEngine | null>(null);
  const initialConfigRef = useRef(config);
  const initialModeRef = useRef(mode);
  const initialPausedRef = useRef(paused);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let active = true;
    const mountFallback = () => {
      if (!active) return;
      engineRef.current?.dispose();
      try {
        engineRef.current = new CanvasFallbackEngine({
          container,
          initialConfig: initialConfigRef.current,
          initialMode: initialModeRef.current,
          initialPaused: initialPausedRef.current,
        });
      } catch {
        // Leave container styled gracefully if even 2D canvas fails
      }
    };

    const probe = detectSoftwareWebGL();
    if (probe.supported) {
      try {
        engineRef.current = new FormaEngine({
          container,
          initialConfig: initialConfigRef.current,
          initialMode: initialModeRef.current,
          initialPaused: initialPausedRef.current,
          isSoftwareGl: probe.isSoftwareGl,
          onContextLost: mountFallback,
        });
      } catch {
        mountFallback();
      }
    } else {
      mountFallback();
    }

    return () => {
      active = false;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setConfig(config);
  }, [config]);

  useEffect(() => {
    engineRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    if (resetSignal > 0) {
      engineRef.current?.resetCamera();
    }
  }, [resetSignal]);

  return (
    <div
      ref={mountRef}
      data-testid="forma-canvas-container"
      className="fixed inset-0 z-0 w-full h-full overflow-hidden bg-[#05070e]"
    />
  );
}
